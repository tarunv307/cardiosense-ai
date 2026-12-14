export const BLE_SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
export const BLE_CHAR_ECG_BATCH_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e';
export const BLE_CHAR_MOTION_UUID = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';
export const BLE_CHAR_CONTROL_UUID = '6e400004-b5a3-f393-e0a9-e50e24dcca9e';
export const BLE_CHAR_STATUS_UUID = '6e400005-b5a3-f393-e0a9-e50e24dcca9e';

export interface ParsedEcgBatch {
  version: number;
  leadOffPlus: boolean;
  leadOffMinus: boolean;
  motionArtifact: boolean;
  fallSuspected: boolean;
  sampleRateHz: number;
  sequenceNumber: number;
  timestampMs: number;
  batteryPct: number | null;
  samplesRawAdc: number[];
}

export function parseEcgBlePacket(view: DataView): ParsedEcgBatch | null {
  if (view.byteLength < 68) return null;
  const version = view.getUint8(0);
  const flags = view.getUint8(1);
  const sampleRateHz = view.getUint16(2, true);
  const sequenceNumber = view.getUint32(4, true);
  const low = view.getUint32(8, true);
  const high = view.getUint32(12, true);
  const timestampMs = high * 4294967296 + low;
  const sampleCount = Math.min(25, view.getUint8(16));
  const rawBatt = view.getUint8(17);
  const batteryPct = rawBatt === 255 ? null : rawBatt;

  const samplesRawAdc: number[] = [];
  for (let i = 0; i < sampleCount; i++) {
    samplesRawAdc.push(view.getInt16(18 + i * 2, true));
  }

  return {
    version,
    leadOffPlus: (flags & 1) !== 0,
    leadOffMinus: (flags & 2) !== 0,
    motionArtifact: (flags & 4) !== 0,
    fallSuspected: (flags & 8) !== 0,
    sampleRateHz,
    sequenceNumber,
    timestampMs,
    batteryPct,
    samplesRawAdc,
  };
}

/**
 * Generates an explicit synthetic ECG cycle ONLY for authorized development/demo simulation.
 * Never used unless simulator mode is explicitly active.
 */
export function generateSimulatedEcgBatch(sampleIndexStart: number, fs = 250, bpm = 72): number[] {
  const rr = 60 / bpm;
  const out: number[] = [];
  for (let i = 0; i < 25; i++) {
    const t = (sampleIndexStart + i) / fs;
    const phase = (t % rr) / rr;
    const p = 85 * Math.exp(-((phase - 0.16) ** 2) / (2 * 0.015 ** 2));
    const q = -100 * Math.exp(-((phase - 0.27) ** 2) / (2 * 0.006 ** 2));
    const r = 900 * Math.exp(-((phase - 0.30) ** 2) / (2 * 0.007 ** 2));
    const s = -180 * Math.exp(-((phase - 0.33) ** 2) / (2 * 0.007 ** 2));
    const tw = 200 * Math.exp(-((phase - 0.52) ** 2) / (2 * 0.035 ** 2));
    out.push(Math.round(2048 + p + q + r + s + tw));
  }
  return out;
}
