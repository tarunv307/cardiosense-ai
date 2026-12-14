export type DataSourceType =
  | 'DIRECT_BLE_LIVE'
  | 'FIREBASE_CLOUD_SYNC'
  | 'HISTORICAL_RECORD'
  | 'DEMO_DATA'
  | 'DEVICE_OFFLINE'
  | 'UNAVAILABLE';

export type SignalQualityLevel = 'GOOD' | 'FAIR' | 'POOR' | 'LEAD_OFF' | 'UNAVAILABLE';

export type MotionState =
  | 'RESTING'
  | 'LIGHT_ACTIVITY'
  | 'ACTIVE'
  | 'IMPACT_DETECTED'
  | 'FALL_SUSPECTED'
  | 'UNAVAILABLE';

export interface TelemetrySnapshot {
  source: DataSourceType;
  deviceId: string | null;
  connected: boolean;
  bpm: number | null;
  signalQuality: SignalQualityLevel;
  signalQualityScore: number | null;
  leadOffActive: boolean;
  motionState: MotionState;
  batteryPct: number | null;
  lastReceivedUtc: string | null;
  recordingDurationSec: number;
}

export interface RecordingSummary {
  id: string;
  device_id: string;
  label: string;
  source: string;
  started_at_utc: string;
  updated_at_utc: string;
  sample_rate_hz: number;
  total_samples: number;
  latest_bpm: number | null;
  latest_signal_quality: SignalQualityLevel;
  latest_signal_quality_score: number;
}

export interface AlertItem {
  id: string;
  recording_id?: string;
  severity: string;
  category: string;
  title: string;
  detail: string;
  created_at_utc: string;
}

export interface CaretakerItem {
  id: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  verified: boolean;
  revoked: boolean;
  created_at_utc: string;
}

export interface SosEventItem {
  id: string;
  trigger_type: string;
  status: string;
  reason: string;
  triggered_at_utc: string;
  countdown_ends_at_utc: string;
  india_emergency_number: string;
  delivery_log: Array<{
    caretaker_id: string;
    caretaker_name: string;
    channel: string;
    status: string;
    detail: string;
  }>;
}
