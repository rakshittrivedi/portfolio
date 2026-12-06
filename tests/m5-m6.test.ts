import { describe, expect, it } from 'vitest';
import eegJson from '../content/architectures/eeg-rl.json';
import geoaiJson from '../content/architectures/geoai.json';
import lendiqJson from '../content/architectures/lendiq.json';
import neurospeakJson from '../content/architectures/neurospeak.json';
import stockJson from '../content/architectures/stock.json';
import urbaniqJson from '../content/architectures/urbaniq.json';
import { resolveNodeCoords } from '../src/components/ArchDiagram/ArchDiagram';
import { EEG_BAND_POWERS } from '../src/components/Workshop/panels/EEGPanel';
import { evaluateLendIqRules } from '../src/components/Workshop/panels/LendIQPanel';
import { rankUrbanZones, SAMPLE_URBAN_ZONES } from '../src/components/Workshop/panels/UrbanIQPanel';
import { parseArchData } from '../src/lib/content';

describe('M5 & M6 Interactive Architectures', () => {
  it('computes finite SVG bounding coordinates for diagram nodes', () => {
    const data = parseArchData(neurospeakJson);
    expect(data.nodes).toHaveLength(6);
    expect(data.edges).toHaveLength(5);
    expect(data.meta.facts).toEqual({
      cost: '< ₹5,500 vs ₹1 lakh+ market',
      prototypes: 2,
      award: '3rd place hackathon',
    });

    for (const node of data.nodes) {
      const coords = resolveNodeCoords(node);
      expect(coords.x).toBeGreaterThanOrEqual(0);
      expect(coords.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('populates EEG-RL with 3 paradigms, engineering facts, disclaimer, and no accuracy scores', () => {
    const data = parseArchData(eegJson);
    expect(data.paradigms?.map((p) => p.id)).toEqual(['classical', 'deep', 'rl']);
    expect(data.meta.facts).toEqual({ tests: 96, coverage: '88%' });
    expect(data.meta.disclaimer).toBeTruthy();
    expect(EEG_BAND_POWERS).toContain('Alpha (8–13 Hz)');

    const serialized = JSON.stringify(eegJson);
    expect(serialized).not.toMatch(/accuracy\s*[:=]\s*\d+/i);
  });

  it('evaluates LendIQ deterministic PASS/FAIL thresholds without probability predictions', () => {
    expect(evaluateLendIqRules({ incomeK: 50, debtRatio: 25, creditScore: 700 })).toEqual({
      incomePass: true,
      debtPass: true,
      scorePass: true,
    });
    expect(evaluateLendIqRules({ incomeK: 25, debtRatio: 45, creditScore: 610 })).toEqual({
      incomePass: false,
      debtPass: false,
      scorePass: false,
    });
    expect(parseArchData(lendiqJson).meta.concept).toBe(true);
  });

  it('filters UrbanIQ zones within 3 km and ranks remaining zones by weighted concept factors', () => {
    const unfiltered = rankUrbanZones(SAMPLE_URBAN_ZONES, [50, 50, 50], false);
    expect(unfiltered).toHaveLength(5);

    const filtered = rankUrbanZones(SAMPLE_URBAN_ZONES, [100, 0, 0], true);
    expect(filtered.every((r) => !r.zone.within3Km)).toBe(true);
    expect(filtered[0]?.zone.id).toBe('Z5');
    expect(parseArchData(urbaniqJson).meta.concept).toBe(true);
  });

  it('marks Stock and Geo AI concept nodes cleanly', () => {
    const stock = parseArchData(stockJson);
    expect(stock.nodes.some((n) => n.label.includes('NumPy'))).toBe(true);
    expect(stock.nodes.some((n) => n.concept === true)).toBe(true);

    const geoai = parseArchData(geoaiJson);
    expect(geoai.nodes.find((n) => n.id === 'imagery-records')?.concept).toBe(true);
  });
});
