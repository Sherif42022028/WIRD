/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wird: {
          bg: '#0B211B',
          deep: '#102A22',
          emerald: '#153B30',
          emeraldLight: '#1E5243',
          gold: '#C7A45B',
          goldSoft: '#D8BE83',
          ivory: '#F5F0E5',
          text: '#F7F4EB',
          muted: '#B9C5BD',
          parchment: '#FAF5E6',
        },
      },
      fontFamily: {
        arabic: ['Cairo', 'system-ui', 'sans-serif'],
        display: ['Amiri', 'Cairo', 'serif'],
        quran: ['KFGQPCUthmanicScriptHAFS', 'Amiri', 'serif'],
        latin: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
