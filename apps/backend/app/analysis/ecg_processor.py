"""CardioSense AI Biomedical ECG Signal Processing Pipeline.

Implements:
1. Sample validation and rail/missing-sample detection.
2. 0.5-40 Hz Butterworth bandpass filter.
3. 50 Hz IIR notch filter (power-line interference rejection for India 50 Hz mains).
4. Signal Quality Index (SQI) assessment.
5. Pan-Tompkins R-peak detection, RR intervals, and BPM calculation.
6. Transparent rule-based observations (monitoring aid only, never medical diagnosis).
"""
from __future__ import annotations

from typing import List, Optional, Tuple
import numpy as np
from scipy import signal

from app.models.schemas import (
    EcgAnalysisResultOut,
    MotionState,
    SignalQualityLevel,
    utc_now_iso,
)

MONITORING_DISCLAIMER = (
    "CardioSense AI is a monitoring aid, not a medical diagnostic device. "
    "Observations do not diagnose heart disease or detect a heart attack."
)


def adc_to_millivolts(samples_raw_adc: List[int]) -> Tuple[np.ndarray, float]:
    """Convert 12-bit ESP32-C3 ADC samples (0..4095) to centered millivolts.

    Samples equal to -1 represent missing/dropped ADC reads and are interpolated
    only for filter continuity while tracking the missing ratio.
    """
    arr = np.asarray(samples_raw_adc, dtype=np.float64)
    missing_mask = (arr < 0) | (arr > 4095) | ~np.isfinite(arr)
    missing_ratio = float(np.mean(missing_mask)) if arr.size else 1.0

    if arr.size == 0 or missing_ratio >= 0.5:
        return np.array([], dtype=np.float64), missing_ratio

    if np.any(missing_mask):
        valid_idx = np.where(~missing_mask)[0]
        arr[missing_mask] = np.interp(np.where(missing_mask)[0], valid_idx, arr[valid_idx])

    mv = (arr - 2048.0) * (3300.0 / 4095.0)
    return mv, missing_ratio


def bandpass_and_notch(ecg_mv: np.ndarray, fs: int) -> np.ndarray:
    """Apply 0.5-40 Hz bandpass and 50 Hz notch filtering."""
    if ecg_mv.size < max(32, int(fs * 0.5)):
        return ecg_mv - np.mean(ecg_mv) if ecg_mv.size else ecg_mv

    nyq = fs / 2.0
    high_cut = min(40.0, nyq - 1.0)
    low_cut = min(0.5, high_cut * 0.25)

    sos = signal.butter(3, [low_cut, high_cut], btype="bandpass", fs=fs, output="sos")
    filtered = signal.sosfiltfilt(sos, ecg_mv)

    if fs > 110:
        b_notch, a_notch = signal.iirnotch(50.0, Q=30.0, fs=fs)
        filtered = signal.filtfilt(b_notch, a_notch, filtered)

    return filtered


