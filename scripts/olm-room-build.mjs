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
// the crystal seal in the cave mouth (owner on the pasted-in barricade: "its like its just put there carelessly … not
// fitting"): RD drew it IN the mouth (image_edit on the mouth crop 112 × 88 at room (128, 0), PROMPTS 266) — the seal is the
// pixels that changed inside the opening (olm-mouth-seal.png), so it sits behind the rock rim and the hanging crystals.
// Frames are 128 × 128 with the crop at (8, 30) → frame origin = room (120, −30). f00 = the seal as drawn; f01…f15 = RD's
// shatter (custom action, PROMPTS 267) frames 2–16, kept only inside the opening or on the floor right in front of it (never over the rock or the side crystals); f16 empty.
const seal = rd(D + 'olm-mouth-seal.png'), mask = rd(D + 'olm-mouth-mask.png'), sh = rd(D + 'olm-mouth-shatter1-0.png'), S = 128, cols = sh.width / S;
const inMouth = (fx, fy) => { const x = fx - 8, y = fy - 30; if (y >= 66) return x >= 22 && x <= 90; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < 112 && Y < 88 && mask.data[(Y * 112 + X) * 4] > 128) return true; } return false; };
for (let f = 0; f <= 16; f++) {
  const p = new PNG({ width: S, height: S });
  if (f === 0) PNG.bitblt(seal, p, 0, 0, 112, 88, 8, 30);
  else if (f < 16) { PNG.bitblt(sh, p, (f % cols) * S, Math.floor(f / cols) * S, S, S, 0, 0); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; if (p.data[i + 3] <= 40 || !inMouth(x, y)) p.data.fill(0, i, i + 4); else p.data[i + 3] = 255; } }
  const n = `boss_cox_crystal_door_f${String(f).padStart(2, '0')}`; wr(n, p); out.push([n, p, `the crystal seal in Olm's cave mouth, frame ${f + 1} of 17 (RD, PROMPTS 266–267; frame origin = room (120, −30)).`]);
}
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
