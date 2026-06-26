/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          light: '#1e293b',
          DEFAULT: '#0f172a',
          dark: '#020617',
        },
        accent: {
          light: '#3b82f6',
          DEFAULT: '#2563eb',
          dark: '#1d4ed8',
        },
        cream: {
          light: '#f8fafc',
          DEFAULT: '#ffffff',
          dark: '#e2e8f0',
        },
        charcoal: {
          light: '#64748b',
          DEFAULT: '#0B1528',
          dark: '#060b16',
        }
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Outfit"', '"Plus Jakarta Sans"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
