import type { Config } from "tailwindcss";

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
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: '#004182', // Keeping specific hex overrides if needed, but variables are better
          light: '#e8f4f9',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
          hover: '#ea580c',
          light: '#ffedd5',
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
        display: ['Archivo', 'Helvetica Neue', 'Helvetica', 'sans-serif'],
        sans: ['Geist', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'SF Mono', 'Menlo', 'monospace'],
      },
      letterSpacing: {
        tighter: '-0.028em',
        tight: '-0.018em',
      },
      boxShadow: {
        'elev-1': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 2px 4px -1px hsl(var(--shadow-color) / 0.05)',
        'elev-2': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 4px 8px -2px hsl(var(--shadow-color) / 0.06), 0 12px 24px -10px hsl(var(--shadow-color) / 0.10)',
        'elev-3': '0 1px 1px hsl(var(--shadow-color) / 0.04), 0 8px 16px -4px hsl(var(--shadow-color) / 0.08), 0 28px 56px -20px hsl(var(--shadow-color) / 0.20)',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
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
