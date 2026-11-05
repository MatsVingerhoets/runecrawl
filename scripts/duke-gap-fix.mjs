// task-pool-04: Duke Sucellus idle take 1 (PROMPTS 154) — owner 2026-11-05: "there is a gap between his back and the ice
// which needs to be fixed". Frames 5–8 open a see-through hole (~40 px, columns 34–41) between the ice and the top of his
// back (the body sinks as it breathes out; frames 1–4 have no hole). The ice runs down to the back: each hole pixel takes the
// nearest ice pixel above it in its column (not an outline pixel), so RD's single back outline stays as it is — filling it
// from frame 4 instead (v1) doubled the outline. Nothing else changes.
// Usage: node scripts/duke-gap-fix.mjs <sheet.png> <fw> <fh> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, n = cols * (s.height / fh);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const op = (f, x, y) => x >= 0 && y >= 0 && x < fw && y < fh && s.data[at(f, x, y) + 3] >= 128;
const holes = (f) => { // transparent pixels not reachable from the frame border
  const outside = new Uint8Array(fw * fh), st = [];
  for (let x = 0; x < fw; x++) st.push([x, 0], [x, fh - 1]);
  for (let y = 0; y < fh; y++) st.push([0, y], [fw - 1, y]);
  while (st.length) {
    const [x, y] = st.pop();
    if (x < 0 || y < 0 || x >= fw || y >= fh || outside[y * fw + x] || op(f, x, y)) continue;
    outside[y * fw + x] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  const h = [];
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (!op(f, x, y) && !outside[y * fw + x]) h.push([x, y]);
  return h;
};
const dark = (f, x, y) => { const i = at(f, x, y); return s.data[i] + s.data[i + 1] + s.data[i + 2] < 150; };
for (let f = 0; f < n; f++) {
  const h = holes(f);
  if (!h.length) continue;
  const inHole = new Set(h.map(([x, y]) => `${x},${y}`));
  let filled = 0;
  for (const [x, y] of h) {
    let sy = y - 1;
    while (sy >= 0 && (inHole.has(`${x},${sy}`) || (op(f, x, sy) && dark(f, x, sy)))) sy--; // past the hole and any outline
    if (sy < 0 || !op(f, x, sy)) continue;
    s.data.copy(s.data, at(f, x, y), at(f, x, sy), at(f, x, sy) + 4); filled++;
  }
  console.log(`frame ${f + 1}: hole ${h.length} px, filled ${filled} with the ice above, left ${holes(f).length}`);
}
fs.writeFileSync(out, PNG.sync.write(s));
