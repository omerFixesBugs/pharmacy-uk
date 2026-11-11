import type { Config } from "tailwindcss";
import { fontFamily } from "tailwindcss/defaultTheme";
import animate from "tailwindcss-animate";

/**
 * "Dispensary" theme: pharmacy-cross green, mint, cool white.
 *
 * Every color is a CSS variable defined in app/globals.css (shadcn convention),
 * so the palette can be retuned in one place without touching components.
 * Use semantic names in markup (bg-primary, text-muted-foreground, bg-success-soft),
 * never raw hex values.
 */
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" },
      screens: { "2xl": "1280px" }, // cap line length; generous side white space
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))", // crisp white
        foreground: "hsl(var(--foreground))", // ink
        primary: {
          DEFAULT: "hsl(var(--primary))", // dispensary green
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        // Green: "In Stock" badges, success toasts, confirmations.
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
          soft: "hsl(var(--success-soft))", // badge background
        },
        sale: "hsl(var(--sale))",
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))", // ~7:1 on white
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        // --radius is 0.75rem (= Tailwind's xl); shadcn components key off these.
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "calc(var(--radius) + 0.25rem)",
      },
      fontFamily: {
        // --font-sans is injected by next/font in app/layout.tsx (self-hosted, no layout shift).
        sans: ["var(--font-sans)", ...fontFamily.sans], // Atkinson Hyperlegible: body + product info
        display: ["var(--font-display)", ...fontFamily.sans], // Schibsted Grotesk: headings
      },
      boxShadow: {
        // Soft, green-tinted shadows read as "clean" rather than "heavy".
        soft: "0 1px 2px hsl(160 30% 15% / 0.05), 0 4px 16px hsl(160 30% 15% / 0.06)",
        lifted: "0 2px 4px hsl(160 30% 15% / 0.06), 0 14px 36px hsl(160 30% 15% / 0.12)",
      },
      transitionTimingFunction: {
        // Gentle ease-out used for every micro-interaction so motion feels consistent.
        smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [animate], // shadcn's enter/exit animation utilities (animate-in, fade-in, ...)
};

export default config;
