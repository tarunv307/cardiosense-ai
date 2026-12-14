#include <Arduino.h>
#include "config.h"
#include "data_packet.h"

static uint64_t s_epochBaseMs = 0;
static uint64_t s_millisAtSync = 0;

void syncEpochTimeMs(uint64_t epochMs) {
  s_epochBaseMs = epochMs;
  s_millisAtSync = millis();
}

uint64_t currentUtcTimeMs() {
  if (s_epochBaseMs == 0) {
    return static_cast<uint64_t>(millis());
  }
  return s_epochBaseMs + (static_cast<uint64_t>(millis()) - s_millisAtSync);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_STATUS_LED, OUTPUT);
  digitalWrite(PIN_STATUS_LED, LOW);

  initEcgAcquisition();
  initMotionAcquisition();
  initBleService();
  initWifiAndUpload();

  startEcgAcquisitionTask();
  startMotionAcquisitionTask();
  startBleCommunicationTask();
  startWifiFirebaseUploadTask();
}

void loop() {
  // All real-time acquisition and telemetry run in dedicated FreeRTOS tasks.
  vTaskDelay(pdMS_TO_TICKS(1000));
}
