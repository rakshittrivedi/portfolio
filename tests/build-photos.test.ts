import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  isImageFile,
  parseEventFolder,
  pickCoverFile,
  slugifyEvent,
} from '../scripts/build-photos.mjs';

interface EventEntry {
  slug: string;
  name: string;
  year: string;
  cover: string;
  photos: string[];
}

describe('M1-T08 build-photos script', () => {
  it('parses "<Event Name> <YYYY>" folders and rejects missing years', () => {
    expect(parseEventFolder('Techmanthan 2026')).toEqual({
      name: 'Techmanthan',
      year: '2026',
      slug: 'techmanthan-2026',
    });
    expect(parseEventFolder('Startup Talks 2025')).toEqual({
      name: 'Startup Talks',
      year: '2025',
      slug: 'startup-talks-2025',
    });
    expect(parseEventFolder('hackx3.0')).toBeNull();
    expect(parseEventFolder('startup talks')).toBeNull();
    expect(parseEventFolder('!!! 2026')).toBeNull();
  });

  it('slugifies titles safely and detects image files and cover priority', () => {
    expect(slugifyEvent('MUJ HackX 3.0 2025')).toBe('muj-hackx-30-2025');
    expect(isImageFile('photo.JPG')).toBe(true);
    expect(isImageFile('notes.txt')).toBe(false);
    expect(pickCoverFile(['01.jpg', 'cover.png', '02.jpg'])).toBe('cover.png');
    expect(pickCoverFile(['a.jpg', 'b.jpg'])).toBe('a.jpg');
    expect(pickCoverFile([])).toBeNull();
  });

  it('produces Techmanthan 2026 WebP/AVIF files stripped of EXIF/GPS metadata', async () => {
    const eventsJsonPath = path.resolve(process.cwd(), 'public/events.json');
    expect(existsSync(eventsJsonPath)).toBe(true);

    const events = JSON.parse(readFileSync(eventsJsonPath, 'utf-8')) as EventEntry[];
    const techmanthan = events.find((e) => e.slug === 'techmanthan-2026');
    expect(techmanthan).toBeDefined();
    expect(techmanthan?.name).toBe('Techmanthan');
    expect(techmanthan?.year).toBe('2026');
    expect(techmanthan?.cover).toBe('/events/techmanthan-2026/cover.webp');
    expect(techmanthan?.photos).toHaveLength(4);

    const filesToCheck = [techmanthan!.cover, ...techmanthan!.photos];
    for (const relWebp of filesToCheck) {
      const webpPath = path.resolve(process.cwd(), 'public', relWebp.replace(/^\//, ''));
      const avifPath = webpPath.replace(/\.webp$/, '.avif');
      expect(existsSync(webpPath)).toBe(true);
      expect(existsSync(avifPath)).toBe(true);

      const webpMeta = await sharp(webpPath).metadata();
      const avifMeta = await sharp(avifPath).metadata();
      expect(webpMeta.width).toBeLessThanOrEqual(1200);
      expect(avifMeta.width).toBeLessThanOrEqual(1200);
      expect(webpMeta.exif).toBeUndefined();
      expect(webpMeta.xmp).toBeUndefined();
      expect(webpMeta.iptc).toBeUndefined();
      expect(avifMeta.exif).toBeUndefined();
      expect(avifMeta.xmp).toBeUndefined();
      expect(avifMeta.iptc).toBeUndefined();
    }
  });
});
