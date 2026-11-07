// task-pool-04 (.claude/skills/room-boss-sprite): keep one part of an RD idle in its own dark ramp — Sarachnis (owner
// 2026-11-07: "fix the sparkling pixels over him"): RD lights up knee tops and a streak on the upper legs in a slightly other
// spot every frame (light pink dca9a1 / 693c39, bright red 8a0500), so the legs glitter. The legs' own colours are dark reds
// (r ≤ 0x56, g ≤ 0x13), so inside the zone every pixel brighter than that (r > <maxR> or g > <maxG>) takes the commonest
// in-ramp colour among its 8 neighbours. Pixels in the SKIP box (the body and fangs) are never touched.
// ODD=<hex,hex,…> instead picks the colours to replace by name (the body's top edge, where the carapace's own reds a9352b /
// 743734 sit beside the specks: RD's pale leg streak dca9a1 / cda29f / 8a5551 and the bright red 8a0500).
// Usage: [SKIP=x0-x1,y0-y1] [ODD=…] node scripts/room-boss-zone-ramp.mjs <sheet.png> <fw> <fh> <x0-x1,y0-y1> <maxR hex> <maxG hex> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, zoneArg, mr, mg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, maxR = parseInt(mr, 16), maxG = parseInt(mg, 16);
const cols = s.width / fw, n = cols * (s.height / fh);
const box = (a) => a.split(',').map((r) => r.split('-').map(Number));
const zone = box(zoneArg), skip = process.env.SKIP ? box(process.env.SKIP) : null;
const inBox = (b, x, y) => x >= b[0][0] && x <= b[0][1] && y >= b[1][0] && y <= b[1][1];
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
let total = 0;
for (let f = 0; f < n; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  const src = Buffer.from(s.data);
  const oddSet = process.env.ODD ? new Set(process.env.ODD.split(',').map((h) => parseInt(h, 16))) : null;
  const odd = (x, y) => { const i = at(x, y); return src[i + 3] > 0 && (oddSet ? oddSet.has(src.readUInt32BE(i) >>> 8) : src[i] > maxR || src[i + 1] > maxG); };
  let k = 0;
  for (let y = zone[1][0]; y <= zone[1][1]; y++) for (let x = zone[0][0]; x <= zone[0][1]; x++) {
    if ((skip && inBox(skip, x, y)) || !odd(x, y)) continue;
    const votes = new Map();
    for (let r = 1; r <= 2 && !votes.size; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= fw || ny >= fh || src[at(nx, ny) + 3] === 0 || odd(nx, ny)) continue;
      const c = src.readUInt32BE(at(nx, ny)); if ((c >>> 8) === 0x040000 || (c >>> 8) === 0x080000) continue; // not the outline
      votes.set(c, (votes.get(c) ?? 0) + 1);
    }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (best) { s.data.writeUInt32BE(best[0], at(x, y)); k++; }
  }
  total += k;
  console.log(`frame ${f + 1}: ${k} px`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`${total} px → ${out}`);
