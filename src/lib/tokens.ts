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

export const R1_PALETTE = {
  obsidian: '#07080b',
  elevated: '#0d1017',
  inkPrimary: '#eef2f4',
  inkMuted: '#8d98a1',
  warmGold: '#f0c48a',
  stationAmber: '#ffaa00',
  signalGreen: '#2dc653',
  stationCoral: '#ff8a96',
  stationHorizon: '#5fe6ff',
  ticketCream: '#f5f0e8',
  ticketInk: '#0d1117',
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

export const GSAP_EASINGS = {
  outExpo: 'expo.out',
  inExpo: 'expo.in',
  sineInOut: 'sine.inOut',
  none: 'none',
} as const;

export const DEPTH_COEFFICIENTS = {
  bg: 0.02,
  mid1: 0.06,
  mid2: 0.12,
  near: 0.22,
  frame: 0.0,
} as const;

export const Z_LAYERS = {
  sky: 0,
  silhouettesFar: 1,
  silhouettesMid: 2,
  silhouettesNear: 3,
  pulse: 4,
  flood: 5,
  particles: 6,
  narration: 7,
  window: 8,
  hud: 100,
  dimmer: 140,
  panel: 150,
  loader: 1000,
  skipLink: 2000,
} as const;

export const PARALLAX_PHYSICS = {
  maxDisplacementPx: 24,
  lerpFactor: 0.08,
  settleThreshold: 0.001,
  maxTiltDeg: 25,
} as const;

export const TRANSIT_TIMINGS = {
  radarPulseMs: 1800,
  radarRevealWidthPx: 80,
  paintFloodMs: 1200,
  narrationFadeInMs: 600,
  narrationHoldMinMs: 2000,
  narrationFadeOutMs: 400,
} as const;
