import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cs: {
          bg: 'var(--cs-bg)',
          surface: 'var(--cs-surface)',
          ink: 'var(--cs-ink)',
          muted: 'var(--cs-muted)',
          red: '#C4122F',
          grid: 'var(--cs-grid)',
          warn: 'var(--cs-warn)',
          border: 'var(--cs-border)',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
