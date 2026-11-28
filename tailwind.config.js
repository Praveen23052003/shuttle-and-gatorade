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
          950: '#050507',
          900: '#09090b', // True sleek obsidian black
          850: '#121217', // Modern titanium card background
          800: '#181822', // Subtle secondary surface
          750: '#20202c', // Inset wells / inputs
          700: '#2a2a38', // Elegant neutral borders
          600: '#3b3b4f', // Interactive borders
          500: '#52526c',
        },
        gator: {
          orange: '#f97316',
          'orange-hover': '#fb923c',
          'orange-dim': 'rgba(249, 115, 22, 0.15)',
          amber: '#f59e0b',
          'amber-hover': '#fbbf24',
          sky: '#0ea5e9',
          'sky-hover': '#38bdf8',
          'sky-dim': 'rgba(14, 165, 233, 0.15)',
          lime: '#f97316', // Remapped to vibrant Gatorade orange
          'lime-hover': '#fb923c',
          'lime-dim': 'rgba(249, 115, 22, 0.15)',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'orange-glow': '0 0 25px -3px rgba(249, 115, 22, 0.4)',
        'lime-glow': '0 0 25px -3px rgba(249, 115, 22, 0.4)',
        'sky-glow': '0 0 25px -3px rgba(14, 165, 233, 0.4)',
      }
    },
  },
  plugins: [],
}
