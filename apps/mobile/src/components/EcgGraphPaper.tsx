import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';
import { COLORS } from '../theme/colors';

export function EcgGraphPaper({ samples, leadOff, offline }: { samples: number[]; leadOff: boolean; offline: boolean }) {
  const width = 340;
  const height = 180;
  const slice = samples.slice(-500);

  const points =
    slice.length > 2 && !leadOff && !offline
      ? slice
          .map((adc, idx) => {
            const x = (idx / (slice.length - 1)) * width;
            const y = Math.max(8, Math.min(height - 8, height * 0.55 - ((adc - 2048) / 1100) * (height * 0.38)));
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  const vLines = Array.from({ length: 18 }, (_, i) => i * 20);
  const hLines = Array.from({ length: 10 }, (_, i) => i * 20);

  return (
    <View style={styles.container}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {vLines.map((x) => (
          <Line key={`v-${x}`} x1={x} y1={0} x2={x} y2={height} stroke={COLORS.grid} strokeWidth="1" />
        ))}
        {hLines.map((y) => (
          <Line key={`h-${y}`} x1={0} y1={y} x2={width} y2={y} stroke={COLORS.grid} strokeWidth="1" />
        ))}
        {points ? <Polyline points={points} fill="none" stroke={COLORS.red} strokeWidth="2.2" /> : null}
      </Svg>
      {(offline || leadOff) && (
        <View style={styles.overlay}>
          <Text style={styles.overlayTitle}>{leadOff ? 'ELECTRODE LEAD-OFF' : 'DEVICE NOT CONNECTED'}</Text>
          <Text style={styles.overlaySub}>
            {leadOff ? 'Re-attach chest RA/LA/RL electrodes.' : 'Scan and pair your ESP32-C3 module via BLE.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(251, 247, 244, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  overlayTitle: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  overlaySub: { fontSize: 12, color: COLORS.muted, marginTop: 4, textAlign: 'center' },
});
