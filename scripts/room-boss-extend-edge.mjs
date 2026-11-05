// task-pool-04 (.claude/skills/room-boss-sprite): touch up a part RD cut off at the LEFT canvas edge (owner 2026-11-05:
// "dharoks axe is cut off from the left, this needs a touch up. thermy left leg is also cut off"). The canvas grows <pad> px
// on the left; each listed run of rows is carried outward from its own edge pixel (column 0), in that pixel's colour, by a
// profile: `round` (a blade's curve: longest in the middle) or `point` (a leg tip), up to <max> px. With `outline`, every new
// pixel that touches transparency becomes the outline colour (the darkest colour of the sprite), so the new edge closes the
// way RD's own does. With `light`, the run is carried out in its lightest edge colour instead of each row's own, so a
// blade's light rim runs unbroken (owner 2026-11-05 on Dharok's top blade: "the lighter pink should connect" — its edge
// column turns dark mid-blade, the bottom blade's stays light). RD's pixels are never changed.
// Usage: node scripts/room-boss-extend-edge.mjs <in.png> <out.png> <pad> <y0-y1:max:round|point[:outline][:light]> …
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, padArg, ...runs] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), pad = +padArg, W = s.width + pad, H = s.height;
const o = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) s.data.copy(o.data, (y * W + pad) * 4, y * s.width * 4, (y + 1) * s.width * 4);
const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && o.data[(y * W + x) * 4 + 3] >= 128;
let dark = null; // the outline colour: the darkest opaque colour
for (let i = 0; i < s.data.length; i += 4) if (s.data[i + 3] >= 128) { const l = s.data[i] + s.data[i + 1] + s.data[i + 2]; if (!dark || l < dark.l) dark = { l, c: [s.data[i], s.data[i + 1], s.data[i + 2]] }; }
for (const run of runs) {
  const [rows, maxArg, shape, ...flags] = run.split(':'), [y0, y1] = rows.split('-').map(Number), max = +maxArg, added = [];
  const outline = flags.includes('outline'), light = flags.includes('light');
  let lightest = -1; // the run's lightest edge pixel (byte offset)
  for (let y = y0; y <= y1; y++) {
    const i = (y * W + pad) * 4, l = o.data[i] + o.data[i + 1] + o.data[i + 2];
    if (op(pad, y) && (lightest < 0 || l > o.data[lightest] + o.data[lightest + 1] + o.data[lightest + 2])) lightest = i;
  }
  for (let y = y0; y <= y1; y++) {
    if (!op(pad, y)) continue;
    const t = y1 === y0 ? 0.5 : (y - y0) / (y1 - y0);
    const ext = Math.round(shape === 'point' ? max * (1 - Math.abs(2 * t - 1)) : max * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)));
    const src = light ? lightest : (y * W + pad) * 4;
    for (let x = pad - ext; x < pad; x++) { o.data.copy(o.data, (y * W + x) * 4, src, src + 4); added.push([x, y]); }
  }
  if (outline) {
    const edge = added.filter(([x, y]) => !op(x - 1, y) || !op(x, y - 1) || !op(x, y + 1));
    for (const [x, y] of edge) o.data.set([...dark.c, 255], (y * W + x) * 4);
  }
  console.log(`rows ${y0}–${y1}: ${added.length} px added (${shape}, up to ${max})${outline ? ', outlined' : ''}${light ? ', lightest edge tone' : ''}`);
}
fs.writeFileSync(out, PNG.sync.write(o));
