/** @type {import('tailwindcss').Config} */
export default {
  future: {
    hoverOnlyWhenSupported: true,
  },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        heritage: {
          ink: '#12100E',
          leather: '#1C1815',
          walnut: '#26201B',
          espresso: '#312923',
          ivory: '#F3EBDD',
          parchment: '#B5A895',
          muted: '#8C7F6D',
          brass: '#C89D54',
          brassHover: '#D8B06A',
          oxblood: '#9E2A2B',
          oxbloodSoft: '#451617',
          sage: '#4E9F6E',
          sageSoft: '#193123',
          amber: '#D48C2E',
        },
      },
      transitionTimingFunction: {
        'heritage-out': 'cubic-bezier(0.23, 1, 0.32, 1)',
        'heritage-drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
    },
  },
  plugins: [],
}
