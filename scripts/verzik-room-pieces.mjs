// verzik-boss-room (owner 2026-11-13: the room "looks like a soft copy of the toa one" → OK'd a round dais and a round rug, PROMPTS 277–278):
// lays RD's two in-place edits over the base mock (verzik-room-mock.mjs with LAYOUT=nave CARPET=none FLOOR_MUL=…).
// Dais: the edit's LEFT half, mirrored like the rest of the room, only where RD changed the input (so the shared floor stays the kit's).
// Rug: only RD's disc (red / purple pixels and what they enclose, inside the disc's bounding circle), as drawn — not mirrored.
// DAIS / RUG = the take's file (take 1: verzik-dais-edit1.png 176 wide, verzik-rug-edit1.png; take 2, PROMPTS 279–280: -edit2, dais 200 wide).
// Usage: node scripts/verzik-room-pieces.mjs <base-room.png> <out-room.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [base, out] = process.argv.slice(2), D = 'art/gen/candidates/verzik-room/', rd = (f) => PNG.sync.read(fs.readFileSync(f));
const room = rd(base), I = (p, x, y) => (y * p.width + x) * 4, diff = (a, i, b, j) => Math.abs(a.data[i] - b.data[j]) + Math.abs(a.data[i + 1] - b.data[j + 1]) + Math.abs(a.data[i + 2] - b.data[j + 2]);
{ const b = rd(D + (process.env.DAIS || 'verzik-dais-edit2.png')), X = 184 - b.width / 2, Y = 36, HW = b.width / 2, tile = rd('art/gen/floor_base_01.png'), MUL = (process.env.FLOOR_MUL || '.8,.84,1.42').split(',').map(Number); let n = 0, f = 0;
  // Wall rows (room y < 84): RD's picture as it is. Below the wall the whole crop is rebuilt: the kit's own floor tile (laid as
  // verzik-room-mock.mjs lays it), and on it RD's OBJECT pixels only — not floor-coloured, in connected pieces of MINPIECE px or more
  // (the dais, the two candelabra). RD's redrawn slabs and the specks it left of the old dais never reach the room. (A diff against the
  // input failed here: RD's leftovers of the old dais edge count as "unchanged" and stayed as red lines on the floor.)
  const purple = (i) => b.data[i + 2] > b.data[i + 1] + 25 && b.data[i] > b.data[i + 1];
  const floorish = (i) => !purple(i) && b.data[i] - b.data[i + 2] < +(process.env.FRB || 14) && Math.max(b.data[i], b.data[i + 1], b.data[i + 2]) < 110;
  const W = b.width, H = b.height, WALL = 84 - Y, obj = new Uint8Array(W * H), lab = new Int32Array(W * H), size = [0];
  for (let y = WALL; y < H; y++) for (let x = 0; x < W; x++) obj[y * W + x] = floorish(I(b, x, y)) ? 0 : 1;
  for (let p0 = 0; p0 < W * H; p0++) if (obj[p0] && !lab[p0]) { const id = size.length, st = [p0]; lab[p0] = id; let c = 0; while (st.length) { const p = st.pop(), px = p % W, py = (p / W) | 0; c++; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const qx = px + dx, qy = py + dy, q = qy * W + qx; if (qx >= 0 && qy >= WALL && qx < W && qy < H && obj[q] && !lab[q]) { lab[q] = id; st.push(q); } } } size.push(c); }
  console.log('pieces', size.slice(1).filter((c) => c >= 20).join(' '));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const sx = x < HW ? x : b.width - 1 - x, i = I(b, sx, y), o = I(room, X + x, Y + y), q = y * W + sx;
    if (y >= WALL && (!obj[q] || size[lab[q]] < +(process.env.MINPIECE || 150))) { const t = I(tile, (((X + x - 16 + 24) % 128) + 128) % 128, (((Y + y - 48) % 128) + 128) % 128); for (let c = 0; c < 3; c++) room.data[o + c] = Math.min(255, Math.round(tile.data[t + c] * MUL[c])); f++; }
    else { b.data.copy(room.data, o, i, i + 3); n++; } }
  console.log('dais px', n, 'kit floor px', f); }
{ const b = rd(D + (process.env.RUG || 'verzik-rug-edit2.png')), X = 112, Y = +(process.env.RUG_Y || 168); let x0 = 999, x1 = -1, y0 = 999, y1 = -1;
  const red = (i) => b.data[i] > b.data[i + 1] + 35 && b.data[i] > b.data[i + 2] + 20 || (b.data[i + 2] > b.data[i + 1] + 30 && b.data[i] > b.data[i + 1] + 30);
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) if (red(I(b, x, y))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 + 1.5, ry = (y1 - y0) / 2 + 1.5, n = 0;
  if (process.env.RUG_C) [cx, cy, rx, ry] = process.env.RUG_C.split(',').map(Number); // a rug that is not red (take 2): its circle given by hand — cx,cy,rx,ry in the crop
  for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) { b.data.copy(room.data, I(room, X + x, Y + y), I(b, x, y), I(b, x, y) + 3); n++; }
  console.log('rug box', x0, y0, x1, y1, 'px', n); }
fs.writeFileSync(out, PNG.sync.write(room)); console.log('→', out);
