// board-plates-and-bosses: the input for an end boss's RD destroy take — the installed still (art/gen/<name>.png) on a
// transparent <size> × <size> canvas, centred, its feet <bottom> px from the top (room below and beside it for the remains),
// as the Warden's was (128 × 128, still at (20, 12)).
// Usage: node scripts/end-boss-destroy-in.mjs <name e.g. boss_verzik_01> <out.png> [size = 128] [bottom = 120]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [name, out, sizeArg = '128', bottomArg = '120'] = process.argv.slice(2), S = +sizeArg, B = +bottomArg;
const s = PNG.sync.read(fs.readFileSync(`art/gen/${name}.png`)), o = new PNG({ width: S, height: S });
const x = Math.floor((S - s.width) / 2), y = B - s.height;
PNG.bitblt(s, o, 0, 0, s.width, s.height, x, y);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${name} ${s.width} × ${s.height} at (${x}, ${y}) on ${S} × ${S} → ${out}`);
