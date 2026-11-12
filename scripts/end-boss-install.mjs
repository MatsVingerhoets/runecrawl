// board-plates-and-bosses: install a labyrinth END boss (the HD boss on the boss-room dais, roomKit BOSS_HD) — its still and
// its RD idle frames — as the Warden's are (boss_warden_02 / boss_warden_02_idle_fN). The idle sheet is RD's raw sheet of the
// still padded 12 px (scripts/room-boss-anim-in.mjs); frames are kept whole so every frame shares the still's spot.
// Usage: node scripts/end-boss-install.mjs <name e.g. boss_verzik_01> <still.png> <idle-sheet.png> <frame w> <frame h> "<comment>"
//   → art/gen/<name>.png (the still, trimmed), art/gen/<name>_idle_f0…, manifest entries (after the Warden's), and the
//     BOSS_HD idle line: axis = the still's centre column inside a frame, bottom = the lowest drawn row + 1 over all frames.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [name, stillPath, sheetPath, fwArg, fhArg, comment = ''] = process.argv.slice(2);
const fw = +fwArg, fh = +fhArg, opaque = (p, x, y) => p.data[(y * p.width + x) * 4 + 3] > 40;
const box = (p, ox = 0, oy = 0, w = p.width, h = p.height) => { let x0 = w, x1 = -1, y0 = h, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (opaque(p, ox + x, oy + y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };
const still = PNG.sync.read(fs.readFileSync(stillPath)), sb = box(still), sw = sb.x1 - sb.x0 + 1, sh = sb.y1 - sb.y0 + 1;
const cut = new PNG({ width: sw, height: sh }); PNG.bitblt(still, cut, sb.x0, sb.y0, sw, sh, 0, 0);
fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(cut));
const sheet = PNG.sync.read(fs.readFileSync(sheetPath)), cols = sheet.width / fw, n = cols * (sheet.height / fh);
let bottom = 0, left = fw, right = -1;
for (let f = 0; f < n; f++) {
  const fr = new PNG({ width: fw, height: fh }); PNG.bitblt(sheet, fr, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, 0, 0);
  for (let i = 3; i < fr.data.length; i += 4) if (fr.data[i] <= 40) fr.data.fill(0, i - 3, i + 1); // no faint halo
  const b = box(fr); bottom = Math.max(bottom, b.y1 + 1); left = Math.min(left, b.x0); right = Math.max(right, b.x1);
  fs.writeFileSync(`art/gen/${name}_idle_f${f}.png`, PNG.sync.write(fr));
}
const raw = fs.readFileSync('art/manifest.json', 'utf8'), m = JSON.parse(raw);
m.entries = m.entries.filter((e) => e.name !== name && !e.name.startsWith(`${name}_idle_f`));
const at = m.entries.findLastIndex((e) => e.name.startsWith('boss_warden_02')) + 1;
const entry = (nm, w, h, c) => ({ name: nm, file: `${nm}.png`, w, h, scale: 1, optional: true, $comment: c });
m.entries.splice(at, 0, entry(name, sw, sh, `${comment} The still.`), ...Array.from({ length: n }, (_, f) => entry(`${name}_idle_f${f}`, fw, fh, `${comment} RD idle frame ${f + 1} of ${n}, ${fw} × ${fh} with the still at (12, 12).`)));
fs.writeFileSync('art/manifest.json', JSON.stringify(m, null, raw.match(/\n( +)"/)?.[1].length ?? 2) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`${name}: still ${sw} × ${sh}; ${n} idle frames ${fw} × ${fh}, drawn columns ${left}–${right}`);
console.log(`idle: { frames: ${n}, fps: 6, w: ${fw}, h: ${fh}, axis: ${12 + Math.floor(sw / 2)}, bottom: ${bottom} }`);
