/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        thrifty: {
          50: '#f2fbf7',
          100: '#e1f7ed',
          200: '#c5eedd',
          300: '#99dfc4',
          400: '#64c8a5',
          500: '#3caa88',
          600: '#2d8b6f',
          700: '#266f5a',
          800: '#22594a',
          900: '#1e493e',
        },
        vintage: {
          light: '#fdfbf7',
          warm: '#f7f2ea',
          accent: '#d97706',
          dark: '#2c2523',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}

