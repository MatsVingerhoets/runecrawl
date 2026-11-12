// Offline room capture (room-types-17, 2026-10-17): the headless browser hangs on board pages at random, so a room's kit is
// rendered here from the SAME code and atlas the board uses — roomParts + resolveContent/configParts from
// client/src/game/roomKit.ts, frames 1:1 from client/public/tiles/runecrawl-32.{png,json} — plus the stand-in hero
// (dungeon-ii knight, 16 × 28 at 2×, feet where PixiBoard puts them). No fog, tint or labels.
// Usage: npx tsx scripts/room-shot.ts <roomKind> <roomKey> <out.png> [zoom=4] [hero=1]   (ENEMY=enemy_<boss>_f00 for a task room's boss)
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { shaftLight } from '../client/src/game/entranceShaft';
import { CELL, FLOORS, GROUND_SHADOW_ALPHA, configParts, groundShadow, ROOM_LIGHT, roomLight, floorVariantFor, resolveContent, roomParts, type Part, type RoomKindLike } from '../client/src/game/roomKit';

const [kind = 'anvil', key = 'sewers-4-5', out = 'room.png', zoomArg = '4', heroArg = '1'] = process.argv.slice(2);
const Z = Number(zoomArg);
type Frames = Record<string, { frame: { x: number; y: number; w: number; h: number }; sheet?: PNG }>;
const sheet = (name: string): Frames => { // board atlas + the room bosses' own sheet (bosses.json)
  const img = PNG.sync.read(fs.readFileSync(`client/public/tiles/${name}.png`));
  const fr: Frames = JSON.parse(fs.readFileSync(`client/public/tiles/${name}.json`, 'utf8')).frames;
  for (const f of Object.values(fr)) f.sheet = img;
  return fr;
};
const frames: Frames = { ...(fs.existsSync('client/public/tiles/bosses.json') ? sheet('bosses') : {}), ...sheet('runecrawl-32') };
const available = Object.keys(frames);
const TOP = Number(process.env.PAD_TOP ?? 0); // rows above the cell, for tall room bosses that rise over the top wall
const canvas = new PNG({ width: CELL, height: CELL + TOP });
canvas.data.fill(0);
for (let i = 3; i < canvas.data.length; i += 4) canvas.data[i] = 255;

