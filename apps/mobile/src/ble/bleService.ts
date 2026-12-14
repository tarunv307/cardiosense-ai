import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, State, type Device, type Subscription } from 'react-native-ble-plx';
import { Buffer } from 'buffer';
import {
  BLE_CHAR_CONTROL_UUID,
  BLE_CHAR_ECG_BATCH_UUID,
  BLE_CHAR_MOTION_UUID,
  BLE_DEVICE_PREFIX,
  BLE_SERVICE_UUID,
  decodeEcgBatchBase64,
  decodeMotionBase64,
  type ParsedEcgBatch,
  type ParsedMotionPacket,
} from './protocol';

export interface BleScanItem {
  id: string;
  name: string;
  rssi: number | null;
}

class CardioBleService {
  private manager: BleManager | null = null;
  private connectedDevice: Device | null = null;
  private subs: Subscription[] = [];

  private getManager(): BleManager {
    if (!this.manager) {
      this.manager = new BleManager();
    }
    return this.manager;
  }

  async requestAndroidBlePermissions(): Promise<{ granted: boolean; reason?: string }> {
    if (Platform.OS !== 'android') return { granted: true };

    const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : parseInt(String(Platform.Version), 10);
    if (apiLevel >= 31) {
      const res = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      const ok =
        res[PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN] === PermissionsAndroid.RESULTS.GRANTED &&
        res[PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
      return ok
        ? { granted: true }
        : { granted: false, reason: 'Bluetooth Scan & Connect permissions are required to find your ESP32-C3 monitor.' };
    }

    const loc = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
    return loc === PermissionsAndroid.RESULTS.GRANTED
      ? { granted: true }
      : { granted: false, reason: 'Location permission is required by Android for BLE device scanning.' };
  }

  async getBluetoothState(): Promise<State> {
    return this.getManager().state();
  }

  startScan(onFound: (item: BleScanItem) => void, onError: (msg: string) => void): void {
    const mgr = this.getManager();
    mgr.startDeviceScan(null, { allowDuplicates: false }, (err, device) => {
      if (err) {
        onError(err.message);
        return;
      }
      if (device?.name && device.name.startsWith(BLE_DEVICE_PREFIX)) {
        onFound({ id: device.id, name: device.name, rssi: device.rssi });
      }
    });
  }

  stopScan(): void {
    this.getManager().stopDeviceScan();
  }

  async connectAndSubscribe(
    deviceId: string,
    handlers: {
      onEcg: (batch: ParsedEcgBatch) => void;
      onMotion: (pkt: ParsedMotionPacket) => void;
      onDisconnect: () => void;
    }
  ): Promise<Device> {
    this.stopScan();
    const mgr = this.getManager();
    const device = await mgr.connectToDevice(deviceId, { timeout: 10000 });
    await device.requestMTU(247).catch(() => null);
    await device.discoverAllServicesAndCharacteristics();

    this.connectedDevice = device;
    this.subs.forEach((s) => s.remove());
    this.subs = [];

    this.subs.push(
      device.onDisconnected(() => {
        this.connectedDevice = null;
        handlers.onDisconnect();
      })
    );

    // Sync UTC epoch time to ESP32-C3
    const timeSyncB64 = Buffer.from(`TIME_SYNC:${Date.now()}`, 'utf8').toString('base64');
    await device
      .writeCharacteristicWithResponseForService(BLE_SERVICE_UUID, BLE_CHAR_CONTROL_UUID, timeSyncB64)
      .catch(() => null);

    this.subs.push(
      device.monitorCharacteristicForService(BLE_SERVICE_UUID, BLE_CHAR_ECG_BATCH_UUID, (err, char) => {
        if (err || !char?.value) return;
        const parsed = decodeEcgBatchBase64(char.value);
        if (parsed) handlers.onEcg(parsed);
      })
    );

    this.subs.push(
      device.monitorCharacteristicForService(BLE_SERVICE_UUID, BLE_CHAR_MOTION_UUID, (err, char) => {
        if (err || !char?.value) return;
        const parsed = decodeMotionBase64(char.value);
        if (parsed) handlers.onMotion(parsed);
      })
    );

    return device;
  }

  async disconnect(): Promise<void> {
    this.subs.forEach((s) => s.remove());
    this.subs = [];
    if (this.connectedDevice) {
      await this.connectedDevice.cancelConnection().catch(() => null);
      this.connectedDevice = null;
    }
  }
}

export const cardioBleService = new CardioBleService();
