export function createRng(seed: number): () => number;
export function catmullRomToBeziers(pts: Array<{ x: number; y: number }>): Array<{
  p0: { x: number; y: number };
  c1: { x: number; y: number };
  c2: { x: number; y: number };
  p1: { x: number; y: number };
}>;
export function generateAutograph(seed: number): {
  seed: number;
  slantDeg: number;
  svg: string;
  strokeSvg: string;
  byteSize: number;
};
