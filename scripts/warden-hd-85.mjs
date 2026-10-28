// board-hd-08 item 3 (owner 2026-10-28: "85% fits nicely indeed" → two RD takes at 85 % missed, RD fills the canvas → owner:
// "the 85% you sent me did not look bad, cant we use that one?"): the HD Warden at 85 %, a nearest-neighbour shrink of the
// fixed take 2 (art/gen/candidates/warden/warden-hd-take2-fix.png, 104 × 94 → 88 × 80) — whole source pixels kept,
// no blending, every ~7th row and column dropped. The owner's explicit choice for this sprite (normally RD sprites are
// never resampled). → art/gen/boss_warden_02.png. node scripts/warden-hd-85.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const SRC = 'art/gen/candidates/warden/warden-hd-take2-fix.png', OUT = 'art/gen/boss_warden_02.png', SCALE = 0.85;
const s = PNG.sync.read(fs.readFileSync(SRC));
const W = Math.round(s.width * SCALE), H = Math.round(s.height * SCALE);
const o = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const sx = Math.min(s.width - 1, Math.floor(x / SCALE)), sy = Math.min(s.height - 1, Math.floor(y / SCALE));
    const i = (sy * s.width + sx) * 4;
    if (s.data[i + 3] > 127) o.data.set([...s.data.slice(i, i + 3), 255], (y * W + x) * 4);
  }
fs.writeFileSync(OUT, PNG.sync.write(o));
console.log(`${W} × ${H} → ${OUT}`);
