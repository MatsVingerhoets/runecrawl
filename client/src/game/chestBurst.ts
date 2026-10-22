/**
 * anim-01-chest-open (owner 2026-09-29: "the lid opens → the item comes up out of the chest with pixel-art particles → it
 * moves to the centre of the screen and grows big"): the board half of a chest opening. The chest has swapped to its open
 * sprite; the item's icon rises out of its inside (only its rows above the inside's bottom line show, no mask) while
 * sparks in the item's rarity palette spray up and fall. At `BURST.handoffMs` the modal takes the icon over
 * and flies it to the screen centre. In world px; sparks are one art pixel of the room kit (`BURST.px`, 2 world px) on its grid.
 */
export const BURST = { riseMs: 560, handoffMs: 760, sparks: 24, spawnMs: 300, lift: 6, gravity: 140, px: 2 } as const;

/** Ease-out cubic: a quick rise that settles. */
const easeOut = (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3;

/**
 * How far the icon's bottom edge stands above the chest's mouth after `t` ms: from `-size` (the whole icon still inside
 * the chest) to `BURST.lift` px above it, in whole pixels.
 */
export const riseOffset = (t: number, size: number): number => Math.round(-size + (size + BURST.lift) * easeOut(t / BURST.riseMs));

export interface Spark { born: number; life: number; x: number; vx: number; vy: number; color: number }

/** A deterministic spray for one burst (`seed` = its id): `count` sparks along the mouth, `width` px wide, born over `spawnMs`. */
export function sparkSpray(seed: number, width: number, palette: readonly (readonly [number, number, number])[]): Spark[] {
  let s = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return Array.from({ length: BURST.sparks }, (_, i) => {
    const [r, g, b] = palette[i % palette.length]!;
    return { born: rnd() * BURST.spawnMs, life: 500 + rnd() * 400, x: Math.round(rnd() * (width - 1)), vx: (rnd() - 0.5) * 140, vy: -(60 + rnd() * 70), color: (r << 16) | (g << 8) | b };
  });
}

/** Where a spark is (px from its start on the mouth line, on the kit's 2-px grid) and its alpha in three steps, or null when gone. */
export function sparkAt(sp: Spark, t: number): { x: number; y: number; alpha: number } | null {
  const age = t - sp.born;
  if (age < 0 || age >= sp.life) return null;
  const s = age / 1000, f = age / sp.life;
  const grid = (v: number) => Math.round(v / BURST.px) * BURST.px;
  return { x: grid(sp.x + sp.vx * s), y: grid(sp.vy * s + (BURST.gravity * s * s) / 2), alpha: f < 0.5 ? 1 : f < 0.8 ? 0.66 : 0.33 };
}
