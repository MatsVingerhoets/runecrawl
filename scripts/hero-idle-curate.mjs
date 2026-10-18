// Hand curation of an RD idle sheet (team-characters-roster; owner 2026-10-18: "the idle one is a bit weird and clunky").
// RD's 4 × 2 idle sheet → an 8-frame ping-pong of its smooth frames only (the jumpy ones left out), stray specks cleared.
// Frames are copied 1:1; nothing is redrawn. Usage: node scripts/hero-idle-curate.mjs <in.png> <out.png> <order> [x,y,frame ...]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, orderArg, ...strays] = process.argv.slice(2);
const order = orderArg.split(',').map(Number); // e.g. 0,7,6,5,4,5,6,7
const a = PNG.sync.read(fs.readFileSync(src)), F = 64;
for (const s of strays) { const [x, y, f] = s.split(',').map(Number); const i = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4; a.data[i + 3] = 0; }
const o = new PNG({ width: 4 * F, height: 2 * F }); o.data.fill(0);
order.forEach((f, k) => { for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
  const s = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4, d = ((Math.floor(k / 4) * F + y) * o.width + (k % 4) * F + x) * 4;
  for (let c = 0; c < 4; c++) o.data[d + c] = a.data[s + c];
} });
fs.writeFileSync(out, PNG.sync.write(o));
console.log('wrote', out, order.join(','));
