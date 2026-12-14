import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function FallAlertScreen({ navigation }: { navigation: { navigate: (name: string, params?: Record<string, unknown>) => void; goBack: () => void } }) {
  const { idToken, setFallAlertActive } = useMobile();
  const [seconds, setSeconds] = useState(15);
  const [eventId, setEventId] = useState<string | null>(null);

  useEffect(() => {
    Vibration.vibrate([400, 400], true);
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (apiBase && idToken) {
      fetch(`${apiBase}/sos/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ trigger_type: 'FALL_DETECTED', reason: 'Mobile fall countdown started', countdown_seconds: 15 }),
      })
        .then((r) => r.json())
        .then((d) => setEventId(d.id || null))
        .catch(() => null);
    }
    return () => Vibration.cancel();
  }, [idToken]);

  useEffect(() => {
    if (seconds <= 0) {
      Vibration.cancel();
      navigation.navigate('SosConfirmation', { eventId });
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, eventId, navigation]);

  const cancelFall = async () => {
    Vibration.cancel();
    setFallAlertActive(false);
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (apiBase && idToken && eventId) {
      await fetch(`${apiBase}/sos/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
        body: JSON.stringify({ event_id: eventId }),
      }).catch(() => null);
    }
    navigation.goBack();
  };

  return (
    <View style={styles.root}>
      <Text style={styles.kicker}>POSSIBLE FALL DETECTED</Text>
      <Text style={styles.title}>Are you okay?</Text>
      <Text style={styles.timer}>{seconds}s</Text>
      <Text style={styles.sub}>Notifying authorized caretakers unless cancelled.</Text>

      <Pressable style={styles.cancelBtn} onPress={cancelFall}>
        <Text style={styles.cancelText}>I AM OKAY — CANCEL SOS</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.warn, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 16 },
  kicker: { fontSize: 13, fontWeight: '800', color: COLORS.red },
  title: { fontSize: 32, fontWeight: '800', color: COLORS.ink },
  timer: { fontSize: 56, fontWeight: '800', color: COLORS.red },
  sub: { fontSize: 14, color: COLORS.ink, textAlign: 'center' },
  cancelBtn: { minHeight: 58, width: '100%', borderRadius: 14, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  cancelText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
