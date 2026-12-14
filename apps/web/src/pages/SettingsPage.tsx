import React, { useState } from 'react';
import { DashboardShell } from '@/components/DashboardShell';
import { useCardio } from '@/context/CardioContext';
import { apiFetch, isApiConfigured } from '@/lib/api';

export function SettingsPage() {
  const { user, idToken, theme, toggleTheme, logout } = useCardio();
  const [msg, setMsg] = useState<string | null>(null);

  const exportData = async () => {
    if (!idToken || !isApiConfigured()) {
      setMsg('Sign in with Firebase and configure VITE_API_URL to export your cloud data.');
      return;
    }
    const data = await apiFetch('/privacy/export', { token: idToken });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cardiosense-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg('Exported your personal monitoring data.');
  };

  const deleteData = async () => {
    if (!idToken || !isApiConfigured()) {
      setMsg('Sign in with Firebase and configure VITE_API_URL to delete cloud data.');
      return;
    }
    if (!window.confirm('Permanently delete all your CardioSense ECG recordings, alerts, and caretakers?')) return;
    await apiFetch('/privacy/delete', { method: 'DELETE', token: idToken });
    setMsg('All your CardioSense data has been deleted.');
  };

  return (
    <DashboardShell title="Account, Privacy & Settings">
      <div className="rounded-2xl border border-cs-border bg-cs-surface p-5 space-y-4 max-w-2xl">
        <div>
          <h2 className="font-display text-lg font-bold">Account</h2>
          <p className="text-xs text-cs-muted mt-1">{user ? `Signed in as ${user.email || user.uid}` : 'Not signed in to Firebase'}</p>
        </div>
        <div className="flex flex-wrap gap-3 pt-2 border-t border-cs-border">
          <button onClick={toggleTheme} className="min-h-[44px] rounded-xl border border-cs-border px-4 text-xs font-semibold">
            Switch to {theme === 'light' ? 'Dark' : 'Light'} Theme
          </button>
          <button onClick={() => Notification?.requestPermission?.()} className="min-h-[44px] rounded-xl border border-cs-border px-4 text-xs font-semibold">
            Enable Browser Notifications
          </button>
        </div>
        <div className="pt-4 border-t border-cs-border space-y-3">
          <h3 className="font-display text-base font-bold">DPDP Privacy Controls</h3>
          <div className="flex flex-wrap gap-3">
            <button onClick={exportData} className="min-h-[44px] rounded-xl bg-cs-ink px-4 text-xs font-semibold text-white">Export My Data (JSON)</button>
            <button onClick={deleteData} className="min-h-[44px] rounded-xl border border-cs-red px-4 text-xs font-semibold text-cs-red">Delete My Data</button>
            <button onClick={logout} className="min-h-[44px] rounded-xl border border-cs-border px-4 text-xs font-semibold">Logout</button>
          </div>
        </div>
        {msg && <p className="text-xs text-cs-ink">{msg}</p>}
      </div>
    </DashboardShell>
  );
}
