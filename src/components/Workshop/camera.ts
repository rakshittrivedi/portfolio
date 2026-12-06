import { gsap } from '../../lib/gsap';
import { prefersReducedMotion } from '../../lib/reduced-motion';
import { DURATIONS_MS } from '../../lib/tokens';

export const CAMERA_ARRIVED_EVENT = 'cameraArrived';
export const CAMERA_ARRIVED_RATIO = 0.6;

export interface CameraTarget {
  hotspotId: string;
  hotspotName: string;
  scale: number;
  xPercent: number;
  yPercent: number;
}

export interface CameraArrivedDetail {
  hotspotId: string;
  hotspotName: string;
  scale: number;
  xPercent: number;
  yPercent: number;
}

const DEFAULT_CAMERA_TARGET = {
  scale: 1.55,
  xPercent: 0,
  yPercent: 0,
};

function parseFiniteAttr(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Extracts validated camera push transform coordinates from hotspot `data-target-*` attributes.
 */
export function parseCameraTarget(hotspotEl: HTMLElement): CameraTarget {
  return {
    hotspotId: hotspotEl.dataset.hotspotId ?? '',
    hotspotName: hotspotEl.dataset.hotspotName ?? '',
    scale: Math.max(1, parseFiniteAttr(hotspotEl.dataset.targetScale, DEFAULT_CAMERA_TARGET.scale)),
    xPercent: parseFiniteAttr(hotspotEl.dataset.targetX, DEFAULT_CAMERA_TARGET.xPercent),
    yPercent: parseFiniteAttr(hotspotEl.dataset.targetY, DEFAULT_CAMERA_TARGET.yPercent),
  };
}

let activeTween: gsap.core.Tween | null = null;
let activeArrivalCall: gsap.core.Tween | null = null;

function cancelActiveCameraMotion(roomEl: HTMLElement): void {
  activeArrivalCall?.kill();
  activeArrivalCall = null;
  activeTween?.kill();
  activeTween = null;
  gsap.killTweensOf(roomEl);
}

function dispatchCameraArrived(target: CameraTarget): void {
  if (typeof window === 'undefined') {
    return;
  }
  const detail: CameraArrivedDetail = {
    hotspotId: target.hotspotId,
    hotspotName: target.hotspotName,
    scale: target.scale,
    xPercent: target.xPercent,
    yPercent: target.yPercent,
  };
  window.dispatchEvent(new CustomEvent(CAMERA_ARRIVED_EVENT, { detail }));
}

/**
 * Zooms the Workshop room canvas toward the hotspot's target transform over `--dur-cinematic`
 * (`1400ms`, `expo.out`) and dispatches `cameraArrived` at 60% of the tween duration.
 */
export function pushCamera(hotspotEl: HTMLElement, roomEl: HTMLElement): void {
  cancelActiveCameraMotion(roomEl);
  const target = parseCameraTarget(hotspotEl);

  if (prefersReducedMotion()) {
    gsap.set(roomEl, { clearProps: 'transform' });
    dispatchCameraArrived(target);
    return;
  }

  const durationSec = DURATIONS_MS.cinematic / 1000;
  activeTween = gsap.to(roomEl, {
    scale: target.scale,
    xPercent: target.xPercent,
    yPercent: target.yPercent,
    duration: durationSec,
    ease: 'expo.out',
  });

  activeArrivalCall = gsap.delayedCall(durationSec * CAMERA_ARRIVED_RATIO, () => {
    activeArrivalCall = null;
    dispatchCameraArrived(target);
  });
}

/**
 * Reverses the Workshop camera push back to the neutral room frame.
 */
export function pullCamera(roomEl: HTMLElement): void {
  cancelActiveCameraMotion(roomEl);

  if (prefersReducedMotion()) {
    gsap.set(roomEl, { clearProps: 'transform' });
    return;
  }

  activeTween = gsap.to(roomEl, {
    scale: 1,
    xPercent: 0,
    yPercent: 0,
    duration: DURATIONS_MS.cinematic / 1000,
    ease: 'expo.out',
    clearProps: 'transform',
  });
}
