import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Bell,
  Cpu,
  FileText,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useCardio } from '@/context/CardioContext';
import { DisclaimerBanner, SourceBadge } from './SourceBadge';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/dashboard/live-ecg', label: 'Live ECG', icon: HeartPulse },
  { to: '/dashboard/health-insights', label: 'Insights', icon: Activity },
  { to: '/dashboard/alerts', label: 'Alerts', icon: Bell },
  { to: '/dashboard/sos', label: 'SOS Control', icon: ShieldAlert },
  { to: '/dashboard/reports', label: 'Reports', icon: FileText },
  { to: '/dashboard/caretakers', label: 'Caretakers', icon: Users },
  { to: '/dashboard/device', label: 'Device', icon: Cpu },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
];

export function DashboardShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { telemetry, demoSimulatorEnabled, theme, toggleTheme, logout, user } = useCardio();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-cs-bg text-cs-ink pb-20 md:pb-0">
      {demoSimulatorEnabled && (
        <div className="bg-cs-warn border-b border-amber-500/40 px-4 py-2 text-center text-xs font-bold tracking-wide text-amber-900 dark:text-amber-200">
          DEMO DATA — SIMULATED DEVICE (Development simulation active. Do not treat as real patient readings.)
        </div>
      )}

      <div className="flex min-h-screen">
        <aside className="hidden md:flex md:w-64 md:flex-col border-r border-cs-border bg-cs-surface p-4">
          <Link to="/" className="flex items-center gap-2.5 px-2 py-2 mb-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cs-ink">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#C4122F" strokeWidth="2.4">
                <polyline points="2,13 7,13 9.5,7 12.5,18 15.5,10 17.5,13 22,13" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="font-display text-base font-bold">CardioSense AI</span>
          </Link>

          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.to;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                    active ? 'bg-cs-ink text-white' : 'text-cs-muted hover:bg-cs-bg hover:text-cs-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-cs-border space-y-2">
            <Link
              to="/dashboard/sos"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-cs-red px-3 text-sm font-semibold text-white hover:opacity-90"
            >
              <ShieldAlert className="h-4 w-4" />
              Emergency SOS
            </Link>
            <div className="flex gap-2">
              <button
                onClick={toggleTheme}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-cs-border text-xs font-medium text-cs-ink hover:bg-cs-bg"
              >
                {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                Theme
              </button>
              <button
                onClick={logout}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-cs-border text-xs font-medium text-cs-ink hover:bg-cs-bg"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </aside>

        <div className="flex-1 min-w-0">
          <header className="sticky top-0 z-30 border-b border-cs-border bg-cs-surface/95 backdrop-blur px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDrawerOpen((v) => !v)}
                aria-label="Open menu"
                className="flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-cs-border"
              >
                {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
              <div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-cs-ink">{title}</h1>
                <p className="text-xs text-cs-muted">
                  {user?.email ? `Signed in as ${user.email}` : 'Guest / Local Preview Session'}
                </p>
              </div>
            </div>
            <SourceBadge source={telemetry.source} />
          </header>

          {drawerOpen && (
            <div className="md:hidden border-b border-cs-border bg-cs-surface px-4 py-3 grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className="flex min-h-[44px] items-center gap-2 rounded-lg border border-cs-border px-3 text-xs font-medium"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          )}

          <main className="mx-auto max-w-6xl p-4 sm:p-6 space-y-6">
            <DisclaimerBanner />
            {children}
          </main>
        </div>
      </div>

      <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden border-t border-cs-border bg-cs-surface">
        {[
          { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
          { to: '/dashboard/live-ecg', label: 'Live ECG', icon: HeartPulse },
          { to: '/dashboard/reports', label: 'Reports', icon: FileText },
        ].map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
                active ? 'text-cs-ink font-semibold' : 'text-cs-muted'
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
