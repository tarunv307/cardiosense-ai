#include <Arduino.h>
#include <Wire.h>
#include <math.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include "config.h"
#include "data_packet.h"

static bool s_mpuReady = false;
static MotionBlePacket s_latestMotion;
static portMUX_TYPE s_motionMux = portMUX_INITIALIZER_UNLOCKED;

static volatile MotionStateCode s_motionState = MOTION_RESTING;
static volatile uint16_t s_peakSvmMg = 1000;
static volatile bool s_fallSuspected = false;
static uint32_t s_impactTimeMs = 0;

static bool mpuWriteReg(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(MPU6050_I2C_ADDR);
  Wire.write(reg);
  Wire.write(val);
  return Wire.endTransmission() == 0;
}

static bool mpuReadBytes(uint8_t reg, uint8_t count, uint8_t* dest) {
  Wire.beginTransmission(MPU6050_I2C_ADDR);
  Wire.write(reg);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(MPU6050_I2C_ADDR, count) != count) return false;
  for (uint8_t i = 0; i < count; i++) {
    dest[i] = Wire.read();
  }
  return true;
}

static void taskMotionAcquisition(void* /*pvParameters*/) {
  uint16_t seq = 0;
  TickType_t lastWake = xTaskGetTickCount();
  const TickType_t period = pdMS_TO_TICKS(MOTION_SAMPLE_PERIOD_MS);

  for (;;) {
    vTaskDelayUntil(&lastWake, period);
    if (!s_mpuReady) continue;

    uint8_t raw[14];
    if (!mpuReadBytes(0x3B, 14, raw)) continue;

    int16_t axRaw = static_cast<int16_t>((raw[0] << 8) | raw[1]);
    int16_t ayRaw = static_cast<int16_t>((raw[2] << 8) | raw[3]);
    int16_t azRaw = static_cast<int16_t>((raw[4] << 8) | raw[5]);
    int16_t gxRaw = static_cast<int16_t>((raw[8] << 8) | raw[9]);
    int16_t gyRaw = static_cast<int16_t>((raw[10] << 8) | raw[11]);
    int16_t gzRaw = static_cast<int16_t>((raw[12] << 8) | raw[13]);

    // Default MPU6050 +/- 2g (16384 LSB/g) and +/- 250 dps (131 LSB/(deg/s))
    int16_t axMg = static_cast<int16_t>((axRaw * 1000L) / 16384L);
    int16_t ayMg = static_cast<int16_t>((ayRaw * 1000L) / 16384L);
    int16_t azMg = static_cast<int16_t>((azRaw * 1000L) / 16384L);

    int16_t gxDps10 = static_cast<int16_t>((gxRaw * 10L) / 131L);
    int16_t gyDps10 = static_cast<int16_t>((gyRaw * 10L) / 131L);
    int16_t gzDps10 = static_cast<int16_t>((gzRaw * 10L) / 131L);

    float svmF = sqrtf(static_cast<float>(axMg) * axMg +
                       static_cast<float>(ayMg) * ayMg +
                       static_cast<float>(azMg) * azMg);
    uint16_t svmMg = static_cast<uint16_t>(min(32000.0f, svmF));

    // Multi-stage heuristic: high impact (>2.4g) followed by stillness (<1.25g) within 1.5-3.0s
    uint32_t nowMs32 = millis();
    MotionStateCode state = MOTION_RESTING;
    uint8_t fallConf = 0;

    if (svmMg > 2400) {
      state = MOTION_IMPACT_DETECTED;
      s_impactTimeMs = nowMs32;
      fallConf = 55;
    } else if (s_impactTimeMs != 0 && (nowMs32 - s_impactTimeMs) >= 1500 && (nowMs32 - s_impactTimeMs) <= 4000) {
      int32_t devFrom1g = abs(static_cast<int32_t>(svmMg) - 1000);
      if (devFrom1g < 220 && abs(gxDps10) < 200 && abs(gyDps10) < 200) {
        state = MOTION_FALL_SUSPECTED;
        fallConf = 85;
        s_fallSuspected = true;
        s_impactTimeMs = 0;
      }
    } else {
      int32_t dev = abs(static_cast<int32_t>(svmMg) - 1000);
      if (dev > 450) state = MOTION_ACTIVE;
      else if (dev > 140) state = MOTION_LIGHT_ACTIVITY;
      else state = MOTION_RESTING;
    }

    s_motionState = state;
    if (svmMg > s_peakSvmMg) s_peakSvmMg = svmMg;

    portENTER_CRITICAL(&s_motionMux);
    s_latestMotion.version = PROTOCOL_VERSION;
    s_latestMotion.motionState = static_cast<uint8_t>(state);
    s_latestMotion.sequenceNumber = seq++;
    s_latestMotion.timestampMs = currentUtcTimeMs();
    s_latestMotion.axMg = axMg;
    s_latestMotion.ayMg = ayMg;
    s_latestMotion.azMg = azMg;
    s_latestMotion.gxDps10 = gxDps10;
    s_latestMotion.gyDps10 = gyDps10;
    s_latestMotion.gzDps10 = gzDps10;
    s_latestMotion.svmMg = svmMg;
    s_latestMotion.fallConfidencePct = fallConf;
    s_latestMotion.reserved = 0;
    portEXIT_CRITICAL(&s_motionMux);
  }
}

void initMotionAcquisition() {
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  // Wake MPU6050 (PWR_MGMT_1 = 0x6B -> 0x00)
  s_mpuReady = mpuWriteReg(0x6B, 0x00);
  if (s_mpuReady) {
    mpuWriteReg(0x1C, 0x00); // +/- 2g
    mpuWriteReg(0x1B, 0x00); // +/- 250 dps
  }
}

void startMotionAcquisitionTask() {
  xTaskCreate(taskMotionAcquisition, "TaskMotionAcq", 3072, nullptr, 4, nullptr);
}

bool getLatestMotionPacket(MotionBlePacket* outPacket) {
  if (!outPacket || !s_mpuReady) return false;
  portENTER_CRITICAL(&s_motionMux);
  *outPacket = s_latestMotion;
  portEXIT_CRITICAL(&s_motionMux);
  return true;
}

MotionStateCode getCurrentMotionState() { return s_motionState; }

uint16_t getPeakSvmAndReset() {
  uint16_t p = s_peakSvmMg;
  s_peakSvmMg = 1000;
  return p;
}

bool consumeFallSuspectedFlag() {
  bool f = s_fallSuspected;
  s_fallSuspected = false;
  return f;
}
