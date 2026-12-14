import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BleScanItem } from '../ble/bleService';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function BlePairingScreen({
  route,
  navigation,
}: {
  route: { params?: { device?: BleScanItem } };
  navigation: { navigate: (name: string) => void };
}) {
  const { connectToPeripheral } = useMobile();
  const device = route.params?.device;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pairNow = async () => {
    if (!device) return;
    setBusy(true);
    setError(null);
    try {
      await connectToPeripheral(device);
      navigation.navigate('DeviceStatus');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'GATT connection failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Pair BLE Device</Text>
      <View style={styles.card}>
        <Text style={styles.name}>{device?.name || 'No Device Selected'}</Text>
        <Text style={styles.sub}>Service UUID: 6e400001-b5a3-f393-e0a9-e50e24dcca9e</Text>
        <Text style={styles.sub}>MTU Request: 247 bytes · 250 Hz ECG + 50 Hz MPU6050</Text>
      </View>
      {error && <Text style={styles.err}>{error}</Text>}
      <Pressable style={styles.primaryBtn} disabled={busy || !device} onPress={pairNow}>
        <Text style={styles.primaryText}>{busy ? 'Connecting & Discovering GATT...' : 'Connect & Sync Time'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: 'center', gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 6 },
  name: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted },
  err: { fontSize: 12, color: COLORS.red },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700' },
});
