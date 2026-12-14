import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function HealthInsightsScreen() {
  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>Health Insights</Text>
      <View style={styles.card}>
        <Text style={styles.heading}>Rule-Based ECG Observations</Text>
        <Text style={styles.body}>
          Insights summarize historical BPM, signal quality, and MPU6050 movement states synced to FastAPI & Firestore.
          Uncertain segments are explicitly flagged and never reported as medical diagnoses.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 20, backgroundColor: COLORS.bg, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 8 },
  heading: { fontSize: 16, fontWeight: '700', color: COLORS.ink },
  body: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
});
