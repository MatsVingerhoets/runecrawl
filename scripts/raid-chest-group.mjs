// task-pool-04: a multi-raid room's chests in one still (owner 2026-11-09: "can you try one A and one B?" — A side by side,
// B staggered in depth). Each chest is trimmed and placed by its bottom-left corner; later entries draw over earlier ones
// (list the back chest first). Prints each chest's base columns for the shadow list.
// Usage: node scripts/raid-chest-group.mjs <out.png> <chest.png>:<x>:<bottom y> [<chest.png>:<x>:<bottom y> …]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [out, ...specs] = process.argv.slice(2);
const trim = (p) => {
  let x0 = p.width, y0 = p.height, x1 = -1, y1 = -1;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
  PNG.bitblt(p, o, x0, y0, o.width, o.height, 0, 0);
  return o;
};
const parts = specs.map((s) => { const [f, x, by] = s.split(':'); const img = trim(PNG.sync.read(fs.readFileSync(f))); return { f, img, x: +x, y: +by - img.height + 1 }; });
const W = Math.max(...parts.map((p) => p.x + p.img.width)), H = Math.max(...parts.map((p) => p.y + p.img.height));
const o = new PNG({ width: W, height: H });
for (const { img, x, y } of parts) for (let yy = 0; yy < img.height; yy++) for (let xx = 0; xx < img.width; xx++) {
  const si = (yy * img.width + xx) * 4;
  if (!img.data[si + 3]) continue;
  const di = ((y + yy) * W + x + xx) * 4;
  for (let c = 0; c < 4; c++) o.data[di + c] = img.data[si + c];
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${out}: ${W} × ${H}`);
for (const p of parts) console.log(`  ${p.f.split('/').pop()}: ${p.img.width} × ${p.img.height} at x ${p.x}, bottom ${p.y + p.img.height - 1}`);
