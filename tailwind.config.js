/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#080808',
        surface: '#111111',
        'surface-raised': '#191919',
        
        primary: '#fafafa',
        secondary: '#aaaAAA',
        muted: '#888888',
        
        accent: '#ffffff',
        'accent-hover': '#dddddd',
        
        border: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans:    ['Geist Variable', '-apple-system', 'system-ui', 'sans-serif'],
        display: ['"Geist Variable"', 'sans-serif'],
      },
      backdropBlur: {
        'xs': '2px',
        '2xl': '40px',
        '3xl': '64px',
      },
      borderRadius: {
        'sm': '4px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '24px',
      },
    },
  },
  plugins: [],
}
