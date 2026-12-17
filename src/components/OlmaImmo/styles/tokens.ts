/**
 * OLMART — Olma Immo Visual Foundation & Design Tokens
 *
 * Tokens sémantiques scopés dans `.olma-immo-scope`, alignés sur
 * `design-system/immo/DESIGN.md` (direction Soft-UI Immobilier Mobile-First).
 *
 * - Surfaces glacées : #F7F9FC (Blanc glacé) / #FFFFFF (Cartes flottantes) / #EDF2FA (Creusé)
 * - Encre & CTA : #0D2B5B (Bleu nuit profond) / #0B1A33 (Encre marine) / #52637A (Ardoise froide)
 * - Accent dynamique : #1565F6 (Bleu cobalt électrique)
 */

export const olmaTokens = {
  colors: {
    brand: {
      primary: 'var(--olma-brand-primary, #0D2B5B)',
      primaryDark: 'var(--olma-brand-primary-dark, #081E42)',
      primaryLight: 'var(--olma-brand-primary-light, #193F7A)',
      secondary: 'var(--olma-brand-secondary, #475870)',
      accent: 'var(--olma-brand-accent, #1565F6)',
      accentSoft: 'var(--olma-brand-accent-soft, #E7F0FD)',
      highlight: 'var(--olma-brand-highlight, #1565F6)',
      highlightLight: 'var(--olma-brand-highlight-light, #F7F9FC)',
    },
    background: {
      base: 'var(--olma-bg-base, #F7F9FC)',
      subtle: 'var(--olma-bg-subtle, #EDF2FA)',
      muted: 'var(--olma-bg-muted, #EDF2FA)',
      dark: 'var(--olma-bg-dark, #081E42)',
    },
    surface: {
      default: 'var(--olma-surface-default, #FFFFFF)',
      subtle: 'var(--olma-surface-subtle, #F7F9FC)',
      raised: 'var(--olma-surface-raised, #FFFFFF)',
      muted: 'var(--olma-surface-muted, #EDF2FA)',
      dark: 'var(--olma-surface-dark, #0D2B5B)',
    },
    border: {
      subtle: 'var(--olma-border-subtle, #E8EFF8)',
      default: 'var(--olma-border-default, #DCE5F2)',
      strong: 'var(--olma-border-strong, #C3D2E6)',
      focus: 'var(--olma-border-focus, #1565F6)',
      accent: 'var(--olma-border-accent, #1565F6)',
    },
    text: {
      primary: 'var(--olma-text-primary, #0B1A33)',
      secondary: 'var(--olma-text-secondary, #52637A)',
      muted: 'var(--olma-text-muted, #475870)',
      subtle: 'var(--olma-text-subtle, #52637A)',
      inverse: 'var(--olma-text-inverse, #FFFFFF)',
      highlight: 'var(--olma-text-highlight, #1565F6)',
      accent: 'var(--olma-text-accent, #104FC4)',
    },
    semantic: {
      success: 'var(--olma-semantic-success, #0F7A4D)',
      successLight: 'var(--olma-semantic-success-light, #EAF8F1)',
      warning: 'var(--olma-semantic-warning, #B45309)',
      warningLight: 'var(--olma-semantic-warning-light, #FEF3C7)',
      danger: 'var(--olma-semantic-danger, #B91C1C)',
      dangerLight: 'var(--olma-semantic-danger-light, #FEF2F2)',
      info: 'var(--olma-semantic-info, #1565F6)',
      infoLight: 'var(--olma-semantic-info-light, #E7F0FD)',
    },
  },
  typography: {
    fontFamily: {
      display: 'var(--olma-font-display, "Plus Jakarta Sans", "Cairo", system-ui, sans-serif)',
      sans: 'var(--olma-font-sans, "Plus Jakarta Sans", "Cairo", system-ui, sans-serif)',
    },
    scale: {
      hero: 'clamp(1.75rem, 3.5vw, 2.5rem)',
      display: 'clamp(1.375rem, 2.5vw, 1.875rem)',
      h1: '1.5rem',
      h2: '1.1875rem',
      h3: '1.0625rem',
      h4: '0.9375rem',
      bodyLead: '0.9375rem',
      body: '0.875rem',
      bodySmall: '0.8125rem',
      caption: '0.75rem',
      badge: '0.75rem',
    },
    lineHeight: {
      tight: 1.15,
      display: 1.25,
      normal: 1.5,
      relaxed: 1.6,
    },
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.5rem',
    '2xl': '2rem',
    '3xl': '3rem',
    '4xl': '4rem',
  },
  radius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
    xl: '1.125rem',
    '2xl': '1.375rem',
    '3xl': '1.625rem',
    full: '9999px',
  },
  shadows: {
    subtle: 'var(--olma-shadow-subtle, 0 2px 8px rgba(13, 43, 91, 0.06))',
    card: 'var(--olma-shadow-card, 0 14px 34px -10px rgba(13, 43, 91, 0.12))',
    floating: 'var(--olma-shadow-floating, 0 14px 28px -6px rgba(13, 43, 91, 0.42))',
  },
  transitions: {
    fast: '160ms cubic-bezier(0.22, 1, 0.36, 1)',
    normal: '220ms cubic-bezier(0.22, 1, 0.36, 1)',
    slow: '300ms cubic-bezier(0.22, 1, 0.36, 1)',
  },
} as const;

export type OlmaTokens = typeof olmaTokens;
