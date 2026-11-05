// task-pool-04 (.claude/skills/room-boss-sprite): a shadow RD painted into the idle that comes and goes — Thermy idle take 1
// (PROMPTS 161; owner 2026-11-05: "thermy's shadow is dissapearing in some frames"): its #453a49 shadow under the legs is
// 280–356 px in frames 1–4 and 8 but 10–73 px in frames 5–7. One frame's shadow becomes every frame's: in each frame the
// shadow pixels (the shadow colour reached from the transparent outside, at or below row <minY>, so the same colour inside the
// body is left alone) are cleared, then the reference frame's shadow is painted wherever the frame is transparent — the legs
// and body stay RD's, on top.
// Usage: node scripts/room-boss-steady-shadow.mjs <sheet.png> <fw> <fh> <hex> <minY> <ref frame, 1-based> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, hex, minYArg, refArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, minY = +minYArg, ref = +refArg - 1;
const cols = s.width / fw, n = cols * (s.height / fh);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const op = (f, x, y) => x >= 0 && y >= 0 && x < fw && y < fh && s.data[at(f, x, y) + 3] >= 128;
const isSh = (f, x, y) => y >= minY && op(f, x, y) && s.data.subarray(at(f, x, y), at(f, x, y) + 3).toString('hex') === hex;
const shadow = (f) => {
  const seen = new Set(), st = [];
  for (let y = minY; y < fh; y++) for (let x = 0; x < fw; x++)
    if (isSh(f, x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !op(f, x + a, y + b))) st.push([x, y]);
  while (st.length) {
    const [x, y] = st.pop(), k = y * fw + x;
    if (seen.has(k) || !isSh(f, x, y)) continue;
    seen.add(k); st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
};
const keep = shadow(ref), px = Buffer.from(hex + 'ff', 'hex');
for (let f = 0; f < n; f++) {
  const own = shadow(f);
  for (const k of own) s.data.fill(0, at(f, k % fw, Math.floor(k / fw)), at(f, k % fw, Math.floor(k / fw)) + 4);
  let painted = 0;
  for (const k of keep) { const x = k % fw, y = Math.floor(k / fw); if (!op(f, x, y)) { s.data.set(px, at(f, x, y)); painted++; } }
  console.log(`frame ${f + 1}: own shadow ${own.size} px cleared, frame ${ref + 1}'s painted ${painted} px`);
}
fs.writeFileSync(out, PNG.sync.write(s));
