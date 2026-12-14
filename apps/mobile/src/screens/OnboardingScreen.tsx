import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function OnboardingScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.kicker}>Chest-Worn Single-Lead ECG</Text>
      <Text style={styles.title}>Your heart activity, understood.</Text>
      <Text style={styles.body}>
        CardioSense AI connects over Bluetooth Low Energy to your ESP32-C3 + AD8232 + MPU6050 chest module. It
        streams real ECG waveforms, calculates heart rate, and assists caretakers during suspected falls.
      </Text>

      <View style={styles.warnBox}>
        <Text style={styles.warnText}>
          Monitoring Aid Only: CardioSense AI is not a medical diagnostic device and does not diagnose heart disease or
          detect a heart attack.
        </Text>
      </View>

      <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate('ElectrodePlacement')}>
        <Text style={styles.primaryText}>Continue to Electrode Guide</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: 'center', gap: 16 },
  kicker: { fontSize: 12, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase' },
  title: { fontSize: 28, fontWeight: '700', color: COLORS.ink },
  body: { fontSize: 15, lineHeight: 22, color: COLORS.muted },
  warnBox: { backgroundColor: COLORS.warn, borderRadius: 12, padding: 14 },
  warnText: { fontSize: 13, color: COLORS.ink, lineHeight: 19 },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
