// task-pool-04 (.claude/skills/room-boss-sprite): RD sometimes paints a floor shadow under a still (Demonic gorilla take 1,
// PROMPTS 204: a flat dark blob under the legs) — the board draws its own. Clears every pixel of that one flat colour from
// row <minY> down; the boss's own pixels and outline are not changed. Prints how many pixels went and how many stayed above.
// Usage: node scripts/room-boss-remove-colour.mjs <in.png> <out.png> <rrggbb> [minY=0]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, hex, minY = '0'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(inp)), [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
let gone = 0, kept = 0;
for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
  const i = (y * p.width + x) * 4;
  if (!p.data[i + 3] || p.data[i] !== r || p.data[i + 1] !== g || p.data[i + 2] !== b) continue;
  if (y < +minY) { kept++; continue; }
  p.data[i + 3] = 0; gone++;
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(`${out}: cleared ${gone} px of #${hex}, ${kept} left above row ${minY}`);
