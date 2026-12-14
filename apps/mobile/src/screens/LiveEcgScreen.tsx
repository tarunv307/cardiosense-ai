import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { EcgGraphPaper } from '../components/EcgGraphPaper';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function LiveEcgScreen() {
  const { connectedDevice, bpm, leadOff, ecgSamples, source } = useMobile();
  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>Live Chest ECG</Text>
      <Text style={styles.sub}>Source: {source} · 250 Hz AD8232 Single-Lead</Text>
      <View style={styles.bpmBox}>
        <Text style={styles.bpmNum}>{bpm !== null ? `${bpm} BPM` : '—'}</Text>
        <Text style={styles.bpmNote}>{leadOff ? 'Lead-off active' : 'Monitoring aid only'}</Text>
      </View>
      <EcgGraphPaper samples={ecgSamples} leadOff={leadOff} offline={!connectedDevice} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 16, backgroundColor: COLORS.bg, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 12, color: COLORS.muted },
  bpmBox: { backgroundColor: COLORS.surface, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 16 },
  bpmNum: { fontSize: 28, fontWeight: '700', color: COLORS.ink },
  bpmNote: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
});
