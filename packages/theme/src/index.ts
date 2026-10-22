/**
 * Shared design tokens (placeholder).
 *
 * These are MINIMAL placeholder values required for compilation and basic
 * rendering only. The final design language and brand palette are defined in a
 * later design task per docs/design/03_Design_System.md. Tokens are plain data
 * (no CSS, no React) so they can be consumed by the web Tailwind preset and by
 * React Native styles alike.
 */

/** 8-point spacing scale (03_Design_System.md — Spacing Scale). */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 40,
  '3xl': 48,
  '4xl': 64,
} as const;

/** Border radius scale. */
export const radius = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 9999,
} as const;

/** Placeholder neutral palette (not final branding). */
export const colors = {
  background: '#ffffff',
  foreground: '#0a0a0a',
  muted: '#71717a',
  border: '#e4e4e7',
} as const;

export type Spacing = typeof spacing;
export type Radius = typeof radius;
export type Colors = typeof colors;
