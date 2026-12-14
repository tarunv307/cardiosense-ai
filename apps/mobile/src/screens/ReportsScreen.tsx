import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

interface ReportItem {
  report_id: string;
  label: string;
  started_at_utc: string;
  bpm: number | null;
  signal_quality: string;
  signal_quality_score: number;
}

export function ReportsScreen() {
  const { idToken } = useMobile();
  const [reports, setReports] = useState<ReportItem[]>([]);

  useEffect(() => {
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (!apiBase || !idToken) return;
    fetch(`${apiBase}/reports`, { headers: { Authorization: `Bearer ${idToken}` } })
      .then((r) => r.json())
      .then((d) => setReports(d.reports || []))
      .catch(() => setReports([]));
  }, [idToken]);

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>ECG Reports</Text>
      {reports.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.body}>
            No synced ECG sessions available yet. Connect your ESP32-C3 module and sign in to view 5-second chunked
            reports.
          </Text>
        </View>
      ) : (
        reports.map((r) => (
          <View key={r.report_id} style={styles.card}>
            <Text style={styles.heading}>{r.label}</Text>
            <Text style={styles.body}>
              {new Date(r.started_at_utc).toLocaleString()} · BPM: {r.bpm ?? 'Unavailable'} · SQI: {r.signal_quality} (
              {r.signal_quality_score}%)
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 16, backgroundColor: COLORS.bg, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 4 },
  heading: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  body: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
});
