#include <Arduino.h>
#include <WiFi.h>
#include "config.h"
#include "data_packet.h"

static char s_wifiSsid[64] = "";
static char s_wifiPass[64] = "";

void setWifiCredentials(const char* ssid, const char* password) {
  if (!ssid || !password) return;
  strlcpy(s_wifiSsid, ssid, sizeof(s_wifiSsid));
  strlcpy(s_wifiPass, password, sizeof(s_wifiPass));
}

bool ensureWifiConnected() {
  if (WiFi.status() == WL_CONNECTED) return true;
  if (strlen(s_wifiSsid) == 0) return false;

  WiFi.mode(WIFI_STA);
  WiFi.begin(s_wifiSsid, s_wifiPass);
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - start) < 8000) {
    delay(250);
  }
  return WiFi.status() == WL_CONNECTED;
}
