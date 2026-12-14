import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function GoogleSignInScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const { setSession } = useMobile();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const firebaseReady = Boolean(
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY && process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID
  );

  const handleEmailSignIn = async () => {
    setError(null);
    if (!firebaseReady) {
      setError('Firebase Android config missing. Set EXPO_PUBLIC_FIREBASE_* and google-services.json.');
      return;
    }
    try {
      const app =
        getApps().length > 0
          ? getApps()[0]
          : initializeApp({
              apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
              authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
              projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
              appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
            });
      const auth = getAuth(app);
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const token = await cred.user.getIdToken();
      setSession(cred.user.email, token);
      navigation.navigate('DeviceScan');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sign-in failed');
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Account Sign-In</Text>
      <Text style={styles.sub}>Authenticate with Firebase to sync ECG chunks, reports, and SOS alerts.</Text>

      {error && <Text style={styles.err}>{error}</Text>}

      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={styles.input}
      />

      <Pressable style={styles.primaryBtn} onPress={handleEmailSignIn}>
        <Text style={styles.primaryText}>Sign In with Firebase</Text>
      </Pressable>

      <Pressable style={styles.secondaryBtn} onPress={() => navigation.navigate('DeviceScan')}>
        <Text style={styles.secondaryText}>Continue to BLE Device Scan</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, padding: 24, justifyContent: 'center', gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 14, color: COLORS.muted },
  err: { fontSize: 12, color: COLORS.red, backgroundColor: COLORS.warn, padding: 10, borderRadius: 8 },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface, paddingHorizontal: 14 },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700' },
  secondaryBtn: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: COLORS.ink, fontWeight: '600' },
});
