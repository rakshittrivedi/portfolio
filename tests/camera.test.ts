import { describe, expect, it } from 'vitest';
import {
  CAMERA_ARRIVED_EVENT,
  CAMERA_ARRIVED_RATIO,
  parseCameraTarget,
} from '../src/components/Workshop/camera';

describe('M4-T04 Workshop camera push/pull', () => {
  it('parses target scale and offsets with safe defaults for malformed attributes', () => {
    const validEl = {
      dataset: {
        hotspotId: 'neurospeak',
        hotspotName: 'NeuroSpeak',
        targetScale: '1.55',
        targetX: '18',
        targetY: '-4',
      },
    } as unknown as HTMLElement;

    expect(parseCameraTarget(validEl)).toEqual({
      hotspotId: 'neurospeak',
      hotspotName: 'NeuroSpeak',
      scale: 1.55,
      xPercent: 18,
      yPercent: -4,
    });

    const malformedEl = {
      dataset: {
        targetScale: 'not-a-number',
        targetX: '',
      },
    } as unknown as HTMLElement;

    expect(parseCameraTarget(malformedEl)).toEqual({
      hotspotId: '',
      hotspotName: '',
      scale: 1.55,
      xPercent: 0,
      yPercent: 0,
    });
  });

  it('uses canonical cameraArrived event name and 60% arrival ratio', () => {
    expect(CAMERA_ARRIVED_EVENT).toBe('cameraArrived');
    expect(CAMERA_ARRIVED_RATIO).toBe(0.6);
  });
});
