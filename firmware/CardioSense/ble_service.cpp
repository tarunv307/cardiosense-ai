#include <Arduino.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include "config.h"
#include "data_packet.h"

static BLEServer* s_server = nullptr;
static BLECharacteristic* s_ecgChar = nullptr;
static BLECharacteristic* s_motionChar = nullptr;
static BLECharacteristic* s_controlChar = nullptr;
static BLECharacteristic* s_statusChar = nullptr;

static volatile bool s_bleConnected = false;
static volatile bool s_streamEnabled = true;

class ServerCallbacks : public BLEServerCallbacks {
  void onConnect(BLEServer* /*pServer*/) override {
    s_bleConnected = true;
    digitalWrite(PIN_STATUS_LED, HIGH);
  }
  void onDisconnect(BLEServer* pServer) override {
    s_bleConnected = false;
    digitalWrite(PIN_STATUS_LED, LOW);
    pServer->startAdvertising();
  }
};

class ControlCallbacks : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* pCharacteristic) override {
    String cmd = String(pCharacteristic->getValue().c_str());
    cmd.trim();
    if (cmd.startsWith("TIME_SYNC:")) {
      uint64_t epochMs = strtoull(cmd.substring(10).c_str(), nullptr, 10);
      if (epochMs > 1700000000000ULL) {
        syncEpochTimeMs(epochMs);
      }
    } else if (cmd == "START_STREAM") {
      s_streamEnabled = true;
    } else if (cmd == "STOP_STREAM") {
      s_streamEnabled = false;
    } else if (cmd.startsWith("SET_WIFI:")) {
      int comma = cmd.indexOf(',', 9);
      if (comma > 9) {
        String ssid = cmd.substring(9, comma);
        String pass = cmd.substring(comma + 1);
        setWifiCredentials(ssid.c_str(), pass.c_str());
      }
    }
  }
};

static void taskBleCommunication(void* /*pvParameters*/) {
  uint32_t lastMotionPushMs = 0;
  uint32_t lastStatusPushMs = 0;
  EcgBlePacket ecgPkt;
  MotionBlePacket motionPkt;

  for (;;) {
    if (s_bleConnected && s_streamEnabled) {
      while (dequeueEcgBlePacket(&ecgPkt)) {
        s_ecgChar->setValue(reinterpret_cast<uint8_t*>(&ecgPkt), sizeof(ecgPkt));
        s_ecgChar->notify();
      }

      uint32_t now = millis();
      if (now - lastMotionPushMs >= 200) {
        lastMotionPushMs = now;
        if (getLatestMotionPacket(&motionPkt)) {
          s_motionChar->setValue(reinterpret_cast<uint8_t*>(&motionPkt), sizeof(motionPkt));
          s_motionChar->notify();
        }
      }

      if (now - lastStatusPushMs >= 5000) {
        lastStatusPushMs = now;
        uint8_t batt = readBatteryPercentage();
        char statusJson[192];
        snprintf(
            statusJson,
            sizeof(statusJson),
            "{\"fw\":\"%s\",\"hw\":\"%s\",\"batt\":%s,\"leadOff\":%s,\"dropped\":%lu}",
            FIRMWARE_VERSION,
            HARDWARE_REVISION,
            batt == BATTERY_UNAVAILABLE ? "null" : String(batt).c_str(),
            isLeadOffActive() ? "true" : "false",
            static_cast<unsigned long>(getDroppedEcgSamples()));
        s_statusChar->setValue(statusJson);
        s_statusChar->notify();
      }
    }
    vTaskDelay(pdMS_TO_TICKS(15));
  }
}

void initBleService() {
  uint64_t chipId = ESP.getEfuseMac();
  char devName[32];
  snprintf(devName, sizeof(devName), "%s%04X", BLE_DEVICE_PREFIX, static_cast<uint16_t>(chipId & 0xFFFF));

  BLEDevice::init(devName);
  BLEDevice::setMTU(BLE_PREFERRED_MTU);

  s_server = BLEDevice::createServer();
  s_server->setCallbacks(new ServerCallbacks());

  BLEService* service = s_server->createService(BLE_SERVICE_UUID);

  s_ecgChar = service->createCharacteristic(BLE_CHAR_ECG_BATCH_UUID, BLECharacteristic::PROPERTY_NOTIFY);
  s_ecgChar->addDescriptor(new BLE2902());

  s_motionChar = service->createCharacteristic(BLE_CHAR_MOTION_UUID, BLECharacteristic::PROPERTY_NOTIFY);
  s_motionChar->addDescriptor(new BLE2902());

  s_controlChar = service->createCharacteristic(
      BLE_CHAR_CONTROL_UUID, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_READ);
  s_controlChar->setCallbacks(new ControlCallbacks());

  s_statusChar = service->createCharacteristic(
      BLE_CHAR_STATUS_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  s_statusChar->addDescriptor(new BLE2902());

  service->start();
  BLEAdvertising* adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(BLE_SERVICE_UUID);
  adv->setScanResponse(true);
  BLEDevice::startAdvertising();
}

void startBleCommunicationTask() {
  xTaskCreate(taskBleCommunication, "TaskBleComm", 4096, nullptr, 3, nullptr);
}

bool isBleClientConnected() { return s_bleConnected; }
