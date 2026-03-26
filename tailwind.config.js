/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fredoka", "system-ui", "sans-serif"],
        body: ["Nunito", "system-ui", "sans-serif"],
      },
      colors: {
        bubble: {
          pink: "#FF8FB7",
          mint: "#7FD8BE",
          sky: "#8EC5FF",
          cream: "#FFF5E6",
          grape: "#B388FF",
        },
      },
      boxShadow: {
        bubbly: "0 8px 0 rgba(0,0,0,0.08), 0 12px 32px rgba(255, 143, 183, 0.35)",
        card: "0 4px 0 rgba(0,0,0,0.06), 0 16px 40px rgba(142, 197, 255, 0.25)",
      },
      animation: {
        float: "float 3s ease-in-out infinite",
        pulseSoft: "pulseSoft 2s ease-in-out infinite",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.02)" },
        },
      },
    },
  },
  plugins: [],
};
