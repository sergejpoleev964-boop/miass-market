/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { brand: '#1769d2' },
      fontFamily: { sans: ['Arial', 'sans-serif'] },
    },
  },
  plugins: [],
};
