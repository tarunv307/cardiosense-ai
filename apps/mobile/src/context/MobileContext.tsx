import React, { createContext, useContext, useRef, useState } from 'react';
import { cardioBleService, type BleScanItem } from '../ble/bleService';

export type DataSource =
  | 'DIRECT_BLE_LIVE'
  | 'FIREBASE_CLOUD_SYNC'
  | 'HISTORICAL_RECORD'
  | 'DEVICE_OFFLINE'
  | 'UNAVAILABLE';

interface MobileState {
  userEmail: string | null;
  idToken: string | null;
  setSession: (email: string | null, token: string | null) => void;
  connectedDevice: BleScanItem | null;
  source: DataSource;
  bpm: number | null;
  leadOff: boolean;
  motionState: string;
  batteryPct: number | null;
  lastTimestampUtc: string | null;
  ecgSamples: number[];
  fallAlertActive: boolean;
  setFallAlertActive: (v: boolean) => void;
  connectToPeripheral: (item: BleScanItem) => Promise<void>;
  disconnectPeripheral: () => Promise<void>;
}

const MobileContext = createContext<MobileState | null>(null);

export function MobileProvider({ children }: { children: React.ReactNode }) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [connectedDevice, setConnectedDevice] = useState<BleScanItem | null>(null);
  const [source, setSource] = useState<DataSource>('DEVICE_OFFLINE');
  const [bpm, setBpm] = useState<number | null>(null);
  const [leadOff, setLeadOff] = useState(false);
  const [motionState, setMotionState] = useState('UNAVAILABLE');
  const [batteryPct, setBatteryPct] = useState<number | null>(null);
  const [lastTimestampUtc, setLastTimestampUtc] = useState<string | null>(null);
  const [ecgSamples, setEcgSamples] = useState<number[]>([]);
  const [fallAlertActive, setFallAlertActive] = useState(false);

  const chunkQueueRef = useRef<number[]>([]);
  const chunkSeqRef = useRef(0);
  const lastPacketSeqRef = useRef<number | null>(null);

  const setSession = (email: string | null, token: string | null) => {
    setUserEmail(email);
    setIdToken(token);
  };

  const upload5SecondChunk = async (samples: number[], deviceId: string, isLeadOff: boolean) => {
    const apiBase = process.env.EXPO_PUBLIC_API_URL;
    if (!apiBase || !idToken) return;
    const seq = chunkSeqRef.current++;
    await fetch(`${apiBase}/devices/${encodeURIComponent(deviceId)}/data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        device_id: deviceId,
        sequence_number: seq,
        start_timestamp_utc: new Date().toISOString(),
        sample_rate_hz: 250,
        samples_raw_adc: samples,
        lead_off_active: isLeadOff,
        battery_pct: batteryPct,
        source: 'DIRECT_BLE_LIVE',
      }),
    })
      .then((r) => r.json())
      .then((res) => {
        if (res?.analysis?.bpm !== undefined) {
          setBpm(res.analysis.bpm);
        }
      })
      .catch(() => null);
  };

  const connectToPeripheral = async (item: BleScanItem) => {
    await cardioBleService.connectAndSubscribe(item.id, {
      onEcg: (batch) => {
        if (lastPacketSeqRef.current !== null && batch.sequenceNumber === lastPacketSeqRef.current) {
          return; // drop duplicate packet
        }
        lastPacketSeqRef.current = batch.sequenceNumber;
        const isLeadOff = batch.leadOffPlus || batch.leadOffMinus;
        setLeadOff(isLeadOff);
        setBatteryPct(batch.batteryPct);
        setSource('DIRECT_BLE_LIVE');
        setLastTimestampUtc(new Date().toISOString());

        if (!isLeadOff) {
          setEcgSamples((prev) => [...prev.slice(-1000), ...batch.samplesRawAdc]);
          chunkQueueRef.current.push(...batch.samplesRawAdc);
          if (chunkQueueRef.current.length >= 1250) {
            const chunk = chunkQueueRef.current.splice(0, 1250);
            void upload5SecondChunk(chunk, item.name, isLeadOff);
          }
        }
        if (batch.fallSuspected) {
          setFallAlertActive(true);
        }
      },
      onMotion: (pkt) => {
        const names = ['RESTING', 'LIGHT_ACTIVITY', 'ACTIVE', 'IMPACT_DETECTED', 'FALL_SUSPECTED'];
        setMotionState(names[pkt.motionStateCode] || 'RESTING');
        if (pkt.motionStateCode === 4) {
          setFallAlertActive(true);
        }
      },
      onDisconnect: () => {
        setConnectedDevice(null);
        setSource('DEVICE_OFFLINE');
        setBpm(null);
      },
    });
    setConnectedDevice(item);
    setSource('DIRECT_BLE_LIVE');
  };

  const disconnectPeripheral = async () => {
    await cardioBleService.disconnect();
    setConnectedDevice(null);
    setSource('DEVICE_OFFLINE');
    setBpm(null);
  };

  return (
    <MobileContext.Provider
      value={{
        userEmail,
        idToken,
        setSession,
        connectedDevice,
        source,
        bpm,
        leadOff,
        motionState,
        batteryPct,
        lastTimestampUtc,
        ecgSamples,
        fallAlertActive,
        setFallAlertActive,
        connectToPeripheral,
        disconnectPeripheral,
      }}
    >
      {children}
    </MobileContext.Provider>
  );
}

export function useMobile() {
  const ctx = useContext(MobileContext);
  if (!ctx) throw new Error('useMobile must be used inside MobileProvider');
  return ctx;
}
