import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSimulatedEcgBatch, parseEcgBlePacket } from './ble.ts';

test('parseEcgBlePacket decodes 68-byte little-endian firmware packet', () => {
  const buf = new ArrayBuffer(68);
  const view = new DataView(buf);
  view.setUint8(0, 1); // version
  view.setUint8(1, 0b00001001); // leadOffPlus + fallSuspected
  view.setUint16(2, 250, true); // 250 Hz
  view.setUint32(4, 99, true); // sequenceNumber
  view.setUint32(8, 1000, true); // timestampMs low
  view.setUint32(12, 0, true); // timestampMs high
  view.setUint8(16, 25); // sampleCount
  view.setUint8(17, 255); // battery unavailable
  for (let i = 0; i < 25; i++) {
    view.setInt16(18 + i * 2, 2048 + i, true);
  }

  const parsed = parseEcgBlePacket(view);
  assert.ok(parsed);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.leadOffPlus, true);
  assert.equal(parsed.leadOffMinus, false);
  assert.equal(parsed.fallSuspected, true);
  assert.equal(parsed.sampleRateHz, 250);
  assert.equal(parsed.sequenceNumber, 99);
  assert.equal(parsed.batteryPct, null);
  assert.equal(parsed.samplesRawAdc.length, 25);
  assert.equal(parsed.samplesRawAdc[24], 2072);
});

test('generateSimulatedEcgBatch outputs 25 valid 12-bit ADC samples', () => {
  const batch = generateSimulatedEcgBatch(0, 250, 72);
  assert.equal(batch.length, 25);
  for (const v of batch) {
    assert.ok(v >= 0 && v <= 4095);
  }
});
