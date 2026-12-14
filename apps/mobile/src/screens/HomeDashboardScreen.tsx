import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EcgGraphPaper } from '../components/EcgGraphPaper';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function HomeDashboardScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const { connectedDevice, source, bpm, leadOff, motionState, batteryPct, ecgSamples, lastTimestampUtc } = useMobile();

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>CardioSense AI</Text>
          <Text style={styles.sub}>Source: {source}</Text>
        </View>
        <Pressable style={styles.sosBtn} onPress={() => navigation.navigate('FallAlert')}>
          <Text style={styles.sosText}>SOS</Text>
        </Pressable>
      </View>

      <View style={styles.grid}>
        <View style={styles.kpi}>
          <Text style={styles.kpiLabel}>Heart Rate</Text>
          <Text style={styles.kpiVal}>{bpm !== null ? `${bpm} BPM` : '—'}</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiLabel}>Movement</Text>
          <Text style={styles.kpiVal}>{motionState}</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiLabel}>Battery</Text>
          <Text style={styles.kpiVal}>{batteryPct !== null ? `${batteryPct}%` : 'Unavailable'}</Text>
        </View>
        <View style={styles.kpi}>
          <Text style={styles.kpiLabel}>Device</Text>
          <Text style={styles.kpiVal}>{connectedDevice ? 'Connected' : 'Offline'}</Text>
        </View>
      </View>

      <EcgGraphPaper samples={ecgSamples} leadOff={leadOff} offline={!connectedDevice} />

      <Text style={styles.meta}>Last timestamp: {lastTimestampUtc || 'Unavailable'}</Text>

      <View style={styles.menuGrid}>
        {[
          ['Scan BLE Device', 'DeviceScan'],
          ['Health Insights', 'HealthInsights'],
          ['Caretakers', 'CaretakerManagement'],
          ['Settings', 'Settings'],
        ].map(([label, route]) => (
          <Pressable key={route} style={styles.menuBtn} onPress={() => navigation.navigate(route)}>
            <Text style={styles.menuText}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: 16, backgroundColor: COLORS.bg, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted },
  sosBtn: { minHeight: 44, minWidth: 68, borderRadius: 12, backgroundColor: COLORS.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  sosText: { color: '#FFFFFF', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpi: { width: '48%', backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 12 },
  kpiLabel: { fontSize: 11, color: COLORS.muted },
  kpiVal: { fontSize: 17, fontWeight: '700', color: COLORS.ink, marginTop: 4 },
  meta: { fontSize: 11, color: COLORS.muted },
  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  menuBtn: { width: '48%', minHeight: 46, backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  menuText: { fontSize: 13, fontWeight: '600', color: COLORS.ink },
});
