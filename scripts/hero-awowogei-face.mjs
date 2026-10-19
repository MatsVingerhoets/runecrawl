// Awowogei (team-characters-roster; take 3 framed by the wiki render): the face is an olive blob — his heavy brow,
// squinting eyes and closed mouth (the render's look) go back in with the take's own colours: brow + mouth in its dark
// olive-brown (72,64,48), eye slits in its outline black (3,3,2). White left from RD's background: pockets (≥ 3 px, between
// crown and tail, inside the tail curl) become transparent, single white specks take their neighbours' colour.
// Usage: node scripts/hero-awowogei-face.mjs <still64 in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src)), W = a.width, H = a.height;
const i4 = (x, y) => (y * W + x) * 4;
const white = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a.data[i4(x, y) + 3] && a.data[i4(x, y)] > 230 && a.data[i4(x, y) + 1] > 230 && a.data[i4(x, y) + 2] > 230;
const seen = new Set();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!white(x, y) || seen.has(`${x},${y}`)) continue;
  const blob = [], st = [[x, y]]; seen.add(`${x},${y}`);
  while (st.length) { const [px, py] = st.pop(); blob.push([px, py]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${px + dx},${py + dy}`; if (!seen.has(k) && white(px + dx, py + dy)) { seen.add(k); st.push([px + dx, py + dy]); } } }
  if (blob.length >= 3) for (const [bx, by] of blob) a.data[i4(bx, by) + 3] = 0;
  else for (const [bx, by] of blob) { // neighbours' most common colour
    const c = new Map(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const nx = bx + dx, ny = by + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || white(nx, ny)) continue; const k = a.data.slice(i4(nx, ny), i4(nx, ny) + 4).join(); c.set(k, (c.get(k) ?? 0) + 1); }
    const best = [...c].sort((p, q) => q[1] - p[1])[0]; if (best) a.data.set(best[0].split(',').map(Number), i4(bx, by));
  }
}
const set = (pts, rgb) => { for (const [x, y] of pts) a.data.set([...rgb, 255], i4(x, y)); };
// owner: the brow band + 4 black eye pixels looked "weird … a lot of black pixels in the wrong place" → FACE=min: one dark
// pixel per eye only (where RD's own eye shadow sat), FACE=rd: RD's face untouched (owner's pick)
if (process.env.FACE === 'min') set([[29, 31], [32, 31]], [3, 3, 2]);
else if (process.env.FACE === 'rd') {
  // RD's face as drawn, with the owner's two fixes (2026-10-19): "remove the white dot on the right" (the glint at 31,31)
  // and "fix the black cross that is his left eye": 25,30 above the eye goes olive; 25,32 below stays (it is the outline).
  // default keeps a 2-px eye (25–26,31) like the right one; EYE=1 leaves a 1-px eye at 26,31, clear of the outline
  set([[31, 31], [25, 30]], [138, 120, 59]);
  if (process.env.EYE === '1') set([[25, 31]], [138, 120, 59]);
  else if (process.env.EYE !== '2') {
    // owner 2026-10-19: "move both eyes one pixel to the right, add a white pixel on the right of the black one for each
    // eye" → each eye = black pupil + white to its right: left 26 black / 27 white, right 30 black / 31 white (RD's own
    // white 254,254,253); the vacated 25 and 29 take the face olive
    set([[25, 31], [29, 31]], [138, 120, 59]);
    set([[26, 31], [30, 31]], [3, 3, 2]);
    set([[27, 31], [31, 31]], [254, 254, 253]);
  }
}
else if (process.env.FACE !== 'none') {
  set([[28, 30], [29, 30], [30, 30], [31, 30], [32, 30], [33, 30]], [72, 64, 48]); // heavy brow
  set([[28, 31], [29, 31], [31, 31], [32, 31]], [3, 3, 2]); // squinting eye slits
  set([[30, 31]], [138, 120, 59]); // the nose bridge between them, in the face's own olive
  set([[29, 34], [30, 34], [31, 34]], [72, 64, 48]); // closed mouth
}
fs.writeFileSync(out, PNG.sync.write(a));
