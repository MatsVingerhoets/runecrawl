// task-pool-04: fills the see-through hole in Zulrah's chest (owner 2026-11-03: "fix the gaping hole in his chest") —
// the 30 enclosed transparent px between the left wing and the throat/neck of the approved 90 % still. Continues the
// wing membrane (its own yellow), with the wing's edge tone where the fill meets the throat or neck. Only fills; nothing
// else is touched. Usage: node scripts/zulrah-chest-fix.mjs <in.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src));
const W = s.width, H = s.height, at = (x, y) => (y * W + x) * 4;
const tr = (x, y) => s.data[at(x, y) + 3] === 0;
// transparent pixels not reachable from the canvas edge = holes
const outside = new Uint8Array(W * H), st = [];
for (let x = 0; x < W; x++) st.push([x, 0], [x, H - 1]);
for (let y = 0; y < H; y++) st.push([0, y], [W - 1, y]);
while (st.length) {
  const [x, y] = st.pop();
  if (x < 0 || y < 0 || x >= W || y >= H || outside[y * W + x] || !tr(x, y)) continue;
  outside[y * W + x] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
const hole = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tr(x, y) && !outside[y * W + x]) hole.push([x, y]);
const MEMBRANE = [0xbe, 0xd1, 0x15], EDGE = [0x7b, 0x77, 0x12];
const isWing = (x, y) => { const i = at(x, y); return s.data[i + 3] && s.data[i + 1] > 0x70 && s.data[i + 2] < 0x40; };
const inHole = new Set(hole.map(([x, y]) => `${x},${y}`));
for (const [x, y] of hole) {
  const body = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !inHole.has(`${x + dx},${y + dy}`) && !isWing(x + dx, y + dy));
  const c = body ? EDGE : MEMBRANE, i = at(x, y);
  s.data[i] = c[0]; s.data[i + 1] = c[1]; s.data[i + 2] = c[2]; s.data[i + 3] = 255;
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`filled ${hole.length} px`);
