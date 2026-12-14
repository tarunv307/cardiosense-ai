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

export interface EcgBatchPacket {
  version: number;
  flags: {
    leadOffPlus: boolean;
    leadOffMinus: boolean;
    motionArtifact: boolean;
    fallSuspected: boolean;
    wifiFallbackActive: boolean;
  };
  sampleRateHz: number;
  sequenceNumber: number;
  timestampMs: number;
  sampleCount: number;
  /** 0-100 if measured by hardware ADC divider, null if firmware reports 255 (unavailable) */
  batteryPct: number | null;
  samplesRawAdc: number[];
}

export interface MotionTelemetryPacket {
  version: number;
  motionState: MotionState;
  sequenceNumber: number;
  timestampMs: number;
  axMg: number;
  ayMg: number;
  azMg: number;
  gxDps10: number;
  gyDps10: number;
  gzDps10: number;
  svmMg: number;
  fallConfidencePct: number;
}

export interface EcgChunkUploadPayload {
  deviceId: string;
  recordingId: string;
  sequenceNumber: number;
  startTimestampUtc: string;
  sampleRateHz: number;
  samplesRawAdc: number[];
  leadOffEvents: number;
  leadOffActive: boolean;
  motionSummary: {
    dominantState: MotionState;
    peakSvmMg: number;
    fallSuspected: boolean;
  };
  signalQualityHint: SignalQualityLevel;
}

export interface EcgAnalysisResult {
  recordingId: string;
  analyzedAtUtc: string;
  sampleCount: number;
  sampleRateHz: number;
  signalQuality: SignalQualityLevel;
  signalQualityScore: number;
  leadOffDetected: boolean;
  motionArtifactDetected: boolean;
  bpm: number | null;
  rrIntervalsMs: number[];
  rPeakIndices: number[];
  observations: string[];
  uncertain: boolean;
  disclaimer: string;
}

export interface AlertThresholds {
  highRestingBpm: number;
  lowRestingBpm: number;
  minSignalQualityScore: number;
  fallDetectionEnabled: boolean;
}

export interface CaretakerRecord {
  id: string;
  name: string;
  phone: string;
  email: string;
  relationship: string;
  verified: boolean;
  revoked: boolean;
  createdAtUtc: string;
}

export interface SosEventRecord {
  id: string;
  triggerType: 'FALL_DETECTED' | 'MANUAL_SOS';
  status: 'COUNTDOWN' | 'CANCELLED' | 'ESCALATED' | 'DELIVERED' | 'DELIVERY_FAILED';
  triggeredAtUtc: string;
  countdownEndsAtUtc: string;
  resolvedAtUtc: string | null;
  locationShared: boolean;
  latitude?: number | null;
  longitude?: number | null;
  deliveryLog: Array<{
    caretakerId: string;
    caretakerName: string;
    channel: 'FCM' | 'SMS';
    status: 'SENT' | 'FAILED' | 'SKIPPED';
    detail: string;
  }>;
}
