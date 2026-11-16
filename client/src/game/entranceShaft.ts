/**
 * board-hd-06 — the entrance (owner 2026-10-25/26): no stairwell sprite; the team came down a rope from the desert. A shaft
 * of sunlight falls from a hole in the ceiling onto the floor, and a rope hangs down through it and lies in an open S-curve
 * where the mobs stand in other rooms. The rope is RD's (PROMPTS row 79, take 1: "the top right is perfect"), cut out of its
 * room concept as drawn (`scripts/entrance-rope-cut.mjs`); `scripts/entrance-rope.mjs` makes its curve narrower (owner:
 * "exactly this one … but just less wide") by leaving out whole columns where the rope runs sideways — RD's pixels unchanged. The light copies the colours of
 * the concept the owner liked (row 75), measured per channel, at 0.4 of their strength (owner: "way less bright"); it
 * brightens the room's own floor (screen blend) instead of repainting it. A few dust motes drift in the beam.
 * Pure: the board asks for the light runs once and for the motes each frame.
 */
import type { LightRect } from './roomKit';

export const ENTRANCE_ROPE = 'ambience_entrance_rope';
/** the rope sprite in the cell: its top row is the cell's top edge (it goes on up, out of view) */
export const ROPE_AT = { x: 61, y: 0, w: 43, h: 84 } as const;

export const SHAFT = {
  /** the light's colour; drawn with a screen blend, so a run of alpha a adds colour × a: 1 − (1 − floor)(1 − colour·a) */
  color: 0xffc077,
  /** 0.65 of the concept's strength measured on its floor, × the owner's 0.4 */
  strength: 0.65 * 0.4,
  /** the floor patch: an oval under the rope's curve, a bright inside and a softer rim */
  patch: { cx: 82, cy: 63, rx: 32, ry: 15, inner: 0.82, rim: 0.7 },
  /** the cone: half-width `top` at the cell's top edge, widening to the patch; a core and a softer rim */
  cone: { top: 16, core: 0.7, rim: 0.62 },
} as const;

/** board-ambience-per-theme (owner 2026-11-16, on the mock: "the entrances are good"): what falls through the hole differs per
 *  board — ToA the desert sun, ToB cold moonlight, CoX a pale cave light; the dust in the beam takes a matching tone. */
export const SHAFT_COLOR: Record<'toa' | 'tob' | 'cox', number> = { toa: SHAFT.color, tob: 0x9fb4ff, cox: 0xb8ffd0 };
export const MOTE_COLOR: Record<'toa' | 'tob' | 'cox', number> = { toa: 0xfff8e0, tob: 0xe6ecff, cox: 0xe8fff0 };

/** The shaft's light as 1-px runs (cell px), in two layers each drawn with a screen blend, as in the approved mock: the
 *  cone (down to the patch's edge; the two never overlap) and the patch. Alphas are final (× strength). */
export function shaftLight(): { cone: LightRect[]; patch: LightRect[] } {
  const { patch: P, cone: C, color, strength } = SHAFT;
  const inPatch = (x: number, y: number) => Math.hypot((x + 0.5 - P.cx) / P.rx, (y + 0.5 - P.cy) / P.ry);
  const coneAt = (x: number, y: number): number => {
    if (y >= P.cy || inPatch(x, y) < 1) return 0; // the cone ends where the patch begins: never both on one pixel (owner: a bright band over the rope)
    const half = C.top + (P.rx - C.top) * Math.min(1, y / (P.cy - P.ry + 2)), d = Math.abs(x + 0.5 - P.cx) / half;
    return d < C.core ? 1 : d < 1 ? C.rim : 0;
  };
  const patchAt = (x: number, y: number): number => { const e = inPatch(x, y); return e < P.inner ? 1 : e < 1 ? P.rim : 0; };
  const runs = (at: (x: number, y: number) => number): LightRect[] => {
    const out: LightRect[] = [];
    for (let y = 0; y <= P.cy + P.ry; y++) {
      let start = 0, cur = 0;
      for (let x = P.cx - P.rx - 1; x <= P.cx + P.rx + 1; x++) {
        const a = x <= P.cx + P.rx ? at(x, y) : 0;
        if (a === cur) continue;
        if (cur) out.push({ x: start, y, w: x - start, h: 1, color, alpha: cur * strength });
        start = x; cur = a;
      }
    }
    return out;
  };
  return { cone: runs(coneAt), patch: runs(patchAt) };
}

/** Dust in the beam: each mote sinks slowly through the cone and sways a little, fading in at the top and out near the floor. */
export const MOTES = { count: 6, color: 0xfff8e0, fall: [2.5, 5] as const, sway: 1.5, swayMs: [3500, 6500] as const, alpha: 0.7 } as const;
export interface Mote { x: number; y: number; alpha: number }

/** Where the motes are at `now` (ms): whole cell px inside the cone, between the top edge and the patch. */
export function motesAt(now: number): Mote[] {
  const { patch: P, cone: C } = SHAFT, h = P.cy - 4;
  const out: Mote[] = [];
  for (let i = 0; i < MOTES.count; i++) {
    const r = (k: number) => ((Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1; // stable per mote
    const fall = MOTES.fall[0] + r(1) * (MOTES.fall[1] - MOTES.fall[0]), swayMs = MOTES.swayMs[0] + r(2) * (MOTES.swayMs[1] - MOTES.swayMs[0]);
    const y = (r(3) * h + (now / 1000) * fall) % h;
    const half = C.top + (P.rx - C.top) * Math.min(1, y / (P.cy - P.ry + 2));
    const x = P.cx + (r(4) * 2 - 1) * half * 0.6 + Math.sin((now / swayMs + r(5)) * 2 * Math.PI) * MOTES.sway;
    const edge = Math.min(y / 8, (h - y) / 8, 1); // fade in under the top edge, out above the patch
    out.push({ x: Math.round(x), y: Math.round(y), alpha: MOTES.alpha * edge });
  }
  return out;
}
