// sys-15: resizes a shield still by nearest neighbour (no new colours, no blur) onto a new square canvas — the free
// route for "a bit bigger" (owner: size changes are never an RD retake).
// usage: node scripts/shield-resize.mjs <in.png> <out.png> <size>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, size] = process.argv.slice(2), n = +size;
const p = PNG.sync.read(fs.readFileSync(src)), o = new PNG({ width: n, height: n });
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
  const s = (Math.min(p.height - 1, Math.floor((y + 0.5) * p.height / n)) * p.width + Math.min(p.width - 1, Math.floor((x + 0.5) * p.width / n))) * 4;
  p.data.copy(o.data, (y * n + x) * 4, s, s + 4);
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(out, n);
