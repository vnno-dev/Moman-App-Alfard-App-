/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
        display: [
          '"Outfit"',
          '"Plus Jakarta Sans"',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        canvas: '#F4F6F8',
        surface: '#FFFFFF',
        subtle: '#EEF1F4',
        line: '#D5DCE4',
        'line-muted': '#E6EBF0',
        ink: {
          DEFAULT: '#17202A',
          secondary: '#475569',
          muted: '#64748B',
        },
        brand: {
          DEFAULT: '#1E3A5F',
          hover: '#162C49',
          soft: '#EAF0F6',
          line: '#9CB4CE',
          link: '#1D4ED8',
        },
        income: {
          DEFAULT: '#166534',
          soft: '#ECF7EE',
          line: '#B8DFC0',
        },
        expense: {
          DEFAULT: '#B91C1C',
          soft: '#FDF2F2',
          line: '#F2C6C6',
        },
        warn: {
          DEFAULT: '#92400E',
          soft: '#FEF7E6',
          line: '#EDD08B',
        },
        danger: {
          DEFAULT: '#991B1B',
          soft: '#FDECEC',
          line: '#E5A4A4',
        },
      },
    },
  },
  plugins: [],
};
