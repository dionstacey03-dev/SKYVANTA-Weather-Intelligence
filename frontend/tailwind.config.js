/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--background) / <alpha-value>)',
        foreground: 'hsl(var(--foreground) / <alpha-value>)',
        card: 'hsl(var(--card) / <alpha-value>)',
        'card-foreground': 'hsl(var(--card-foreground) / <alpha-value>)',
        muted: 'hsl(var(--muted) / <alpha-value>)',
        'muted-foreground': 'hsl(var(--muted-foreground) / <alpha-value>)',
        border: 'hsl(var(--border) / <alpha-value>)',
        input: 'hsl(var(--input) / <alpha-value>)',
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary) / <alpha-value>)',
          foreground: 'hsl(var(--secondary-foreground) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive) / <alpha-value>)',
          foreground: 'hsl(var(--destructive-foreground) / <alpha-value>)',
        },
        ring: 'hsl(var(--ring) / <alpha-value>)',
        skyvanta: {
          navy: '#071427',
          deep: '#0B1F3A',
          cyan: '#22D3EE',
          violet: '#8B5CF6',
          mist: '#E8F4FF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'ui-sans-serif', 'sans-serif'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 4px)',
        sm: 'calc(var(--radius) - 8px)',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(34,211,238,.18), 0 12px 48px -16px rgba(34,211,238,.35)',
        panel: '0 18px 60px -28px rgba(3, 12, 30, .65)',
      },
      backgroundImage: {
        'sky-glow': 'radial-gradient(1200px 600px at 15% -10%, rgba(34,211,238,.20), transparent 60%), radial-gradient(900px 500px at 95% 0%, rgba(139,92,246,.18), transparent 55%)',
        'aurora': 'linear-gradient(120deg, rgba(34,211,238,.16), rgba(139,92,246,.12), transparent)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        'pulse-soft': { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        'drift': { '0%': { transform: 'translateX(-4px)' }, '100%': { transform: 'translateX(4px)' } },
        'rain-fall': { '0%': { transform: 'translateY(-20px)', opacity: '0' }, '30%': { opacity: '.8' }, '100%': { transform: 'translateY(120px)', opacity: '0' } },
      },
      animation: {
        'fade-up': 'fade-up .45s ease-out both',
        'pulse-soft': 'pulse-soft 3s ease-in-out infinite',
        'drift': 'drift 6s ease-in-out infinite alternate',
        'rain-fall': 'rain-fall 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
