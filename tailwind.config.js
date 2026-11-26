/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        court: {
          950: '#060b08',
          900: '#0b1410',
          850: '#111f1a',
          800: '#162923',
          750: '#1c342c',
          700: '#223d34',
          600: '#2e5347',
          500: '#3e6f5f',
        },
        gator: {
          lime: '#a3e635',
          'lime-hover': '#bef264',
          'lime-dim': 'rgba(163, 230, 53, 0.15)',
          orange: '#fb923c',
          'orange-hover': '#fdba74',
          'orange-dim': 'rgba(251, 146, 60, 0.15)',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'lime-glow': '0 0 20px -3px rgba(163, 230, 53, 0.25)',
        'orange-glow': '0 0 20px -3px rgba(251, 146, 60, 0.25)',
      }
    },
  },
  plugins: [],
}
