/** @type {import('tailwindcss').Config} */
module.exports = {
  content: {
    relative: true,
    files: [
      './index.html',
      './pages/**/*.html',
      './public/**/*.html',
      './src/partials/**/*.html',
      './src/js/**/*.js'
    ]
  },
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: 'rgb(var(--color-brand) / <alpha-value>)',
          dark: 'rgb(var(--color-brand-dark) / <alpha-value>)',
          light: 'rgb(var(--color-brand-light) / <alpha-value>)'
        },
        cream: {
          DEFAULT: 'rgb(var(--color-cream) / <alpha-value>)',
          50: 'rgb(var(--color-cream-50) / <alpha-value>)',
          100: 'rgb(var(--color-cream-100) / <alpha-value>)',
          200: 'rgb(var(--color-cream-200) / <alpha-value>)',
          300: 'rgb(var(--color-cream-300) / <alpha-value>)',
          400: 'rgb(var(--color-cream-400) / <alpha-value>)',
          500: 'rgb(var(--color-cream-500) / <alpha-value>)'
        },
        ink: {
          DEFAULT: 'rgb(var(--color-ink) / <alpha-value>)',
          muted: 'rgb(var(--color-muted) / <alpha-value>)',
          deep: 'rgb(var(--color-ink-deep) / <alpha-value>)'
        },
        gold: {
          DEFAULT: 'rgb(var(--color-gold) / <alpha-value>)',
          light: 'rgb(var(--color-gold-light) / <alpha-value>)'
        },
        line: 'rgb(var(--color-line) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        success: 'rgb(var(--color-success) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Arial', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif']
      },
      boxShadow: {
        card: '0 12px 32px rgb(69 38 24 / 8%)',
        warm: '0 18px 48px rgb(69 38 24 / 12%)',
        modal: '0 28px 80px rgb(35 20 13 / 25%)'
      },
      backgroundImage: {
        'warm-panel': 'radial-gradient(circle at 70% 25%, rgb(var(--color-gold) / .24), transparent 32%), linear-gradient(145deg, rgb(var(--color-brand-light)), rgb(var(--color-cream-100)))'
      },
      maxWidth: {
        page: 'var(--page-width)',
        '8xl': '88rem'
      },
      keyframes: {
        heroEnter: {
          from: { opacity: '0', transform: 'translateY(22px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        },
        cardAppear: {
          from: { opacity: '0', transform: 'translateY(12px) scale(.99)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' }
        },
        modalIn: {
          from: { opacity: '0', transform: 'translateY(12px) scale(.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' }
        },
        heartPop: {
          '0%': { transform: 'scale(.8)' },
          '65%': { transform: 'scale(1.18)' },
          '100%': { transform: 'scale(1)' }
        },
        unlockFade: {
          from: { opacity: '.5', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        'hero-enter': 'heroEnter .8s both',
        'hero-enter-delayed': 'heroEnter .8s .12s both',
        'hero-enter-late': 'heroEnter .8s .24s both',
        'card-appear': 'cardAppear .45s both',
        'modal-in': 'modalIn .25s ease both',
        'heart-pop': 'heartPop .24s ease',
        'unlock-fade': 'unlockFade .4s ease'
      }
    }
  },
  plugins: []
};
