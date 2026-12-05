import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EVENTS_SRC_DIR = path.join(ROOT_DIR, 'assets', 'events');
const PUBLIC_EVENTS_DIR = path.join(ROOT_DIR, 'public', 'events');
const EVENTS_JSON_PATH = path.join(ROOT_DIR, 'public', 'events.json');

const EVENT_FOLDER_RE = /^(.+?)\s+(\d{4})$/;
const IMAGE_EXT_RE = /\.(jpe?g|png|webp|avif)$/i;
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 82;
const AVIF_QUALITY = 70;

/**
 * Converts an event title + year into a URL-safe lowercase hyphenated slug.
 * @param {string} input
 * @returns {string}
 */
export function slugifyEvent(input) {
  return input
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Parses an event folder name formatted as "<Event Name> <YYYY>".
 * Returns null when the folder name lacks a 4-digit year or produces an empty slug.
 * @param {string} folderName
 */
export function parseEventFolder(folderName) {
  const match = EVENT_FOLDER_RE.exec(folderName.trim());
  if (!match) {
    return null;
  }
  const name = (match[1] ?? '').trim();
  const year = match[2] ?? '';
  const slug = slugifyEvent(`${name} ${year}`);
  if (!name || !year || !slug || slug === year) {
    return null;
  }
  return { name, year, slug };
}

/**
 * Returns true for supported source image extensions.
 * @param {string} fileName
 * @returns {boolean}
 */
export function isImageFile(fileName) {
  return IMAGE_EXT_RE.test(fileName);
}

/**
 * Selects the cover image filename: prefers `cover.*`, else first alphabetically.
 * @param {string[]} sortedFiles
 * @returns {string | null}
 */
export function pickCoverFile(sortedFiles) {
  const explicit = sortedFiles.find((file) => path.parse(file).name.toLowerCase() === 'cover');
  return explicit ?? sortedFiles[0] ?? null;
}

function listSortedEntries(dirPath, predicate) {
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter(predicate)
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

/**
 * @param {string} srcPath
 * @param {string} outBasePath
 */
async function emitOptimizedFormats(srcPath, outBasePath) {
  // .rotate() bakes EXIF orientation into pixels; omitting keepMetadata strips EXIF/GPS/XMP/IPTC.
  const pipeline = sharp(srcPath).rotate().resize({
    width: MAX_WIDTH,
    withoutEnlargement: true,
  });

  await Promise.all([
    pipeline.clone().webp({ quality: WEBP_QUALITY }).toFile(`${outBasePath}.webp`),
    pipeline.clone().avif({ quality: AVIF_QUALITY }).toFile(`${outBasePath}.avif`),
  ]);
}

/**
 * @param {string} folder
 */
async function processEventFolder(folder) {
  const parsed = parseEventFolder(folder);
  if (!parsed) {
    // TODO(owner): Rename folders missing a 4-digit year (e.g. hackx3.0, hackx4.0, startup talks) to "<Event Name> <YYYY>".
    console.warn(
      `[build-photos] Skipping "${folder}": folder name must match "<Event Name> <YYYY>".`,
    );
    return null;
  }

  const folderPath = path.join(EVENTS_SRC_DIR, folder);
  const files = listSortedEntries(folderPath, (entry) => entry.isFile() && isImageFile(entry.name));
  const coverFile = pickCoverFile(files);
  if (!coverFile) {
    console.warn(`[build-photos] Skipping "${folder}": no supported images found.`);
    return null;
  }

  const outDir = path.join(PUBLIC_EVENTS_DIR, parsed.slug);
  if (path.dirname(outDir) !== PUBLIC_EVENTS_DIR) {
    throw new Error(`Refusing to write outside public/events: ${outDir}`);
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  await emitOptimizedFormats(path.join(folderPath, coverFile), path.join(outDir, 'cover'));

  const photoUrls = [];
  for (const [index, file] of files.entries()) {
    const stem = String(index + 1).padStart(2, '0');
    await emitOptimizedFormats(path.join(folderPath, file), path.join(outDir, stem));
    photoUrls.push(`/events/${parsed.slug}/${stem}.webp`);
  }

  return {
    slug: parsed.slug,
    name: parsed.name,
    year: parsed.year,
    cover: `/events/${parsed.slug}/cover.webp`,
    photos: photoUrls,
  };
}

export async function buildPhotos() {
  if (!fs.existsSync(EVENTS_SRC_DIR)) {
    console.info(
      '[build-photos] No assets/events directory found; keeping existing public/events.',
    );
    return [];
  }

  const subdirs = listSortedEntries(EVENTS_SRC_DIR, (entry) => entry.isDirectory());
  const events = [];

  for (const folder of subdirs) {
    const entry = await processEventFolder(folder);
    if (entry) {
      events.push(entry);
    }
  }

  events.sort((a, b) => Number(b.year) - Number(a.year) || a.name.localeCompare(b.name));

  fs.mkdirSync(path.dirname(EVENTS_JSON_PATH), { recursive: true });
  fs.writeFileSync(EVENTS_JSON_PATH, `${JSON.stringify(events, null, 2)}\n`, 'utf-8');
  console.info(`[build-photos] Generated ${events.length} event(s) -> public/events.json`);
  return events;
}

const isMain =
  typeof process.argv[1] === 'string' &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  buildPhotos().catch((error) => {
    console.error('[build-photos] Failed:', error);
    process.exitCode = 1;
  });
}
