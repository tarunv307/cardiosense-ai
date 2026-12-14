#include <Arduino.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include <freertos/task.h>
#include "config.h"
#include "data_packet.h"

extern bool ensureWifiConnected();

static QueueHandle_t s_fallbackQueue = nullptr;
static char s_backendUrl[160] = DEFAULT_BACKEND_URL;
static char s_deviceId[64] = "cs-c3-unassigned";
static char s_deviceKey[128] = "";

void setDeviceAuthConfig(const char* backendUrl, const char* deviceId, const char* deviceKey) {
  if (backendUrl) strlcpy(s_backendUrl, backendUrl, sizeof(s_backendUrl));
  if (deviceId) strlcpy(s_deviceId, deviceId, sizeof(s_deviceId));
  if (deviceKey) strlcpy(s_deviceKey, deviceKey, sizeof(s_deviceKey));
}

void enqueueFallbackChunk(const EcgUploadChunk& chunk) {
  if (!s_fallbackQueue) return;
  if (xQueueSend(s_fallbackQueue, &chunk, 0) != pdTRUE) {
    // Drop oldest buffered chunk if offline ring is full
    EcgUploadChunk discard;
    xQueueReceive(s_fallbackQueue, &discard, 0);
    xQueueSend(s_fallbackQueue, &chunk, 0);
  }
}

static bool postChunkToBackend(const EcgUploadChunk& chunk) {
  if (strlen(s_deviceKey) == 0 || !ensureWifiConnected()) return false;

  // Build JSON payload for POST /devices/{device_id}/data
  String json;
  json.reserve(chunk.sampleCount * 6 + 320);
  json += "{\"device_id\":\"";
  json += s_deviceId;
  json += "\",\"sequence_number\":";
  json += String(chunk.sequenceNumber);
  json += ",\"start_timestamp_utc\":\"1970-01-01T00:00:00Z\",\"sample_rate_hz\":";
  json += String(chunk.sampleRateHz);
  json += ",\"lead_off_events\":";
  json += String(chunk.leadOffEvents);
  json += ",\"lead_off_active\":";
  json += (chunk.leadOffActive ? "true" : "false");
  json += ",\"source\":\"WIFI_FALLBACK\",\"samples_raw_adc\":[";
  for (uint16_t i = 0; i < chunk.sampleCount; i++) {
    if (i > 0) json += ',';
    json += String(chunk.samplesRawAdc[i]);
  }
  json += "]}";

  HTTPClient http;
  String url = String(s_backendUrl) + "/devices/" + String(s_deviceId) + "/data";
  http.begin(url);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", s_deviceKey);
  int code = http.POST(json);
  http.end();
  return code >= 200 && code < 300;
}

static void taskWifiFirebaseUpload(void* /*pvParameters*/) {
  EcgUploadChunk pending;
  uint32_t backoffMs = 2000;

  for (;;) {
    if (!isBleClientConnected() && xQueuePeek(s_fallbackQueue, &pending, pdMS_TO_TICKS(500)) == pdTRUE) {
      if (postChunkToBackend(pending)) {
        xQueueReceive(s_fallbackQueue, &pending, 0);
        backoffMs = 2000;
      } else {
        vTaskDelay(pdMS_TO_TICKS(backoffMs));
        backoffMs = min<uint32_t>(backoffMs * 2, 60000);
      }
    } else {
      vTaskDelay(pdMS_TO_TICKS(1000));
    }
  }
}

void initWifiAndUpload() {
  s_fallbackQueue = xQueueCreate(WIFI_FALLBACK_MAX_CHUNKS, sizeof(EcgUploadChunk));
}

void startWifiFirebaseUploadTask() {
  xTaskCreate(taskWifiFirebaseUpload, "TaskWifiUpload", 8192, nullptr, 2, nullptr);
}
