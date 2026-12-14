#include <Arduino.h>
#include <esp_timer.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include <freertos/task.h>
#include "config.h"
#include "data_packet.h"

static TaskHandle_t s_ecgTaskHandle = nullptr;
static QueueHandle_t s_bleEcgQueue = nullptr;
static esp_timer_handle_t s_ecgTimer = nullptr;

static volatile uint32_t s_droppedSamples = 0;
static volatile bool s_leadOffActive = false;

static EcgBlePacket s_workingBatch;
static uint8_t s_batchIndex = 0;
static uint32_t s_bleSeq = 0;

static EcgUploadChunk s_chunkBuffer;
static uint16_t s_chunkSampleIndex = 0;
static uint32_t s_chunkSeq = 0;

static void ecgTimerCallback(void* /*arg*/) {
  if (s_ecgTaskHandle != nullptr) {
    xTaskNotifyGive(s_ecgTaskHandle);
  }
}

static void taskEcgAcquisition(void* /*pvParameters*/) {
  memset(&s_workingBatch, 0, sizeof(s_workingBatch));
  memset(&s_chunkBuffer, 0, sizeof(s_chunkBuffer));

  for (;;) {
    uint32_t missed = ulTaskNotifyTake(pdTRUE, portMAX_DELAY);
    if (missed > 1) {
      s_droppedSamples += (missed - 1);
    }

    bool loPlus = digitalRead(PIN_LO_PLUS) == HIGH;
    bool loMinus = digitalRead(PIN_LO_MINUS) == HIGH;
    bool leadOff = loPlus || loMinus;
    s_leadOffActive = leadOff;

    int16_t sampleAdc = leadOff ? -1 : static_cast<int16_t>(analogRead(PIN_ECG_ADC));
    uint64_t nowMs = currentUtcTimeMs();

    if (s_batchIndex == 0) {
      s_workingBatch.version = PROTOCOL_VERSION;
      s_workingBatch.sampleRateHz = ECG_SAMPLE_RATE_HZ;
      s_workingBatch.sequenceNumber = s_bleSeq++;
      s_workingBatch.timestampMs = nowMs;
      s_workingBatch.sampleCount = ECG_BLE_BATCH_SIZE;
      s_workingBatch.batteryPct = readBatteryPercentage();
      s_workingBatch.flags = 0;
    }

    if (loPlus) s_workingBatch.flags |= FLAG_LEAD_OFF_PLUS;
    if (loMinus) s_workingBatch.flags |= FLAG_LEAD_OFF_MINUS;
    MotionStateCode motion = getCurrentMotionState();
    if (motion >= MOTION_ACTIVE) s_workingBatch.flags |= FLAG_MOTION_ARTIFACT;
    if (motion == MOTION_FALL_SUSPECTED) s_workingBatch.flags |= FLAG_FALL_SUSPECTED;
    if (!isBleClientConnected()) s_workingBatch.flags |= FLAG_WIFI_FALLBACK;

    s_workingBatch.samplesRawAdc[s_batchIndex++] = sampleAdc;

    // Accumulate 5-second chunk for Wi-Fi fallback when phone BLE is unavailable
    if (s_chunkSampleIndex == 0) {
      s_chunkBuffer.sequenceNumber = s_chunkSeq++;
      s_chunkBuffer.startTimestampMs = nowMs;
      s_chunkBuffer.sampleRateHz = ECG_SAMPLE_RATE_HZ;
      s_chunkBuffer.leadOffEvents = 0;
      s_chunkBuffer.leadOffActive = false;
      s_chunkBuffer.fallSuspected = false;
    }
    if (leadOff) {
      s_chunkBuffer.leadOffEvents++;
      s_chunkBuffer.leadOffActive = true;
    }
    s_chunkBuffer.samplesRawAdc[s_chunkSampleIndex++] = sampleAdc;

    if (s_batchIndex >= ECG_BLE_BATCH_SIZE) {
      s_batchIndex = 0;
      if (isBleClientConnected()) {
        if (xQueueSend(s_bleEcgQueue, &s_workingBatch, 0) != pdTRUE) {
          EcgBlePacket discard;
          xQueueReceive(s_bleEcgQueue, &discard, 0);
          xQueueSend(s_bleEcgQueue, &s_workingBatch, 0);
          s_droppedSamples += ECG_BLE_BATCH_SIZE;
        }
      }
    }

    if (s_chunkSampleIndex >= ECG_CHUNK_SAMPLES) {
      s_chunkBuffer.sampleCount = ECG_CHUNK_SAMPLES;
      s_chunkBuffer.batteryPct = readBatteryPercentage();
      s_chunkBuffer.dominantMotionState = getCurrentMotionState();
      s_chunkBuffer.peakSvmMg = getPeakSvmAndReset();
      s_chunkBuffer.fallSuspected = consumeFallSuspectedFlag();
      s_chunkSampleIndex = 0;

      if (!isBleClientConnected()) {
        enqueueFallbackChunk(s_chunkBuffer);
      }
    }
  }
}

void initEcgAcquisition() {
  pinMode(PIN_LO_PLUS, INPUT);
  pinMode(PIN_LO_MINUS, INPUT);
  pinMode(PIN_AD8232_SDN, OUTPUT);
  digitalWrite(PIN_AD8232_SDN, HIGH);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  s_bleEcgQueue = xQueueCreate(16, sizeof(EcgBlePacket));
}

void startEcgAcquisitionTask() {
  xTaskCreate(taskEcgAcquisition, "TaskEcgAcq", 4096, nullptr, 5, &s_ecgTaskHandle);

  const esp_timer_create_args_t timerArgs = {
      .callback = &ecgTimerCallback,
      .arg = nullptr,
      .dispatch_method = ESP_TIMER_TASK,
      .name = "ecg_250hz",
      .skip_unhandled_events = false,
  };
  ESP_ERROR_CHECK(esp_timer_create(&timerArgs, &s_ecgTimer));
  ESP_ERROR_CHECK(esp_timer_start_periodic(s_ecgTimer, ECG_SAMPLE_PERIOD_US));
}

bool dequeueEcgBlePacket(EcgBlePacket* outPacket) {
  if (!s_bleEcgQueue || !outPacket) return false;
  return xQueueReceive(s_bleEcgQueue, outPacket, pdMS_TO_TICKS(20)) == pdTRUE;
}

uint32_t getDroppedEcgSamples() { return s_droppedSamples; }
bool isLeadOffActive() { return s_leadOffActive; }
