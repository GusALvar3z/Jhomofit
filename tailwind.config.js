/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#FF5722",
          hover: "#F4511E",
          light: "#FF7043",
        },
        dark: {
          DEFAULT: "#0F0F12",
          card: "#18181B",
          border: "#27272A",
          muted: "#71717A",
        }
      },
    },
  },
  plugins: [],
};
