export type TypeSystemId = 'bricolage-instrument' | 'intertight-fraunces' | 'barlow-newsreader';

export interface TypeSystemSpec {
  id: TypeSystemId;
  name: string;
  licence: string;
  displaySans: {
    family: string;
    weights: string;
    trackingHero: string;
    leadingHero: string;
    fallbackAdjust: string;
  };
  proseSerif: {
    family: string;
    weights: string;
    leadingBody: string;
    measureCh: number;
    fallbackAdjust: string;
  };
  hudMono: {
    family: string;
    weights: string;
    trackingMeta: string;
    fallbackAdjust: string;
  };
  scale: {
    hero: string;
    display: string;
    lead: string;
    body: string;
    ui: string;
    meta: string;
  };
}

export const ACTIVE_TYPE_SYSTEM: TypeSystemId = 'intertight-fraunces';

export const TYPE_SYSTEMS: readonly TypeSystemSpec[] = [
  {
    id: 'bricolage-instrument',
    name: '01 · Bricolage Grotesque + Instrument Serif',
    licence: 'SIL OFL 1.1 (Self-hosted Fontsource)',
    displaySans: {
      family: "'Bricolage Grotesque Variable', 'Bricolage Fallback', system-ui, sans-serif",
      weights: '300–700 (Variable)',
      trackingHero: '-0.045em',
      leadingHero: '0.94',
      fallbackAdjust: '97%',
    },
    proseSerif: {
      family: "'Instrument Serif', 'Instrument Serif Fallback', Georgia, serif",
      weights: '400 Regular & Italic',
      leadingBody: '1.62',
      measureCh: 64,
      fallbackAdjust: '91%',
    },
    hudMono: {
      family: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
      weights: '400–600 (Variable)',
      trackingMeta: '0.16em',
      fallbackAdjust: '100%',
    },
    scale: {
      hero: 'clamp(2.75rem, 6vw, 5.75rem)',
      display: 'clamp(1.85rem, 3.8vw, 3.25rem)',
      lead: 'clamp(1.35rem, 2.2vw, 1.9rem)',
      body: 'clamp(1.0625rem, 1.25vw, 1.25rem)',
      ui: '0.875rem',
      meta: '0.6875rem',
    },
  },
  {
    id: 'intertight-fraunces',
    name: '02 · Inter Tight + Fraunces',
    licence: 'SIL OFL 1.1 (Self-hosted Fontsource)',
    displaySans: {
      family: "'Inter Tight Variable', 'Inter Tight Fallback', system-ui, sans-serif",
      weights: '300–700 (Variable)',
      trackingHero: '-0.055em',
      leadingHero: '0.92',
      fallbackAdjust: '96%',
    },
    proseSerif: {
      family: "'Fraunces Variable', 'Fraunces Fallback', Georgia, serif",
      weights: '300–600 (Variable & Italic)',
      leadingBody: '1.65',
      measureCh: 64,
      fallbackAdjust: '104%',
    },
    hudMono: {
      family: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
      weights: '400–600 (Variable)',
      trackingMeta: '0.18em',
      fallbackAdjust: '100%',
    },
    scale: {
      hero: 'clamp(2.75rem, 6vw, 5.75rem)',
      display: 'clamp(1.85rem, 3.8vw, 3.25rem)',
      lead: 'clamp(1.25rem, 2vw, 1.75rem)',
      body: 'clamp(1rem, 1.15vw, 1.125rem)',
      ui: '0.875rem',
      meta: '0.6875rem',
    },
  },
  {
    id: 'barlow-newsreader',
    name: '03 · Barlow + Newsreader',
    licence: 'SIL OFL 1.1 (Self-hosted Fontsource)',
    displaySans: {
      family: "'Barlow', 'Barlow Fallback', system-ui, sans-serif",
      weights: '300, 400, 500, 600',
      trackingHero: '-0.035em',
      leadingHero: '0.95',
      fallbackAdjust: '94%',
    },
    proseSerif: {
      family: "'Newsreader Variable', 'Newsreader Fallback', Georgia, serif",
      weights: '300–600 (Variable & Italic)',
      leadingBody: '1.65',
      measureCh: 64,
      fallbackAdjust: '96%',
    },
    hudMono: {
      family: "'JetBrains Mono', 'JetBrains Mono Fallback', monospace",
      weights: '400–600 (Variable)',
      trackingMeta: '0.17em',
      fallbackAdjust: '100%',
    },
    scale: {
      hero: 'clamp(2.75rem, 6vw, 5.75rem)',
      display: 'clamp(1.85rem, 3.8vw, 3.25rem)',
      lead: 'clamp(1.25rem, 2vw, 1.75rem)',
      body: 'clamp(1rem, 1.15vw, 1.125rem)',
      ui: '0.875rem',
      meta: '0.6875rem',
    },
  },
];

export function isDevTypeRoute(isDev: boolean, pathname: string | undefined): boolean {
  return Boolean(isDev && pathname && pathname.replace(/\/+$/, '') === '/dev/type');
}
