/** @type {import('tailwindcss').Config} */
module.exports = {
  content: {
    relative: true,
    files: [
      './index.html',
      './pages/**/*.html',
      './src/partials/**/*.html',
      './src/js/**/*.js'
    ]
  },
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#b8462d',
          dark: '#91331f',
          light: '#f6dfd4'
        },
        cream: {
          DEFAULT: '#fffaf4',
          50: '#fffdfb',
          100: '#fff7ec',
          200: '#f7e9dc'
        },
        ink: {
          DEFAULT: '#2d211b',
          muted: '#7b6a60'
        },
        gold: '#e7a23b'
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif']
      },
      boxShadow: {
        card: '0 12px 32px rgba(69, 38, 24, 0.08)',
        warm: '0 18px 48px rgba(69, 38, 24, 0.12)'
      },
      borderRadius: {
        '4xl': '2rem'
      },
      maxWidth: {
        '8xl': '88rem'
      }
    }
  },
  plugins: []
};
