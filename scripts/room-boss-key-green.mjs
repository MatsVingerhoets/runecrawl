// task-pool-04 (.claude/skills/room-boss-sprite): RD sometimes returns the plain bright green background un-removed (DT2's
// Mysterious Figure take 2, the Frozen Door, PROMPTS 207). Clears every clearly green pixel (g well above r and b) — only for
// subjects with no green of their own. Prints how many went.
// Usage: node scripts/room-boss-key-green.mjs <in.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(inp));
let n = 0;
for (let i = 0; i < p.data.length; i += 4) if (p.data[i + 3] && p.data[i + 1] > p.data[i] + 40 && p.data[i + 1] > p.data[i + 2] + 40) { p.data[i + 3] = 0; n++; }
fs.writeFileSync(out, PNG.sync.write(p));
console.log(`${out}: ${n} green px cleared`);
