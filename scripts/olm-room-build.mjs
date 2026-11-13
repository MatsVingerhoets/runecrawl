// olm-boss-room (owner 2026-11-13: the CoX boss room is "just a dupe" of the Egyptian one — "each will need their own flair
// … keep the walls and floors … the interior and decoration of the walls and other stuff can be different"; agreed: the
// crystal cave has grown into the masonry). Builds the Great Olm room's own parts from the RD takes (PROMPTS 257–261):
//   boss_cox_cave            the whole interior as a crystal cave (owner on the first build: "make it more cavelike … nothing
//                            belongs"; on the concept: "you really managed to nail what i was looking for")
//   boss_cox_crystal_door_f00…f16   the crystal barricade sealing the cave mouth and its shatter (RD custom action, 64 × 64; f16 empty)
//   boss_cox_glow            a soft green light (the crystal lights' pulse, the crystals waking when Olm dies)
// All in seen colours: the board draws them UNTINTED (roomKit BOSS_ROOM_STYLE.cox). No RD pixel is recoloured or resampled.
// Usage: node scripts/olm-room-build.mjs   (then npm run art:build)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const D = 'art/gen/candidates/olm-room/', rd = (f) => PNG.sync.read(fs.readFileSync(f)), wr = (n, p) => fs.writeFileSync(`art/gen/${n}.png`, PNG.sync.write(p));
const out = [];
// the cave: RD's concept of the room's left half (184 × 256, PROMPTS 264) continued to the bottom by RD outpainting (184 × 368,
// PROMPTS 265), mirrored at the room's axis as drawn — the whole interior; the board draws the kit's side and bottom walls over it
const half = rd(D + 'olm-cave-bottom1.png'), cave = new PNG({ width: 368, height: 368 });
for (let y = 0; y < 368; y++) for (let x = 0; x < 368; x++) { const sx = x < 184 ? x : 367 - x, i = (y * 184 + sx) * 4; half.data.copy(cave.data, (y * 368 + x) * 4, i, i + 4); cave.data[(y * 368 + x) * 4 + 3] = 255; }
wr('boss_cox_cave', cave); out.push(['boss_cox_cave', cave, "the Great Olm's cave, the whole boss-room interior as RD drew it (left half mirrored): rock-face back wall, cave mouth, rock mound and earth path, crystal spires, glowing clusters."]);
// the door crystal: RD's 16 frames + an empty one
const sh = rd(D + 'olm-crystal-shatter-take2-0.png'), S = 64, cols = sh.width / S;
for (let f = 0; f <= 16; f++) { const p = new PNG({ width: S, height: S }); if (f < 16) { PNG.bitblt(sh, p, (f % cols) * S, Math.floor(f / cols) * S, S, S, 0, 0); for (let i = 3; i < p.data.length; i += 4) if (p.data[i] <= 40) p.data.fill(0, i - 3, i + 1); } const n = `boss_cox_crystal_door_f${String(f).padStart(2, '0')}`; wr(n, p); out.push([n, p, `the crystal sealing Olm's doorway, shatter frame ${f + 1} of 17 (RD custom action, PROMPTS 262–263, the wider barricade; it stands at (13, 22), 38 × 30).`]); }
// the glow: full strength (the crystals waking when Olm dies) + an 8-frame slow pulse (the crystal lights)
const G = 48, mkGlow = (k) => { const g = new PNG({ width: G, height: G }); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const d = Math.hypot(x - G / 2 + 0.5, y - G / 2 + 0.5) / (G / 2), a = Math.max(0, 1 - d); g.data.set([110, 235, 60, Math.round(255 * 0.5 * k * (Math.round(a * a * 6) / 6))], (y * G + x) * 4); } return g; }; // six flat steps: pixel-crisp rings, not a blur
{ const g = mkGlow(1); wr('boss_cox_glow', g); out.push(['boss_cox_glow', g, 'a soft green light in six flat steps: the crystals waking when Olm dies.']); }
for (let f = 0; f < 8; f++) { const g = mkGlow(0.7 - 0.3 * Math.cos((f / 8) * 2 * Math.PI)), n = `boss_cox_glow_f${f}`; wr(n, g); out.push([n, g, `the crystal lights' slow pulse, frame ${f + 1} of 8.`]); }
const raw = fs.readFileSync('art/manifest.json', 'utf8'), m = JSON.parse(raw), names = new Set(out.map((e) => e[0]));
m.entries = m.entries.filter((e) => !names.has(e.name) && !['boss_wall_top_cox', 'boss_cox_crystal_big', 'boss_cox_crystal_small'].includes(e.name)); // the first build's parts are gone
const at = m.entries.findLastIndex((e) => e.name.startsWith('boss_olm_01')) + 1;
m.entries.splice(at, 0, ...out.map(([name, p, c]) => ({ name, file: `${name}.png`, w: p.width, h: p.height, scale: 1, optional: true, $comment: `olm-boss-room: ${c}` })));
fs.writeFileSync('art/manifest.json', JSON.stringify(m, null, raw.match(/\n( +)"/)?.[1].length ?? 2) + (raw.endsWith('\n') ? '\n' : ''));
for (const [n, p] of out) if (!/_f(0[1-9]|1\d|[1-7])$/.test(n)) console.log(n, p.width, '×', p.height);
