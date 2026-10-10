import { describe, expect, it } from 'vitest';
import { analyseSprite, LOOP_MS, SHOWCASE_TIERS, showcaseColors, showcaseFrame, STEP_MS } from './itemShowcase';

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

  it('keeps the glow and aura off the sprite and everything inside the canvas', () => {
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) {
      const { glow, back, front } = frame(ms, 'legendary');
      for (const c of glow) expect(s.solid.has((c.y - 4) * 16 + (c.x - 4)) && c.x >= 4 && c.x < 20 && c.y >= 4 && c.y < 20).toBe(false);
      for (const c of [...glow, ...back, ...front]) expect(c.x >= 0 && c.y >= 0 && c.x < 24 && c.y < 24).toBe(true);
    }
  });
  it('steps at 60 fps: the same picture within a step', () => {
    expect(frame(1202, 'rare')).toEqual(frame(1214, 'rare'));
  });
  it('common stays behind the sprite: only the light disc and a few faint drifting specks', () => {
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) expect(frame(ms, 'common').front).toHaveLength(0);
  });
  it('legendary does more than rare', () => {
    const count = (r: 'rare' | 'legendary') => { let n = 0; for (let ms = 0; ms < LOOP_MS; ms += STEP_MS) n += frame(ms, r).front.length; return n; };
    expect(count('legendary')).toBeGreaterThan(count('rare'));
  });
  it('draws motes as tiny sparks: never bigger than 2 × 2 spark pixels (4 screen px)', () => {
    for (let ms = 0; ms < LOOP_MS; ms += STEP_MS * 7) {
      const { back, front } = frame(ms, 'legendary');
      for (const c of [...back, ...front]) if (c.w !== undefined) expect(Math.max(c.w, c.h ?? 0)).toBeLessThanOrEqual(4);
    }
  });
  it('each rarity up has more, faster, brighter motes and at least as many darts', () => {
    const order = (['common', 'uncommon', 'rare', 'legendary'] as const).map((r) => SHOWCASE_TIERS[r]);
    for (let i = 1; i < order.length; i++) {
      const [lo, hi] = [order[i - 1]!, order[i]!];
      expect(hi.motes).toBeGreaterThan(lo.motes);
      expect(hi.motion.life[1]).toBeLessThan(lo.motion.life[1]);
      expect(hi.motion.rise[1]).toBeGreaterThan(lo.motion.rise[1]);
      expect(hi.motion.alpha).toBeGreaterThan(lo.motion.alpha);
      expect(hi.motion.dart).toBeGreaterThanOrEqual(lo.motion.dart);
    }
  });
});

describe('showcaseColors', () => {
  it('uses the owner brief for the cloak: purple aura, gold and purple sparkles', () => {
    const c = showcaseColors('cloak', sprite(), 'rare');
    expect(c.spark).not.toEqual(c.spark2);
    expect(c.aura[2]).toBeGreaterThan(c.aura[0]);
  });
});
