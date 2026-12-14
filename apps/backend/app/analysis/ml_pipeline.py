"""Stage 2-4 AI Roadmap Scaffold: Validated MIT-BIH Feature Extraction & Evaluation.

Stage 1 (active in production): Transparent rule-based DSP observations in ecg_processor.py.
Stage 2/3 (offline research): Train/test split on MIT-BIH Arrhythmia Database with
subject-wise split to prevent data leakage, reporting sensitivity and specificity.
Stage 4 (gated): Model integration stays disabled until clinical/benchmark validation passes.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List
import numpy as np


@dataclass
class BeatFeatureVector:
    rr_pre_ms: float
    rr_post_ms: float
    rr_ratio: float
    qrs_amplitude_mv: float
    qrs_width_ms: float


def extract_beat_features(rr_intervals_ms: List[float]) -> List[Dict[str, float]]:
    """Extract interpretable RR-interval features for future validated classifiers."""
    if len(rr_intervals_ms) < 2:
        return []
    features: List[Dict[str, float]] = []
    for i in range(1, len(rr_intervals_ms)):
        pre = rr_intervals_ms[i - 1]
        post = rr_intervals_ms[i]
        features.append(
            {
                "rr_pre_ms": round(pre, 2),
                "rr_post_ms": round(post, 2),
                "rr_ratio": round(post / max(pre, 1.0), 4),
            }
        )
    return features


def compute_binary_metrics(y_true: List[int], y_pred: List[int]) -> Dict[str, float]:
    """Compute sensitivity, specificity, and precision for MIT-BIH benchmark evaluation."""
    yt = np.asarray(y_true, dtype=int)
    yp = np.asarray(y_pred, dtype=int)
    tp = int(np.sum((yt == 1) & (yp == 1)))
    tn = int(np.sum((yt == 0) & (yp == 0)))
    fp = int(np.sum((yt == 0) & (yp == 1)))
    fn = int(np.sum((yt == 1) & (yp == 0)))

    sensitivity = tp / max(1, tp + fn)
    specificity = tn / max(1, tn + fp)
    precision = tp / max(1, tp + fp)
    return {
        "sensitivity": round(sensitivity, 4),
        "specificity": round(specificity, 4),
        "precision": round(precision, 4),
        "tp": tp,
        "tn": tn,
        "fp": fp,
        "fn": fn,
    }
