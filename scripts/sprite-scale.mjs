// Sprite skill: derive the smaller hotbar sizes (`_m` 20 px, `_s` 16 px) from an approved 24-px icon without a paid
// or lossy service — area-weighted majority colour per target pixel, transparency counted as a colour, so the result
// stays crisp, palette-exact and transparent where the source was. Usage: node scripts/sprite-scale.mjs <in.png> <out.png> <N>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [input, output, sizeArg] = process.argv.slice(2);
if (!input || !output || !sizeArg) { console.error('usage: node scripts/sprite-scale.mjs <in.png> <out.png> <N>'); process.exit(2); }
const N = Number(sizeArg);
const src = PNG.sync.read(fs.readFileSync(input));
const out = new PNG({ width: N, height: N });
const fx = src.width / N, fy = src.height / N;
const OUTLINE = '44,31,16'; // #2c1f10 — the kit outline; inside a shape it must not win a cell (it would thicken into blobs)
const ranked = [];
for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
  const x0 = tx * fx, x1 = (tx + 1) * fx, y0 = ty * fy, y1 = (ty + 1) * fy;
  const weights = new Map();
  for (let sy = Math.floor(y0); sy < Math.ceil(y1); sy++) for (let sx = Math.floor(x0); sx < Math.ceil(x1); sx++) {
    const w = (Math.min(x1, sx + 1) - Math.max(x0, sx)) * (Math.min(y1, sy + 1) - Math.max(y0, sy));
    const o = (sy * src.width + sx) * 4;
    const k = src.data[o + 3] < 128 ? 'T' : `${src.data[o]},${src.data[o + 1]},${src.data[o + 2]}`;
    weights.set(k, (weights.get(k) ?? 0) + w);
  }
  ranked.push([...weights.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k));
}
const at = (tx, ty) => (tx < 0 || ty < 0 || tx >= N || ty >= N ? ['T'] : ranked[ty * N + tx]);
for (let ty = 0; ty < N; ty++) for (let tx = 0; tx < N; tx++) {
  const r0 = ranked[ty * N + tx];
  let best = r0[0];
  if (best === OUTLINE && r0.length > 1) { // interior cell (no transparent neighbour): keep the shape's own colour, not the outline
    const edge = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => at(tx + dx, ty + dy)[0] === 'T');
    if (!edge) best = r0.find((k) => k !== OUTLINE && k !== 'T') ?? best;
  }
  const o = (ty * N + tx) * 4;
  if (best === 'T') { out.data[o + 3] = 0; continue; }
  const [r, g, b] = best.split(',').map(Number);
  out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255;
}
fs.writeFileSync(output, PNG.sync.write(out));
console.log(`wrote ${output} ${N}×${N} from ${src.width}×${src.height}`);
