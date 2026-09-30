import { describe, expect, it } from 'vitest';
import { readPng } from './build-atlas.mjs';
import pieces from '../client/src/game/wardenChunks.json';

type Img = { width: number; height: number; data: Buffer };
const load = (name: string) => readPng(`art/gen/${name}.png`) as Img;

describe('the Warden death chunks (scripts/warden-kit.mjs, boss-death-02)', () => {
  const full = load('boss_warden_01'), dead = load('boss_warden_01_dead');
  const parts = pieces.names.map((n) => ({ n, lit: load(`boss_warden_01_p_${n}`), dead: load(`boss_warden_01_dead_p_${n}`) }));
  const op = (img: Img, i: number) => img.data[i * 4 + 3]! > 0;

  it('split the sprite exactly: every pixel in one chunk, same colours, lit and dead', () => {
    for (let i = 0; i < full.width * full.height; i++) {
      const owners = parts.filter((p) => op(p.lit, i));
      expect(owners.length).toBe(op(full, i) ? 1 : 0);
      for (const p of owners) for (let c = 0; c < 4; c++) {
        expect(p.lit.data[i * 4 + c]).toBe(full.data[i * 4 + c]);
        expect(p.dead.data[i * 4 + c]).toBe(dead.data[i * 4 + c]);
      }
    }
  });
  it('each chunk is ONE connected piece — no stray pixels ride along (owner: "pixels hanging on the arms")', () => {
    const W = full.width, H = full.height;
    for (const p of parts) {
      const cells = [...Array(W * H).keys()].filter((i) => op(p.lit, i));
      const seen = new Set([cells[0]!]), stack = [cells[0]!];
      while (stack.length) {
        const i = stack.pop()!, x = i % W, y = (i / W) | 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx, ny = y + dy, j = ny * W + nx;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && op(p.lit, j) && !seen.has(j)) { seen.add(j); stack.push(j); }
        }
      }
      expect(seen.size, p.n).toBe(cells.length);
    }
  });
});
