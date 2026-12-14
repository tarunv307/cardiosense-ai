from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class SignalQualityLevel(str, Enum):
    GOOD = "GOOD"
    FAIR = "FAIR"
    POOR = "POOR"
    LEAD_OFF = "LEAD_OFF"
    UNAVAILABLE = "UNAVAILABLE"


class MotionState(str, Enum):
    RESTING = "RESTING"
    LIGHT_ACTIVITY = "LIGHT_ACTIVITY"
    ACTIVE = "ACTIVE"
    IMPACT_DETECTED = "IMPACT_DETECTED"
    FALL_SUSPECTED = "FALL_SUSPECTED"
    UNAVAILABLE = "UNAVAILABLE"


class AuthVerifyRequest(BaseModel):
    id_token: str = Field(..., min_length=10)


class AuthUserOut(BaseModel):
    uid: str
    email: Optional[str] = None
    name: Optional[str] = None
    auth_mode: str


class DeviceRegisterRequest(BaseModel):
    device_id: str = Field(..., min_length=3, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    name: str = Field(default="CardioSense Chest Module", max_length=80)
    hardware_revision: str = Field(default="ESP32-C3+AD8232+MPU6050", max_length=64)
    firmware_version: str = Field(default="1.0.0", max_length=32)
    ble_mac: Optional[str] = Field(default=None, max_length=32)


class DeviceHeartbeatRequest(BaseModel):
    firmware_version: Optional[str] = None
    battery_pct: Optional[int] = Field(default=None, ge=0, le=100)
    rssi_dbm: Optional[int] = Field(default=None, ge=-120, le=0)
    lead_off_active: bool = False
    motion_state: MotionState = MotionState.RESTING
    source: str = Field(default="DIRECT_BLE_LIVE", max_length=32)


class MotionSummary(BaseModel):
    dominant_state: MotionState = MotionState.RESTING
    peak_svm_mg: int = Field(default=1000, ge=0, le=32000)
    fall_suspected: bool = False
    ax_mg: Optional[int] = None
    ay_mg: Optional[int] = None
    az_mg: Optional[int] = None


class EcgChunkUploadRequest(BaseModel):
    device_id: str = Field(..., min_length=3, max_length=64)
    sequence_number: int = Field(..., ge=0)
    start_timestamp_utc: str
    sample_rate_hz: int = Field(default=250, ge=100, le=1000)
    samples_raw_adc: List[int] = Field(..., min_length=1, max_length=5000)
    lead_off_events: int = Field(default=0, ge=0)
    lead_off_active: bool = False
    battery_pct: Optional[int] = Field(default=None, ge=0, le=100)
    motion_summary: MotionSummary = Field(default_factory=MotionSummary)
    source: str = Field(default="DIRECT_BLE_LIVE", max_length=32)

    @field_validator("samples_raw_adc")
    @classmethod
    def validate_adc_range(cls, values: List[int]) -> List[int]:
        for v in values:
            if v < -1 or v > 4095:
                raise ValueError("ADC sample out of 12-bit range [-1, 4095]")
        return values


class DeviceDataUploadRequest(EcgChunkUploadRequest):
    recording_id: Optional[str] = None


class RecordingCreateRequest(BaseModel):
    device_id: str = Field(..., min_length=3, max_length=64)
    label: str = Field(default="Chest ECG Session", max_length=100)
    source: str = Field(default="DIRECT_BLE_LIVE", max_length=32)


class EcgAnalysisRequest(BaseModel):
    recording_id: Optional[str] = None
    sample_rate_hz: int = Field(default=250, ge=100, le=1000)
    samples_raw_adc: Optional[List[int]] = Field(default=None, max_length=60000)
    lead_off_active: bool = False
    motion_state: MotionState = MotionState.RESTING


class EcgAnalysisResultOut(BaseModel):
    recording_id: Optional[str] = None
    analyzed_at_utc: str
    sample_count: int
    sample_rate_hz: int
    signal_quality: SignalQualityLevel
    signal_quality_score: int
    lead_off_detected: bool
    motion_artifact_detected: bool
    bpm: Optional[float] = None
    rr_intervals_ms: List[float] = Field(default_factory=list)
    r_peak_indices: List[int] = Field(default_factory=list)
    observations: List[str] = Field(default_factory=list)
    uncertain: bool
    disclaimer: str


class AlertThresholdsUpdate(BaseModel):
    high_resting_bpm: int = Field(default=110, ge=70, le=200)
    low_resting_bpm: int = Field(default=45, ge=30, le=80)
    min_signal_quality_score: int = Field(default=50, ge=10, le=95)
    fall_detection_enabled: bool = True


class CaretakerCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    phone: str = Field(..., min_length=8, max_length=20)
    email: str = Field(..., min_length=5, max_length=120)
    relationship: str = Field(default="Family", max_length=40)
    fcm_token: Optional[str] = None


class CaretakerVerifyRequest(BaseModel):
    caretaker_id: str
    verification_code: str = Field(..., min_length=4, max_length=12)


class SosTriggerRequest(BaseModel):
    trigger_type: str = Field(..., pattern=r"^(FALL_DETECTED|MANUAL_SOS)$")
    device_id: Optional[str] = None
    reason: str = Field(default="Possible fall or manual SOS", max_length=200)
    location_shared: bool = False
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    countdown_seconds: Optional[int] = Field(default=None, ge=0, le=60)


class SosActionRequest(BaseModel):
    event_id: str


class PrivacyConsentRequest(BaseModel):
    accepted_dpdp_notice: bool
    share_location_on_sos: bool = False
    allow_caretaker_alerts: bool = True


class GenericStatusResponse(BaseModel):
    status: str
    detail: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
