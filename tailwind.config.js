/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#4855ED',
          navy: '#0F172A',
          bg: '#F6F7FB',
          green: '#16A34A',
          orange: '#F59E0B',
          red: '#DC2626',
          gray: '#64748B',
        },
      },
      fontFamily: {
        sans: ['Inter Variable', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 5px rgba(25, 36, 74, 0.035), 0 1px 2px rgba(25, 36, 74, 0.02)',
        'card-hover': '0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -4px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};

