/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17251f',
        forest: {
          DEFAULT: '#234c3b',
          light: '#2d634d',
          dark: '#19392c'
        },
        moss: '#8da58a',
        lime: {
          DEFAULT: '#d5e6a4',
          hover: '#e5f2c2'
        },
        cream: '#f5f4ed',
        paper: '#fffefa',
        muted: '#68756d',
        primary: {
          50: '#f4f7f4',
          100: '#e4ece4',
          200: '#c5d7c5',
          300: '#9dbba0',
          400: '#729c76',
          500: '#4c7c50',
          600: '#234c3b', // forest
          700: '#1b3d2f',
          800: '#17251f', // ink
          900: '#0e1713',
          950: '#070c0a'
        },
        secondary: {
          50: '#fafdf0',
          100: '#f4f9dc',
          200: '#eaf4be',
          300: '#d5e6a4', // lime
          400: '#bfd783',
          500: '#a3c261',
          600: '#819e46',
          700: '#627936',
          800: '#465628',
          900: '#2a341a'
        }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'sans-serif'],
        heading: ['Manrope', 'sans-serif'],
        manrope: ['Manrope', 'sans-serif']
      }
    }
  },
  plugins: []
}
