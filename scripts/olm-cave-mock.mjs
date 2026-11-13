// olm-boss-room (owner 2026-11-13 on the first full room: "the back panes and door need to go and make it more cavelike,
// right now it looks like nothing belongs"): the RD cave concept of the room's left half (olm-cave-concept1, 184 × 256, as
// drawn) mirrored into the whole 368-px room, with Olm on the ledge — a MOCK to judge the direction before parts are cut.
// Below row 256 (the concept ends there): the old room's floor and bottom wall, its pillars' lower ends covered with floor
// from beside them, and the concept's path continued downward. Usage: node scripts/olm-cave-mock.mjs <old-room-capture.png> <room x> <room y> <out.png> [k = 2]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [cap, rx, ry, out, kArg = '2'] = process.argv.slice(2), K = +kArg, R = 368;
const rd = (f) => PNG.sync.read(fs.readFileSync(f)), c = rd('art/gen/candidates/olm-room/olm-cave-concept1-0.png'), old = rd(cap), olm = rd('art/gen/boss_olm_01.png');
const room = new PNG({ width: R, height: R }); PNG.bitblt(old, room, +rx, +ry, R, R, 0, 0);
const px = (p, x, y) => (y * p.width + x) * 4;
for (let y = 256; y < 300; y++) for (let x = 70; x < 125; x++) for (const X of [x, R - 1 - x]) room.data.copy(room.data, px(room, X, y), px(room, X < 184 ? X - 52 : X + 52, y), px(room, X < 184 ? X - 52 : X + 52, y) + 4); // no pillar stumps
for (let y = 0; y < 256; y++) for (let x = 0; x < R; x++) c.data.copy(room.data, px(room, x, y), px(c, x < 184 ? x : R - 1 - x, y), px(c, x < 184 ? x : R - 1 - x, y) + 4);
for (let y = 256; y < R - 16; y++) for (let x = 150; x < 218; x++) { const sy = 200 + ((y - 256) % 56), sx = x < 184 ? x : R - 1 - x; c.data.copy(room.data, px(room, x, y), px(c, sx, sy), px(c, sx, sy) + 4); } // the path runs on
const ox = 184 - Math.floor(olm.width / 2), oy = 102 - olm.height;
for (let y = 0; y < olm.height; y++) for (let x = 0; x < olm.width; x++) if (olm.data[px(olm, x, y) + 3] > 40 && oy + y >= 0) olm.data.copy(room.data, px(room, ox + x, oy + y), px(olm, x, y), px(olm, x, y) + 4);
const o = new PNG({ width: R * K, height: R * K });
for (let y = 0; y < R * K; y++) for (let x = 0; x < R * K; x++) room.data.copy(o.data, px(o, x, y), px(room, Math.floor(x / K), Math.floor(y / K)), px(room, Math.floor(x / K), Math.floor(y / K)) + 4);
fs.writeFileSync(out, PNG.sync.write(o)); console.log('→', out);
