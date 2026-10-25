// usage: [SYM=1] node scripts/pix-render.mjs <map.pix> <out.png> [scale] — a text-map sprite (one char per pixel, "." clear) to PNG; SYM=1 flags rows that are not mirror-symmetric.
import fs from 'node:fs'; import { PNG } from 'pngjs';
const [,, map, out, scale = '16'] = process.argv; const S = +scale;
const C = { K: '0c0a09', D: '161311', M: '201c19', G: '2c2723', L: '3a3430', H: '4c4540', h: '625952', B: '5a3f2b' };
const rows = fs.readFileSync(map, 'utf8').trimEnd().split('\n'); const W = rows[0].length, Hh = rows.length;
rows.forEach((r, y) => { if (r.length !== W) throw new Error(`row ${y} is ${r.length} wide`); if (process.env.SYM && [...r].reverse().join('') !== r) console.log('asym row', y, r); });
const p = new PNG({ width: W * S, height: Hh * S });
rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; const c = C[ch]; for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) { const o = ((y * S + yy) * W * S + x * S + xx) * 4; p.data[o] = parseInt(c.slice(0, 2), 16); p.data[o + 1] = parseInt(c.slice(2, 4), 16); p.data[o + 2] = parseInt(c.slice(4), 16); p.data[o + 3] = 255; } }));
fs.writeFileSync(out, PNG.sync.write(p)); console.log(W, 'x', Hh);
