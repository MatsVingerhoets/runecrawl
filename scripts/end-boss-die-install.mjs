// board-plates-and-bosses: install an end boss's RD defeat take (owner 2026-11-13, Verzik: "yea lets go with e") as
// art/gen/<name>_die_f0… + manifest entries (after the boss's idle frames), and print the BOSS_HD `dies` line.
// The take's input is the still on a square canvas, centred, feet <bottom> px from the top (scripts/end-boss-destroy-in.mjs),
// so axis = the canvas centre and bottom = that line. `shadow`: per frame, how wide the floor shadow still is (the drawn
// width of what is still near the ground ÷ frame 1's (over 1 when it falls and lies wider — Olm); 0 once it is more than 40 px up — a bat in the air — or gone).
// Usage: node scripts/end-boss-die-install.mjs <name e.g. boss_verzik_01> <sheet.png> <frames> [frame px = 128] [bottom = 120] "<comment>"
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [name, sheetPath, nArg, pxArg = '128', bottomArg = '120', comment = ''] = process.argv.slice(2), n = +nArg, S = +pxArg, B = +bottomArg;
const sheet = PNG.sync.read(fs.readFileSync(sheetPath)), cols = sheet.width / S, shadow = [];
let w0 = 0;
for (let f = 0; f < n; f++) {
  const fr = new PNG({ width: S, height: S }); PNG.bitblt(sheet, fr, (f % cols) * S, Math.floor(f / cols) * S, S, S, 0, 0);
  let x0 = S, x1 = -1, y1 = -1;
  for (let i = 3; i < fr.data.length; i += 4) { if (fr.data[i] <= 40) { fr.data.fill(0, i - 3, i + 1); continue; } const p = (i - 3) / 4, x = p % S, y = Math.floor(p / S); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1; if (f === 0) w0 = w;
  shadow.push(y1 >= B - 40 ? +(w / w0).toFixed(2) : 0);
  console.log(`f${f}: x ${x0}–${x1}, lowest row ${y1}`);
  fs.writeFileSync(`art/gen/${name}_die_f${f}.png`, PNG.sync.write(fr));
}
const raw = fs.readFileSync('art/manifest.json', 'utf8'), m = JSON.parse(raw);
m.entries = m.entries.filter((e) => !e.name.startsWith(`${name}_die_f`));
const at = m.entries.findLastIndex((e) => e.name.startsWith(`${name}_idle_f`)) + 1;
m.entries.splice(at, 0, ...Array.from({ length: n }, (_, f) => ({ name: `${name}_die_f${f}`, file: `${name}_die_f${f}.png`, w: S, h: S, scale: 1, optional: true, $comment: `${comment} RD defeat frame ${f + 1} of ${n}, ${S} × ${S}, feet on row ${B}.` })));
fs.writeFileSync('art/manifest.json', JSON.stringify(m, null, raw.match(/\n( +)"/)?.[1].length ?? 2) + (raw.endsWith('\n') ? '\n' : ''));
console.log(`dies: { frames: ${n}, size: ${S}, axis: ${S / 2}, bottom: ${B}, shadow: [${shadow.join(', ')}] }`);
