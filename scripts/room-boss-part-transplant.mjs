// task-pool-04 (.claude/skills/room-boss-sprite): a part RD loses in some idle frames, put back from one of RD's own good
// frames — Brutus (owner 2026-11-08: "brutus idle is weird since his face just dissapears mid animation"): in frames 1, 2,
// 7 and 8 RD smears the snout and eye into one dark blob, frames 3–6 keep the face. The donor frame's part (inside
// <polygon>, donor coordinates) replaces the part of each listed frame, moved by that frame's own offset (RD's head path,
// measured from the horn): the frame's pixels inside the moved polygon are cleared, then the donor's are drawn there.
// The donor's pixels are RD's, moved whole; nothing is redrawn.
// Usage: node scripts/room-boss-part-transplant.mjs <sheet.png> <fw> <fh> <donor frame> "<x,y x,y …>" "<frame:dx,dy> …" <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, donorArg, polyArg, listArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, donor = +donorArg - 1;
const poly = polyArg.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const src = Buffer.from(s.data);
for (const item of listArg.trim().split(/\s+/)) {
  const [fArg, off] = item.split(':'), f = +fArg - 1, [dx, dy] = off.split(',').map(Number);
  let n = 0;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (inside(x - dx + 0.5, y - dy + 0.5)) s.data.writeUInt32BE(0, at(f, x, y));
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (!inside(x + 0.5, y + 0.5) || !src[at(donor, x, y) + 3]) continue;
    const tx = x + dx, ty = y + dy; if (tx < 0 || ty < 0 || tx >= fw || ty >= fh) continue;
    src.copy(s.data, at(f, tx, ty), at(donor, x, y), at(donor, x, y) + 4); n++;
  }
  console.log(`frame ${f + 1}: part of frame ${donor + 1} moved ${dx},${dy} (${n} px)`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`→ ${out}`);
