/** Palette from the Minimalism & Swiss design system: navy + blue accent on a light slate background. */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Outfit', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
      colors: { ink: '#0F172A', accent: '#0369A1', surface: '#F8FAFC', line: '#E2E8F0', muted: '#475569', danger: '#DC2626' },
    },
  },
};
