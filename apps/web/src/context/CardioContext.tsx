import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { getFirebaseClient, logoutFirebase } from '@/lib/firebase';
import {
  BLE_CHAR_CONTROL_UUID,
  BLE_CHAR_ECG_BATCH_UUID,
  BLE_SERVICE_UUID,
  generateSimulatedEcgBatch,
  parseEcgBlePacket,
} from '@/lib/ble';
import type { DataSourceType, MotionState, SignalQualityLevel, TelemetrySnapshot } from '@/lib/types';

const ENV_DEMO_DEFAULT = import.meta.env.VITE_DEMO_MODE === 'true';

interface CardioContextValue {
  user: User | null;
  idToken: string | null;
  authLoading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  demoSimulatorEnabled: boolean;
  setDemoSimulatorEnabled: (enabled: boolean) => void;
  telemetry: TelemetrySnapshot;
  ecgBufferRef: React.MutableRefObject<number[]>;
  capturedBufferRef: React.MutableRefObject<number[]>;
  bleSupported: boolean;
  bleError: string | null;
  connectBleDevice: () => Promise<void>;
  disconnectBleDevice: () => void;
  logout: () => Promise<void>;
}

const initialTelemetry: TelemetrySnapshot = {
  source: ENV_DEMO_DEFAULT ? 'DEMO_DATA' : 'DEVICE_OFFLINE',
  deviceId: null,
  connected: false,
  bpm: null,
  signalQuality: 'UNAVAILABLE',
  signalQualityScore: null,
  leadOffActive: false,
  motionState: 'UNAVAILABLE',
  batteryPct: null,
  lastReceivedUtc: null,
  recordingDurationSec: 0,
};

const CardioContext = createContext<CardioContextValue | null>(null);

