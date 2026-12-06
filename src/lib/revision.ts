import { ACTIVE_TYPE_SYSTEM } from './type-systems';

export type RevisionMode = 'm4' | 'r1';

/**
 * Resolves the active visual/copy revision.
 * R1 ("Neighbourhood Express") is the canonical active direction;
 * pass `VITE_REV=m4` only when comparing against the archived M4 baseline.
 */
export function getActiveRevision(explicitRev?: string | boolean): RevisionMode {
  const raw =
    explicitRev !== undefined
      ? explicitRev
      : (import.meta as { env?: Record<string, string | boolean | undefined> }).env?.VITE_REV;
  return raw === 'm4' ? 'm4' : 'r1';
}

export function isR1Enabled(explicitRev?: string | boolean): boolean {
  return getActiveRevision(explicitRev) === 'r1';
}

/**
 * Applies `data-rev="r1"` and active typography token attribute onto `<html />`
 * when R1 is active. Clears them cleanly when `VITE_REV=m4` is requested.
 */
export function applyRevisionRootAttributes(
  doc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
  explicitRev?: string | boolean,
): RevisionMode {
  const mode = getActiveRevision(explicitRev);
  const rootEl = doc?.documentElement;
  if (rootEl && 'dataset' in rootEl) {
    if (mode === 'r1') {
      rootEl.dataset.rev = 'r1';
      rootEl.dataset.typeSystem = ACTIVE_TYPE_SYSTEM;
    } else {
      delete rootEl.dataset.rev;
      delete rootEl.dataset.typeSystem;
    }
  }
  return mode;
}
