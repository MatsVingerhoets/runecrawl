// task-pool-04 (.claude/skills/room-boss-sprite): RD idle frames that swap colours (Araxxor idle take 1, PROMPTS 161: frames
// 1, 2 and 6 turn the black legs pale purple / tan and the green fangs blue, while every colour still comes from the palette).
// A frame is "swapped" when its mean brightness is over 1.3 × the median frame's. Its shapes and motion stay RD's: each of its
// colours is replaced by the colour the nearest good frames (either side, looping) have most often at the same pixels —
// decided per 8 × 8 block (RD paints the abdomen and the legs in the same swapped colour; one global swap turned the orange
// abdomen brown), falling back to the frame-wide vote where a block has none. The good frames are not touched.
// Usage: node scripts/room-boss-recolour-frames.mjs <sheet.png> <fw> <fh> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, n = cols * (s.height / fh);
const src = Buffer.from(s.data);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const op = (f, x, y) => src[at(f, x, y) + 3] >= 128;
const key = (f, x, y) => src.subarray(at(f, x, y), at(f, x, y) + 4).toString('hex');
const lum = [];
for (let f = 0; f < n; f++) {
  let t = 0, c = 0;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (op(f, x, y)) { const i = at(f, x, y); t += src[i] + src[i + 1] + src[i + 2]; c++; }
  lum.push(t / c);
}
const median = [...lum].sort((a, b) => a - b)[Math.floor(n / 2)], bad = lum.map((l) => l > 1.3 * median);
for (let f = 0; f < n; f++) {
  if (!bad[f]) continue;
  const refs = [];
  for (const d of [-1, 1]) { let g = f; do g = (g + d + n) % n; while (bad[g]); refs.push(g); }
  const B = 8, votes = new Map(); // colour (frame-wide) and colour@block → Map(ref colour → count)
  const vote = (k, r) => { if (!votes.has(k)) votes.set(k, new Map()); const v = votes.get(k); v.set(r, (v.get(r) ?? 0) + 1); };
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!op(f, x, y)) continue;
    const c = key(f, x, y), b = `${c}@${Math.floor(x / B)},${Math.floor(y / B)}`;
    for (const g of refs) if (op(g, x, y)) { vote(c, key(g, x, y)); vote(b, key(g, x, y)); }
  }
  const best = (k) => votes.has(k) ? [...votes.get(k)].sort((a, b) => b[1] - a[1])[0][0] : null;
  const cs = new Set();
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (op(f, x, y)) {
    const c = key(f, x, y); cs.add(c);
    s.data.set(Buffer.from(best(`${c}@${Math.floor(x / B)},${Math.floor(y / B)}`) ?? best(c) ?? c, 'hex'), at(f, x, y));
  }
  const map = cs;
  console.log(`frame ${f + 1}: brightness ${lum[f].toFixed(0)} (median ${median.toFixed(0)}) → ${map.size} colours remapped from frames ${refs.map((g) => g + 1).join(' + ')}`);
}
fs.writeFileSync(out, PNG.sync.write(s));
