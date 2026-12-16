// Low shades are steel surfaces, higher shades carry the labels and chart accents.
const tones = {
  teal: ['#113536', '#194848', '#265955', '#5ce0cd'],
  orange: ['#38251c', '#50321e', '#674128', '#ff9a50'],
  amber: ['#362819', '#483521', '#684621', '#ffc166'],
  sky: ['#152f3c', '#1b4354', '#2b5268', '#84d4ff'],
  indigo: ['#202d40', '#2b3e58', '#375071', '#a7c7ff'],
  violet: ['#2c2841', '#3d3757', '#574874', '#cfbbff'],
  emerald: ['#112f2b', '#16443a', '#215d4c', '#6ee7b7']
}
const accents = Object.fromEntries(
  Object.entries(tones).map(([name, [low, mid, edge, ink]]) => [
    name,
    { 50: low, 100: mid, 200: edge, 300: ink, 700: ink, 800: ink, 900: ink }
  ])
)
const labels = Object.fromEntries(
  Object.entries(tones).map(([name, [, , , ink]]) => [name, { 500: ink, 600: ink }])
)
export default {
  content: ['./index.html', './src/**/*.js'],
  theme: {
    extend: {
      colors: {
        ...accents,
        slate: {
          50: '#111c24',
          100: '#0c151c',
          200: '#35434e',
          300: '#c6d2da',
          400: '#95a9b8',
          500: '#a7b8c6',
          600: '#c8d4dd',
          700: '#d7e2e9',
          800: '#e7edf1',
          900: '#fffaf2'
        }
      },
      textColor: { ...labels, rose: { 600: '#ff8790' } },
      backgroundColor: { white: '#18242d', slate: { 700: '#3a5060', 800: '#2a3b48', 900: '#0c151b' } },
      borderColor: { slate: { 100: '#30404c', 300: '#516776', 700: '#405565', 800: '#34434c' } },
      divideColor: { slate: { 100: '#30404c' } },
      gradientColorStops: { white: '#18242d' },
      fontFamily: { sans: ['"Inter Variable"', 'sans-serif'] },
      boxShadow: { '2xs': '0 2px 6px rgba(18,43,53,.04)', xs: '0 2px 4px rgba(18,43,53,.07)' }
    }
  }
}
