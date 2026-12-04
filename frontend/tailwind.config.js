import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";

/*
 * Three-color system: slate (neutral), blue (accent), red (danger).
 * Other Tailwind hues are folded into these so a stray class can never
 * reintroduce a fourth color. `gray` is aliased to `slate` so the app
 * has one neutral scale instead of two slightly different ones.
 */
const neutral = colors.slate;
const accent = colors.blue;
const danger = colors.red;

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "./index.html",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        gray: neutral,
        zinc: neutral,
        neutral: neutral,
        stone: neutral,
        indigo: accent,
        sky: accent,
        cyan: accent,
        violet: accent,
        purple: accent,
        green: accent,
        emerald: accent,
        teal: accent,
        orange: neutral,
        amber: neutral,
        yellow: neutral,
        rose: danger,
        pink: danger,
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: accent[700],
          light: accent[50],
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
          hover: neutral[200],
          light: neutral[100],
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        /* Status scale — the only colors allowed to carry meaning */
        status: {
          info: 'hsl(var(--status-info))',
          'info-tint': 'hsl(var(--status-info-tint))',
          positive: 'hsl(var(--status-positive))',
          'positive-tint': 'hsl(var(--status-positive-tint))',
          caution: 'hsl(var(--status-caution))',
          'caution-tint': 'hsl(var(--status-caution-tint))',
          critical: 'hsl(var(--status-critical))',
          'critical-tint': 'hsl(var(--status-critical-tint))',
          neutral: 'hsl(var(--status-neutral))',
          'neutral-tint': 'hsl(var(--status-neutral-tint))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar-background))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))'
        }
      },
      fontFamily: {
        display: ['Geist', 'Segoe UI', 'system-ui', 'sans-serif'],
        sans: ['Geist', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
      },
      letterSpacing: {
        tighter: '-0.028em',
        tight: '-0.018em',
      },
      /* Softer, neutral shadow scale. Borders do most of the work;
         shadows are reserved for things that float (menus, modals). */
      boxShadow: {
        sm: '0 1px 2px 0 rgb(15 23 42 / 0.04)',
        DEFAULT: '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.04)',
        md: '0 4px 8px -2px rgb(15 23 42 / 0.06), 0 2px 4px -2px rgb(15 23 42 / 0.04)',
        lg: '0 8px 16px -4px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.04)',
        xl: '0 16px 32px -8px rgb(15 23 42 / 0.12), 0 4px 8px -4px rgb(15 23 42 / 0.04)',
        '2xl': '0 24px 48px -12px rgb(15 23 42 / 0.18)',
        'elev-1': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 2px 4px -1px hsl(var(--shadow-color) / 0.05)',
        'elev-2': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 4px 8px -2px hsl(var(--shadow-color) / 0.06), 0 12px 24px -10px hsl(var(--shadow-color) / 0.10)',
        'elev-3': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 8px 16px -4px hsl(var(--shadow-color) / 0.08), 0 28px 56px -20px hsl(var(--shadow-color) / 0.20)',
      },
      /* Tighter, consistent corners: controls 8px, cards 12px max */
      borderRadius: {
        sm: '0.25rem',
        md: '0.375rem',
        lg: 'var(--radius)',
        xl: '0.75rem',
        '2xl': '0.75rem',
        '3xl': '0.75rem',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0'
          },
          to: {
            height: 'var(--radix-accordion-content-height)'
          }
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)'
          },
          to: {
            height: '0'
          }
        }
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out'
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
