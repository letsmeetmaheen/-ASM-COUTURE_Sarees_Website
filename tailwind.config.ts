import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        burgundy: { DEFAULT: "#5B1A2B", deep: "#3E0F1C", soft: "#7A2A3F" },
        gold: { DEFAULT: "#C9A66B", light: "#E3CFA4", deep: "#A8834A" },
        ivory: { DEFAULT: "#FAF6EF", warm: "#F4EDE1" },
        beige: { DEFAULT: "#E9DFD0", dark: "#D8C9B3" },
        espresso: { DEFAULT: "#3B2A22", soft: "#5C463B" },
        rosegold: "#B76E79",
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Noto Serif Bengali"', "Georgia", "serif"],
        sans: ['"Jost"', '"Noto Serif Bengali"', "system-ui", "sans-serif"],
      },
      letterSpacing: { couture: "0.32em" },
      transitionTimingFunction: { silk: "cubic-bezier(0.22, 1, 0.36, 1)" },
    },
  },
  plugins: [],
} satisfies Config;
