// task-pool-04: Zilyana's RD idle take 2 (PROMPTS 132) — owner 2026-11-04: "can you use the still legs from frame 1 and just
// leave the rest?". RD keeps her colours this time but switches her legs between crossed (frames 1–4) and apart (5–8), which
// reads as walking. Every frame keeps RD's wings, head, arms, sword and shield; only the leg area (x 38–66, rows 52+ of the
// 104 × 96 frame) is rebuilt from frame 1: its legs follow the frame's bob (the shield's dy — the most reliable lower-body
// anchor; no sideways shift, so the feet do not slide), the shield's lower edge in that area follows the shield's own offset.
// The skirt above the hem (x 38–50, rows 44–51) comes along with the legs (RD creases it for the legs-apart pose). Pixels the
// shifts leave open inside the figure take the pixel beside them; bits of RD's other foot left beside the sword tip (x 26–37,
// rows 72+, not connected to the sword above) are cleared.
// Usage: node scripts/zilyana-still-legs.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 104, FH = 96, C = s.width / FW, N = C * (s.height / FH);
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
const inside = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;
const rgb = (img, f, x, y) => { const i = at(img, f, x, y); return img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : null; };
const match = (f, [x0, y0, x1, y1]) => {
  let best = null;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    let e = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const a = rgb(s, 0, x, y); if (!a) continue;
      const b = inside(x + dx, y + dy) ? rgb(s, f, x + dx, y + dy) : null;
      e += b ? Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) : 300;
    }
    if (!best || e < best.e) best = { dx, dy, e };
  }
  return best;
};
const ZONE = { x0: 38, x1: 66, y0: 52 }, SHIELD = { x0: 51, x1: 66, y0: 48, y1: 62 };
const SKIRT = { x0: 38, x1: 50, y0: 44 };
const inZone = (x, y) => x >= ZONE.x0 && x <= ZONE.x1 && (y >= ZONE.y0 || (y >= SKIRT.y0 && x <= SKIRT.x1));
const inShield = (x, y) => x >= SHIELD.x0 && x <= SHIELD.x1 && y >= SHIELD.y0 && y <= SHIELD.y1;
const copy = (f, x, y, tx, ty) => { if (inside(tx, ty)) o.data.set(s.data.subarray(at(s, 0, x, y), at(s, 0, x, y) + 4), at(o, f, tx, ty)); };
for (let f = 1; f < N; f++) {
  const sh = match(f, [55, 40, 70, 51]);
  const before = new Uint8Array(FW * FH); // opaque in RD's frame → the figure's outline for the hole fill
  for (let y = ZONE.y0 - 4; y < FH; y++) for (let x = ZONE.x0; x <= ZONE.x1; x++) before[y * FW + x] = s.data[at(s, f, x, y) + 3] ? 1 : 0;
  for (let y = SKIRT.y0; y < FH; y++) for (let x = ZONE.x0; x <= ZONE.x1; x++) if (inZone(x, y)) o.data.fill(0, at(o, f, x, y), at(o, f, x, y) + 4);
  for (let y = SKIRT.y0 - 3; y < FH; y++) for (let x = ZONE.x0; x <= ZONE.x1; x++) if (!inShield(x, y) && inZone(x, y + sh.dy)) copy(f, x, y, x, y + sh.dy);
  for (let y = SHIELD.y0; y <= SHIELD.y1; y++) for (let x = SHIELD.x0; x <= SHIELD.x1; x++) if (rgb(s, 0, x, y) && y + sh.dy >= ZONE.y0) copy(f, x, y, x + sh.dx, y + sh.dy);
  let holes = 0; // a transparent pixel with figure on both sides (left/right or up/down) in the zone takes its left/upper neighbour
  for (let y = SKIRT.y0; y < FH - 1; y++) for (let x = ZONE.x0 + 1; x < ZONE.x1; x++) {
    const j = at(o, f, x, y); if (o.data[j + 3] || !inZone(x, y)) continue;
    const op = (u, v) => o.data[at(o, f, u, v) + 3] > 0;
    const k = op(x - 1, y) && op(x + 1, y) ? at(o, f, x - 1, y) : op(x, y - 1) && op(x, y + 1) ? at(o, f, x, y - 1) : -1;
    if (k >= 0) { o.data.set(o.data.subarray(k, k + 4), j); holes++; }
  }
  const seen = new Set(), todo = []; // the sword's pixels, flooded down from row 72
  for (let x = 26; x <= 37; x++) if (o.data[at(o, f, x, 72) + 3]) todo.push([x, 72]);
  while (todo.length) {
    const [x, y] = todo.pop(), k = y * FW + x;
    if (seen.has(k) || x < 26 || x > 37 || y < 72 || y >= FH || !o.data[at(o, f, x, y) + 3]) continue;
    seen.add(k); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  let strays = 0; // plus any skin there, and the grey line frame 7's foot hangs from at the sword tip's right edge
  const skin = (j) => o.data[j] > 140 && o.data[j + 1] > 100 && o.data[j] > o.data[j + 2] + 30;
  for (let y = 73; y < FH; y++) for (let x = 26; x <= 37; x++) {
    const j = at(o, f, x, y);
    if (o.data[j + 3] && (!seen.has(y * FW + x) || skin(j) || (f === 6 && x === 37 && y >= 75))) { o.data.fill(0, j, j + 4); strays++; }
  }
  console.log(`frame ${f + 1}: strays ${strays}, bob ${sh.dy}, shield ${sh.dx},${sh.dy}, holes filled ${holes}`);
}
fs.writeFileSync(out, PNG.sync.write(o));
if (ba) { // before (top) / after (bottom), all frames, 3×
  const K = 3, w = FW * K, h = FH * K, B = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rgb(img, f, Math.floor(x / K), Math.floor(y / K)) || [80, 80, 80];
    B.data.set([...c, 255], ((row * (h + 4) + y) * B.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(B));
}
