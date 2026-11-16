/**
 * board-ambience-per-theme — glowing spores in the Chambers of Xeric (owner 2026-11-16, on the mock: "i like the spores"):
 * in some rooms a handful of pale green specks rise slowly from the floor, swaying, each fading in and out over its life.
 * Pure: the board asks `sporesAt` each frame; a speck's path depends only on the room's key and the clock.
 */
import { FLOOR_RECT, hash } from './roomKit';

export const SPORES = {
  /** one room in `share` has spores, `count` of them */
  share: 2,
  count: 8,
  /** mostly green, every third one near white */
  colors: [0x9dffb0, 0x9dffb0, 0xd8ffe0] as const,
  /** how long one rise takes, [min, max] ms */
  lifeMs: [7000, 11000] as const,
  /** px it sways either side, and the margin it keeps from the walls */
  sway: 4,
  margin: 6,
  /** brightest at mid-life, with a slow twinkle of ± `twinkle` */
  alpha: 0.62,
  twinkle: 0.25,
} as const;
export interface Spore { x: number; y: number; color: number; alpha: number }

export const hasSpores = (key: string): boolean => hash(key + ':spores') % SPORES.share === 0;

/** The room's spores at `now` (cell px, whole pixels, inside the floor). */
export function sporesAt(key: string, now: number): Spore[] {
  const F = FLOOR_RECT, M = SPORES.margin, seed = hash(key + ':spores');
  const r = (i: number, k: number) => (((Math.sin((seed % 9973) + i * 12.9898 + k * 78.233) * 43758.5453) % 1) + 1) % 1; // stable per spore
  const out: Spore[] = [];
  for (let i = 0; i < SPORES.count; i++) {
    const life = SPORES.lifeMs[0] + r(i, 1) * (SPORES.lifeMs[1] - SPORES.lifeMs[0]);
    const k = ((now + r(i, 2) * life) % life) / life; // 0 → 1 over one rise
    const x = F.x + M + r(i, 3) * (F.w - 2 * M) + Math.sin(k * 6 + i) * SPORES.sway;
    const y = F.y + F.h - M - k * (F.h - 2 * M) * (0.5 + 0.5 * r(i, 4));
    const alpha = Math.sin(k * Math.PI) * (SPORES.alpha + SPORES.twinkle * Math.sin(now / 300 + i));
    out.push({ x: Math.round(Math.min(F.x + F.w - 1, Math.max(F.x, x))), y: Math.round(y), color: SPORES.colors[i % SPORES.colors.length]!, alpha: Math.max(0, alpha) });
  }
  return out;
}
