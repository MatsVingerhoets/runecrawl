// task-pool-04: Commander Zilyana — RD cut her left wing (viewer's left) at the canvas edge in takes 1 and 2 (PROMPTS
// 122, 126); owner 2026-11-04: "can you try to recreate the left wing yourself?". Her right wing in take 2 is whole: the pale
// upper arc (rows ≤ 32, x ≥ 51) and the blue drape down her right side (rows 33–87, x ≥ 70: each row's run from the
// right edge in to the outline it shares with the shield — below row 87 the rightmost pixels are her feet, not wing). That wing, mirrored around x = <axis>, is painted onto a canvas widened by <pad> px on
// the left (+2 right, +2 bottom) — ONLY into empty pixels, so her body and the cut wing piece stay exactly as RD drew them
// and the mirrored drape continues the piece past the old edge. Usage: node scripts/zilyana-wing-mirror.mjs <take2.png> <out.png> [axis=40] [pad=16]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, axisArg = '40', padArg = '16'] = process.argv.slice(2);
const A = +axisArg, P = +padArg, s = PNG.sync.read(fs.readFileSync(src)), W = s.width, H = s.height;
const at = (x, y) => (y * W + x) * 4, op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[at(x, y) + 3] > 0;
const dark = (x, y) => { const i = at(x, y); return s.data[i] + s.data[i + 1] + s.data[i + 2] < 40; };
const wing = [];
for (let y = 0; y < H; y++) {
  if (y <= 32) { for (let x = 51; x < W; x++) if (op(x, y)) wing.push([x, y]); continue; }
  if (y > 87) continue;
  let x = W - 1; while (x >= 70 && !op(x, y)) x--;          // the drape: from its right outline inward…
  let seen = 0;
  for (; x >= 70 && op(x, y); x--) { wing.push([x, y]); if (dark(x, y)) { if (seen > 1) break; } else seen++; } // …to its left outline
}
const o = new PNG({ width: W + P + 2, height: H + 2 });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.data.set(s.data.subarray(at(x, y), at(x, y) + 4), (y * o.width + x + P) * 4);
// Owner 2026-11-04 (red outline on the 114 × 114 version): "the piece in red should be removed but not blatantly check the
// main body still" — what is left of RD's own left wing (the spike over her arm, the dark drape band and its hanging strand
// between the mirrored wing and her sword arm) goes before the mirror, so the mirrored wing fills those pixels instead.
// Polygon in widened-canvas pixels, traced from the owner's mark; her hand and hilt (rows 49–56, x ≥ 25) and the sword
// (rows ≥ 49, x ≥ 30) are kept out of it so not one body pixel changes.
const RED = [[30.3, 7.4], [31.7, 11.3], [20.3, 22], [20.3, 28.5], [23.9, 41.4], [26.4, 45.7], [25.6, 50], [29.9, 52.9], [30.3, 66.5], [32.5, 73.6], [31.7, 78], [30.3, 78.6], [18.8, 79.7], [15.6, 77], [13.8, 55.7], [15.6, 18.5], [28.8, 7.4]];
const inRed = (x, y) => { let c = false; for (let i = 0, j = RED.length - 1; i < RED.length; j = i++) { const [xi, yi] = RED[i], [xj, yj] = RED[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
// Just outside the mark lie the rest of the piece: the spike's thin tip running up over her arm (rows 11–20, x 20–32), the
// strand's last pixels (rows 79–80, x 24–28) and the drape colours under the hilt's crossguard (rows 49–56, x 25–29 — the
// guard's gold and every outline stay).
const DRAPE = new Set(['687dcb', '7b7a97', 'b8b6e1', 'bcc7d0', '25190c']);
const hex = (j) => [0, 1, 2].map((k) => o.data[j + k].toString(16).padStart(2, '0')).join('');
const kept = (x, y) => (y >= 49 && y <= 56 && x >= 25) || (y >= 49 && x >= 30);
const rest = (x, y, j) => (y >= 11 && y <= 20 && x >= 20 && x <= 32) || (y >= 79 && y <= 80 && x >= 24 && x <= 28)
  || (y >= 49 && y <= 56 && x >= 25 && x <= 29 && DRAPE.has(hex(j)));
let red = 0;
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) {
  const j = (y * o.width + x) * 4;
  if (o.data[j + 3] && ((inRed(x + 0.5, y + 0.5) && !kept(x, y)) || rest(x, y, j))) { o.data.fill(0, j, j + 4); red++; }
}
let n = 0;
for (const [x, y] of wing) {
  const tx = 2 * A - x + P;
  if (tx < 0 || tx >= o.width) continue;
  const j = (y * o.width + tx) * 4;
  if (o.data[j + 3]) continue;                               // never over her body or the cut wing piece
  o.data.set(s.data.subarray(at(x, y), at(x, y) + 4), j); n++;
}
// RD's outline of the old wing's top edge loops over her head with nothing inside (x 32–51 of the widened canvas on rows
// 7–11, x 40–51 on row 12); next to the mirrored wing it reads as a stray line, so it goes. The wing's own top edge
// (x 29–31) keeps its outline.
let arc = 0;
for (let y = 0; y <= 12; y++) for (let x = y <= 11 ? 32 : 40; x < W; x++) {
  if (x > 51) break;
  const j = (y * o.width + x) * 4;
  if (o.data[j + 3]) { o.data.fill(0, j, j + 4); arc++; }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`old wing piece ${red} px removed; stray arc ${arc} px removed`);
console.log(`wing ${wing.length} px; mirrored into ${n} empty px; ${o.width} × ${o.height}`);
