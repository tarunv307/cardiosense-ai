import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useCardio } from '@/context/CardioContext';

export function Navbar() {
  const { theme, toggleTheme, user } = useCardio();
  const [open, setOpen] = useState(false);

  const links = [
    { to: '/product', label: 'Product' },
    { to: '/how-it-works', label: 'How It Works' },
    { to: '/safety', label: 'Safety' },
    { to: '/about', label: 'About' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-cs-border bg-cs-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 min-h-[44px]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cs-ink text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="#C4122F" strokeWidth="2.4">
              <polyline points="2,13 7,13 9.5,7 12.5,18 15.5,10 17.5,13 22,13" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-cs-ink">
            CardioSense <span className="font-normal text-cs-muted">AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-cs-muted">
          {links.map((item) => (
            <Link key={item.to} to={item.to} className="hover:text-cs-ink transition-colors py-2">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-cs-border bg-cs-surface text-cs-ink hover:bg-cs-bg"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>
          <Link
            to={user ? '/dashboard' : '/login'}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-cs-ink px-4 text-sm font-semibold text-white hover:opacity-90"
          >
            {user ? 'Open Dashboard' : 'Sign In'}
          </Link>
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          className="flex md:hidden h-11 w-11 items-center justify-center rounded-lg border border-cs-border bg-cs-surface text-cs-ink"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-cs-border bg-cs-surface px-4 py-4 space-y-2">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-cs-ink hover:bg-cs-bg"
            >
              {item.label}
            </Link>
          ))}
          <div className="flex items-center gap-2 pt-2">
            <button
              onClick={toggleTheme}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-cs-border bg-cs-bg text-sm font-medium text-cs-ink"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </button>
            <Link
              to={user ? '/dashboard' : '/login'}
              onClick={() => setOpen(false)}
              className="flex min-h-[44px] flex-1 items-center justify-center rounded-lg bg-cs-ink text-sm font-semibold text-white"
            >
              {user ? 'Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-cs-border bg-cs-surface mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-bold text-cs-ink">CardioSense AI</p>
          <p className="text-xs text-cs-muted mt-1">
            Monitor. Analyze. Care. Single-lead chest ECG monitoring aid — not a medical diagnostic device.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 text-xs font-medium text-cs-muted">
          <Link to="/product" className="hover:text-cs-ink">Product</Link>
          <Link to="/about" className="hover:text-cs-ink">About</Link>
          <Link to="/how-it-works" className="hover:text-cs-ink">How It Works</Link>
          <Link to="/safety" className="hover:text-cs-ink">Safety</Link>
          <Link to="/privacy" className="hover:text-cs-ink">Privacy (DPDP)</Link>
          <Link to="/terms" className="hover:text-cs-ink">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
