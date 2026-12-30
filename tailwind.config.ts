import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  // hover: styles only on devices that can hover, so taps on phones don't leave elements stuck "hovered".
  future: { hoverOnlyWhenSupported: true },
  content: [
    './pages/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './app/**/*.{ts,tsx}',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      // Lato everywhere: every font-* family utility resolves to it.
      fontFamily: {
        sans: ['var(--font-lato)', 'sans-serif'],
        serif: ['var(--font-lato)', 'sans-serif'],
        mono: ['var(--font-lato)', 'sans-serif'],
      },
      fontSize: {
        xs: ['var(--fs-xs)', 'var(--lh-xs)'],
        sm: ['var(--fs-sm)', 'var(--lh-sm)'],
        base: ['var(--fs-sm)', 'var(--lh-sm)'],
        lg: ['var(--fs-lg)', 'var(--lh-lg)'],
        xl: ['var(--fs-lg)', 'var(--lh-lg)'],
        '2xl': ['var(--fs-lg)', 'var(--lh-lg)'],
        '3xl': ['var(--fs-lg)', 'var(--lh-lg)'],
        '4xl': ['var(--fs-lg)', 'var(--lh-lg)'],
        '5xl': ['var(--fs-lg)', 'var(--lh-lg)'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        action: {
          create: 'hsl(var(--action-create))',
          edit: 'hsl(var(--action-edit))',
          save: 'hsl(var(--action-save))',
          delete: 'hsl(var(--action-delete))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};

export default config;
