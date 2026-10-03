// Sprites skill §4J / §4R: render item icons as ONE row at 8× on the hotbar slot colour, so a candidate is judged beside
// its neighbours before any capture. Usage: node scripts/icon-row.mjs <out.png> [--scale 8] [--size _m|_s] id1 id2 ...
// (ids as in client/src/game/itemIcon.ts: oracle-eye, key:bronze …; default: every ui_item_*_01.png in art/gen).
import fs from 'node:fs';
import { PNG } from 'pngjs';
const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith('--') && a.endsWith('.png')) ?? '/tmp/icon-row.png';
const scale = Number(args[args.indexOf('--scale') + 1] || 8) || 8;
const size = args.includes('--size') ? args[args.indexOf('--size') + 1] : '';
const ids = args.filter((a, i) => !a.startsWith('--') && a !== out && args[i - 1] !== '--scale' && args[i - 1] !== '--size');
const files = ids.length
  ? ids.map((id) => `art/gen/ui_item_${id.replace(/[-:]/g, '_')}_01${size}.png`)
  : fs.readdirSync('art/gen').filter((f) => /^ui_item_.*_01\.png$/.test(f) && !f.includes('unknown')).sort().map((f) => `art/gen/${f.replace('_01.png', `_01${size}.png`)}`);
const pngs = files.map((f) => PNG.sync.read(fs.readFileSync(f)));
const cell = Math.max(...pngs.map((p) => p.width)) * scale + 2 * scale;
const row = new PNG({ width: cell * pngs.length, height: cell });
const slot = [0x44, 0x31, 0x18];
for (let i = 0; i < row.data.length; i += 4) { row.data[i] = slot[0]; row.data[i + 1] = slot[1]; row.data[i + 2] = slot[2]; row.data[i + 3] = 255; }
pngs.forEach((p, c) => {
  const ox = c * cell + scale, oy = scale;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
    const s = (y * p.width + x) * 4; if (p.data[s + 3] === 0) continue;
    for (let dy = 0; dy < scale; dy++) for (let dx = 0; dx < scale; dx++) { const o = ((oy + y * scale + dy) * row.width + ox + x * scale + dx) * 4; row.data[o] = p.data[s]; row.data[o + 1] = p.data[s + 1]; row.data[o + 2] = p.data[s + 2]; }
  }
});
fs.writeFileSync(out, PNG.sync.write(row));
console.log(`wrote ${out} (${pngs.length} icons, ${row.width}×${row.height})`);
