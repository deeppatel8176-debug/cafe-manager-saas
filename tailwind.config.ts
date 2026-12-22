import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        cafe: {
          50: "#FFF8EC",
          100: "#F8EFE0",
          200: "#E3E7DF",
          300: "#CBD3C2",
          400: "#9CA892",
          500: "#656D5E",
          600: "#4D5547",
          700: "#3F6212",
          800: "#263B0B",
          900: "#1A2E05",
          950: "#111F03",
        },
        oat: {
          50: "#FFF8EC",
          100: "#F8EFE0",
          200: "#E3E7DF",
          300: "#CBD3C2",
          400: "#9CA892",
          500: "#656D5E",
          600: "#4D5547",
          700: "#384032",
          800: "#262C21",
          900: "#1A2E05",
        },
        matcha: {
          50: "#F7FEE7",
          100: "#ECFCCB",
          200: "#D9F99D",
          300: "#BEF264",
          400: "#84CC16",
          500: "#65A30D",
          600: "#4D7C0F",
          700: "#3F6212",
          800: "#365314",
          900: "#1A2E05",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [],
};
export default config;

