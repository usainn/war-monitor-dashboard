/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'pitch-black': '#050505',
        'neon-green': '#39FF14',
        'alert-red': '#FF003C',
        'glass': 'rgba(20, 20, 20, 0.7)',
        'glass-border': 'rgba(57, 255, 20, 0.2)',
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'alert-flash': 'flash 1s ease-in-out infinite',
      },
      keyframes: {
        flash: {
          '0%, 100%': { opacity: '1', backgroundColor: 'rgba(255, 0, 60, 0.2)' },
          '50%': { opacity: '0.5', backgroundColor: 'transparent' },
        }
      },
      fontFamily: {
        mono: ['"Courier New"', 'Courier', 'monospace'],
        display: ['"Inter"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
