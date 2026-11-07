// task-pool-04: Doom of Mokhaiotl idle take 2 (PROMPTS 179) — RD grows two side spikes on the demon's crest in some frames
// (owner 2026-11-07: "there are spikes on his top which suddenly appear, keep the middle one remove the side ones"). In the
// side columns (48–53 and 59–63, the middle spike is 55–57) everything above the head's top — the first body colour three rows
// deep from the top, i.e. the spikes and their outline — is cleared, and the row just above the head becomes outline again.
// Usage: node scripts/doom-crest-trim.mjs <sheet.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = 112, fh = 80, cols = s.width / fw, n = cols * (s.height / fh);
const OUTLINE = 0x040000ff;
for (let f = 0; f < n; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  let cleared = 0;
  for (const [a, b] of [[48, 53], [59, 63]]) for (let x = a; x <= b; x++) {
    let top = -1;
    const body = (y) => { const i = at(x, y), r = s.data[i], g = s.data[i + 1], bl = s.data[i + 2], mx = Math.max(r, g, bl); return s.data[i + 3] > 0 && mx > 40 && !(mx > 120 && mx - Math.min(r, g, bl) < 60); };
    // the head = body colour three rows deep (a spike's dark-red tip or a loose speck is not)
    for (let y = 0; y < 30; y++) if (body(y) && body(y + 1) && body(y + 2)) { top = y; break; }
    if (top < 1) continue;
    for (let y = 0; y < top - 1; y++) if (s.data[at(x, y) + 3]) { s.data.writeUInt32BE(0, at(x, y)); cleared++; }
    if (s.data[at(x, top - 1) + 3]) s.data.writeUInt32BE(OUTLINE, at(x, top - 1));
  }
  console.log(`frame ${f + 1}: ${cleared} px of side spikes cleared`);
}
fs.writeFileSync(out, PNG.sync.write(s));
