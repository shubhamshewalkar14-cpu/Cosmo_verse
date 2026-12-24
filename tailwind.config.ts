/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      opacity: {
        8: '0.08',
        12: '0.12',
        88: '0.88',
      },
      colors: {
        void: '#03050a',
        midnight: '#060a14',
        nebula: '#0b1222',
        surface: 'rgba(11, 18, 34, 0.72)',
        border: 'rgba(99, 179, 237, 0.14)',
        'border-bright': 'rgba(56, 189, 248, 0.35)',
        cyan: {
          glow: '#22d3ee',
        },
        electric: '#38bdf8',
        cosmic: '#818cf8',
        solar: '#f59e0b',
        aurora: '#10b981',
        crimson: '#f43f5e',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 24px -4px rgba(56, 189, 248, 0.25)',
        'glow-sm': '0 0 12px -2px rgba(34, 211, 238, 0.22)',
        panel: '0 12px 40px -12px rgba(0, 0, 0, 0.75)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 24s linear infinite',
      },
    },
  },
  plugins: [],
};
