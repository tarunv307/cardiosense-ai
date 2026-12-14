import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMobile } from '../context/MobileContext';
import { COLORS } from '../theme/colors';

export function SettingsScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const { userEmail, setSession, disconnectPeripheral } = useMobile();

  return (
    <ScrollView contentContainerStyle={styles.root}>
      <Text style={styles.title}>Settings & Privacy</Text>
      <View style={styles.card}>
        <Text style={styles.row}>Account: {userEmail || 'Not signed in'}</Text>
        <Text style={styles.row}>Package ID: com.cardiosense.ai</Text>
      </View>
      <Pressable
        style={styles.btn}
        onPress={async () => {
          await disconnectPeripheral();
          setSession(null, null);
          navigation.navigate('GoogleSignIn');
        }}
      >
        <Text style={styles.btnText}>Logout</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flexGrow: 1, padding: 20, backgroundColor: COLORS.bg, gap: 14 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.ink },
  card: { backgroundColor: COLORS.surface, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 16, gap: 6 },
  row: { fontSize: 14, color: COLORS.ink },
  btn: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontWeight: '700', color: COLORS.ink },
});
