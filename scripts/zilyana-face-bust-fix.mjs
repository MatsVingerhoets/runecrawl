// task-pool-04: Zilyana's recoloured idle (scripts/zilyana-idle-recolour.mjs) — owner 2026-11-04: "you will need to cleanup the
// frames for zilyana, the colors look good. look at frame 1 as reference for the face and buste for example theyre doing the
// worst things right now". RD barely moves her (a bob of at most 2 px) but redraws her face, hair and gold top differently in
// every frame and spills hair over her shoulders and wings. So, like Graardor's eyes, every frame gets frame 1's head and bust
// (hair, face, shoulders, gold top: rows 13–24 x 43–61, rows 25–30 x 34–60, rows 31–36 x 34–57 of the 104 × 96 frame,
// transparency included) moved by that frame's own head offset (matched on frame 1's head); hair-red pixels RD left outside
// that area take frame 1's pixel moved by the wing's offset (or go transparent). The upper wing arcs next to her shoulders get
// the same (skin streaks and broken outline bits there): frame 1's arcs (left x 14–33 rows 12–32 + x 34–42 rows 12–24, right
// x 60–95 rows 12–27) moved by each wing's own offset, under the head and bust. Below that RD is no better: her legs jump
// between crossed (frames 1–2), merged (3–4) and apart (5–8), and the wing drapes break into specks with a stray spike in 7–8.
// RD's real motion is only that bob (0–2 px per part, dx always 0), so the drapes (left x ≤ 32 rows 25–37 + x ≤ 29 rows 38+,
// right x ≥ 80 rows 28+) follow their wing's offset and the lower body (dress, legs, sword, shield: x 30–79 rows 37+) the
// dress's — frame 1's pixels, pasted over RD's frame so seams keep RD's pixels. Everything bobs as RD bobbed it.
// Usage: node scripts/zilyana-face-bust-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 104, FH = 96, C = s.width / FW, N = C * (s.height / FH);
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
const inside = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;
const ROWS = [[13, 24, 43, 61], [25, 30, 34, 60], [31, 36, 34, 57]];
const core = [];
for (const [y0, y1, x0, x1] of ROWS) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) core.push([x, y]);
const inCore = new Set(core.map(([x, y]) => y * FW + x));
const rgb = (img, f, x, y) => { const i = at(img, f, x, y); return img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : null; };
const hair = (c) => c && c[0] > 100 && c[1] < 80 && c[2] < 80 && c[0] > c[1] * 1.8;
const match = (f, box) => { // frame 1's part → where it is in frame f (±5 px)
  let best = null;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    let e = 0;
    for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) {
      const a = rgb(s, 0, x, y); if (!a) continue;
      const b = inside(x + dx, y + dy) ? rgb(s, f, x + dx, y + dy) : null;
      e += b ? Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) : 300;
    }
    if (!best || e < best.e) best = { dx, dy, e };
  }
  return best;
};
for (let f = 1; f < N; f++) {
  const h = match(f, [44, 13, 58, 24]), wr = match(f, [62, 14, 85, 26]), wl = match(f, [26, 14, 36, 24]);
  let spill = 0;
  for (let y = 8; y <= 40; y++) for (let x = 20; x < FW; x++) {
    if (inCore.has((y - h.dy) * FW + x - h.dx) || !hair(rgb(s, f, x, y))) continue;
    const w = x < 50 ? wl : wr, sx = x - w.dx, sy = y - w.dy, j = at(o, f, x, y);
    const k = inside(sx, sy) && !hair(rgb(s, 0, sx, sy)) && !inCore.has(sy * FW + sx) ? at(s, 0, sx, sy) : -1;
    if (k >= 0) o.data.set(s.data.subarray(k, k + 4), j); else o.data.fill(0, j, j + 4);
    spill++;
  }
  const d = match(f, [40, 38, 54, 52]);
  const arc = (x0, x1, y0, y1, w) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inside(x + w.dx, y + w.dy) && !inCore.has(y * FW + x)) o.data.set(s.data.subarray(at(s, 0, x, y), at(s, 0, x, y) + 4), at(o, f, x + w.dx, y + w.dy)); };
  arc(0, 32, 25, 37, wl); arc(0, 29, 38, FH - 1, wl); arc(80, FW - 1, 28, FH - 1, wr); arc(30, 79, 37, FH - 1, d);
  arc(14, 33, 12, 32, wl); arc(34, 42, 12, 24, wl); arc(60, 95, 12, 27, wr);
  for (const [x, y] of core) if (inside(x + h.dx, y + h.dy)) o.data.set(s.data.subarray(at(s, 0, x, y), at(s, 0, x, y) + 4), at(o, f, x + h.dx, y + h.dy));
  console.log(`frame ${f + 1}: head ${h.dx},${h.dy}; wings ${wl.dx},${wl.dy} / ${wr.dx},${wr.dy}; dress ${d.dx},${d.dy}; hair spill ${spill} px`);
}
fs.writeFileSync(out, PNG.sync.write(o));
if (ba) { // upper bodies, before (top) / after (bottom), 6×
  const K = 6, X0 = 22, X1 = 90, Y0 = 6, Y1 = 50, w = (X1 - X0) * K, h = (Y1 - Y0) * K, B = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rgb(img, f, X0 + Math.floor(x / K), Y0 + Math.floor(y / K)) || [80, 80, 80];
    B.data.set([...c, 255], ((row * (h + 4) + y) * B.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(B));
}
