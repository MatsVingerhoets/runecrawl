import { describe, expect, it } from 'vitest';
import { analyseSprite, BOB_CELLS, bobLift, LOOP_MS, SHOWCASE_TIERS, showcaseColors, showcaseFrame, STEP_MS } from './itemShowcase';

/** A 16 × 16 test sprite: a 6 × 6 purple square with a black outline and one white highlight on its top edge. */
function sprite() {
  const S = 16, d = new Uint8ClampedArray(S * S * 4);
  const set = (x: number, y: number, c: number[]) => d.set([...c, 255], (y * S + x) * 4);
  for (let y = 5; y <= 10; y++) for (let x = 5; x <= 10; x++) set(x, y, x === 5 || x === 10 || y === 5 || y === 10 ? [0, 0, 0] : [120, 80, 200]);
  set(7, 6, [255, 255, 255]);
  return analyseSprite(d, S);
}

describe('analyseSprite', () => {
  const s = sprite();
  it('finds the silhouette, the rim around it and the aura bands', () => {
    expect(s.solid.size).toBe(36);
    expect(s.rim).toHaveLength(24);
    expect(s.dist[4 * 16 + 7]).toBe(1); // directly above the top edge
    expect(s.dist[2 * 16 + 7]).toBe(3);
    expect(s.dist[0]).toBe(0); // far corner: no aura
  });
  it('puts glints on light edge pixels and takes the tint from saturated pixels', () => {
    expect(s.bright[0]).toEqual([7, 6]);
    expect(s.tint).toEqual([120, 80, 200]);
  });
});

describe('showcaseFrame', () => {
  const s = sprite(), colors = showcaseColors('test', s, 'rare');
  const frame = (ms: number, rarity: keyof typeof SHOWCASE_TIERS) => showcaseFrame(ms, SHOWCASE_TIERS[rarity], s, colors, 24, 24, 4, 4, 1);

  it('keeps the light, rays, aura and shadow off the (bobbing) sprite and everything inside the canvas', () => {
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) {
      const { front } = frame(ms, 'legendary'), { back, lift } = showcaseFrame(ms, { ...SHOWCASE_TIERS.legendary, motes: 0 }, s, colors, 24, 24, 4, 4, 1);
      const top = 4 - lift; // the sprite rides the bob
      for (const c of back) expect(s.solid.has((c.y - top) * 16 + (c.x - 4)) && c.x >= 4 && c.x < 20 && c.y >= top && c.y < top + 16).toBe(false);
      for (const c of [...back, ...front]) expect(c.x >= 0 && c.y >= 0 && c.x < 24 && c.y < 24).toBe(true);
    }
  });
  it('steps at 10 fps: the same picture within a step', () => {
    expect(frame(1210, 'rare')).toEqual(frame(1290, 'rare'));
  });
  it('common stays quiet: the light disc and one small glint, no sweep, sparkles or rays', () => {
    let n = 0;
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) { const f = frame(ms, 'common').front; expect(f.length).toBeLessThanOrEqual(5); n += f.length; }
    expect(n).toBeGreaterThan(0);
  });
  it('rare sweeps light over the sprite once per loop, only on lit pixels', () => {
    const swept = new Set<string>();
    const sweepOnly = { ...SHOWCASE_TIERS.rare, sparkles: 0, glints: 0 };
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) {
      const f = showcaseFrame(ms, sweepOnly, s, colors, 24, 24, 4, 4, 1);
      for (const c of f.front) swept.add(`${c.x - 4},${c.y - (4 - f.lift)}`); // sprite coordinates, the bob taken out
    }
    expect(swept.size).toBeGreaterThan(0);
    expect([...swept].some((k) => { const [x, y] = k.split(',').map(Number); return x === 5 || x === 10 || y === 5 || y === 10; })).toBe(false); // the black outline
  });
  it('legendary does more than rare', () => {
    const count = (r: 'rare' | 'legendary') => { let n = 0; for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) n += frame(ms, r).front.length; return n; };
    expect(count('legendary')).toBeGreaterThan(count('rare'));
  });
});

describe('bob', () => {
  it('floats 0–2 whole cells, rests at 0 and peaks mid-way', () => {
    const lifts = Array.from({ length: LOOP_MS / STEP_MS }, (_, i) => bobLift(i * STEP_MS));
    expect(Math.min(...lifts)).toBe(0);
    expect(Math.max(...lifts)).toBe(BOB_CELLS);
    expect(lifts.every(Number.isInteger)).toBe(true);
  });
});

describe('rarity identity', () => {
  it('legendary turns gold rays, rare pulses rings, never both', () => {
    expect(SHOWCASE_TIERS.legendary.rays).toBeGreaterThan(0);
    expect(SHOWCASE_TIERS.legendary.ripples).toBe(0);
    expect(SHOWCASE_TIERS.rare.ripples).toBeGreaterThan(0);
    expect(SHOWCASE_TIERS.rare.rays).toBe(0);
  });
});

describe('showcaseColors', () => {
  it('uses the owner brief for the cloak: purple aura, gold and purple sparkles', () => {
    const c = showcaseColors('cloak', sprite(), 'rare');
    expect(c.spark).not.toEqual(c.spark2);
    expect(c.aura[2]).toBeGreaterThan(c.aura[0]);
  });
});
