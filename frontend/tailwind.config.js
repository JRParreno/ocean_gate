/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Seafarer theme colors: Blue, Yellow, Red
        ocean: {
          blue: {
            light: '#3b82f6',
            DEFAULT: '#1e40af',
            dark: '#1e3a8a',
            darker: '#1e293b',
          },
          yellow: {
            light: '#fbbf24',
            DEFAULT: '#f59e0b',
            dark: '#d97706',
          },
          red: {
            light: '#ef4444',
            DEFAULT: '#dc2626',
            dark: '#b91c1c',
          },
        },
        // Direct color aliases for easier use
        'ocean-blue': '#1e40af',
        'ocean-blue-dark': '#1e3a8a',
        'ocean-yellow': '#f59e0b',
        'ocean-yellow-dark': '#d97706',
        'ocean-red': '#dc2626',
        'ocean-red-dark': '#b91c1c',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}

