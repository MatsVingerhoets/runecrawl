// Hand curation of an RD idle sheet (team-characters-roster; owner 2026-10-18: "the idle one is a bit weird and clunky").
// RD's 4 × 2 idle sheet → an 8-frame ping-pong of its smooth frames only (the jumpy ones left out), stray specks cleared.
// Also used as-is for walk sheets (order 0,1,…,7) to clean RD's white background and magenta artefacts.
// Frames are copied 1:1; nothing is redrawn. RD's magenta artefact (184,46,184) takes the same pixel from the nearest clean frame.
// Usage: node scripts/hero-idle-curate.mjs <in.png> <out.png> <order> [x,y,frame ...]  (strays: transparent)
// FIX=x,y,f;x,y,f … : single wrong pixels (Bob's neckerchief red on a paw) take their neighbours' most common colour
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, orderArg, ...strays] = process.argv.slice(2);
const order = orderArg.split(',').map(Number); // e.g. 0,7,6,5,4,5,6,7
const a = PNG.sync.read(fs.readFileSync(src)), F = 64;
for (const s of strays) { const [x, y, f] = s.split(',').map(Number); const i = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4; a.data[i + 3] = 0; }
// FACE=x0,y0,x1,y1: near-white pixels inside that box (every frame) are strays, not eye whites (owner: Nieve's "2 white
// pixels beneath her right eye") — they take their neighbours' most common colour
// COPY="x,y,from:to1,to2;…": a face pixel RD drew in only some frames (Nieve's mouth at 33,22 exists in idle frames 6–7
// only, so the loop showed it blinking) is copied from frame `from` into the others — the take's own pixel, nothing redrawn
for (const t of process.env.COPY ? process.env.COPY.split(';') : []) {
  const [xy, to] = [t.slice(0, t.lastIndexOf(':')), t.slice(t.lastIndexOf(':') + 1)]; const [x, y, from] = xy.split(',').map(Number);
  const j = ((Math.floor(from / 4) * F + y) * a.width + (from % 4) * F + x) * 4;
  for (const f of to.split(',').map(Number)) { const i = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4; for (let c = 0; c < 4; c++) a.data[i + c] = a.data[j + c]; }
}
const fixes = process.env.FIX ? process.env.FIX.split(';') : [];
if (process.env.FACE) {
  const [fx0, fy0, fx1, fy1] = process.env.FACE.split(',').map(Number);
  for (let f = 0; f < 8; f++) for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
    const i = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4;
    if (a.data[i + 3] && a.data[i] >= 220 && a.data[i + 1] >= 215 && a.data[i + 2] >= 170) fixes.push(`${x},${y},${f}`);
  }
}
const faceSet = new Set();
if (process.env.FACE) for (const t of fixes) faceSet.add(t);
if (fixes.length) for (const t of fixes) {
  const [x, y, f] = t.split(',').map(Number); const ox = (f % 4) * F, oy = Math.floor(f / 4) * F;
  const count = new Map(); let best = null, bestN = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const j = ((oy + y + dy) * a.width + ox + x + dx) * 4; const k = a.data.slice(j, j + 4).join();
    const n = (count.get(k) ?? 0) + 1; count.set(k, n); if (n > bestN) { bestN = n; best = j; }
  }
  if (faceSet.has(t) && !process.env.FIX?.split(';').includes(t)) best = ((oy + y) * a.width + ox + x + 1) * 4; // face strays: the skin right beside them
  const i = ((oy + y) * a.width + ox + x) * 4; for (let c = 0; c < 4; c++) a.data[i + c] = a.data[best + c];
}
const at = (f, x, y) => ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4;
// ARTEFACT="r,g,b;…": more RD artefact colours handled like the magenta (Duradel's walk: a blue 46,45,184 in his topknot)
const artefacts = [[184, 46, 184], ...(process.env.ARTEFACT ? process.env.ARTEFACT.split(';').map((t) => t.split(',').map(Number)) : [])];
const magenta = (i) => a.data[i + 3] > 0 && artefacts.some(([r, g, b]) => a.data[i] === r && a.data[i + 1] === g && a.data[i + 2] === b);
for (let f = 0; f < 8; f++) for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
  const i = at(f, x, y); if (!magenta(i)) continue;
  for (const d of [1, -1, 2, -2, 3, -3, 4]) { const j = at((f + d + 8) % 8, x, y); if (!magenta(j)) { for (let c = 0; c < 4; c++) a.data[i + c] = a.data[j + c]; break; } }
}
// RD's animations paint white background next to the figure: white touching transparency is background → transparent
// (white enclosed by the figure — eye whites, highlights — stays)
const isWhite = (i) => a.data[i + 3] > 0 && a.data[i] >= 235 && a.data[i + 1] >= 235 && a.data[i + 2] >= 225; // white or a painted cream (Bob: 242,242,232); eyes (222,221,201) stay
for (let changed = true; changed;) {
  changed = false;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    const i = (y * a.width + x) * 4; if (!isWhite(i)) continue;
    const fx = x % F, fy = y % F;
    const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = fx + dx, ny = fy + dy; if (nx < 0 || ny < 0 || nx >= F || ny >= F) return true; return a.data[((y + dy) * a.width + x + dx) * 4 + 3] === 0; });
    if (open) { a.data[i + 3] = 0; changed = true; }
  }
}
// background pockets trapped inside the figure (between the spear and the arm): white blobs of 6+ px → transparent;
// single white pixels (eye whites, glints) stay
{
  const seen = new Uint8Array(a.width * a.height);
  for (let p0 = 0; p0 < a.width * a.height; p0++) {
    if (seen[p0] || !isWhite(p0 * 4)) continue;
    const blob = [], st = [p0]; seen[p0] = 1;
    while (st.length) { const p = st.pop(); blob.push(p); const x = p % a.width, y = (p / a.width) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= a.width || ny >= a.height || Math.floor(nx / F) !== Math.floor(x / F) || Math.floor(ny / F) !== Math.floor(y / F)) continue; const q = ny * a.width + nx; if (!seen[q] && isWhite(q * 4)) { seen[q] = 1; st.push(q); } } }
    if (blob.length >= 6) for (const p of blob) a.data[p * 4 + 3] = 0; // 6+: Bob's 2 × 2 eye (4 px) is not a pocket
  }
}
// CLEAR_LIGHT_BELOW=n (per character, e.g. Bob 34): pale pixels (avg ≥ 190) below frame row n are background RD painted
// between the legs; never for a character with pale clothes there (Nieve's skirt)
if (process.env.CLEAR_LIGHT_BELOW) {
  const below = Number(process.env.CLEAR_LIGHT_BELOW);
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
    const i = (y * a.width + x) * 4;
    if (y % F > below && a.data[i + 3] && (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3 >= 190) a.data[i + 3] = 0;
  }
}
const o = new PNG({ width: 4 * F, height: 2 * F }); o.data.fill(0);
order.forEach((f, k) => { for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
  const s = ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4, d = ((Math.floor(k / 4) * F + y) * o.width + (k % 4) * F + x) * 4;
  for (let c = 0; c < 4; c++) o.data[d + c] = a.data[s + c];
} });
fs.writeFileSync(out, PNG.sync.write(o));
console.log('wrote', out, order.join(','));
