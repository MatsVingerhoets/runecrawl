// Content-kit checker (art/CONTENT-KIT.md §8, rules 2–5): does a sprite stay inside the room kit's
// colour envelope? Usage: node scripts/content-check.mjs art/gen/<name>.png [...more] [--large]
// --icon: a UI icon sits in the dark hotbar slot / modal and must read at 48 px, so up to 60 % of its pixels may be
// highlights (art/CONTENT-KIT.md §3c); every other rule stays. Prints one line per rule and exits 1 when any rule fails.
import fs from 'node:fs';
import { PNG } from 'pngjs';

import { ACCENT, PALETTE } from './kit-palette.mjs';
const LUM = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export function check(file, { large = false, bone = false, icon = false } = {}) {
  const png = PNG.sync.read(fs.readFileSync(file));
  const px = [];
  let semi = 0;
  for (let i = 0; i < png.data.length; i += 4) {
    const a = png.data[i + 3];
    if (a === 0) continue;
    if (a !== 255) semi++;
    px.push([png.data[i], png.data[i + 1], png.data[i + 2]]);
  }
  const n = px.length;
  const colours = new Set(px.map(([r, g, b]) => (r << 16) | (g << 8) | b));
  const lums = px.map(([r, g, b]) => LUM(r, g, b));
  const mean = lums.reduce((s, l) => s + l, 0) / n;
  const below20 = lums.filter((l) => l < 20).length;
  const above150 = lums.filter((l) => l > 150).length;
  const above120 = lums.filter((l) => l > (bone ? 145 : 120)).length; // bone-material sprites: only pixels lighter than bone count as highlights
  let maxSat = 0, cold = 0, near = 0, accent = 0;
  const stray = new Map();
  for (const [r, g, b] of px) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    maxSat = Math.max(maxSat, mx ? (mx - mn) / mx : 0);
    let best = Infinity, bi = -1;
    PALETTE.forEach((p, i) => { const d = Math.hypot(p[0] - r, p[1] - g, p[2] - b); if (d < best) { best = d; bi = i; } });
    if (best <= 28) near++; else { const k = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`; stray.set(k, (stray.get(k) ?? 0) + 1); }
    if (ACCENT.has(bi) && best <= 28) accent++;
    else if (!(r >= g && g >= b)) cold++;
  }
  const rules = [
    ['alpha 0/255 only', semi === 0, `${semi} semi-transparent px`],
    ['no pixel below lum 20', below20 === 0, `${below20} px`],
    ['no pixel above lum 150', above150 === 0, `${above150} px`],
    [`≤ ${icon ? 60 : 10} % above lum ${bone ? 145 : 120}`, above120 / n <= (icon ? 0.6 : 0.1), `${((above120 / n) * 100).toFixed(0)} %`],
    [`≤ ${large ? 16 : 12} colours`, colours.size <= (large ? 16 : 12), `${colours.size}`],
    ['≥ 80 % within 28 of the palette', near / n >= 0.8, `${((near / n) * 100).toFixed(0)} %`],
    ['warm pixels only (R ≥ G ≥ B)', cold === 0, `${cold} cold px`],
    ['accent ≤ 25 %', accent / n <= 0.25, `${((accent / n) * 100).toFixed(0)} %`],
    ['saturation ≤ 0.70', maxSat <= 0.7, maxSat.toFixed(2)],
    ['mean lum 60–110', mean >= 60 && mean <= 110, mean.toFixed(0)],
  ];
  const strays = [...stray.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => `${k}×${c}`);
  return { file, w: png.width, h: png.height, n, rules, strays, ok: rules.every((r) => r[1]) };
}

const args = process.argv.slice(2);
const large = args.includes('--large');
const bone = args.includes('--bone');
const icon = args.includes('--icon');
const files = args.filter((a) => !a.startsWith('--'));
if (files.length === 0) { console.error('usage: node scripts/content-check.mjs <png> [...] [--large]'); process.exit(2); }
let fail = false;
for (const f of files) {
  const r = check(f, { large, bone, icon });
  console.log(`${r.ok ? 'PASS' : 'FAIL'} ${f} (${r.w}×${r.h}, ${r.n} opaque px)`);
  for (const [name, ok, detail] of r.rules) console.log(`  ${ok ? ' ok ' : 'FAIL'} ${name}: ${detail}`);
  if (r.strays.length) console.log(`  stray colours: ${r.strays.join(' ')}`);
  fail ||= !r.ok;
}
process.exit(fail ? 1 : 0);
