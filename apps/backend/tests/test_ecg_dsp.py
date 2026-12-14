import math
from typing import List
from app.analysis.ecg_processor import analyze_ecg_samples
from app.models.schemas import MotionState, SignalQualityLevel


def make_synthetic_ecg_adc(bpm: float = 72.0, duration_s: float = 10.0, fs: int = 250, add_50hz: bool = False) -> List[int]:
    """Generate a realistic synthetic single-lead ECG waveform centered at 12-bit mid-rail (2048)."""
    total = int(duration_s * fs)
    rr_s = 60.0 / bpm
    samples: List[int] = []
    for i in range(total):
        t = i / fs
        phase = (t % rr_s) / rr_s
        # P wave, QRS sharp spike, T wave in ADC units
        p_wave = 90.0 * math.exp(-((phase - 0.16) ** 2) / (2 * 0.015**2))
        q_wave = -110.0 * math.exp(-((phase - 0.27) ** 2) / (2 * 0.006**2))
        r_wave = 950.0 * math.exp(-((phase - 0.30) ** 2) / (2 * 0.007**2))
        s_wave = -190.0 * math.exp(-((phase - 0.33) ** 2) / (2 * 0.007**2))
        t_wave = 210.0 * math.exp(-((phase - 0.52) ** 2) / (2 * 0.035**2))
        mains = 120.0 * math.sin(2.0 * math.pi * 50.0 * t) if add_50hz else 0.0
        val = int(round(2048.0 + p_wave + q_wave + r_wave + s_wave + t_wave + mains))
        samples.append(max(0, min(4095, val)))
    return samples


def test_pan_tompkins_bpm_and_50hz_notch():
    clean = make_synthetic_ecg_adc(bpm=72.0, duration_s=10.0, fs=250, add_50hz=False)
    res_clean = analyze_ecg_samples(clean, sample_rate_hz=250)
    assert res_clean.signal_quality == SignalQualityLevel.GOOD
    assert res_clean.bpm is not None
    assert 69.0 <= res_clean.bpm <= 75.0
    assert res_clean.uncertain is False

    noisy_50hz = make_synthetic_ecg_adc(bpm=80.0, duration_s=10.0, fs=250, add_50hz=True)
    res_notch = analyze_ecg_samples(noisy_50hz, sample_rate_hz=250)
    assert res_notch.bpm is not None
    assert 77.0 <= res_notch.bpm <= 83.0


def test_lead_off_never_fabricates_bpm():
    ecg = make_synthetic_ecg_adc(bpm=72.0, duration_s=6.0)
    res = analyze_ecg_samples(ecg, lead_off_active=True)
    assert res.signal_quality == SignalQualityLevel.LEAD_OFF
    assert res.lead_off_detected is True
    assert res.bpm is None
    assert res.uncertain is True


def test_flatline_flagged_as_lead_off():
    flat = [2048] * 1250
    res = analyze_ecg_samples(flat, lead_off_active=False)
    assert res.signal_quality == SignalQualityLevel.LEAD_OFF
    assert res.bpm is None
    assert res.uncertain is True


def test_motion_artifact_marks_uncertain():
    ecg = make_synthetic_ecg_adc(bpm=75.0, duration_s=8.0)
    res = analyze_ecg_samples(ecg, motion_state=MotionState.ACTIVE)
    assert res.motion_artifact_detected is True
    assert res.uncertain is True
