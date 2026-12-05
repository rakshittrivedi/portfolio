/**
 * Canonical design tokens mirrored from design.md § 2 and src/styles/tokens.css
 * for Canvas 2D and GSAP animations.
 */
export const PALETTE = {
  inkNavy: '#0d1117',
  stationYellow: '#ffcf2e',
  ledAmber: '#ffaa00',
  signalRed: '#e63946',
  signalGreen: '#2dc653',
  ticketCream: '#f5f0e8',
  white: '#ffffff',
} as const;

export const DURATIONS_MS = {
  instant: 80,
  fast: 200,
  mid: 400,
  slow: 800,
  cinematic: 1400,
} as const;

export const EASINGS = {
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  inExpo: 'cubic-bezier(0.7, 0, 0.84, 0)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

export const DEPTH_COEFFICIENTS = {
  bg: 0.02,
  mid1: 0.06,
  mid2: 0.12,
  near: 0.22,
  frame: 0.0,
} as const;
