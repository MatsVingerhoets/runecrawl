// room-types-17: the Smith's Anvil WITHOUT its stone (owner 2026-10-17: "lets remove the stone alltogether its difficult to
// get right it seems"). From content_anvil_03 (RD take 4, lengthened): every stone pixel goes, the slab's own outline goes,
// and only outline pixels touching the iron (8-neighbourhood) stay — the anvil keeps its own outline, feet included.
// No new pixels or colours; then trimmed. It stands on the board-drawn floor shadow (GROUND_SHADOW).
// Usage (after scripts/content-anvil-short.mjs): node scripts/content-anvil-bare.mjs → art/gen/content_anvil_04.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/content_anvil_03.png'));
const { width: W, height: H } = src;
const IRON = new Set(['abb6be', '7f848b', '3a3b44', 'd36f31', '5a5d65', '25252f']);
const OUTLINE = '050404';
const hex = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4; return src.data[i + 3] < 128 ? null : [0, 1, 2].map((c) => src.data[i + c].toString(16).padStart(2, '0')).join(''); };
const nearIron = (x, y) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => IRON.has(hex(x + dx, y + dy) ?? '')));
const keep = (x, y) => { const h = hex(x, y); return IRON.has(h) || (h === OUTLINE && nearIron(x, y)); };

let x0 = W, x1 = -1, y0 = H, y1 = -1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (keep(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const out = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (keep(x, y)) {
  const s = (y * W + x) * 4, d = ((y - y0) * out.width + (x - x0)) * 4;
  for (let c = 0; c < 4; c++) out.data[d + c] = src.data[s + c];
}
fs.writeFileSync('art/gen/content_anvil_04.png', PNG.sync.write(out));
console.log(`wrote content_anvil_04 ${out.width} × ${out.height} (content_anvil_03 without its stone)`);
