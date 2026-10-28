// board-hd-08 item 2 (owner 2026-10-28: "lets go with the braziers first"): the HD brazier's fire loop, scripted from the
// still (art/gen/boss_brazier_03.png, cut from the RD room concept) — no RD, only its own colours. Per frame: the tongue
// above the bowl (columns x 11–18, rows 0–8) sways and breathes, two sparks rise and die, and the coals in the bowl
// (rows 10–19) flicker between the still's two reds. Row 9 and the bowl / core stay as drawn.
// Usage: node scripts/boss-brazier-fire.mjs → art/gen/boss_brazier_03_f0 … f5.png (28 × 36)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/boss_brazier_03.png'));
const W = src.width;
const R = [174, 80, 56], r = [165, 63, 42], RIM = [45, 28, 18];
const same = (c, d) => c[0] === d[0] && c[1] === d[1] && c[2] === d[2];
const px = (png, x, y) => { const i = (y * W + x) * 4; return [...png.data.slice(i, i + 4)]; };
const set = (png, x, y, c) => png.data.set(c.length === 4 ? c : [...c, 255], (y * W + x) * 4);
const isFire = (c) => c[3] && (same(c, R) || same(c, r));

// the tongue's top row per column x 11 … 18 (frame 0 = the still); the top pixel of a shoulder column is the darker red
const TOPS = [
  [5, 6, 5, 3, 3, 5, 7, 8],
  [6, 5, 4, 3, 2, 4, 6, 8],
  [6, 5, 4, 4, 3, 4, 6, 7],
  [5, 4, 3, 3, 4, 5, 6, 8],
  [5, 4, 2, 3, 4, 6, 7, 8],
  [6, 5, 4, 3, 4, 5, 7, 8],
];
// sparks: [x, colour, row per frame (null = none)] — each rises 1 row a frame and dies at the top
const SPARKS = [
  [10, R, [2, 1, 0, null, 4, 3]],
  [19, r, [2, null, 4, 3, 2, 1]],
];
const hash = (x, y, f) => { let h = (x * 73856093) ^ (y * 19349663) ^ (f * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return (h ^ (h >>> 16)) >>> 0; };

TOPS.forEach((tops, f) => {
  const out = new PNG({ width: W, height: src.height });
  src.data.copy(out.data);
  // clear the still's tongue + sparks (rows 0–8); the back rim (row 7) shows where no flame covers it
  for (let y = 0; y <= 8; y++) for (let x = 0; x < W; x++) if (isFire(px(src, x, y))) set(out, x, y, y === 7 ? RIM : [0, 0, 0, 0]);
  tops.forEach((top, i) => {
    const x = 11 + i, shoulder = top >= 5;
    for (let y = top; y <= 8; y++) set(out, x, y, y === top && shoulder ? r : R);
  });
  for (const [x, c, rows] of SPARKS) if (rows[f] !== null) set(out, x, rows[f], c);
  // the coals: about a quarter of their red pixels swap tone each frame
  if (f > 0) for (let y = 10; y < src.height; y++) for (let x = 0; x < W; x++) {
    const c = px(src, x, y);
    if (isFire(c) && hash(x, y, f) % 4 === 0) set(out, x, y, same(c, R) ? r : R);
  }
  fs.writeFileSync(`art/gen/boss_brazier_03_f${f}.png`, PNG.sync.write(out));
  console.log(`boss_brazier_03_f${f}`);
});
