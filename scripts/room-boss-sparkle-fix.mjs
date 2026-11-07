// task-pool-04 (.claude/skills/room-boss-sprite): "sparkling pixels" in an RD idle — Sarachnis (owner 2026-11-07: "sarachnis
// idle raw is better, but i want you to fix the sparkling pixels over him"): RD drops single light-pink / bright-red pixels
// on the dark legs, each in another spot per frame, so the legs glitter. A pixel is a sparkle when it is at least <min>
// brighter (luma) than the mean of its opaque neighbours that are not outline (luma < 20 — else every leg-tip end, ringed by
// outline, would count), and it sits in a group of such pixels no bigger than <max> px
// (8-connected) — the pale leg tips and fangs are big groups, so they stay. Pixels inside the KEEP box (x0-x1,y0-y1: the
// fangs) are never touched. Each sparkle takes the commonest colour among its non-sparkle neighbours. Nothing else changes.
// FLASH=<d> (same take: the legs barely move, so the leftover specks show for one frame): also every pixel at least <d>
// brighter than the brightest pixel within ±1 px at the same spot in the frame before AND the frame after (looping), and at
// least 12 brighter than its neighbours — light that flashes up for one frame.
// Usage: [KEEP=x0-x1,y0-y1] [FLASH=25] node scripts/room-boss-sparkle-fix.mjs <sheet.png> <fw> <fh> <out.png> [min = 40] [max px = 3]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, out, minArg, maxArg] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, min = +(minArg ?? 40), max = +(maxArg ?? 3);
const cols = s.width / fw, n = cols * (s.height / fh);
const keep = process.env.KEEP ? process.env.KEEP.split(',').map((r) => r.split('-').map(Number)) : null;
const kept = (x, y) => keep && x >= keep[0][0] && x <= keep[0][1] && y >= keep[1][0] && y <= keep[1][1];
const flash = process.env.FLASH ? +process.env.FLASH : 0, src0 = Buffer.from(s.data);
const lumIn = (g, x, y) => { const i = ((Math.floor(g / cols) * fh + y) * s.width + (g % cols) * fw + x) * 4; return src0[i + 3] ? 0.299 * src0[i] + 0.587 * src0[i + 1] + 0.114 * src0[i + 2] : 0; };
const maxNear = (g, x, y) => { let m = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < fw && y + dy < fh) m = Math.max(m, lumIn(g, x + dx, y + dy)); return m; };
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
let total = 0;
for (let f = 0; f < n; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  const ok = (x, y) => x >= 0 && y >= 0 && x < fw && y < fh && s.data[at(x, y) + 3] > 0;
  const lum = (x, y) => { const i = at(x, y); return 0.299 * s.data[i] + 0.587 * s.data[i + 1] + 0.114 * s.data[i + 2]; };
  const cand = new Uint8Array(fw * fh);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!ok(x, y) || kept(x, y)) continue;
    let t = 0, c = 0; for (const [dx, dy] of N8) if (ok(x + dx, y + dy) && lum(x + dx, y + dy) >= 20) { t += lum(x + dx, y + dy); c++; }
    if (c >= 2 && lum(x, y) - t / c >= min) cand[y * fw + x] = 1;
    else if (flash && c >= 2 && lum(x, y) - t / c >= 12 && lum(x, y) - maxNear((f + n - 1) % n, x, y) >= flash && lum(x, y) - maxNear((f + 1) % n, x, y) >= flash) cand[y * fw + x] = 1;
  }
  const seen = new Uint8Array(fw * fh), fixes = [];
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!cand[y * fw + x] || seen[y * fw + x]) continue;
    const g = [[x, y]]; seen[y * fw + x] = 1;
    for (let k = 0; k < g.length; k++) for (const [dx, dy] of N8) {
      const nx = g[k][0] + dx, ny = g[k][1] + dy;
      if (nx >= 0 && ny >= 0 && nx < fw && ny < fh && cand[ny * fw + nx] && !seen[ny * fw + nx]) { seen[ny * fw + nx] = 1; g.push([nx, ny]); }
    }
    if (g.length <= max) fixes.push(...g);
  }
  const src = Buffer.from(s.data);
  for (const [x, y] of fixes) {
    const votes = new Map();
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy;
      if (!ok(nx, ny) || cand[ny * fw + nx]) continue;
      const k = src.readUInt32BE(at(nx, ny)); votes.set(k, (votes.get(k) ?? 0) + 1);
    }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (best) s.data.writeUInt32BE(best[0], at(x, y));
  }
  total += fixes.length;
  console.log(`frame ${f + 1}: ${fixes.length} sparkle px`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`${total} px → ${out}`);
