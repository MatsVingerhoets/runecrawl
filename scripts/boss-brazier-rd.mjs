// board-hd-08 item 2 (owner 2026-10-28: "let rd try the brazier animation"): RD subtle_motion take 1 (PROMPTS row 98,
// art/gen/candidates/anim/boss-brazier-fire-take1-0.png, 4 × 2 sheet of 48 × 48) → boss_brazier_03_rd_f0 … f7 (28 × 37, 1 row above the still).
// RD's palette snap flattened the still bowl's 35 tones to ~12 (same shape and outline, 213 of 300 body pixels changed
// tone), so every pixel RD leaves the same in all 8 frames goes back to the still's pixel; only the pixels RD animates
// (flame, coals, sparks) keep RD's colour. `RAW=1` writes RD's frames untouched instead (for the side-by-side).
// Owner 2026-10-28 ("the bowl is still moving all over the place"): RD also flickers rim, sides and body pixels, so
// motion is only kept inside the fire: above the rim (rows ≤ 10) where the still is empty or flame-red/gold, and in
// the coal bed between the rim walls (FIRE_BED); every other pixel is always the still's.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const sheet = PNG.sync.read(fs.readFileSync('art/gen/candidates/anim/boss-brazier-fire-take1-0.png'));
const still = PNG.sync.read(fs.readFileSync('art/gen/candidates/anim/brazier_anim_in48.png')); // the still padded to 48
const S = 48, N = 8, COLS = sheet.width / S;
const CROP = { x: 10, y: 5, w: 28, h: 37 }; // the still sits at (10, 6) in the padded 48; RD's highest spark reaches row 5 → 1 row taller than the still
const px = (png, w, x, y) => { const i = (y * w + x) * 4; return [...png.data.slice(i, i + 4)]; };
const at = (f, x, y) => px(sheet, sheet.width, (f % COLS) * S + x, Math.floor(f / COLS) * S + y);
const key = (c) => (c[3] ? c.join() : '0');
const raw = !!process.env.RAW;
// crop coordinates: row → [first, last] column of the coal bed inside the rim walls
const FIRE_BED = { 11: [7, 20], 12: [7, 21], 13: [6, 21], 14: [6, 21], 15: [6, 21], 16: [6, 21], 17: [6, 21], 18: [6, 21], 19: [6, 21], 20: [7, 20], 21: [8, 19] };
const FLAME = new Set(['174,80,56,255', '165,63,42,255', '138,122,68,255']); // the still's flame reds + gold core
const inFire = (x, y) => {
  if (y === 10 && (x < 7 || x > 20)) return false; // RD grows the rim's outer edge here
  if (y <= 10) { const c = px(still, S, CROP.x + x, CROP.y + y); return !c[3] || FLAME.has(c.join()); }
  const bed = FIRE_BED[y];
  return !!bed && x >= bed[0] && x <= bed[1];
};
const strip = new PNG({ width: CROP.w * N, height: CROP.h }); // the preview sheet (client/public/art)
for (let f = 0; f < N; f++) {
  const out = new PNG({ width: CROP.w, height: CROP.h });
  for (let y = 0; y < CROP.h; y++)
    for (let x = 0; x < CROP.w; x++) {
      const sx = CROP.x + x, sy = CROP.y + y;
      const moves = new Set(Array.from({ length: N }, (_, g) => key(at(g, sx, sy)))).size > 1;
      out.data.set(raw || (moves && inFire(x, y)) ? at(f, sx, sy) : px(still, S, sx, sy), (y * CROP.w + x) * 4);
    }
  const name = `boss_brazier_03_rd${raw ? 'raw' : ''}_f${f}`;
  fs.writeFileSync(`art/gen/${raw ? 'candidates/anim/' : ''}${name}.png`, PNG.sync.write(out));
  PNG.bitblt(out, strip, 0, 0, CROP.w, CROP.h, f * CROP.w, 0);
}
fs.writeFileSync(`client/public/art/brazier-${raw ? 'rdraw' : 'rd'}-frames.png`, PNG.sync.write(strip));
console.log(raw ? 'raw frames → art/gen/candidates/anim/' : 'boss_brazier_03_rd_f0 … f7');
