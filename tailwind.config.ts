import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      boxShadow: {
        soft: '0 2px 12px rgba(15, 23, 42, 0.06)',
        premium: '0 8px 24px rgba(15, 23, 42, 0.08)',
      },
      colors: {
        page: '#F5F8FF',
        surface: '#FFFFFF',
        primary: '#2563EB',
        'primary-hover': '#1D4ED8',
        'soft-indigo': '#E0E7FF',
        accent: '#0D9488',
        secondary: '#64748B',
        border: '#E2E8F0',
        success: '#16A34A',
        warning: '#F59E0B',
        danger: '#DC2626',
        ink: '#0F172A',
        cream: '#F5F8FF',
        gray: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        brand: {
          navy: '#0F172A',
          navyLight: '#1E293B',
          purple: '#2563EB',
          purpleDark: '#1D4ED8',
          purpleLight: '#E0E7FF',
          gold: '#0D9488',
          goldLight: '#E0E7FF',
          cream: '#F5F8FF',
          ink: '#0F172A',
        },
      },
    },
  },
  plugins: [],
}

export default config