/**
 * Noise tables for the fog mist (fogMist.ts): tileable, precomputed once, so a mist frame is a few bilinear lookups
 * per pixel. Pure (no Pixi, no DOM) and unit-tested.
 */
// --- tileable fbm tables: T×T value noise, octaves on lattices of the given spacings (texels), wrapped
export const T = 512;
function fbmTable(seed: number, spacings: number[]): Float32Array {
  let s = seed >>> 0;
  const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296);
  const out = new Float32Array(T * T);
  let amp = 0.5, total = 0;
  for (const spacing of spacings) {
    const n = T / spacing;
    const lat = Float32Array.from({ length: n * n }, rnd);
    for (let y = 0; y < T; y++) {
      const gy = y / spacing, iy = Math.floor(gy), fy = gy - iy, uy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < T; x++) {
        const gx = x / spacing, ix = Math.floor(gx), fx = gx - ix, ux = fx * fx * (3 - 2 * fx);
        const a = lat[(iy % n) * n + (ix % n)]!, b = lat[(iy % n) * n + ((ix + 1) % n)]!;
        const c = lat[((iy + 1) % n) * n + (ix % n)]!, d = lat[((iy + 1) % n) * n + ((ix + 1) % n)]!;
        out[y * T + x]! += amp * (a + (b - a) * ux + (c - a + (a - b + d - c) * ux) * uy);
      }
    }
    total += amp;
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] = out[i]! / total;
  return out;
}
/**
 * Tileable "dome" noise: one random point per lattice cell (spacing texels), value = 1 − distance to the nearest point
 * / spacing. Thresholded it gives unions of round bumps — the cauliflower outline of a cloud, which smooth value noise
 * never does (that reads as terrain). Two octaves mixed 2 : 1.
 */
function domeTable(seed: number, spacing: number): Float32Array {
  let s = seed >>> 0;
  const rnd = () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0) / 4294967296);
  const octave = (sp: number) => {
    const n = T / sp;
    const pts = Array.from({ length: n * n }, () => [rnd() * sp, rnd() * sp] as const);
    const out = new Float32Array(T * T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const cx = Math.floor(x / sp), cy = Math.floor(y / sp);
      let best = Infinity;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const gx = cx + dx, gy = cy + dy;
        const [px, py] = pts[(((gy % n) + n) % n) * n + (((gx % n) + n) % n)]!;
        const ddx = gx * sp + px - x, ddy = gy * sp + py - y;
        best = Math.min(best, ddx * ddx + ddy * ddy);
      }
      out[y * T + x] = Math.max(0, 1 - Math.sqrt(best) / sp);
    }
    return out;
  };
  const a = octave(spacing), b = octave(spacing / 2);
  for (let i = 0; i < a.length; i++) a[i] = (a[i]! * 2 + b[i]!) / 3;
  let mean = 0;
  for (const v of a) mean += v;
  domeMean.set(a, mean / a.length);
  return a;
}
export const domeMean = new WeakMap<Float32Array, number>();
let tables: Float32Array[] | null = null;
const ROUGH = [32, 16, 8, 4];
/** warp ×2: rough fbm (the curl) · edge: domes (puffy outline) · front and back puffs: domes */
export const noiseTables = () => (tables ??= [fbmTable(11, ROUGH), fbmTable(23, ROUGH), domeTable(37, 32), domeTable(51, 64), domeTable(67, 64)]);

/** bilinear, wrapped sample of a table at (x, y) table texels */
export function sample(tab: Float32Array, x: number, y: number): number {
  const fx0 = Math.floor(x), fy0 = Math.floor(y);
  const fx = x - fx0, fy = y - fy0;
  const x0 = fx0 & (T - 1), y0 = fy0 & (T - 1), x1 = (x0 + 1) & (T - 1), y1 = (y0 + 1) & (T - 1);
  const a = tab[y0 * T + x0]!, b = tab[y0 * T + x1]!, c = tab[y1 * T + x0]!, d = tab[y1 * T + x1]!;
  return a + (b - a) * fx + (c - a + (a - b + d - c) * fx) * fy;
}

