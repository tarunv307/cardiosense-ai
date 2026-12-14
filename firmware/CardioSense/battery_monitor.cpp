#include <Arduino.h>
#include "config.h"
#include "data_packet.h"

uint8_t readBatteryPercentage() {
#if ENABLE_BATTERY_ADC
  uint32_t rawMv = analogReadMilliVolts(PIN_BATTERY_ADC);
  float vbat = (rawMv / 1000.0f) * BATTERY_DIVIDER_RATIO;
  if (vbat <= 3.30f) return 0;
  if (vbat >= 4.20f) return 100;
  return static_cast<uint8_t>(((vbat - 3.30f) / (4.20f - 3.30f)) * 100.0f);
#else
  // Hardware divider not connected -> return 255 (UNAVAILABLE), never fabricate battery %
  return BATTERY_UNAVAILABLE;
#endif
}
