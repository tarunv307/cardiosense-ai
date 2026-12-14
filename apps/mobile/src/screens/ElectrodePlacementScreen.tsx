import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { COLORS } from '../theme/colors';

export function ElectrodePlacementScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>3-Electrode Chest Placement</Text>
      <Text style={styles.sub}>Attach the three chest electrodes cleanly before powering on the module.</Text>

      <View style={styles.card}>
        <Svg width="100%" height={200} viewBox="0 0 320 200">
          <Path d="M80,24 C105,12 215,12 240,24 L270,68 L250,92 L238,80 L238,188 L82,188 L82,80 L70,92 L50,68 Z" fill={COLORS.bg} stroke={COLORS.border} strokeWidth="2" />
          <Line x1="160" y1="95" x2="115" y2="64" stroke={COLORS.muted} strokeWidth="2" />
          <Line x1="160" y1="95" x2="205" y2="64" stroke={COLORS.muted} strokeWidth="2" />
          <Line x1="160" y1="110" x2="202" y2="154" stroke={COLORS.red} strokeWidth="2" />
          <Circle cx="115" cy="64" r="10" fill={COLORS.surface} stroke={COLORS.ink} strokeWidth="2" />
          <Circle cx="205" cy="64" r="10" fill={COLORS.surface} stroke={COLORS.ink} strokeWidth="2" />
          <Circle cx="202" cy="154" r="10" fill={COLORS.surface} stroke={COLORS.red} strokeWidth="2" />
          <Rect x="135" y="84" width="50" height="32" rx="8" fill={COLORS.ink} />
        </Svg>
        <Text style={styles.list}>• RA (White): Below right collarbone</Text>
        <Text style={styles.list}>• LA (Black): Below left collarbone</Text>
        <Text style={styles.list}>• RL (Red): Lower left rib cage reference</Text>
      </View>

      <Pressable style={styles.primaryBtn} onPress={() => navigation.navigate('GoogleSignIn')}>
        <Text style={styles.primaryText}>Next: Sign In</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 24, gap: 16 },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.ink },
  sub: { fontSize: 14, color: COLORS.muted },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 6 },
  list: { fontSize: 13, color: COLORS.ink },
  primaryBtn: { minHeight: 48, borderRadius: 12, backgroundColor: COLORS.ink, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
