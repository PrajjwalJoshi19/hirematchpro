/** @type {import('tailwindcss').Config} */
export default {
  // content: tells Tailwind which files to scan for class names
  // It only includes CSS for classes it finds in these files
  // Without this, Tailwind would include ALL utility classes = 3MB+ CSS file
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Extending the default Tailwind theme with our custom design system colors
      // These match the exact hex codes in our UI design specification
      colors: {
        brand: {
          bg: '#06050E',           // page background
          surface: '#100F1C',      // primary cards and panels
          elevated: '#1A1830',     // hover states and secondary surfaces
          modal: '#252340',        // elevated dropdowns and modals
          border: '#2D2B4E',       // default borders
          borderSubtle: '#1E1C36', // subtle borders
        },
        violet: {
          primary: '#8B5CF6',      // primary brand color
          bright: '#A78BFA',       // brighter accent
        },
        score: {
          high: '#22C55E',         // 80+ scores
          medium: '#F59E0B',       // 50-79 scores
          low: '#EF4444',          // below 50
        },
        text: {
          primary: '#FAFAFA',      // main readable text
          secondary: '#9CA3AF',    // subtext, labels
          muted: '#6B7280',        // disabled, placeholders
        },
        accent: '#F97316',         // warm orange, used sparingly
      },
      // Custom font family using the Outfit font we add in index.html
      fontFamily: {
        outfit: ['Outfit', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
