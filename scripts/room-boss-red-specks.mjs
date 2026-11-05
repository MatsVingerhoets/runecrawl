// task-pool-04 (.claude/skills/room-boss-sprite): red specks RD scatters on a boss's edge in some idle frames — Callisto idle
// take 1 (PROMPTS 171, frames 7–8, after `room-boss-clear-outside.mjs … 1,2,3 1`). The eyes are the only red the still has:
// red pixels within 3 px of the clean frames' red stay; every other red pixel on the edge (≥ 5 of 8 neighbours empty or red)
// is cleared, inside the body it takes its commonest non-red neighbour.
// Usage: node scripts/room-boss-red-specks.mjs <sheet.png> <fw> <fh> <clean frames, 1-based> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, cleanArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, n = cols * (s.height / fh);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const op = (f, x, y) => x >= 0 && y >= 0 && x < fw && y < fh && s.data[at(f, x, y) + 3] >= 128;
const isRed = (b, i) => b[i] > 120 && b[i] > 2 * b[i + 1] && b[i] > 2 * b[i + 2];
const eye = new Uint8Array(fw * fh);
for (const c of cleanArg.split(',').map((v) => +v - 1)) for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++)
  if (op(c, x, y) && isRed(s.data, at(c, x, y))) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < fw && Y < fh) eye[Y * fw + X] = 1; }
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
for (let f = 0; f < n; f++) {
  const src = Buffer.from(s.data); let fixed = 0, cleared = 0;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!op(f, x, y) || eye[y * fw + x] || !isRed(src, at(f, x, y))) continue;
    const votes = new Map(); let edge = false;
    for (const [a, b] of N8) {
      const X = x + a, Y = y + b;
      if (X < 0 || Y < 0 || X >= fw || Y >= fh || src[at(f, X, Y) + 3] < 128) { edge = true; continue; }
      if (isRed(src, at(f, X, Y))) continue;
      const k = src.subarray(at(f, X, Y), at(f, X, Y) + 4).toString('hex'); votes.set(k, (votes.get(k) ?? 0) + 1);
    }
    const best = [...votes].sort((p, q) => q[1] - p[1])[0];
    if (edge && (!best || best[1] < 4)) { s.data.fill(0, at(f, x, y), at(f, x, y) + 4); cleared++; }
    else if (best) { s.data.set(Buffer.from(best[0], 'hex'), at(f, x, y)); fixed++; }
  }
  if (fixed + cleared) console.log(`frame ${f + 1}: ${cleared} red specks cleared, ${fixed} recoloured`);
}
fs.writeFileSync(out, PNG.sync.write(s));