const blit = (src: PNG, sx: number, sy: number, w: number, h: number, dx: number, dy: number, scale = 1, dim = 0) => { // dim: a multi-boss room's back bosses (Part.dim)
  for (let y = 0; y < h * scale; y++) for (let x = 0; x < w * scale; x++) {
    const tx = dx + x, ty = dy + y;
    if (tx < 0 || ty < -TOP || tx >= CELL || ty >= CELL) continue;
    const s = ((sy + Math.floor(y / scale)) * src.width + sx + Math.floor(x / scale)) * 4, d = ((ty + TOP) * CELL + tx) * 4;
    const a = src.data[s + 3] / 255;
    for (let c = 0; c < 3; c++) canvas.data[d + c] = Math.round(src.data[s + c] * (1 - dim) * a + canvas.data[d + c] * (1 - a));
  }
};
const draw = (p: Part) => {
  const f = frames[p.name]?.frame, atlas = frames[p.name]?.sheet;
  if (!f || !atlas) return;
  const w = p.ox === undefined && p.oy === undefined ? f.w : p.w, h = p.ox === undefined && p.oy === undefined ? f.h : p.h;
  if (p.turn && p.turn.i > 0) return; // a multi-boss room's still: the first boss (the others take their turn on the live board)
  blit(atlas, f.x + (p.ox ?? 0), f.y + (p.oy ?? 0), w, h, p.x, p.y);
};
const doors = { north: true, east: true, south: true, west: true };
const spec = { ...doors, floorVariant: floorVariantFor(key, FLOORS.filter((n) => available.includes(n))) ?? FLOORS[0]! };
const content = configParts(resolveContent({ kind: kind as RoomKindLike, ...(process.env.ENEMY ? { enemy: process.env.ENEMY } : {}) }, available, '')); // ENEMY: a task room's enemy (a room boss's frame 0)
for (const p of roomParts(spec)) draw(p);
const step = Number(process.env.LIGHT_STEP ?? 0); // the room light's breath (crypt-06), 0 at rest … LIGHT_STEPS
for (const p of content) if (p.light) for (const r of roomLight(ROOM_LIGHT[p.name]!, p, step, doors)) for (let x = r.x; x < r.x + r.w; x++) { // the board's room light (PixiBoard)
  if (x < 0 || x >= CELL || r.y < 0 || r.y >= CELL) continue; // the fade past the walls lies in the corridors, outside this one-cell shot
  const d = ((r.y + TOP) * CELL + x) * 4;
  for (let c = 0; c < 3; c++) canvas.data[d + c] = Math.round(canvas.data[d + c] * (1 - r.alpha) + ((r.color >> (16 - 8 * c)) & 0xff) * r.alpha);
}
for (const p of content) if (p.shaft) for (const layer of Object.values(shaftLight())) for (const r of layer) for (let x = r.x; x < r.x + r.w; x++) { // the entrance's sunlight (board-hd-06): a screen blend, as the board draws it
  const d = ((r.y + TOP) * CELL + x) * 4;
  for (let c = 0; c < 3; c++) { const v = canvas.data[d + c] / 255, l = (((r.color >> (16 - 8 * c)) & 0xff) / 255) * r.alpha; canvas.data[d + c] = Math.round(255 * (1 - (1 - v) * (1 - l))); }
}
const BOSS_PARTS = process.env.BOSS_PARTS; // a JSON path: the room boss's animated parts (boss + base) are written there, not drawn — the overview page plays them on top
const live = content.filter((p) => BOSS_PARTS && p.frames && p.name.startsWith('enemy_'));
if (BOSS_PARTS) fs.writeFileSync(BOSS_PARTS, JSON.stringify(live.map(({ name, x, y, w, h, frames, fps }) => ({ name, x, y, w, h, frames, fps }))));
for (const p of content) {
  if (p.shadow) for (const r of groundShadow(p)) for (let x = r.x; x < r.x + r.w; x++) { // the board's floor shadow (PixiBoard)
    const d = ((r.y + TOP) * CELL + x) * 4;
    for (let c = 0; c < 3; c++) canvas.data[d + c] = Math.round(canvas.data[d + c] * (1 - GROUND_SHADOW_ALPHA));
  }
  if (!live.includes(p)) draw(p);
}
if (process.env.HERO_IMG) { // a candidate character (team-characters-roster): its white background flood-filled away, feet on the hero's floor spot
  const img = PNG.sync.read(fs.readFileSync(process.env.HERO_IMG));
  const white = (i: number) => img.data[i * 4 + 3]! > 0 && img.data[i * 4]! >= 245 && img.data[i * 4 + 1]! >= 245 && img.data[i * 4 + 2]! >= 245;
  const todo: number[] = [];
  for (let x = 0; x < img.width; x++) todo.push(x, (img.height - 1) * img.width + x);
  for (let y = 0; y < img.height; y++) todo.push(y * img.width, y * img.width + img.width - 1);
  while (todo.length) { const i = todo.pop()!; if (!white(i)) continue; img.data[i * 4 + 3] = 0; const x = i % img.width, y = (i / img.width) | 0; if (x > 0) todo.push(i - 1); if (x < img.width - 1) todo.push(i + 1); if (y > 0) todo.push(i - img.width); if (y < img.height - 1) todo.push(i + img.width); }
  let bottom = 0; for (let i = 0; i < img.width * img.height; i++) if (img.data[i * 4 + 3]! > 0) bottom = Math.max(bottom, (i / img.width) | 0);
  blit(img, 0, 0, img.width, img.height, CELL / 2 - (img.width >> 1) + Number(process.env.HERO_DX ?? 0), 136 - bottom);
}
if (heroArg !== '0') {
  const tiles = PNG.sync.read(fs.readFileSync('client/public/tiles/dungeon-ii.png'));
  const [, x, y, w, h] = fs.readFileSync('client/public/tiles/dungeon-ii-tiles.txt', 'utf8').split('\n').find((l) => l.startsWith('knight_m_idle_anim_f0 '))!.split(' ').map(Number);
  blit(tiles, x!, y!, w!, h!, CELL / 2 - w! + Number(process.env.KNIGHT_DX ?? 0), 138 - 2 * h!, 2); // PixiBoard: feet = cell − WALL − 2 × FONT_SIZE − 8 + 6 + HERO_DROP = 136, sprite bottom 2 below
}
const big = new PNG({ width: CELL * Z, height: (CELL + TOP) * Z });
for (let y = 0; y < (CELL + TOP) * Z; y++) for (let x = 0; x < CELL * Z; x++) big.data.set(canvas.data.subarray(((Math.floor(y / Z)) * CELL + Math.floor(x / Z)) * 4, ((Math.floor(y / Z)) * CELL + Math.floor(x / Z)) * 4 + 4), (y * CELL * Z + x) * 4);
fs.writeFileSync(out, PNG.sync.write(big));
console.log('wrote', out, `${kind} ${key}`, `${CELL * Z} px`);
