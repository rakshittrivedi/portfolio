/**
 * Seeded procedural autograph generator for "Rakshit".
 *
 * Licence & provenance:
 * All single-stroke (centerline) letter skeletons for R, a, k, s, h, i, t are
 * 100% original hand-authored centerline control points created for this project
 * (public-domain / original project code, zero third-party outline or raster fonts).
 *
 * Usage:
 *   node scripts/generate-autograph.mjs --seed 7 --out assets/autograph.svg
 *   node scripts/generate-autograph.mjs --candidates 8 --outdir assets/autograph-candidates
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VIEWBOX_WIDTH = 800;
const VIEWBOX_HEIGHT = 360;
const PAD_X = 44;
const PAD_Y = 30;
const MAX_SVG_BYTES = 20 * 1024;

/**
 * Deterministic Mulberry32 PRNG.
 * @param {number} seed
 * @returns {() => number}
 */
export function createRng(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {() => number} rng
 * @param {number} min
 * @param {number} max
 */
function randRange(rng, min, max) {
  return min + (max - min) * rng();
}

/**
 * @param {number} v
 * @param {number} lo
 * @param {number} hi
 */
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * @param {number} t
 */
function smoothstep(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

/**
 * @param {number} n
 */
function fmt(n) {
  const rounded = Math.round(n * 10) / 10;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/**
 * Centripetal Catmull-Rom (alpha = 0.5) to cubic Bezier segments for an open point sequence.
 * Returns array of { p0, c1, c2, p1 }.
 * @param {Array<{x: number, y: number}>} pts
 */
export function catmullRomToBeziers(pts) {
  if (pts.length < 2) {
    return [];
  }
  if (pts.length === 2) {
    const p0 = pts[0];
    const p1 = pts[1];
    return [
      {
        p0,
        c1: { x: p0.x + (p1.x - p0.x) / 3, y: p0.y + (p1.y - p0.y) / 3 },
        c2: { x: p0.x + ((p1.x - p0.x) * 2) / 3, y: p0.y + ((p1.y - p0.y) * 2) / 3 },
        p1,
      },
    ];
  }

  const alpha = 0.5;
  const first = pts[0];
  const second = pts[1];
  const last = pts[pts.length - 1];
  const prevLast = pts[pts.length - 2];

  const padded = [
    { x: first.x * 2 - second.x, y: first.y * 2 - second.y },
    ...pts,
    { x: last.x * 2 - prevLast.x, y: last.y * 2 - prevLast.y },
  ];

  const beziers = [];
  for (let i = 1; i < padded.length - 2; i += 1) {
    const p0 = padded[i - 1];
    const p1 = padded[i];
    const p2 = padded[i + 1];
    const p3 = padded[i + 2];

    const d01 = Math.max(1e-3, Math.hypot(p1.x - p0.x, p1.y - p0.y));
    const d12 = Math.max(1e-3, Math.hypot(p2.x - p1.x, p2.y - p1.y));
    const d23 = Math.max(1e-3, Math.hypot(p3.x - p2.x, p3.y - p2.y));

    const t01 = Math.pow(d01, alpha);
    const t12 = Math.pow(d12, alpha);
    const t23 = Math.pow(d23, alpha);

    // Full centripetal Catmull-Rom tangents (zero polygonal flattening).
    const m1x = p2.x - p1.x + t12 * ((p1.x - p0.x) / t01 - (p2.x - p0.x) / (t01 + t12));
    const m1y = p2.y - p1.y + t12 * ((p1.y - p0.y) / t01 - (p2.y - p0.y) / (t01 + t12));
    const m2x = p2.x - p1.x + t12 * ((p3.x - p2.x) / t23 - (p3.x - p1.x) / (t12 + t23));
    const m2y = p2.y - p1.y + t12 * ((p3.y - p2.y) / t23 - (p3.y - p1.y) / (t12 + t23));

    beziers.push({
      p0: p1,
      c1: { x: p1.x + m1x / 3, y: p1.y + m1y / 3 },
      c2: { x: p2.x - m2x / 3, y: p2.y - m2y / 3 },
      p1: p2,
    });
  }

  return beziers;
}

/**
 * Splits a point sequence containing `{ cusp?: boolean }` markers into smooth
 * runs so intentional apex/rebound corners remain sharp while curves stay smooth.
 * @param {Array<{x: number, y: number, cusp?: boolean}>} pts
 */
function pointsToRuns(pts) {
  const runs = [];
  let runStart = 0;

  for (let i = 1; i < pts.length; i += 1) {
    const isLast = i === pts.length - 1;
    if (pts[i].cusp || isLast) {
      const sub = pts.slice(runStart, i + 1);
      runs.push(catmullRomToBeziers(sub));
      runStart = i;
    }
  }

  return runs;
}

/**
 * Evaluates cubic Bezier position, first derivative, and second derivative at t.
 * @param {{p0: {x:number,y:number}, c1: {x:number,y:number}, c2: {x:number,y:number}, p1: {x:number,y:number}}} b
 * @param {number} t
 */
function evalCubic(b, t) {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;

  const x = uu * u * b.p0.x + 3 * uu * t * b.c1.x + 3 * u * tt * b.c2.x + tt * t * b.p1.x;
  const y = uu * u * b.p0.y + 3 * uu * t * b.c1.y + 3 * u * tt * b.c2.y + tt * t * b.p1.y;

  const dx =
    3 * uu * (b.c1.x - b.p0.x) + 6 * u * t * (b.c2.x - b.c1.x) + 3 * tt * (b.p1.x - b.c2.x);
  const dy =
    3 * uu * (b.c1.y - b.p0.y) + 6 * u * t * (b.c2.y - b.c1.y) + 3 * tt * (b.p1.y - b.c2.y);

  const ddx = 6 * u * (b.c2.x - 2 * b.c1.x + b.p0.x) + 6 * t * (b.p1.x - 2 * b.c2.x + b.c1.x);
  const ddy = 6 * u * (b.c2.y - 2 * b.c1.y + b.p0.y) + 6 * t * (b.p1.y - 2 * b.c2.y + b.c1.y);

  return { x, y, dx, dy, ddx, ddy };
}

/**
 * Samples one smooth Bezier run (between cusps) and builds a variable-width
 * ribbon with rounded ends, eliminating normal-flip spikes at reversals.
 * @param {Array<{p0:any,c1:any,c2:any,p1:any}>} beziers
 * @param {{baseWidth: number, minWidth: number, maxWidth: number, samplesPerSeg: number, taperStart: boolean, taperEnd: boolean, avgSpeed: number}} style
 */
function sampleRunRibbon(beziers, style) {
  const raw = [];
  for (let s = 0; s < beziers.length; s += 1) {
    const b = beziers[s];
    const startStep = s === 0 ? 0 : 1;
    for (let k = startStep; k <= style.samplesPerSeg; k += 1) {
      const t = k / style.samplesPerSeg;
      const ev = evalCubic(b, t);
      const speed = Math.hypot(ev.dx, ev.dy);
      const cross = ev.dx * ev.ddy - ev.dy * ev.ddx;
      const signedCurv = speed > 1e-3 ? cross / Math.pow(speed, 3) : 0;
      raw.push({ x: ev.x, y: ev.y, dx: ev.dx, dy: ev.dy, speed, signedCurv });
    }
  }

  let totalLen = 0;
  const arcLens = [0];
  for (let i = 1; i < raw.length; i += 1) {
    totalLen += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].y - raw[i - 1].y);
    arcLens.push(totalLen);
  }
  const safeTotal = Math.max(1, totalLen);

  return raw.map((pt, idx) => {
    const len = Math.max(1e-5, Math.hypot(pt.dx, pt.dy));
    const tx = pt.dx / len;
    const ty = pt.dy / len;
    const nx = -ty;
    const ny = tx;

    const u = arcLens[idx] / safeTotal;
    const entryTaper = style.taperStart ? 0.25 + 0.75 * smoothstep(u / 0.16) : 1;
    const exitTaper = style.taperEnd ? 0.18 + 0.82 * smoothstep((1 - u) / 0.2) : 1;
    const endTaper = Math.min(entryTaper, exitTaper);

    const speedRatio = clamp(style.avgSpeed / Math.max(1e-2, pt.speed), 0.6, 1.55);
    const turnBoost = 1 + clamp(Math.abs(pt.signedCurv) * 14, 0, 0.35);
    const downstrokeBias = 1 + clamp(ty * 0.24, -0.15, 0.24);

    const rawWidth = style.baseWidth * (0.64 + 0.36 * speedRatio) * turnBoost * downstrokeBias;
    const width = clamp(rawWidth, style.minWidth, style.maxWidth) * endTaper;
    const half = width * 0.5;

    const maxInner =
      Math.abs(pt.signedCurv) > 1e-4 ? Math.max(0.7, 0.85 / Math.abs(pt.signedCurv)) : half;
    const leftHalf = pt.signedCurv > 0 ? Math.min(half, maxInner) : half;
    const rightHalf = pt.signedCurv < 0 ? Math.min(half, maxInner) : half;

    return {
      x: pt.x,
      y: pt.y,
      tx,
      ty,
      half,
      left: { x: pt.x + nx * leftHalf, y: pt.y + ny * leftHalf },
      right: { x: pt.x - nx * rightHalf, y: pt.y - ny * rightHalf },
    };
  });
}

/**
 * Computes average derivative speed across all Bezier runs of a stroke.
 * @param {Array<Array<any>>} runs
 */
function computeStrokeAvgSpeed(runs) {
  let sum = 0;
  let count = 0;
  for (const run of runs) {
    for (const b of run) {
      for (let k = 0; k <= 4; k += 1) {
        const ev = evalCubic(b, k / 4);
        sum += Math.hypot(ev.dx, ev.dy);
        count += 1;
      }
    }
  }
  return sum / Math.max(1, count);
}

/**
 * Serializes cubic Bezier segments into a compact SVG path string.
 * @param {Array<any>} beziers
 */
function beziersToPathD(beziers) {
  if (beziers.length === 0) {
    return '';
  }
  const parts = [`M${fmt(beziers[0].p0.x)} ${fmt(beziers[0].p0.y)}`];
  for (const b of beziers) {
    parts.push(
      `C${fmt(b.c1.x)} ${fmt(b.c1.y)} ${fmt(b.c2.x)} ${fmt(b.c2.y)} ${fmt(b.p1.x)} ${fmt(b.p1.y)}`,
    );
  }
  return parts.join('');
}

/**
 * Emits a smooth closed cubic Bezier ribbon sub-path for one continuous run.
 * @param {ReturnType<typeof sampleRunRibbon>} samples
 * @param {number} maxOutlinePts
 */
function runSamplesToSubpathD(samples, maxOutlinePts) {
  if (samples.length < 2) {
    return '';
  }

  const stride = Math.max(1, Math.floor(samples.length / maxOutlinePts));
  const leftPts = [];
  const rightPts = [];

  for (let i = 0; i < samples.length; i += stride) {
    leftPts.push(samples[i].left);
    rightPts.push(samples[i].right);
  }
  const lastSample = samples[samples.length - 1];
  if (samples.length - 1 !== (leftPts.length - 1) * stride) {
    leftPts.push(lastSample.left);
    rightPts.push(lastSample.right);
  }

  const firstSample = samples[0];
  const endCap = {
    x: lastSample.x + lastSample.tx * lastSample.half * 0.95,
    y: lastSample.y + lastSample.ty * lastSample.half * 0.95,
  };
  const startCap = {
    x: firstSample.x - firstSample.tx * firstSample.half * 0.95,
    y: firstSample.y - firstSample.ty * firstSample.half * 0.95,
  };

  const leftBeziers = catmullRomToBeziers([...leftPts, endCap]);
  const rightBeziers = catmullRomToBeziers([...rightPts.reverse(), startCap]);

  const parts = [`M${fmt(leftBeziers[0].p0.x)} ${fmt(leftBeziers[0].p0.y)}`];
  for (const b of leftBeziers) {
    parts.push(
      `C${fmt(b.c1.x)} ${fmt(b.c1.y)} ${fmt(b.c2.x)} ${fmt(b.c2.y)} ${fmt(b.p1.x)} ${fmt(b.p1.y)}`,
    );
  }
  parts.push(`L${fmt(rightBeziers[0].p0.x)} ${fmt(rightBeziers[0].p0.y)}`);
  for (const b of rightBeziers) {
    parts.push(
      `C${fmt(b.c1.x)} ${fmt(b.c1.y)} ${fmt(b.c2.x)} ${fmt(b.c2.y)} ${fmt(b.p1.x)} ${fmt(b.p1.y)}`,
    );
  }
  parts.push('Z');
  return parts.join('');
}

/**
 * Generates seeded hand-authored centerline skeletons for "Rakshit" in pen order:
 *   1. Continuous cursive R-a-k-s-h-i-t (+ entry/exit flourishes)
 *   2. Dot of the i
 *   3. Crossbar of the t
 *   4. Trailing underline swoosh with slight upward flick
 * @param {number} seed
 */
function buildSignatureSkeleton(seed) {
  const rng = createRng(seed);

  const slantDeg = randRange(rng, 8, 22);
  const slantTan = Math.tan((slantDeg * Math.PI) / 180);

  const rScale = randRange(rng, 1.55, 2.0);
  const xHeight = randRange(rng, 48, 56);
  const ascender = xHeight * randRange(rng, 1.9, 2.25);

  const wobblePhase = randRange(rng, 0, Math.PI * 2);
  const wobbleAmp = randRange(rng, 2.5, 5.5);
  const baselineSlope = randRange(rng, -0.04, 0.025);
  const ascendingTail = rng() > 0.45;
  const secondFlourish = rng() > 0.4;
  const entryCurl = rng() > 0.35;
  const rTopLoopBoost = randRange(rng, 0.96, 1.12);

  const letterScale = () => randRange(rng, 0.92, 1.1);
  const baseAt = (x) => Math.sin(x * 0.014 + wobblePhase) * wobbleAmp + x * baselineSlope;

  /**
   * @param {number} x
   * @param {number} y
   * @param {boolean} [cusp]
   */
  const pt = (x, y, cusp = false) => {
    const yb = y + baseAt(x);
    return { x: x - yb * slantTan, y: yb, cusp };
  };

  // --- Letter 1: Oversized R with flourish loop (3+ points per sub-run for smooth curves) ---
  const rH = xHeight * rScale * 1.48;
  const rW = xHeight * rScale * 0.98;
  const rPoints = [];
  if (entryCurl) {
    rPoints.push(pt(-24, -xHeight * 0.24), pt(-10, -rH * 0.56), pt(5, -rH * 0.96, true));
  } else {
    rPoints.push(pt(-4, -xHeight * 0.12), pt(2, -rH * 0.56), pt(8, -rH * 0.96, true));
  }
  rPoints.push(
    pt(6, -rH * 0.48),
    pt(2, 2, true),
    // Sweep left-upwards into generous top flourish & rounded bowl
    pt(-12, -rH * 0.44),
    pt(-4, -rH * 0.88),
    pt(22, -rH * 1.03 * rTopLoopBoost),
    pt(rW * 0.54, -rH * 1.04 * rTopLoopBoost),
    pt(rW * 0.88, -rH * 0.93),
    pt(rW * 1.02, -rH * 0.72),
    pt(rW * 0.74, -rH * 0.5),
    pt(22, -rH * 0.46, true),
    // Smooth R diagonal leg curving onto baseline into 'a'
    pt(rW * 0.46, -rH * 0.32),
    pt(rW * 0.74, -rH * 0.14),
    pt(rW * 0.98, 0),
    pt(rW * 1.2, -5),
  );

  let cursorX = rW * 1.2 + randRange(rng, 6, 11);

  // --- Letter 2: a ---
  const aS = letterScale();
  const aW = 42 * aS;
  const aH = xHeight * aS;
  const aStart = cursorX;
  const aPoints = [
    pt(aStart + aW * 0.35, -aH * 0.64),
    pt(aStart + aW * 0.74, -aH * 0.96),
    pt(aStart + aW * 0.28, -aH * 1.02),
    pt(aStart + 2, -aH * 0.54),
    pt(aStart + aW * 0.24, 2),
    pt(aStart + aW * 0.72, -aH * 0.28),
    pt(aStart + aW * 0.84, -aH * 0.92, true),
    pt(aStart + aW * 0.82, -aH * 0.45),
    pt(aStart + aW * 0.85, 1, true),
    pt(aStart + aW * 1.14, -6),
  ];
  cursorX = aStart + aW * 1.14 + randRange(rng, 4, 8);

  // --- Letter 3: k ---
  const kS = letterScale();
  const kW = 44 * kS;
  const kTop = ascender * kS;
  const kH = xHeight * kS;
  const kStart = cursorX;
  const kPoints = [
    pt(kStart + kW * 0.24, -kTop * 0.56),
    pt(kStart + kW * 0.42, -kTop),
    pt(kStart + kW * 0.22, -kTop * 1.03),
    pt(kStart + kW * 0.1, -kTop * 0.68),
    pt(kStart + kW * 0.14, 2, true),
    pt(kStart + kW * 0.28, -kH * 0.66),
    pt(kStart + kW * 0.72, -kH * 0.94),
    pt(kStart + kW * 0.8, -kH * 0.62),
    pt(kStart + kW * 0.36, -kH * 0.44, true),
    pt(kStart + kW * 0.58, -kH * 0.22),
    pt(kStart + kW * 0.8, 0),
    pt(kStart + kW * 1.06, -5),
  ];
  cursorX = kStart + kW * 1.06 + randRange(rng, 4, 8);

  // --- Letter 4: s ---
  const sS = letterScale();
  const sW = 34 * sS;
  const sH = xHeight * sS;
  const sStart = cursorX;
  const sPoints = [
    pt(sStart + sW * 0.28, -sH * 0.54),
    pt(sStart + sW * 0.56, -sH * 1.04, true),
    pt(sStart + sW * 0.82, -sH * 0.64),
    pt(sStart + sW * 0.88, -sH * 0.3),
    pt(sStart + sW * 0.58, 2),
    pt(sStart + sW * 0.14, -sH * 0.16, true),
    pt(sStart + sW * 0.56, -4),
    pt(sStart + sW * 1.08, -7),
  ];
  cursorX = sStart + sW * 1.08 + randRange(rng, 4, 8);

  // --- Letter 5: h ---
  const hS = letterScale();
  const hW = 48 * hS;
  const hTop = ascender * hS;
  const hH = xHeight * hS;
  const hStart = cursorX;
  const hPoints = [
    pt(hStart + hW * 0.24, -hTop * 0.58),
    pt(hStart + hW * 0.4, -hTop),
    pt(hStart + hW * 0.2, -hTop * 1.02),
    pt(hStart + hW * 0.1, -hTop * 0.66),
    pt(hStart + hW * 0.12, 2, true),
    pt(hStart + hW * 0.36, -hH * 0.84),
    pt(hStart + hW * 0.72, -hH * 0.96),
    pt(hStart + hW * 0.82, -hH * 0.38),
    pt(hStart + hW * 0.82, 0),
    pt(hStart + hW * 1.08, -5),
  ];
  cursorX = hStart + hW * 1.08 + randRange(rng, 4, 8);

  // --- Letter 6: i ---
  const iS = letterScale();
  const iW = 24 * iS;
  const iH = xHeight * iS;
  const iStart = cursorX;
  const iPeakX = iStart + iW * 0.45;
  const iPeakY = -iH * 0.98;
  const iPoints = [
    pt(iStart + iW * 0.18, -iH * 0.5),
    pt(iPeakX, iPeakY, true),
    pt(iStart + iW * 0.46, -iH * 0.44),
    pt(iStart + iW * 0.48, 1),
    pt(iStart + iW * 1.02, -5),
  ];
  cursorX = iStart + iW * 1.02 + randRange(rng, 5, 8);

  // --- Letter 7: t + end stroke ---
  const tS = letterScale();
  const tW = 36 * tS;
  const tTop = ascender * 0.92 * tS;
  const tStart = cursorX;
  const tStemX = tStart + tW * 0.42;
  const tPoints = [
    pt(tStart + tW * 0.22, -tTop * 0.5),
    pt(tStemX, -tTop, true),
    pt(tStemX + 1, -tTop * 0.48),
    pt(tStemX + 2, 1),
    ...(ascendingTail
      ? [
          pt(tStart + tW * 0.95, -xHeight * 0.04),
          pt(tStart + tW * 1.55, -xHeight * 0.24),
          pt(tStart + tW * 2.15, -xHeight * 0.56),
        ]
      : [pt(tStart + tW * 0.95, 5), pt(tStart + tW * 1.55, 14), pt(tStart + tW * 2.15, 22)]),
  ];

  const wordPoints = [
    ...rPoints,
    ...aPoints,
    ...kPoints,
    ...sPoints,
    ...hPoints,
    ...iPoints,
    ...tPoints,
  ];

  // --- Stroke 2: i-dot ---
  const dotLift = randRange(rng, 22, 34);
  const dotJitterX = randRange(rng, -4, 6);
  const dotPoints = [
    pt(iPeakX + dotJitterX - 3, iPeakY - dotLift - 2),
    pt(iPeakX + dotJitterX + 1, iPeakY - dotLift + 2),
    pt(iPeakX + dotJitterX + 6, iPeakY - dotLift - 1),
  ];

  // --- Stroke 3: t-cross (with optional subtle flourish) ---
  const crossY = -tTop * randRange(rng, 0.58, 0.72);
  const crossTilt = randRange(rng, -12, -3);
  const crossLeft = tStemX - randRange(rng, 24, 38);
  const crossRight = tStemX + randRange(rng, 44, 72);
  const crossPoints = [
    pt(crossLeft, crossY + 4),
    pt(tStemX - 6, crossY + crossTilt * 0.2),
    pt(tStemX + 12, crossY + crossTilt * 0.55),
    pt(crossRight, crossY + crossTilt),
  ];
  if (secondFlourish) {
    crossPoints.push(pt(crossRight + 15, crossY + crossTilt - 8));
  }

  // --- Stroke 4: smooth trailing underline swoosh with slight upward flick (7 points) ---
  const swoopStartX = randRange(rng, 18, 72);
  const swoopEndX = tStart + tW * randRange(rng, 1.8, 2.55);
  const swoopSpan = swoopEndX - swoopStartX;
  const swoopDrop = ascendingTail ? randRange(rng, 26, 38) : randRange(rng, 40, 52);
  const swoopPoints = [
    pt(swoopStartX, swoopDrop * 0.85),
    pt(swoopStartX + swoopSpan * 0.22, swoopDrop * 1.06),
    pt(swoopStartX + swoopSpan * 0.45, swoopDrop * 1.14),
    pt(swoopStartX + swoopSpan * 0.68, swoopDrop * 1.02),
    pt(swoopStartX + swoopSpan * 0.88, swoopDrop * 0.76),
    pt(swoopEndX, swoopDrop * 0.44),
    pt(swoopEndX + 14, swoopDrop * 0.14),
  ];

  return {
    seed,
    slantDeg,
    strokes: [
      { id: 'letters', role: 'word', points: wordPoints, weight: 1.0, maxPts: 8 },
      { id: 'i-dot', role: 'dot', points: dotPoints, weight: 0.95, maxPts: 5 },
      { id: 't-cross', role: 'cross', points: crossPoints, weight: 0.78, maxPts: 8 },
      { id: 'underline', role: 'underline', points: swoopPoints, weight: 0.74, maxPts: 12 },
    ],
  };
}

/**
 * Generates both the animated-mask ribbon SVG and plain stroke fallback SVG
 * fitted inside viewBox="0 0 800 360".
 * @param {number} seed
 */
export function generateAutograph(seed) {
  const numericSeed = Number.isFinite(seed) ? Math.max(1, Math.floor(seed)) : 1;
  const skeleton = buildSignatureSkeleton(numericSeed);

  const rawStrokes = skeleton.strokes.map((stroke) => {
    const runs = pointsToRuns(stroke.points);
    const avgSpeed = computeStrokeAvgSpeed(runs);
    const baseW = 7.6 * stroke.weight;
    const runSamples = runs.map((run, idx) =>
      sampleRunRibbon(run, {
        baseWidth: baseW,
        minWidth: 2.6 * stroke.weight,
        maxWidth: 11.4 * stroke.weight,
        samplesPerSeg: stroke.role === 'word' ? 7 : 8,
        taperStart: idx === 0,
        taperEnd: idx === runs.length - 1,
        avgSpeed,
      }),
    );
    return { ...stroke, runs, runSamples };
  });

  // Compute exact bounding box across every ribbon edge and centerline point.
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includePt = (p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  };

  for (const s of rawStrokes) {
    for (const samples of s.runSamples) {
      for (const sample of samples) {
        includePt(sample.left);
        includePt(sample.right);
        includePt(sample);
      }
    }
    for (const run of s.runs) {
      for (const b of run) {
        includePt(b.p0);
        includePt(b.c1);
        includePt(b.c2);
        includePt(b.p1);
      }
    }
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const availW = VIEWBOX_WIDTH - PAD_X * 2;
  const availH = VIEWBOX_HEIGHT - PAD_Y * 2;
  const scale = Math.min(availW / spanX, availH / spanY);

  const offsetX = PAD_X + (availW - spanX * scale) * 0.5 - minX * scale;
  const offsetY = PAD_Y + (availH - spanY * scale) * 0.5 - minY * scale;

  const mapPt = (p) => ({
    x: clamp(p.x * scale + offsetX, 4, VIEWBOX_WIDTH - 4),
    y: clamp(p.y * scale + offsetY, 4, VIEWBOX_HEIGHT - 4),
  });

  const maskPaths = [];
  const ribbonPaths = [];
  const strokePaths = [];

  for (const s of rawStrokes) {
    const flatBeziers = s.runs.flat().map((b) => ({
      p0: mapPt(b.p0),
      c1: mapPt(b.c1),
      c2: mapPt(b.c2),
      p1: mapPt(b.p1),
    }));

    const scaledRunSamples = s.runSamples.map((samples) =>
      samples.map((sample) => ({
        ...sample,
        x: sample.x * scale + offsetX,
        y: sample.y * scale + offsetY,
        half: sample.half * scale,
        left: mapPt(sample.left),
        right: mapPt(sample.right),
      })),
    );

    const centerlineD = beziersToPathD(flatBeziers);
    const ribbonD = scaledRunSamples
      .map((samples) => runSamplesToSubpathD(samples, s.maxPts))
      .join('');

    const maxSampleHalf = scaledRunSamples.flat().reduce((m, item) => Math.max(m, item.half), 6);
    const maskStrokeWidth = Math.ceil(maxSampleHalf * 2.8 + 4);

    maskPaths.push({
      id: s.id,
      d: centerlineD,
      strokeWidth: maskStrokeWidth,
    });
    ribbonPaths.push({
      id: s.id,
      d: ribbonD,
    });
    strokePaths.push({
      id: s.id,
      d: centerlineD,
    });
  }

  const maskId = `autograph-mask-${numericSeed}`;
  const maskSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}" role="img" aria-label="Autograph of Rakshit" data-seed="${numericSeed}">`,
    `  <defs>`,
    `    <mask id="${maskId}" maskUnits="userSpaceOnUse">`,
    `      <rect width="${VIEWBOX_WIDTH}" height="${VIEWBOX_HEIGHT}" fill="#000"/>`,
    ...maskPaths.map(
      (mp, idx) =>
        `      <path class="autograph-mask-path" data-stroke="${mp.id}" data-order="${idx + 1}" pathLength="1" fill="none" stroke="#fff" stroke-width="${mp.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1" d="${mp.d}"/>`,
    ),
    `    </mask>`,
    `  </defs>`,
    `  <g fill="currentColor" mask="url(#${maskId})">`,
    ...ribbonPaths.map((rp) => `    <path data-ribbon="${rp.id}" d="${rp.d}"/>`),
    `  </g>`,
    `</svg>`,
    '',
  ].join('\n');

  const strokeWidth = fmt(clamp(9.5 * Math.min(1.2, scale), 7, 11));
  const strokeSvg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}" role="img" aria-label="Autograph of Rakshit" data-seed="${numericSeed}">`,
    `  <g fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`,
    ...strokePaths.map(
      (sp, idx) =>
        `    <path data-stroke="${sp.id}" data-order="${idx + 1}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" d="${sp.d}"/>`,
    ),
    `  </g>`,
    `</svg>`,
    '',
  ].join('\n');

  const byteSize = Buffer.byteLength(maskSvg, 'utf-8');
  if (byteSize > MAX_SVG_BYTES) {
    throw new Error(`Generated SVG exceeds 20 KB limit (${byteSize} bytes)`);
  }

  return {
    seed: numericSeed,
    slantDeg: skeleton.slantDeg,
    svg: maskSvg,
    strokeSvg,
    byteSize,
  };
}

