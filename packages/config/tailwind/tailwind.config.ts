import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './apps/web/src/**/*.{ts,tsx}',
    './packages/ui/src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf3',
          100: '#d6f5e1',
          500: '#127b4a',
          600: '#0f653d',
          700: '#0d5031',
          900: '#07291a',
        },
        ink: '#14213d',
        sand: '#f7f2ea',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"Avenir Next"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 16px 40px rgba(20, 33, 61, 0.10)',
      },
      borderRadius: {
        xl2: '1.5rem',
      },
    },
  },
  plugins: [],
};

export default config;
