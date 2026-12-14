import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function DeviceStatusScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const { connectedDevice, source, batteryPct, leadOff, motionState, disconnectPeripheral } = useMobile();

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Connected Device Status</Text>
      <View style={styles.card}>
        <Text style={styles.row}>Device: {connectedDevice?.name || 'DEVICE NOT CONNECTED'}</Text>
        <Text style={styles.row}>Source: {source}</Text>
        <Text style={styles.row}>Lead-Off: {leadOff ? 'YES (Check RA/LA/RL)' : 'OK'}</Text>
        <Text style={styles.row}>Motion: {motionState}</Text>
        <Text style={styles.row}>Battery: {batteryPct !== null ? `${batteryPct}%` : 'Unavailable'}</Text>
      </View>

      <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate('MainTabs')}>
        <Text style={styles.primaryText}>Go to Home Dashboard</Text>
      </Pressable>

      {connectedDevice && (
        <Pressable style={styles.dangerBtn} onPress={disconnectPeripheral}>
          <Text style={styles.dangerText}>Disconnect BLE</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 24, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 8 },
  row: { fontSize: 14, color: COLORS.ink },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700' },
  dangerBtn: { minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: COLORS.red, alignItems: 'center', justifyContent: 'center' },
  dangerText: { color: COLORS.red, fontWeight: '700' },
});
