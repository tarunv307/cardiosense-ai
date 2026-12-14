import { Buffer } from 'buffer';

export const BLE_DEVICE_PREFIX = 'CardioSense-';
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

export interface ParsedMotionPacket {
  motionStateCode: number;
  sequenceNumber: number;
  timestampMs: number;
  svmMg: number;
  fallConfidencePct: number;
}

export function decodeEcgBatchBase64(b64: string): ParsedEcgBatch | null {
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 68) return null;

  const version = buf.readUInt8(0);
  const flags = buf.readUInt8(1);
  const sampleRateHz = buf.readUInt16LE(2);
  const sequenceNumber = buf.readUInt32LE(4);
  const low = buf.readUInt32LE(8);
  const high = buf.readUInt32LE(12);
  const timestampMs = high * 4294967296 + low;
  const sampleCount = Math.min(25, buf.readUInt8(16));
  const rawBatt = buf.readUInt8(17);
  const batteryPct = rawBatt === 255 ? null : rawBatt;

  const samplesRawAdc: number[] = [];
  for (let i = 0; i < sampleCount; i++) {
    samplesRawAdc.push(buf.readInt16LE(18 + i * 2));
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

export function decodeMotionBase64(b64: string): ParsedMotionPacket | null {
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 28) return null;
  const motionStateCode = buf.readUInt8(1);
  const sequenceNumber = buf.readUInt16LE(2);
  const low = buf.readUInt32LE(4);
  const high = buf.readUInt32LE(8);
  const timestampMs = high * 4294967296 + low;
  const svmMg = buf.readUInt16LE(24);
  const fallConfidencePct = buf.readUInt8(26);
  return { motionStateCode, sequenceNumber, timestampMs, svmMg, fallConfidencePct };
}
