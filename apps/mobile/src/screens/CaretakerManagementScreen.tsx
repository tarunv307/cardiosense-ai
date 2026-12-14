import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

interface CaretakerItem {
  id: string;
  name: string;
  phone: string;
  relationship: string;
  verified: boolean;
  revoked: boolean;
}

export function CaretakerManagementScreen() {
  const { idToken } = useMobile();
  const [caretakers, setCaretakers] = useState<CaretakerItem[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadCaretakers = async () => {
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (!apiBase || !idToken) return;
    fetch(`${apiBase}/caretakers`, { headers: { Authorization: `Bearer ${idToken}` } })
      .then((r) => r.json())
      .then((d) => setCaretakers(d.caretakers || []))
      .catch(() => null);
  };

  useEffect(() => {
    void loadCaretakers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idToken]);

  const invite = async () => {
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (!apiBase || !idToken) {
      setMsg('Sign in with Firebase and configure EXPO_PUBLIC_API_URL first.');
      return;
    }
    const res = await fetch(`${apiBase}/caretakers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ name, phone, email, relationship: 'Family' }),
    });
    if (res.ok) {
      const data = await res.json();
      setMsg(`Invited ${data.caretaker.name}. Code: ${data.verification_code_preview}`);
      setName('');
      setPhone('');
      setEmail('');
      await loadCaretakers();
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>Caretaker Management</Text>
      <View style={styles.card}>
        <TextInput placeholder="Caretaker name" value={name} onChangeText={setName} style={styles.input} />
        <TextInput placeholder="Phone (+91...)" value={phone} onChangeText={setPhone} style={styles.input} />
        <TextInput placeholder="Email" value={email} onChangeText={setEmail} style={styles.input} />
        <Pressable style={styles.btn} onPress={invite}>
          <Text style={styles.btnText}>Invite Caretaker</Text>
        </Pressable>
        {msg && <Text style={styles.body}>{msg}</Text>}
      </View>

      {caretakers.map((c) => (
        <View key={c.id} style={styles.card}>
          <Text style={styles.heading}>{c.name} ({c.relationship})</Text>
          <Text style={styles.body}>
            {c.phone} · {c.revoked ? 'Revoked' : c.verified ? 'Verified' : 'Pending Verification'}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 20, backgroundColor: COLORS.bg, gap: 12 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 10 },
  heading: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  body: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  input: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12 },
  btn: { minHeight: 46, borderRadius: 10, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
