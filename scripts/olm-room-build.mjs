// olm-boss-room (owner 2026-11-13: the CoX boss room is "just a dupe" of the Egyptian one — "each will need their own flair
// … keep the walls and floors … the interior and decoration of the walls and other stuff can be different"; agreed: the
// crystal cave has grown into the masonry). Builds the Great Olm room's own parts from the RD takes (PROMPTS 257–261):
//   boss_wall_top_cox        the back wall as SEEN in a CoX room (boss_wall_top_03 × the CoX tint), the six emblem panels
//                            replaced by RD's plain wall block, the gate replaced by the open passage (the door's last frame)
//   boss_cox_crystal_big / _small   floor crystal clusters, trimmed
//   boss_cox_crystal_door_f00…f16   the crystal sealing the doorway and its shatter (RD custom action, 64 × 64; f16 empty)
//   boss_cox_glow            a soft green light (the crystal lights' pulse, the crystals waking when Olm dies)
// All in seen colours: the board draws them UNTINTED (roomKit BOSS_ROOM_STYLE.cox). No RD pixel is recoloured or resampled.
// Usage: node scripts/olm-room-build.mjs   (then npm run art:build)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const D = 'art/gen/candidates/olm-room/', rd = (f) => PNG.sync.read(fs.readFileSync(f)), wr = (n, p) => fs.writeFileSync(`art/gen/${n}.png`, PNG.sync.write(p));
const TINT = [0xa4 / 255, 0xc2 / 255, 0xa0 / 255]; // PixiBoard KIT_TINT.cox
const tint = (p) => { const o = new PNG({ width: p.width, height: p.height }); p.data.copy(o.data); for (let i = 0; i < o.data.length; i += 4) for (let c = 0; c < 3; c++) o.data[i + c] = Math.round(o.data[i + c] * TINT[c]); return o; };
const trim = (p) => { let x0 = p.width, x1 = -1, y0 = p.height, y1 = -1; for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const o = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 }); PNG.bitblt(p, o, x0, y0, o.width, o.height, 0, 0); for (let i = 3; i < o.data.length; i += 4) if (o.data[i] <= 40) o.data.fill(0, i - 3, i + 1); else o.data[i] = 255; return o; };
const out = [];
// the wall
const wall = tint(rd('art/gen/boss_wall_top_03.png')), block = rd(D + 'olm-wall-crystal-take1-0.png'), W = wall.width;
const put = (x, flip) => { for (let y = 0; y < 34; y++) for (let bx = 0; bx < 32; bx++) { const X = x + bx; if (X < 0 || X >= W) continue; const i = (y * 32 + (flip ? 31 - bx : bx)) * 4; block.data.copy(wall.data, ((23 + y) * W + X) * 4, i, i + 4); } };
for (const x of [-1, 44, 93]) { put(x, false); put(W - 32 - x, true); }
const open = tint(rd('art/gen/boss_door_02_f16.png')); PNG.bitblt(open, wall, 0, 0, open.width, open.height, 145, 23);
wr('boss_wall_top_cox', wall); out.push(['boss_wall_top_cox', wall, 'the back wall as seen in a CoX room: plain blocks instead of the emblem panels, the gate an open passage (the crystal seals it).']);
// the clusters
for (const n of ['big', 'small']) { const p = trim(rd(`${D}olm-crystal-${n}-take1-0.png`)); wr(`boss_cox_crystal_${n}`, p); out.push([`boss_cox_crystal_${n}`, p, `a ${n} floor crystal cluster (RD, PROMPTS 258–259).`]); }
// the door crystal: RD's 16 frames + an empty one
const sh = rd(D + 'olm-crystal-shatter-take2-0.png'), S = 64, cols = sh.width / S;
for (let f = 0; f <= 16; f++) { const p = new PNG({ width: S, height: S }); if (f < 16) { PNG.bitblt(sh, p, (f % cols) * S, Math.floor(f / cols) * S, S, S, 0, 0); for (let i = 3; i < p.data.length; i += 4) if (p.data[i] <= 40) p.data.fill(0, i - 3, i + 1); } const n = `boss_cox_crystal_door_f${String(f).padStart(2, '0')}`; wr(n, p); out.push([n, p, `the crystal sealing Olm's doorway, shatter frame ${f + 1} of 17 (RD custom action, PROMPTS 262–263, the wider barricade; it stands at (13, 22), 38 × 30).`]); }
// the glow: full strength (the crystals waking when Olm dies) + an 8-frame slow pulse (the crystal lights)
const G = 48, mkGlow = (k) => { const g = new PNG({ width: G, height: G }); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const d = Math.hypot(x - G / 2 + 0.5, y - G / 2 + 0.5) / (G / 2), a = Math.max(0, 1 - d); g.data.set([110, 235, 60, Math.round(255 * 0.5 * k * (Math.round(a * a * 6) / 6))], (y * G + x) * 4); } return g; }; // six flat steps: pixel-crisp rings, not a blur
{ const g = mkGlow(1); wr('boss_cox_glow', g); out.push(['boss_cox_glow', g, 'a soft green light in six flat steps: the crystals waking when Olm dies.']); }
for (let f = 0; f < 8; f++) { const g = mkGlow(0.7 - 0.3 * Math.cos((f / 8) * 2 * Math.PI)), n = `boss_cox_glow_f${f}`; wr(n, g); out.push([n, g, `the crystal lights' slow pulse, frame ${f + 1} of 8.`]); }
const raw = fs.readFileSync('art/manifest.json', 'utf8'), m = JSON.parse(raw), names = new Set(out.map((e) => e[0]));
m.entries = m.entries.filter((e) => !names.has(e.name));
const at = m.entries.findLastIndex((e) => e.name.startsWith('boss_olm_01')) + 1;
m.entries.splice(at, 0, ...out.map(([name, p, c]) => ({ name, file: `${name}.png`, w: p.width, h: p.height, scale: 1, optional: true, $comment: `olm-boss-room: ${c}` })));
fs.writeFileSync('art/manifest.json', JSON.stringify(m, null, raw.match(/\n( +)"/)?.[1].length ?? 2) + (raw.endsWith('\n') ? '\n' : ''));
for (const [n, p] of out) if (!/_f(0[1-9]|1\d|[1-7])$/.test(n)) console.log(n, p.width, '×', p.height);
