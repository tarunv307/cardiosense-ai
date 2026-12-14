#ifndef CARDIOSENSE_CONFIG_H
#define CARDIOSENSE_CONFIG_H

#include <stdint.h>

// Firmware & Hardware Identity
#define FIRMWARE_VERSION "1.0.0"
#define HARDWARE_REVISION "ESP32-C3+AD8232+MPU6050"
#define BLE_DEVICE_PREFIX "CardioSense-"

// ---------------------------------------------------------------------------
// ESP32-C3 Pin Assignments (Validate against your exact DevKit schematic!)
// IMPORTANT: On ESP32-C3, ADC1 is GPIO0..GPIO4. GPIO5 is ADC2, which conflicts
// with Wi-Fi. AD8232 OUTPUT MUST stay on ADC1 (GPIO0).
// ---------------------------------------------------------------------------
#define PIN_ECG_ADC 0        // ADC1_CH0 -> AD8232 OUTPUT
#define PIN_LO_PLUS 1        // Digital Input -> AD8232 LO+
#define PIN_LO_MINUS 2       // Digital Input -> AD8232 LO- (strapping pin: keep high/floating at boot)
#define PIN_AD8232_SDN 3     // Digital Output -> AD8232 SDN (HIGH = active)
#define PIN_BATTERY_ADC 4    // ADC1_CH4 -> Optional LiPo voltage divider (2:1)
#define PIN_I2C_SDA 8        // I2C SDA -> MPU6050 SDA (verify external pull-up on DevKit)
#define PIN_I2C_SCL 9        // I2C SCL -> MPU6050 SCL (GPIO9 is boot strapping pin; keep pulled HIGH)
#define PIN_STATUS_LED 10    // Status LED

// Set to 1 ONLY if physical resistor divider is wired from VBAT to PIN_BATTERY_ADC.
// When 0, firmware reports 255 (UNAVAILABLE) and never fabricates battery readings.
#define ENABLE_BATTERY_ADC 0
#define BATTERY_DIVIDER_RATIO 2.0f

// Sampling Rates
#define ECG_SAMPLE_RATE_HZ 250
#define ECG_SAMPLE_PERIOD_US 4000
#define ECG_BLE_BATCH_SIZE 25         // 100 ms per BLE notification
#define ECG_CHUNK_SECONDS 5
#define ECG_CHUNK_SAMPLES (ECG_SAMPLE_RATE_HZ * ECG_CHUNK_SECONDS) // 1250 samples

#define MOTION_SAMPLE_RATE_HZ 50
#define MOTION_SAMPLE_PERIOD_MS 20
#define MPU6050_I2C_ADDR 0x68

// BLE GATT UUIDs (Must stay synchronized with shared/protocols/ble-gatt.json)
#define BLE_SERVICE_UUID        "6e400001-b5a3-f393-e0a9-e50e24dcca9e"
#define BLE_CHAR_ECG_BATCH_UUID "6e400002-b5a3-f393-e0a9-e50e24dcca9e"
#define BLE_CHAR_MOTION_UUID    "6e400003-b5a3-f393-e0a9-e50e24dcca9e"
#define BLE_CHAR_CONTROL_UUID   "6e400004-b5a3-f393-e0a9-e50e24dcca9e"
#define BLE_CHAR_STATUS_UUID    "6e400005-b5a3-f393-e0a9-e50e24dcca9e"
#define BLE_PREFERRED_MTU       247

// Wi-Fi Fallback Upload Configuration (optional credentials set at build or via BLE control)
#define WIFI_FALLBACK_MAX_CHUNKS 12   // 60 seconds of offline ECG ring buffer
#define DEFAULT_BACKEND_URL "https://api.cardiosense.example.com"

#endif // CARDIOSENSE_CONFIG_H