def assess_signal_quality(
    raw_adc: List[int],
    ecg_mv: np.ndarray,
    filtered: np.ndarray,
    fs: int,
    lead_off_active: bool,
    motion_state: MotionState,
    missing_ratio: float,
) -> Tuple[SignalQualityLevel, int, bool]:
    """Return (SignalQualityLevel, score_0_to_100, motion_artifact_detected)."""
    if lead_off_active or ecg_mv.size == 0 or missing_ratio >= 0.25:
        return SignalQualityLevel.LEAD_OFF, 0, False

    raw_arr = np.asarray(raw_adc, dtype=np.float64)
    saturated_ratio = float(np.mean((raw_arr <= 15) | (raw_arr >= 4080)))
    ptp_mv = float(np.ptp(filtered)) if filtered.size else 0.0
    std_mv = float(np.std(filtered)) if filtered.size else 0.0

    # Flatline check (disconnected electrode without LO pin pulled or shorted lead)
    if ptp_mv < 25.0 or std_mv < 5.0:
        return SignalQualityLevel.LEAD_OFF, 10, False

    # High-frequency noise ratio (>40 Hz energy vs signal energy)
    residual = (ecg_mv - np.mean(ecg_mv)) - filtered
    sig_power = float(np.mean(filtered**2)) + 1e-9
    noise_power = float(np.mean(residual**2))
    noise_ratio = noise_power / sig_power

    motion_artifact = motion_state in (
        MotionState.ACTIVE,
        MotionState.IMPACT_DETECTED,
        MotionState.FALL_SUSPECTED,
    )

    score = 100.0
    score -= min(45.0, saturated_ratio * 200.0)
    score -= min(30.0, missing_ratio * 150.0)
    score -= min(35.0, max(0.0, noise_ratio - 0.15) * 35.0)
    if motion_artifact:
        score -= 22.0
    if ptp_mv > 3200.0:
        score -= 20.0

    score_int = int(max(0, min(100, round(score))))
    if score_int >= 75:
        return SignalQualityLevel.GOOD, score_int, motion_artifact
    if score_int >= 45:
        return SignalQualityLevel.FAIR, score_int, motion_artifact
    return SignalQualityLevel.POOR, score_int, motion_artifact


def pan_tompkins_r_peaks(filtered: np.ndarray, fs: int) -> List[int]:
    """Pan-Tompkins inspired QRS detector on 0.5-40 Hz filtered ECG."""
    if filtered.size < fs * 2:
        return []

    # 1. Derivative to emphasize QRS slope
    diff = np.ediff1d(filtered, to_begin=0.0)
    # 2. Squaring
    squared = diff**2
    # 3. Moving window integration (~150 ms)
    win = max(3, int(round(0.15 * fs)))
    kernel = np.ones(win, dtype=np.float64) / win
    mwi = np.convolve(squared, kernel, mode="same")

    # 4. Adaptive peak detection with 250 ms refractory period
    min_dist = max(1, int(round(0.25 * fs)))
    baseline_med = float(np.median(mwi))
    robust_high = float(np.percentile(mwi, 95))
    height_thresh = max(baseline_med * 3.0, robust_high * 0.25)
    if height_thresh <= 0:
        return []

    raw_peaks, _ = signal.find_peaks(mwi, distance=min_dist, height=height_thresh)
    if raw_peaks.size == 0:
        return []

    # 5. Refine each detection to local maximum in filtered ECG (+/- 50 ms)
    search_rad = max(2, int(round(0.05 * fs)))
    refined: List[int] = []
    for p in raw_peaks:
        lo = max(0, int(p) - search_rad)
        hi = min(filtered.size, int(p) + search_rad + 1)
        seg = filtered[lo:hi]
        best = lo + int(np.argmax(np.abs(seg)))
        if not refined or (best - refined[-1]) >= min_dist:
            refined.append(best)

    return refined


