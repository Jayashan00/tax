/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const tone = (n) => ({ DEFAULT: v(n), soft: v(`${n}-soft`), ink: v(`${n}-ink`) });

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Atkinson Hyperlegible Next Variable"', '"Noto Sans Sinhala Variable"', '"Noto Sans Tamil Variable"', 'system-ui', 'sans-serif'],
      },
      colors: {
        bg: v('bg'),
        surface: { DEFAULT: v('surface'), 2: v('surface-2') },
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        ink: v('text'),
        muted: v('muted'),
        faint: v('faint'),
        brand: { DEFAULT: v('brand'), solid: v('brand-solid'), strong: v('brand-strong'), soft: v('brand-soft'), ink: v('brand-ink') },
        'on-brand': v('on-brand'),
        accent: tone('accent'),
        good: tone('good'),
        warn: tone('warn'),
        serious: tone('serious'),
        critical: tone('critical'),
        side: { DEFAULT: v('side'), text: v('side-text'), muted: v('side-muted'), line: v('side-line') },
      },
      boxShadow: {
        pop: '0 12px 32px -8px rgb(29 22 71 / 0.28), 0 2px 6px rgb(29 22 71 / 0.08)',
        slip: '0 18px 40px -18px rgb(29 22 71 / 0.45)',
      },
      keyframes: {
        'pop-in': { from: { opacity: '0', transform: 'translateY(6px) scale(.98)' }, to: { opacity: '1', transform: 'none' } },
        'slide-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        stamp: { '0%': { opacity: '0', transform: 'rotate(-6deg) scale(1.6)' }, '60%': { opacity: '1', transform: 'rotate(-6deg) scale(.94)' }, '100%': { opacity: '1', transform: 'rotate(-6deg) scale(1)' } },
        pulse2: { '0%,100%': { opacity: '1' }, '50%': { opacity: '.35' } },
      },
      animation: {
        'pop-in': 'pop-in .16s ease-out',
        'slide-in': 'slide-in .22s cubic-bezier(.2,.8,.2,1)',
        stamp: 'stamp .35s cubic-bezier(.2,.9,.3,1.2) both',
        pulse2: 'pulse2 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
