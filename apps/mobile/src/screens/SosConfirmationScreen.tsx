import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function SosConfirmationScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>SOS Escalation Requested</Text>
      <Text style={styles.sub}>
        Server-side escalation notifies verified caretakers via FCM & SMS. If SMS delivery is unavailable, dial India
        emergency services directly.
      </Text>

      <Pressable style={styles.redBtn} onPress={() => Linking.openURL('tel:112')}>
        <Text style={styles.redText}>Call Emergency 112 (India)</Text>
      </Pressable>

      <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('MainTabs')}>
        <Text style={styles.secondaryText}>Return to Dashboard</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: 'center', gap: 16 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 14, color: COLORS.muted, lineHeight: 20 },
  redBtn: { minHeight: 52, borderRadius: 12, backgroundColor: COLORS.red, alignItems: 'center', justifyContent: 'center' },
  redText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  secondaryBtn: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: COLORS.ink, fontWeight: '600' },
});
