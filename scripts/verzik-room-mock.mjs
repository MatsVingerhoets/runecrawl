// verzik-boss-room (owner 2026-11-13 on concept 4: "i dont really like that it is deviating so much from the other rooms.
// like the floor tiles are completely different. its like a different style"): Verzik's room on the SHARED kit floor —
// only the concept's furniture is kept. RD blanked the concept's floor to flat green in place (image_edit, PROMPTS 274,
// verzik-key1.png), so everything that is not green — back wall, dais, carpet, columns, candelabra, webs — is cut out as
// drawn and laid over the kit's floor tile under the ToB tint; below row 256 only the carpet (verzik-bottom2.png) is kept.
// The kit's side and bottom walls frame it (from a capture of the live room). A mock for the owner; Verzik at 46 % on top.
// PILLARS=kit (owner on v1: "the pillars look strange on the new floor/room"): the concept's slim columns are left out and the
// kit's own pillar (boss_pillar_03, under the tint) stands on the kit's four spots — the same pillar as in the other rooms.
// PILLARS=gothic (owner on the kit pillars: "copying the same ones wont work since theyre made for the first room. they still
// need to fit the new esteathic"): a gothic column RD drew IN PLACE over a kit pillar on this floor (image_edit on a 96 × 96
// crop, PROMPTS 276 — take 2, a whole cap; cut by its outline → verzik-pillar-cut2.png, 60 × 63 at the pillar spot − (5, 9)), mirrored on the right.
// Usage: [PILLARS=kit|gothic] node scripts/verzik-room-mock.mjs <tob-room-capture.png> <room x> <room y> <out-room.png>   (368 × 368, no boss)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [cap, rx, ry, out] = process.argv.slice(2), R = 368, D = 'art/gen/candidates/verzik-room/';
const rd = (f) => PNG.sync.read(fs.readFileSync(f)), key = rd(D + 'verzik-key1.png'), low = rd(D + 'verzik-bottom2.png'), tile = rd('art/gen/floor_base_01.png'), live = rd(cap);
// LAYOUT=nave (owner 2026-11-13: the room "looks like a soft copy of the toa one mainly due the layout being the same"): the gothic
// columns leave ToA's four pillar spots and stand as a colonnade along the side walls, three a side — a free direction mock.
const SPOTS = process.env.LAYOUT === 'nave' ? [120, 196, 272].flatMap((Y) => [[30, Y], [309, Y]]) : [[81, 152], [258, 152], [81, 248], [258, 248]];
// PILLAR_SHADE=0.62 (owner 2026-11-13 on the mauve room: "i dont feel like the pillars fit now"): the columns were drawn on the old red floor,
// their stone (127,62,46) twice as bright as the new dais and the wall (58,27,18) — the stone tones are multiplied down to the dais's light
// tone and the pure black outline becomes the dais's dark brown; the grey web is left alone. A tone shift only, no pixel moved.
const SHADE = +(process.env.PILLAR_SHADE || 1);
const KIT = !!process.env.PILLARS; // any PILLARS mode leaves the concept's columns out
const OLD = [0xd8 / 255, 0x94 / 255, 0x9f / 255]; // PixiBoard KIT_TINT.tob
// FLOOR_TINT=rrggbb (owner 2026-11-13 OK'd "cooler and darker, towards grey-purple"): the boss room's own tint on the shared floor
// and kit walls instead of the theme's red-brown; the captured walls are re-tinted by new / old per channel.
// FLOOR_MUL=r,g,b: free multipliers (may exceed 1 — the tile is brown, so a plain tint can only grey it; a real purple-grey needs blue lifted,
// i.e. a recoloured floor texture for this room in the build, not a Pixi tint).
const TINT = process.env.FLOOR_MUL ? process.env.FLOOR_MUL.split(',').map(Number) : process.env.FLOOR_TINT ? [0, 2, 4].map((i) => parseInt(process.env.FLOOR_TINT.slice(i, i + 2), 16) / 255) : OLD;
const room = new PNG({ width: R, height: R }), px = (p, x, y) => (y * p.width + x) * 4;
for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { // the kit floor as bossRoomParts lays it: 128-px tile, centred on the axis, from row 48
  const i = px(tile, (((x - 16 + 24) % 128) + 128) % 128, (((y - 48) % 128) + 128) % 128), o = px(room, x, y);
  for (let c = 0; c < 3; c++) room.data[o + c] = Math.min(255, Math.round(tile.data[i + c] * TINT[c])); room.data[o + 3] = 255;
}
const green = (p, i) => p.data[i + 1] > 150 && p.data[i] < 130 && p.data[i + 2] < 130;
// the key's spill: object pixels on the rim that RD tinted green (candelabra feet, the carpet's and the wall's edge) go with the
// floor — a greenish pixel (g clearly over r and b) touching keyed floor, two passes. Found by zooming in on the mock at 5×.
{ const W = key.width, H = key.height; for (let pass = 0; pass < 2; pass++) { const kill = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = px(key, x, y); if (green(key, i) || !(key.data[i + 1] > key.data[i] + 6 && key.data[i + 1] > key.data[i + 2] + 6)) continue; let near = false; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && green(key, px(key, X, Y))) { near = true; break; } } if (near || key.data[i + 1] > key.data[i] + 15) kill.push(i); } for (const i of kill) key.data.set([0x33, 0xcc, 0x33], i); console.log('spill pass', pass + 1, kill.length, 'px'); } }
// CARPET=none: the straight carpet strip (ToA's path in another skin) is left out — input for a round rug drawn in place.
const NOCARPET = process.env.CARPET === 'none', CARPET_TOP = +(process.env.CARPET_TOP || 136);
let carpetX = 184; for (let x = 183; x > 100; x--) { if (green(key, px(key, x, 250))) break; carpetX = x; }
for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) {
  const sx = x < 184 ? x : 367 - x;
  if (y < 256) { const i = px(key, sx, y); if (!green(key, i) && !(KIT && sx >= 70 && sx <= 114 && y >= 86) && !(NOCARPET && sx >= carpetX - 2 && y >= CARPET_TOP)) key.data.copy(room.data, px(room, x, y), i, i + 3); }
  else if (sx >= carpetX && !NOCARPET) low.data.copy(room.data, px(room, x, y), px(low, sx, y), px(low, sx, y) + 3);
}
if (process.env.PILLARS === 'kit') { const pil = rd('art/gen/boss_pillar_03.png'); for (const [X, Y] of [[81, 152], [258, 152], [81, 248], [258, 248]]) for (let y = 0; y < pil.height; y++) for (let x = 0; x < pil.width; x++) { const i = px(pil, x, y); if (pil.data[i + 3] > 40) for (let c = 0; c < 3; c++) room.data[px(room, X + x, Y + y) + c] = Math.round(pil.data[i + c] * TINT[c]); } }
if (process.env.PILLARS === 'gothic') { const col = rd(D + 'verzik-pillar-cut2.png'); for (const [X, Y] of SPOTS) { const flip = X > 184, ox = flip ? X + 29 + 5 - col.width : X - 5; for (let y = 0; y < col.height; y++) for (let x = 0; x < col.width; x++) { const i = px(col, flip ? col.width - 1 - x : x, y); if (col.data[i + 3] > 40) { const o = px(room, ox + x, Y - 9 + y), [r, g, b] = col.data.subarray(i, i + 3), stone = SHADE < 1 && r - b >= 20; for (let c = 0; c < 3; c++) room.data[o + c] = stone ? Math.round(col.data[i + c] * SHADE) : SHADE < 1 && r + g + b === 0 ? [20, 8, 6][c] : col.data[i + c]; } } } }
for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) if (x < 16 || x >= R - 16 || y >= R - 16) for (let c = 0; c < 3; c++) room.data[px(room, x, y) + c] = Math.min(255, Math.round(live.data[px(live, +rx + x, +ry + y) + c] * TINT[c] / OLD[c])); // the kit's walls
fs.writeFileSync(out, PNG.sync.write(room)); console.log('carpet from x', carpetX, '→', out);
