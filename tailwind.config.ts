import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eef1ff',
          100: '#e0e5ff',
          200: '#c7d0fe',
          300: '#a5b1fc',
          400: '#8089f8',
          500: '#5b6cf6',
          600: '#4f63e8',
          700: '#4257d4',
          800: '#3649b0',
          900: '#2e3d8c',
        },
        surface: {
          0:  '#0d1117',
          1:  '#161b22',
          2:  '#1c2230',
          3:  '#1f2937',
        },
        'text-primary':   'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted':     'var(--text-muted)',
      },
      borderColor: {
        DEFAULT: 'var(--border)',
      },
      backgroundColor: {
        app:      'var(--bg-app)',
        surface:  'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        hover:    'var(--bg-hover)',
        active:   'var(--bg-active)',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'card':  'var(--shadow-card)',
        'modal': 'var(--shadow-modal)',
        'sm2':   'var(--shadow-sm2)',
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