def analyze_ecg_samples(
    samples_raw_adc: List[int],
    sample_rate_hz: int = 250,
    lead_off_active: bool = False,
    motion_state: MotionState = MotionState.RESTING,
    recording_id: Optional[str] = None,
    high_resting_bpm: int = 110,
    low_resting_bpm: int = 45,
) -> EcgAnalysisResultOut:
    """Run full signal processing and return rule-based non-diagnostic observations."""
    observations: List[str] = []
    ecg_mv, missing_ratio = adc_to_millivolts(samples_raw_adc)
    filtered = bandpass_and_notch(ecg_mv, sample_rate_hz) if ecg_mv.size else np.array([])

    sq_level, sq_score, motion_artifact = assess_signal_quality(
        samples_raw_adc, ecg_mv, filtered, sample_rate_hz, lead_off_active, motion_state, missing_ratio
    )

    if sq_level == SignalQualityLevel.LEAD_OFF:
        observations.append("Electrode lead-off or flatline detected; BPM cannot be calculated reliably.")
        return EcgAnalysisResultOut(
            recording_id=recording_id,
            analyzed_at_utc=utc_now_iso(),
            sample_count=len(samples_raw_adc),
            sample_rate_hz=sample_rate_hz,
            signal_quality=sq_level,
            signal_quality_score=sq_score,
            lead_off_detected=True,
            motion_artifact_detected=motion_artifact,
            bpm=None,
            rr_intervals_ms=[],
            r_peak_indices=[],
            observations=observations,
            uncertain=True,
            disclaimer=MONITORING_DISCLAIMER,
        )

    if sq_level == SignalQualityLevel.POOR:
        observations.append("Signal quality is poor due to noise or saturation; check electrode contact.")
        return EcgAnalysisResultOut(
            recording_id=recording_id,
            analyzed_at_utc=utc_now_iso(),
            sample_count=len(samples_raw_adc),
            sample_rate_hz=sample_rate_hz,
            signal_quality=sq_level,
            signal_quality_score=sq_score,
            lead_off_detected=False,
            motion_artifact_detected=motion_artifact,
            bpm=None,
            rr_intervals_ms=[],
            r_peak_indices=[],
            observations=observations,
            uncertain=True,
            disclaimer=MONITORING_DISCLAIMER,
        )

    r_peaks = pan_tompkins_r_peaks(filtered, sample_rate_hz)
    rr_ms_all = [
        round(((r_peaks[i] - r_peaks[i - 1]) / float(sample_rate_hz)) * 1000.0, 1)
        for i in range(1, len(r_peaks))
    ]
    valid_rr = [rr for rr in rr_ms_all if 270.0 <= rr <= 2000.0]

    if len(valid_rr) < 2:
        observations.append("Insufficient clean R-peaks detected in window to compute stable BPM.")
        return EcgAnalysisResultOut(
            recording_id=recording_id,
            analyzed_at_utc=utc_now_iso(),
            sample_count=len(samples_raw_adc),
            sample_rate_hz=sample_rate_hz,
            signal_quality=sq_level,
            signal_quality_score=sq_score,
            lead_off_detected=False,
            motion_artifact_detected=motion_artifact,
            bpm=None,
            rr_intervals_ms=valid_rr,
            r_peak_indices=r_peaks,
            observations=observations,
            uncertain=True,
            disclaimer=MONITORING_DISCLAIMER,
        )

    median_rr = float(np.median(valid_rr))
    bpm = round(60000.0 / median_rr, 1)
    uncertain = sq_level != SignalQualityLevel.GOOD or motion_artifact

    if motion_artifact:
        observations.append("Body movement detected during capture; rhythm regularity may include motion artifact.")

    if motion_state == MotionState.RESTING and bpm > high_resting_bpm:
        observations.append(f"Resting heart rate observation ({bpm} BPM) exceeds configured high threshold ({high_resting_bpm} BPM).")
    elif motion_state == MotionState.RESTING and bpm < low_resting_bpm:
        observations.append(f"Resting heart rate observation ({bpm} BPM) is below configured low threshold ({low_resting_bpm} BPM).")
    else:
        observations.append(f"Observed heart rate {bpm} BPM within configured resting bounds.")

    if len(valid_rr) >= 3:
        rr_arr = np.asarray(valid_rr, dtype=np.float64)
        cv = float(np.std(rr_arr) / np.mean(rr_arr))
        if cv > 0.18:
            observations.append(
                "Irregular RR interval variation observed (CV > 18%). Verify electrode contact; not a clinical diagnosis."
            )

    return EcgAnalysisResultOut(
        recording_id=recording_id,
        analyzed_at_utc=utc_now_iso(),
        sample_count=len(samples_raw_adc),
        sample_rate_hz=sample_rate_hz,
        signal_quality=sq_level,
        signal_quality_score=sq_score,
        lead_off_detected=False,
        motion_artifact_detected=motion_artifact,
        bpm=bpm,
        rr_intervals_ms=valid_rr,
        r_peak_indices=r_peaks,
        observations=observations,
        uncertain=uncertain,
        disclaimer=MONITORING_DISCLAIMER,
    )
