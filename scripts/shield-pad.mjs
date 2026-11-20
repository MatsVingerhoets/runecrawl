// sys-15: centres a shield still on a larger black canvas — the start frame for Retro Diffusion's break animation, so the
// shards have room to fly (content touching the canvas edge animates badly).
// usage: node scripts/shield-pad.mjs <in.png> <out.png> <width> <height>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, w, h] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src)), o = new PNG({ width: +w, height: +h });
for (let i = 0; i < o.data.length; i += 4) o.data[i + 3] = 255;
PNG.bitblt(p, o, 0, 0, p.width, p.height, (o.width - p.width) >> 1, (o.height - p.height) >> 1);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(out, o.width, o.height);
