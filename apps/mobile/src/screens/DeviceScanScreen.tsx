import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { State } from 'react-native-ble-plx';
import { cardioBleService, type BleScanItem } from '../ble/bleService';
import { COLORS } from '../theme/colors';

export function DeviceScanScreen({
  navigation,
}: {
  navigation: { navigate: (name: string, params?: Record<string, unknown>) => void };
}) {
  const [devices, setDevices] = useState<BleScanItem[]>([]);
  const [scanning, setScanning] = useState(false);
  const [status, setStatus] = useState<string>('Tap Scan to search for nearby CardioSense-* ESP32-C3 modules.');

  const startBleScan = async () => {
    const perm = await cardioBleService.requestAndroidBlePermissions();
    if (!perm.granted) {
      setStatus(perm.reason || 'Bluetooth permission denied.');
      return;
    }

    const bleState = await cardioBleService.getBluetoothState();
    if (bleState !== State.PoweredOn) {
      setStatus(`Bluetooth is ${bleState}. Please enable Bluetooth and try again.`);
      return;
    }

    setDevices([]);
    setScanning(true);
    setStatus('Scanning for CardioSense-* BLE peripherals...');
    cardioBleService.startScan(
      (item) => {
        setDevices((prev) => (prev.some((d) => d.id === item.id) ? prev : [...prev, item]));
      },
      (err) => {
        setScanning(false);
        setStatus(`Scan error: ${err}`);
      }
    );

    setTimeout(() => {
      cardioBleService.stopScan();
      setScanning(false);
    }, 10000);
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Scan for Chest Monitor</Text>
      <Text style={styles.status}>{status}</Text>

      <Pressable style={styles.primaryBtn} onPress={startBleScan}>
        <Text style={styles.primaryText}>{scanning ? 'Scanning...' : 'Scan BLE Devices'}</Text>
      </Pressable>

      <FlatList
        data={devices}
        keyExtractor={(d) => d.id}
        ListEmptyComponent={<Text style={styles.empty}>No real CardioSense BLE device discovered yet.</Text>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => navigation.navigate('BlePairing', { device: item })}
          >
            <View>
              <Text style={styles.devName}>{item.name}</Text>
              <Text style={styles.devId}>ID: {item.id} · RSSI: {item.rssi ?? 'N/A'} dBm</Text>
            </View>
            <Text style={styles.pairAction}>Pair →</Text>
          </Pressable>
        )}
      />

      <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('MainTabs')}>
        <Text style={styles.secondaryText}>Open App Dashboard</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 20, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  status: { fontSize: 13, color: COLORS.muted },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700' },
  row: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  devName: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  devId: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  pairAction: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  empty: { fontSize: 13, color: COLORS.muted, marginTop: 16, textAlign: 'center' },
  secondaryBtn: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: COLORS.ink, fontWeight: '600' },
});
