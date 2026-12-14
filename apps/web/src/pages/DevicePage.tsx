import React, { useState } from 'react';
import { Bluetooth, BluetoothOff } from 'lucide-react';
import { DashboardShell } from '@/components/DashboardShell';
import { ChestDeviceVisual } from '@/components/ChestDeviceVisual';
import { useCardio } from '@/context/CardioContext';

export function DevicePage() {
  const {
    telemetry,
    bleSupported,
    bleError,
    connectBleDevice,
    disconnectBleDevice,
    demoSimulatorEnabled,
    setDemoSimulatorEnabled,
  } = useCardio();

  const [devModeNotice, setDevModeNotice] = useState(false);

  return (
    <DashboardShell title="Hardware Device & BLE Pairing">
      <div className="grid gap-6 lg:grid-cols-2">
        <ChestDeviceVisual />
        <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-4">
          <h2 className="font-display text-lg font-bold">ESP32-C3 Connection</h2>
          <p className="text-sm text-cs-muted">
            Primary connection uses BLE via the CardioSense Android APK. In supported Chromium desktop browsers, you can also pair directly via Web Bluetooth.
          </p>
          <div className="rounded-xl border border-cs-border bg-cs-bg p-4 text-xs space-y-1">
            <p><strong>Status:</strong> {telemetry.connected ? `Connected (${telemetry.deviceId})` : 'DEVICE NOT CONNECTED'}</p>
            <p><strong>Source:</strong> {telemetry.source}</p>
            <p><strong>Web Bluetooth:</strong> {bleSupported ? 'Available in this browser' : 'Unsupported in this browser'}</p>
          </div>
          {bleError && <div className="rounded-xl border border-red-400/40 bg-red-50 p-3 text-xs text-red-900">{bleError}</div>}
          <div className="flex flex-wrap gap-3">
            {!telemetry.connected || telemetry.source === 'DEMO_DATA' ? (
              <button onClick={connectBleDevice} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cs-ink px-5 text-xs font-semibold text-white">
                <Bluetooth className="h-4 w-4" /> Scan & Connect ESP32-C3 (BLE)
              </button>
            ) : (
              <button onClick={disconnectBleDevice} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-cs-border px-5 text-xs font-semibold">
                <BluetoothOff className="h-4 w-4" /> Disconnect BLE
              </button>
            )}
          </div>
          <div className="pt-4 border-t border-cs-border space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-cs-muted">Development Simulator (Optional)</p>
            <p className="text-xs text-cs-muted">Disabled by default in production. Enable only for UI testing when physical hardware is absent.</p>
            <button
              onClick={() => {
                setDemoSimulatorEnabled(!demoSimulatorEnabled);
                setDevModeNotice(true);
              }}
              className="min-h-[44px] rounded-xl border border-cs-border bg-cs-bg px-4 text-xs font-semibold text-cs-ink"
            >
              {demoSimulatorEnabled ? 'Disable Simulated Device' : 'Enable Simulated Device (Demo Only)'}
            </button>
            {devModeNotice && demoSimulatorEnabled && (
              <p className="text-xs text-amber-800 dark:text-amber-200">Simulator active: labeled DEMO DATA — SIMULATED DEVICE.</p>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