function parseCliArgs(argv) {
  const args = new Map();
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key.startsWith('--')) {
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        args.set(key.slice(2), next);
        i += 1;
      } else {
        args.set(key.slice(2), 'true');
      }
    }
  }
  return args;
}

function defaultStrokePath(outPath) {
  const dir = path.dirname(outPath);
  const parsed = path.parse(outPath);
  return path.join(dir, `${parsed.name}-stroke${parsed.ext || '.svg'}`);
}

function runCli() {
  const args = parseCliArgs(process.argv.slice(2));
  const candidatesCount = args.has('candidates') ? Number(args.get('candidates')) : 0;

  if (candidatesCount > 0) {
    const outDir = path.resolve(process.cwd(), args.get('outdir') ?? 'assets/autograph-candidates');
    fs.mkdirSync(outDir, { recursive: true });
    for (let seed = 1; seed <= candidatesCount; seed += 1) {
      const result = generateAutograph(seed);
      const filePath = path.join(outDir, `seed-${seed}.svg`);
      fs.writeFileSync(filePath, result.svg, 'utf-8');
      console.info(
        `[autograph] seed=${seed} slant=${result.slantDeg.toFixed(1)}deg -> ${path.relative(process.cwd(), filePath)} (${result.byteSize} B)`,
      );
    }
    return;
  }

  const seed = Number(args.get('seed') ?? 1);
  const outPath = path.resolve(process.cwd(), args.get('out') ?? 'assets/autograph.svg');
  const strokeOutPath = path.resolve(
    process.cwd(),
    args.get('stroke-out') ?? defaultStrokePath(outPath),
  );

  const result = generateAutograph(seed);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.mkdirSync(path.dirname(strokeOutPath), { recursive: true });
  fs.writeFileSync(outPath, result.svg, 'utf-8');
  fs.writeFileSync(strokeOutPath, result.strokeSvg, 'utf-8');

  console.info(
    `[autograph] seed=${seed} slant=${result.slantDeg.toFixed(1)}deg -> ${path.relative(process.cwd(), outPath)} (${result.byteSize} B) + ${path.relative(process.cwd(), strokeOutPath)}`,
  );
}

const isMain =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  runCli();
}
