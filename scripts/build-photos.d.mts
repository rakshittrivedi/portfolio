export function slugifyEvent(input: string): string;
export function parseEventFolder(
  folderName: string,
): { name: string; year: string; slug: string } | null;
export function isImageFile(fileName: string): boolean;
export function pickCoverFile(sortedFiles: string[]): string | null;
export function buildPhotos(): Promise<
  Array<{ slug: string; name: string; year: string; cover: string; photos: string[] }>
>;
