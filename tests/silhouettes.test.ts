import { describe, expect, it } from 'vitest';
import {
  buildFarPathData,
  computeSilhouetteShiftPercent,
  SILHOUETTE_SPECS,
} from '../src/components/TransitEngine/silhouettes';
import { DEPTH_COEFFICIENTS } from '../src/lib/tokens';

describe('M3-T02 silhouette parallax layers', () => {
  it('defines far, mid, and near layers ordered by token depth coefficients', () => {
    expect(SILHOUETTE_SPECS.map((s) => s.name)).toEqual(['far', 'mid', 'near']);
    expect(SILHOUETTE_SPECS[0]?.depth).toBe(DEPTH_COEFFICIENTS.bg);
    expect(SILHOUETTE_SPECS[1]?.depth).toBe(DEPTH_COEFFICIENTS.mid2);
    expect(SILHOUETTE_SPECS[2]?.depth).toBe(DEPTH_COEFFICIENTS.near);

    const farShift = Math.abs(computeSilhouetteShiftPercent(DEPTH_COEFFICIENTS.bg, 1));
    const midShift = Math.abs(computeSilhouetteShiftPercent(DEPTH_COEFFICIENTS.mid2, 1));
    const nearShift = Math.abs(computeSilhouetteShiftPercent(DEPTH_COEFFICIENTS.near, 1));
    expect(farShift).toBeLessThan(midShift);
    expect(midShift).toBeLessThan(nearShift);
    expect(nearShift).toBeLessThanOrEqual(30);
    expect(computeSilhouetteShiftPercent(DEPTH_COEFFICIENTS.near, 0)).toBe(-0);
  });

  it('builds a closed single-path SVG silhouette for the far layer', () => {
    const path = buildFarPathData();
    expect(path.startsWith('M 0 360')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(SILHOUETTE_SPECS[0]?.zIndex).toBe(1);
    expect(SILHOUETTE_SPECS[1]?.zIndex).toBe(2);
    expect(SILHOUETTE_SPECS[2]?.zIndex).toBe(3);
  });
});
