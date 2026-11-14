// verzik-boss-room (owner 2026-11-13 on mock v13 / boss-rooms-all-v15: "oh shit that is nice"). Builds Verzik's boss room parts:
//   boss_tob_hall          the whole room as one image in SEEN colours: the SHARED kit floor tile and the kit's side / bottom walls,
//                          recoloured mauve (× 0.8, 0.84, 1.42 — blue is lifted, so it cannot be a Pixi tint), and on it the room's own
//                          furniture as RD drew it: gothic back wall with the doorway and purple niches, half-round web dais (PROMPTS 279),
//                          candelabra, six columns along the side walls (275–276, toned to the dais's stone), woven web rug (280, wine red).
//   boss_tob_candle_f0…f7  the candelabra's slow purple-white pulse
//   boss_tob_glow          a purple light: the four niches flaring when Verzik dies
// The room itself comes from the mock pipeline (no pixel is drawn here):
//   PILLARS=gothic LAYOUT=nave FLOOR_MUL=.8,.84,1.42 CARPET=none PILLAR_SHADE=0.62 node scripts/verzik-room-mock.mjs <tob capture> 769 352 verzik-room-mock-v13-base.png
//   RUG=verzik-rug-edit2-wine2.png MINPIECE=60 RUG_C=71.5,72,63,60.5 node scripts/verzik-room-pieces.mjs …-v13-base.png verzik-room-mock-v13.png
// The mock's walls are from a screen capture (with a HUD digit on the right wall) — here they are laid again from the kit's own wall
// pieces under the same recolour. Usage: node scripts/verzik-room-build.mjs   (then npm run art:build)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const D = 'art/gen/candidates/verzik-room/', rd = (f) => PNG.sync.read(fs.readFileSync(f)), wr = (n, p) => fs.writeFileSync(`art/gen/${n}.png`, PNG.sync.write(p));
const out = [], R = 368, WALL = 16, MUL = [0.8, 0.84, 1.42];
const hall = rd(D + 'verzik-room-mock-v13.png');
const lay = (name, X, Y) => { const p = rd(`art/gen/${name}.png`); for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const i = (y * p.width + x) * 4, o = ((Y + y) * R + X + x) * 4; if (p.data[i + 3] < 128) continue; for (let c = 0; c < 3; c++) hall.data[o + c] = Math.min(255, Math.round(p.data[i + c] * MUL[c])); hall.data[o + 3] = 255; } };
lay('boss_side_left_02', 0, 0); lay('boss_side_right_02', R - WALL, 0); lay('boss_wall_bottom_02', 0, R - WALL); // as bossRoomParts lays them
for (let i = 3; i < hall.data.length; i += 4) hall.data[i] = 255;
wr('boss_tob_hall', hall); out.push(['boss_tob_hall', hall, "Verzik's hall, the whole boss room in seen colours: the shared floor tile and kit walls recoloured mauve, RD's gothic back wall, half-round web dais, candelabra, six columns and woven web rug."]);
// lights in six flat steps (pixel-crisp rings, like Olm's): the candle pulse and the niches' flare
const mkGlow = (G, rgb, k) => { const g = new PNG({ width: G, height: G }); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const d = Math.hypot(x - G / 2 + 0.5, y - G / 2 + 0.5) / (G / 2), a = Math.max(0, 1 - d); g.data.set([...rgb, Math.round(255 * 0.5 * k * (Math.round(a * a * 6) / 6))], (y * G + x) * 4); } return g; };
for (let f = 0; f < 8; f++) { const g = mkGlow(40, [190, 140, 255], 0.6 - 0.3 * Math.cos((f / 8) * 2 * Math.PI)), n = `boss_tob_candle_f${f}`; wr(n, g); out.push([n, g, `the candelabra's slow purple pulse, frame ${f + 1} of 8.`]); }
{ const g = mkGlow(48, [180, 90, 255], 1); wr('boss_tob_glow', g); out.push(['boss_tob_glow', g, 'a purple light in six flat steps: the niches flaring when Verzik dies.']); }
// the exit (owner 2026-11-14: "i want the door behind to open a door which shows a staircase going down, this happens in osrs for
// real when defeating her"; on my scripted parting: "thats really ugly, the animation needs to come from rd"): RD drew the doors swung
// open on a staircase in place on the doorway crop (PROMPTS 284), and then ANIMATED them swinging shut from that picture (custom_action,
// 128 × 128 = hall (120, 0) with the open doorway in it, PROMPTS 285) — played backwards it is the opening, and it ends exactly in the
// open picture. Frames are the doorway crop (96 × 96 at room (136, 0)), RD's pixels inside the door's box only (the take also redrew the
// niches): f00 = RD's closed doors (drawn while sealed), f16 = its first frame, the open doorway; in between its frames 13 → 1.
{ const sh = rd(D + 'verzik-door-close1-0.png'), A = 128, cols = sh.width / A, S = 96, BOX = { x0: 14, x1: 82, y0: 2, y1: 85 };
  for (let f = 0; f <= 16; f++) { const p = new PNG({ width: S, height: S }), src = Math.round(12 - (f * 12) / 16);
    for (let y = BOX.y0; y <= BOX.y1; y++) for (let x = BOX.x0; x <= BOX.x1; x++) { const i = ((Math.floor(src / cols) * A + y) * sh.width + (src % cols) * A + 16 + x) * 4, o = (y * S + x) * 4; sh.data.copy(p.data, o, i, i + 3); p.data[o + 3] = 255; }
    const n = `boss_tob_seal_f${String(f).padStart(2, '0')}`; wr(n, p); out.push([n, p, `the doors behind Verzik swinging open on the staircase down, frame ${f + 1} of 17 (RD's take ${src + 1} of 16 played backwards, PROMPTS 284–285; frame origin = room (136, 0)).`]); } }
const raw = fs.readFileSync('art/manifest.json', 'utf8'), m = JSON.parse(raw), names = new Set(out.map((e) => e[0]));
m.entries = m.entries.filter((e) => !names.has(e.name));
const at = m.entries.findLastIndex((e) => e.name.startsWith('boss_cox_')) + 1;
m.entries.splice(at, 0, ...out.map(([name, p, c]) => ({ name, file: `${name}.png`, w: p.width, h: p.height, scale: 1, optional: true, $comment: `verzik-boss-room: ${c}` })));
fs.writeFileSync('art/manifest.json', JSON.stringify(m, null, raw.match(/\n( +)"/)?.[1].length ?? 2) + (raw.endsWith('\n') ? '\n' : ''));
console.log(out.map((e) => e[0]).join(' '));
