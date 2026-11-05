// task-pool-04: Phantom Muspah idle take 1 (PROMPTS 153) — owner 2026-11-05: "needs to be fixed with the colors, the
// animation is fine". From frame 4 RD turns the green glow on its head into a flat purple blob (#6115d7, #5c26c6, ~100 px).
// Each purple pixel gets frame 3's pixel (the last green frame) at RD's own head offset for that frame — the shift that best
// matches the pixels around the blob — so the glow moves with the head; nothing else changes.
// Usage: node scripts/muspah-glow-fix.mjs <sheet.png> <fw> <fh> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, n = cols * (s.height / fh);
const src = Buffer.from(s.data); // frame 3 is read from the untouched sheet
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const PURPLE = new Set(['6115d7', '5c26c6']);
const hex = (b, i) => [0, 1, 2].map((c) => b[i + c].toString(16).padStart(2, '0')).join('');
const purple = (f, x, y) => x >= 0 && y >= 0 && x < fw && y < fh && src[at(f, x, y) + 3] >= 128 && PURPLE.has(hex(src, at(f, x, y)));
const REF = 2; // frame 3
for (let f = 0; f < n; f++) {
  const blob = [];
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (purple(f, x, y)) blob.push([x, y]);
  if (blob.length < 20) continue; // frames 1–3 carry 1–2 purple specks of RD's own; left as they are
  const ring = [];
  for (const [x, y] of blob) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < fw && Y < fh && !purple(f, X, Y)) ring.push([X, Y]);
  }
  let best = null;
  for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) {
    let d = 0;
    for (const [x, y] of ring) {
      const X = x + ox, Y = y + oy;
      if (X < 0 || Y < 0 || X >= fw || Y >= fh) { d += 1000; continue; }
      const a = at(f, x, y), b = at(REF, X, Y);
      for (let c = 0; c < 4; c++) d += Math.abs(src[a + c] - src[b + c]);
    }
    if (!best || d < best.d) best = { d, ox, oy };
  }
  for (const [x, y] of blob) src.copy(s.data, at(f, x, y), at(REF, x + best.ox, y + best.oy), at(REF, x + best.ox, y + best.oy) + 4);
  console.log(`frame ${f + 1}: ${blob.length} purple px ← frame 3 at offset (${best.ox}, ${best.oy})`);
}
fs.writeFileSync(out, PNG.sync.write(s));
