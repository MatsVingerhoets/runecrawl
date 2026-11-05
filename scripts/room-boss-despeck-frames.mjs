// task-pool-04 (.claude/skills/room-boss-sprite): stray light specks RD scatters over an idle — Araxxor idle take 1 (PROMPTS
// 161, after the colour fix; owner 2026-11-05: "araxxor needs more cleanup"): light blue, peach and beige single pixels on
// the black legs that flicker frame to frame. A speck = a pixel whose colour is rare in the approved still (≤ <maxUses>
// pixels), clearly lighter than its neighbours (> <minLift> summed RGB above their mean) and with at most one same-coloured
// neighbour; it takes the commonest colour of its non-speck neighbours. Shapes, outline and motion stay RD's.
// Usage: node scripts/room-boss-despeck-frames.mjs <sheet.png> <fw> <fh> <still.png> <out.png> [maxUses=3] [minLift=60]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, stillPath, out, maxUses = '3', minLift = '60'] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), still = PNG.sync.read(fs.readFileSync(stillPath)), fw = +fwArg, fh = +fhArg;
const cols = s.width / fw, n = cols * (s.height / fh), src = Buffer.from(s.data);
const uses = new Map();
for (let i = 0; i < still.data.length; i += 4) if (still.data[i + 3] >= 128) { const h = still.data.subarray(i, i + 3).toString('hex'); uses.set(h, (uses.get(h) ?? 0) + 1); }
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const op = (f, x, y) => x >= 0 && y >= 0 && x < fw && y < fh && src[at(f, x, y) + 3] >= 128;
const hx = (f, x, y) => src.subarray(at(f, x, y), at(f, x, y) + 3).toString('hex');
const L = (f, x, y) => { const i = at(f, x, y); return src[i] + src[i + 1] + src[i + 2]; };
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
let total = 0;
for (let f = 0; f < n; f++) {
  const specks = new Set();
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!op(f, x, y) || (uses.get(hx(f, x, y)) ?? 0) > +maxUses) continue;
    const nb = N8.filter(([a, b]) => op(f, x + a, y + b));
    if (!nb.length) continue;
    const same = nb.filter(([a, b]) => hx(f, x + a, y + b) === hx(f, x, y)).length;
    const mean = nb.reduce((t, [a, b]) => t + L(f, x + a, y + b), 0) / nb.length;
    if (same <= 1 && L(f, x, y) - mean > +minLift) specks.add(y * fw + x);
  }
  for (const k of specks) {
    const x = k % fw, y = Math.floor(k / fw), votes = new Map();
    for (const [a, b] of N8) if (op(f, x + a, y + b) && !specks.has((y + b) * fw + x + a)) { const c = hx(f, x + a, y + b); votes.set(c, (votes.get(c) ?? 0) + 1); }
    const best = [...votes].sort((p, q) => q[1] - p[1])[0];
    if (best) s.data.set(Buffer.from(best[0], 'hex'), at(f, x, y));
  }
  total += specks.size;
  console.log(`frame ${f + 1}: ${specks.size} specks`);
}
console.log(`${total} px changed`);
fs.writeFileSync(out, PNG.sync.write(s));
