/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Chakra Petch"', 'sans-serif'],
        body: ['"Space Grotesk"', 'sans-serif'],
      },
      colors: {
        night: {
          950: '#05070d',
          900: '#0a0e1a',
          800: '#0f1526',
          700: '#161f38',
          600: '#1f2b4d',
        },
        neon: {
          green: '#22ff88',
          cyan: '#22d3ee',
          gold: '#fbbf24',
          blue: '#38bdf8',
          red: '#f87171',
        },
      },
      animation: {
        'pulse-dot': 'pulseDot 1.2s ease-in-out infinite',
        'flash-green': 'flashGreen 0.9s ease-out forwards',
        shimmer: 'shimmer 2.5s linear infinite',
        'float-slow': 'floatSlow 7s ease-in-out infinite',
      },
      keyframes: {
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.35', transform: 'scale(0.8)' },
        },
        flashGreen: {
          '0%': { opacity: '0.55' },
          '100%': { opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
};