export function CardioProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [demoSimulatorEnabled, setDemoSimulatorEnabled] = useState<boolean>(ENV_DEMO_DEFAULT);
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(initialTelemetry);
  const [bleSupported, setBleSupported] = useState(false);
  const [bleError, setBleError] = useState<string | null>(null);

  const ecgBufferRef = useRef<number[]>([]);
  const capturedBufferRef = useRef<number[]>([]);
  const bleDeviceRef = useRef<BluetoothDevice | null>(null);
  const simCounterRef = useRef(0);
  const sessionStartRef = useRef<number | null>(null);

  useEffect(() => {
    setBleSupported(typeof navigator !== 'undefined' && 'bluetooth' in navigator);
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('cs-theme') : null;
    if (saved === 'dark') {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    }
  }, []);

  useEffect(() => {
    const { auth } = getFirebaseClient();
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (fbUser) {
        const tok = await fbUser.getIdToken();
        setIdToken(tok);
      } else {
        setIdToken(null);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (next === 'dark') document.documentElement.classList.add('dark');
      else document.documentElement.classList.remove('dark');
      window.localStorage.setItem('cs-theme', next);
      return next;
    });
  }, []);

  // Mark live data as UNAVAILABLE if no packet arrives within 10 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setTelemetry((prev) => {
        if (!prev.connected || prev.source === 'DEMO_DATA' || !prev.lastReceivedUtc) return prev;
        const ageMs = Date.now() - Date.parse(prev.lastReceivedUtc);
        if (ageMs > 10000) {
          return {
            ...prev,
            source: 'UNAVAILABLE',
            connected: false,
            bpm: null,
            signalQuality: 'UNAVAILABLE',
          };
        }
        return prev;
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, []);

  // Optional Development Simulator (ONLY runs when explicitly toggled on)
  useEffect(() => {
    if (!demoSimulatorEnabled) {
      if (!bleDeviceRef.current) {
        ecgBufferRef.current = [];
        setTelemetry({
          ...initialTelemetry,
          source: 'DEVICE_OFFLINE',
        });
      }
      return;
    }

    sessionStartRef.current = Date.now();
    const interval = window.setInterval(() => {
      const batch = generateSimulatedEcgBatch(simCounterRef.current, 250, 72);
      simCounterRef.current += 25;

      const buf = ecgBufferRef.current;
      buf.push(...batch);
      if (buf.length > 2500) buf.splice(0, buf.length - 2500);

      const cap = capturedBufferRef.current;
      cap.push(...batch);
      if (cap.length > 7500) cap.splice(0, cap.length - 7500);

      setTelemetry({
        source: 'DEMO_DATA',
        deviceId: 'SIM-ESP32-C3',
        connected: true,
        bpm: 72,
        signalQuality: 'GOOD',
        signalQualityScore: 94,
        leadOffActive: false,
        motionState: 'RESTING',
        batteryPct: null,
        lastReceivedUtc: new Date().toISOString(),
        recordingDurationSec: sessionStartRef.current ? Math.floor((Date.now() - sessionStartRef.current) / 1000) : 0,
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [demoSimulatorEnabled]);

  const disconnectBleDevice = useCallback(() => {
    if (bleDeviceRef.current?.gatt?.connected) {
      bleDeviceRef.current.gatt.disconnect();
    }
    bleDeviceRef.current = null;
    setTelemetry({
      ...initialTelemetry,
      source: demoSimulatorEnabled ? 'DEMO_DATA' : 'DEVICE_OFFLINE',
    });
  }, [demoSimulatorEnabled]);

  const connectBleDevice = useCallback(async () => {
    setBleError(null);
    const bt = typeof navigator !== 'undefined' ? navigator.bluetooth : undefined;
    if (!bt) {
      setBleError('Web Bluetooth is not supported in this browser. Use the CardioSense Android APK or Chrome Desktop.');
      return;
    }

    try {
      setDemoSimulatorEnabled(false);
      const device = await bt.requestDevice({
        filters: [{ namePrefix: 'CardioSense-' }],
        optionalServices: [BLE_SERVICE_UUID],
      });
      bleDeviceRef.current = device;
      sessionStartRef.current = Date.now();

      device.addEventListener('gattserverdisconnected', () => {
        setTelemetry((prev) => ({
          ...prev,
          connected: false,
          source: 'DEVICE_OFFLINE',
          bpm: null,
        }));
      });

      const server = await device.gatt?.connect();
      if (!server) throw new Error('Could not open GATT server');
      const service = await server.getPrimaryService(BLE_SERVICE_UUID);

      // Send UTC time sync to ESP32-C3
      try {
        const ctrlChar = await service.getCharacteristic(BLE_CHAR_CONTROL_UUID);
        const enc = new TextEncoder();
        await ctrlChar.writeValue(enc.encode(`TIME_SYNC:${Date.now()}`));
      } catch {
        // Non-fatal if control write unavailable
      }

      const ecgChar = await service.getCharacteristic(BLE_CHAR_ECG_BATCH_UUID);
      await ecgChar.startNotifications();
      ecgChar.addEventListener('characteristicvaluechanged', (ev: Event) => {
        const char = ev.target as unknown as BluetoothRemoteGATTCharacteristic;
        if (!char?.value) return;
        const parsed = parseEcgBlePacket(char.value);
        if (!parsed) return;

        const leadOff = parsed.leadOffPlus || parsed.leadOffMinus;
        const buf = ecgBufferRef.current;
        if (!leadOff) {
          buf.push(...parsed.samplesRawAdc);
          if (buf.length > 2500) buf.splice(0, buf.length - 2500);
          capturedBufferRef.current.push(...parsed.samplesRawAdc);
          if (capturedBufferRef.current.length > 7500) {
            capturedBufferRef.current.splice(0, capturedBufferRef.current.length - 7500);
          }
        }

        const motion: MotionState = parsed.fallSuspected
          ? 'FALL_SUSPECTED'
          : parsed.motionArtifact
          ? 'ACTIVE'
          : 'RESTING';
        const sq: SignalQualityLevel = leadOff ? 'LEAD_OFF' : parsed.motionArtifact ? 'FAIR' : 'GOOD';

        setTelemetry((prev) => ({
          ...prev,
          source: 'DIRECT_BLE_LIVE' as DataSourceType,
          deviceId: device.name || device.id,
          connected: true,
          leadOffActive: leadOff,
          signalQuality: sq,
          signalQualityScore: leadOff ? 0 : parsed.motionArtifact ? 65 : 90,
          motionState: motion,
          batteryPct: parsed.batteryPct,
          lastReceivedUtc: new Date().toISOString(),
          recordingDurationSec: sessionStartRef.current
            ? Math.floor((Date.now() - sessionStartRef.current) / 1000)
            : 0,
        }));
      });
    } catch (err) {
      setBleError(err instanceof Error ? err.message : 'BLE connection cancelled or failed');
    }
  }, []);

  const logout = useCallback(async () => {
    disconnectBleDevice();
    await logoutFirebase();
  }, [disconnectBleDevice]);

  return (
    <CardioContext.Provider
      value={{
        user,
        idToken,
        authLoading,
        theme,
        toggleTheme,
        demoSimulatorEnabled,
        setDemoSimulatorEnabled,
        telemetry,
        ecgBufferRef,
        capturedBufferRef,
        bleSupported,
        bleError,
        connectBleDevice,
        disconnectBleDevice,
        logout,
      }}
    >
      {children}
    </CardioContext.Provider>
  );
}

export function useCardio() {
  const ctx = useContext(CardioContext);
  if (!ctx) throw new Error('useCardio must be used inside CardioProvider');
  return ctx;
}
