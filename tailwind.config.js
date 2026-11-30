/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-base': '#0A0818',
        surface: '#14122F',
        'surface-raised': '#1B1845',
        'border-indigo': '#2D2A6E',
        primary: '#2B5FD0',
        accent: '#1EA7F0',
        'text-main': '#F1F3FA',
        muted: '#A0A5AE',

        // Token mappings matching the new palette
        midnight: '#0A0818',
        indigoSurface: '#14122F',
        deepIndigo: '#2D2A6E',
        royalBlue: '#2B5FD0',
        cyberBlue: '#1EA7F0',
        techGray: '#A0A5AE',
      },
      fontFamily: {
        sans: ['Montserrat', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 20px -3px rgba(30, 167, 240, 0.25)',
        'glow-lg': '0 0 30px -4px rgba(30, 167, 240, 0.4)',
        card: '0 4px 20px -2px rgba(0, 0, 0, 0.5)',
      }
    },
  },
  plugins: [],
}
