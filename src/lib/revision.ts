import { ACTIVE_TYPE_SYSTEM } from './type-systems';

export type RevisionMode = 'm4' | 'r1';

/**
 * Resolves whether the R1 visual/copy revision is active (`VITE_REV=r1`).
 * Defaults to M4 baseline (`false`) whenever unset.
 */
export function getActiveRevision(explicitRev?: string | boolean): RevisionMode {
  const raw =
    explicitRev !== undefined
      ? explicitRev
      : (import.meta as { env?: Record<string, string | boolean | undefined> }).env?.VITE_REV;
  return raw === 'r1' ? 'r1' : 'm4';
}

export function isR1Enabled(explicitRev?: string | boolean): boolean {
  return getActiveRevision(explicitRev) === 'r1';
}

/**
 * Applies `data-rev="r1"` and active typography token attribute onto `<html />`
 * only when `VITE_REV=r1`. Leaves M4 root untouched otherwise.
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
