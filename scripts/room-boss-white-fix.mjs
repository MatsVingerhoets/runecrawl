// task-pool-04 (.claude/skills/room-boss-sprite): RD idles sometimes paint pure-white marks that the still does not have
// (Graardor's eyes; the Kalphite Queen's abdomen, batch 1). Every pure-white pixel (all channels > 240) inside the frames
// takes the commonest non-white colour around it — repeated so a block fills from its edges inward. Only those pixels
// change. Usage: node scripts/room-boss-white-fix.mjs <sheet.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), W = s.width, H = s.height;
const at = (x, y) => (y * W + x) * 4;
const isWhite = (i) => s.data[i + 3] && s.data[i] > 240 && s.data[i + 1] > 240 && s.data[i + 2] > 240;
let left = [], total = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isWhite(at(x, y))) left.push([x, y]);
total = left.length;
while (left.length) {
  const next = [], set = [];
  for (const [x, y] of left) {
    const cnt = new Map();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (x + dx < 0 || y + dy < 0 || x + dx >= W || y + dy >= H) continue; const i = at(x + dx, y + dy); if (!s.data[i + 3] || isWhite(i)) continue; const k = s.data.readUInt32BE(i); cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    const best = [...cnt].sort((a, b) => b[1] - a[1])[0];
    if (best) set.push([x, y, best[0]]); else next.push([x, y]);
  }
  if (!set.length) break;
  for (const [x, y, c] of set) s.data.writeUInt32BE(c >>> 0, at(x, y));
  left = next;
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`${total} white px recoloured${left.length ? `, ${left.length} left` : ''}`);
