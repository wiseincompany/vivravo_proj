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
          // Main Color (다크 네이비 블랙): https://docs 참고
          DEFAULT: '#020712',
          // slightly darker/lighter variants for hover/accents
          dark: '#01040B',
          light: '#0B1220',
        },
        point: {
          DEFAULT: '#FBBF24',
          dark: '#F59E0B',
          light: '#FCD34D',
        },
      },
    },
  },
  plugins: [],
}
