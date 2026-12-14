#ifndef CARDIOSENSE_DATA_PACKET_H
#define CARDIOSENSE_DATA_PACKET_H

#include <stdint.h>
#include "config.h"

#define PROTOCOL_VERSION 0x01
#define BATTERY_UNAVAILABLE 255

// EcgBlePacket flags bitmask
#define FLAG_LEAD_OFF_PLUS      (1 << 0)
#define FLAG_LEAD_OFF_MINUS     (1 << 1)
#define FLAG_MOTION_ARTIFACT    (1 << 2)
#define FLAG_FALL_SUSPECTED     (1 << 3)
#define FLAG_WIFI_FALLBACK      (1 << 4)

enum MotionStateCode : uint8_t {
  MOTION_RESTING = 0,
  MOTION_LIGHT_ACTIVITY = 1,
  MOTION_ACTIVE = 2,
  MOTION_IMPACT_DETECTED = 3,
  MOTION_FALL_SUSPECTED = 4,
};

#pragma pack(push, 1)
struct EcgBlePacket {
  uint8_t version;
  uint8_t flags;
  uint16_t sampleRateHz;
  uint32_t sequenceNumber;
  uint64_t timestampMs;
  uint8_t sampleCount;
  uint8_t batteryPct;
  int16_t samplesRawAdc[ECG_BLE_BATCH_SIZE];
};

struct MotionBlePacket {
  uint8_t version;
  uint8_t motionState;
  uint16_t sequenceNumber;
  uint64_t timestampMs;
  int16_t axMg;
  int16_t ayMg;
  int16_t azMg;
  int16_t gxDps10;
  int16_t gyDps10;
  int16_t gzDps10;
  uint16_t svmMg;
  uint8_t fallConfidencePct;
  uint8_t reserved;
};
#pragma pack(pop)

static_assert(sizeof(EcgBlePacket) == 68, "EcgBlePacket must be 68 bytes");
static_assert(sizeof(MotionBlePacket) == 28, "MotionBlePacket must be 28 bytes");

struct EcgUploadChunk {
  uint32_t sequenceNumber;
  uint64_t startTimestampMs;
  uint16_t sampleRateHz;
  uint16_t sampleCount;
  uint16_t leadOffEvents;
  bool leadOffActive;
  uint8_t batteryPct;
  MotionStateCode dominantMotionState;
  uint16_t peakSvmMg;
  bool fallSuspected;
  int16_t samplesRawAdc[ECG_CHUNK_SAMPLES];
};

// Shared time synchronization & diagnostics
void syncEpochTimeMs(uint64_t epochMs);
uint64_t currentUtcTimeMs();

// Module interfaces
void initEcgAcquisition();
void startEcgAcquisitionTask();
bool dequeueEcgBlePacket(EcgBlePacket* outPacket);
uint32_t getDroppedEcgSamples();
bool isLeadOffActive();

void initMotionAcquisition();
void startMotionAcquisitionTask();
bool getLatestMotionPacket(MotionBlePacket* outPacket);
MotionStateCode getCurrentMotionState();
uint16_t getPeakSvmAndReset();
bool consumeFallSuspectedFlag();

void initBleService();
void startBleCommunicationTask();
bool isBleClientConnected();

void initWifiAndUpload();
void startWifiFirebaseUploadTask();
void enqueueFallbackChunk(const EcgUploadChunk& chunk);
void setWifiCredentials(const char* ssid, const char* password);
void setDeviceAuthConfig(const char* backendUrl, const char* deviceId, const char* deviceKey);

uint8_t readBatteryPercentage();

#endif // CARDIOSENSE_DATA_PACKET_H
