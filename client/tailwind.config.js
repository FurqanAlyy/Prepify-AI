const brick = {
  50: '#fff4ed', 100: '#fbe4d5', 200: '#f5c5aa', 300: '#eca182',
  400: '#df805e', 500: '#b44e31', 600: '#a33e25', 700: '#88301f',
  800: '#702b1d', 900: '#54251a', 950: '#32150f',
};
const earth = {
  50: '#f6f2e9', 100: '#eee8dc', 200: '#dcd4c5', 300: '#c6bbaa',
  400: '#a39886', 500: '#786d60', 600: '#61574c', 700: '#4e453b',
  800: '#39332d', 900: '#292520', 950: '#1c1916',
};
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: brick,
        accent: brick,
        secondary: earth,
        earth,
        gray: earth,
        neutral: earth,
        canvas: 'rgb(var(--canvas) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        inset: 'rgb(var(--inset) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':  'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: {
          '0%':   { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',     opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};

