import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0f4aa3",
        accent: "#f0c13e",
        ruby: "#b22d3a",
        ink: "#111827",
        soft: "#f8fafc"
      }
    }
  },
  plugins: []
};

export default config;
