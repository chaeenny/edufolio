/** @type {import('tailwindcss').Config} */
// Edufolio design tokens — warm cream canvas, ink CTAs, saturated feature cards.
// `slate` is remapped to warm neutrals and `indigo` to deep teal so every
// existing component inherits the same palette without per-file rewrites.
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0a0a0a',
          active: '#1f1f1f',
          body: '#3a3a3a',
          muted: '#6a6a6a',
          soft: '#9a9a9a',
        },
        canvas: '#fffaf0',
        cream: {
          soft: '#faf5e8',
          card: '#f5f0e0',
          strong: '#ebe6d6',
        },
        hairline: {
          DEFAULT: '#e8e2d2',
          soft: '#f0ebdd',
        },
        brand: {
          pink: '#ff4d8b',
          teal: '#1a3a3a',
          lavender: '#b8a4ed',
          peach: '#ffb084',
          ochre: '#e8b94a',
          mint: '#a4d4c5',
          coral: '#ff6b5a',
        },
        slate: {
          50: '#fcf9f2',
          100: '#f5f0e0',
          200: '#ebe6d6',
          300: '#dbd4c1',
          400: '#a8a293',
          500: '#6a6a6a',
          600: '#4e4b45',
          700: '#3a3a3a',
          800: '#242320',
          900: '#0a0a0a',
          950: '#050505',
        },
        indigo: {
          50: '#eef5f2',
          100: '#dcebe5',
          200: '#b7d6cc',
          300: '#8cbcae',
          400: '#5c9989',
          500: '#2f6b5e',
          600: '#1a3a3a',
          700: '#163333',
          800: '#122b2b',
          900: '#0f2424',
          950: '#0a1a1a',
        },
        violet: {
          50: '#f5f1fd',
          100: '#ebe4fb',
          200: '#d9cdf6',
          300: '#c6b6f1',
          400: '#b8a4ed',
          500: '#9a82e0',
          600: '#7a5fcc',
          700: '#5f46a8',
          800: '#463384',
          900: '#2f2160',
          950: '#1c1340',
        },
      },
      fontFamily: {
        sans: [
          'Pretendard',
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'system-ui',
          'Roboto',
          'sans-serif',
        ],
      },
      borderRadius: {
        card: '16px',
        feature: '24px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(10,10,10,0.04)',
        lift: '0 12px 28px -12px rgba(10,10,10,0.18)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        grow: {
          '0%': { transform: 'scaleY(0)' },
          '100%': { transform: 'scaleY(1)' },
        },
        'grow-x': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
      },
      animation: {
        'fade-up': 'fade-up .35s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .2s ease-out both',
        grow: 'grow .6s cubic-bezier(.2,.7,.2,1) both',
        'grow-x': 'grow-x .7s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};
