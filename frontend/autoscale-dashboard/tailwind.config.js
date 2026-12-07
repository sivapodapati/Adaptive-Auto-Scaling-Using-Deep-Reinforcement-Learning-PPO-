/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050b1a',
          900: '#081124',
          850: '#0b1730',
          800: '#0f1f3d',
          700: '#16294d',
          600: '#203662',
        },
        ink: {
          100: '#e8eefb',
          300: '#a9b8d6',
          500: '#7084ab',
        },
        accent: { blue: '#3b82f6', cyan: '#22d3ee', violet: '#a78bfa' },
        ok: '#34d399',
        warn: '#fbbf24',
        bad: '#f87171',
      },
      fontFamily: {
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 0 0 rgba(148, 180, 255, 0.04) inset, 0 10px 28px -16px rgba(0, 0, 0, 0.6)',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.35' },
        },
      },
      animation: {
        rise: 'rise 480ms cubic-bezier(0.2, 0.7, 0.2, 1) both',
        'pulse-dot': 'pulseDot 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
