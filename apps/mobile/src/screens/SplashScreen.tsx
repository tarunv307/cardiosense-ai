import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

export function SplashScreen({ navigation }: { navigation: { replace: (name: string) => void } }) {
  useEffect(() => {
    const t = setTimeout(() => navigation.replace('Onboarding'), 1200);
    return () => clearTimeout(t);
  }, [navigation]);

  return (
    <View style={styles.root}>
      <Text style={styles.logo}>CardioSense AI</Text>
      <Text style={styles.tag}>Monitor. Analyze. Care.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 30, fontWeight: '700', color: COLORS.ink },
  tag: { fontSize: 14, color: COLORS.muted, marginTop: 8 },
});
