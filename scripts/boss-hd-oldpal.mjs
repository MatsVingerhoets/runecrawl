// board-hd-07 (owner 2026-10-26: the HD parts "all look too light, i like the palette of the previous one more" → "that
// looks better"): puts the RD back wall, dais and path into the old boss kit's 16 colours. Each RD colour goes to the old
// colour at the same luminance quantile (pixel-weighted over the RD set and over the old kit), so light / dark order is
// kept; strongly red paint stays the kit's red. The quantiles are measured over the set as first mocked (wall, dais, path
// and the take-1 pillars, PROMPTS rows 84–88). Run after scripts/boss-wall-hd.mjs and scripts/boss-parts-hd.mjs.
// node scripts/boss-hd-oldpal.mjs → art/gen/boss_{wall_top,dais,path}_02.png in place
import fs from 'node:fs'; import { PNG } from 'pngjs';
const G = 'art/gen/', C = 'art/gen/candidates/', RED = 0xa53f2a;
const lum = (k) => 0.299 * (k >> 16) + 0.587 * ((k >> 8) & 255) + 0.114 * (k & 255);
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const count = (pngs, skip) => { const m = new Map(); for (const p of pngs) for (let i = 0; i < p.data.length; i += 4) { if (p.data[i + 3] < 128) continue; const k = (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2]; if (k !== skip) m.set(k, (m.get(k) || 0) + 1); } return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => lum(a.k) - lum(b.k)); };
const old = count(['boss_wall_top_01', 'boss_dais_01', 'boss_path_01', 'boss_pillar_01', 'boss_pillar_broken_01'].map((n) => read(`${G}${n}.png`)), RED);
const oldTotal = old.reduce((s, c) => s + c.n, 0);
const atQ = (q) => { let acc = 0; for (const c of old) { acc += c.n; if (acc / oldTotal >= q) return c.k; } return old.at(-1).k; };
const targets = ['boss_wall_top_02', 'boss_dais_02', 'boss_path_02'];
const imgs = targets.map((n) => read(`${G}${n}.png`));
const set = count([...imgs, read(`${C}boss-pillar-take1-0.png`), read(`${C}boss-pillar-broken-take1-0.png`)]);
const total = set.reduce((s, c) => s + c.n, 0), map = new Map(); let acc = 0;
for (const c of set) { map.set(c.k, atQ((acc + c.n / 2) / total)); acc += c.n; }
const red = (r, g, b) => r > 130 && r - g > 70 && r - b > 80;
targets.forEach((n, j) => {
  const p = imgs[j];
  for (let i = 0; i < p.data.length; i += 4) {
    if (p.data[i + 3] < 128) continue;
    const k = (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2], m = red(p.data[i], p.data[i + 1], p.data[i + 2]) ? RED : map.get(k);
    p.data[i] = m >> 16; p.data[i + 1] = (m >> 8) & 255; p.data[i + 2] = m & 255;
  }
  fs.writeFileSync(`${G}${n}.png`, PNG.sync.write(p)); console.log(n);
});
