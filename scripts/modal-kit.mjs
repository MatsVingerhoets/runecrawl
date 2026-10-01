// Item-use modal kit, part 1 (ticket item-modal-01, art/ITEM-MODAL.md): the frame — stone border blocks and the iron
// corner brackets — on the UI neutral palette (§3b), at the board's density: 1 authored px = 2 screen px (owner,
// 2026-10-01: "the somewhat blockier style we use now").
//   ui_modal_frame_01  9-slice source: 18-px corners (iron plate over the stone), 10-px stone edges, flat parchment middle
//   ui_modal_crest_01  27 × 14: the red gem in a brass bezel with two small iron wings, centred on the top edge, 3 px above it
//   modal-frame-01.png review capture: a 170 × 240 frame at 2× over the dimmed board + a 6× zoom of the top-left corner
// Usage: node scripts/modal-kit.mjs → art/gen/ui_modal_frame_01.png + client/public/art/ui/ + client/public/art/modal-frame-01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = {
  o: '#2c1f10', // outline
  j: '#6f5a40', s: '#977c5a', m: '#b89b75', l: '#cdb48c', // stone: joint / shade, mid-dark, block, lit edge
  p: '#e3c590', P: '#e8d9b0', q: '#c29d68', // parchment page, its lit rim, its shaded rim
  a: '#3a3430', i: '#4b4642', I: '#6a625a', g: '#8a8178', // iron: shadow, plate, lit edge, glint
  d: '#7a5c28', G: '#b8923c', H: '#d0a048', // brass rivet: shadow, body, light
  r: '#5a1a16', R: '#a02622', E: '#c8402e', e: '#e88a6a', // gem: shadow, body, lit facet, glint
};
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));

/** mulberry32, so the block layout is the same on every run */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EDGE = 10; // outline 1 + stone 8 + inner shade 1
const CORNER = 18;

/** A W × H grid of palette keys (null = transparent). */
const grid = (W, H, fill = null) => Array.from({ length: H }, () => Array(W).fill(fill));

/**
 * One straight run of stone along an edge, `len` long, drawn into `put(u, v, key)` where u runs along the edge and
 * v goes inward (0 = the outer outline, EDGE - 1 = the shade line against the parchment). Blocks are 7–13 px long,
 * lit on their top/left, shaded on their bottom/right — the light comes from the top-left everywhere, so the caller
 * says which of u / v points "down-right" (`flipU`, `flipV`).
 */
function stoneRun(len, put, seed, { flipU = false, flipV = false } = {}) {
  const r = rng(seed);
  let u = 0;
  while (u < len) {
    const n = Math.min(len - u, 8 + Math.floor(r() * 8));
    const worn = r() < 0.3; // a darker, weathered block: mid-dark body, block tone for its lit edge
    const [lit, body, shade] = worn ? ['m', 's', 'j'] : ['l', 'm', 's'];
    const chip = r() < 0.4; // a chipped outer corner
    const pits = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [1 + Math.floor(r() * Math.max(1, n - 3)), 2 + Math.floor(r() * (EDGE - 5))]);
    for (let k = 0; k < n; k++) {
      for (let v = 0; v < EDGE; v++) {
        let key;
        if (v === 0) key = 'o';
        else if (v === EDGE - 1) key = 'j';
        else if (k === n - 1) key = 'j'; // joint between blocks
        else {
          // block interior; its lit sides are the top + left in screen space
          const atStart = k === 0, atEnd = k === n - 2, atOut = v === 1, atIn = v === EDGE - 2;
          const litU = flipU ? atEnd : atStart, darkU = flipU ? atStart : atEnd;
          const litV = flipV ? atIn : atOut, darkV = flipV ? atOut : atIn;
          key = darkU || darkV ? shade : litU || litV ? lit : body;
          if (pits.some(([pk, pv]) => pk === k && pv === v)) key = shade; // pitting
        }
        if (chip && k === 0 && v === 0) key = null;
        if (chip && ((k === 0 && v === 1) || (k === 1 && v === 0))) key = 'o';
        put(u + k, v, key);
      }
    }
    u += n;
  }
}

// the iron plate on each corner: rounded square, lit top-left, one brass rivet in a dark socket; same at all four corners
const RIVET = ['.aaaa.', 'aGGGda', 'aGHGda', 'aGGdda', 'adddda', '.aaaa.'];
const PLATE = Array.from({ length: CORNER }, (_, y) => Array.from({ length: CORNER }, (_, x) => {
  const e = CORNER - 1;
  const corner = (x === 0 || x === e) && (y === 0 || y === e);
  if (corner) return '.';
  if (x === 0 || y === 0 || x === e || y === e) return 'o';
  if ((x === 1 && y === 1) || (x === 2 && y === 1) || (x === 1 && y === 2)) return 'g'; // glint
  if (x === e - 1 || y === e - 1) return 'a';
  if (x === 1 || y === 1) return 'I';
  const c = (CORNER - RIVET.length) / 2, ch = RIVET[y - c]?.[x - c];
  return ch && ch !== '.' ? ch : 'i';
}).join(''));

// the crest: a tall cut gem (lit facets top-left, dark bottom-right) in a brass bezel, iron wings riveted onto the stone
const GEM = [
  '....ooo....',
  '...oHGGo...',
  '..oGeEEdo..',
  '.oGeEEERdo.',
  'oGeEEERRRdo',
  'oGEEERRRrdo',
  'oGEERRRrrdo',
  'oGERRRrrrdo',
  'oGRRRrrrrdo',
  'oGRRrrrrrdo',
  '.oGRrrrrdo.',
  '..odrrrdo..',
  '...odddo...',
  '....ooo....',
];
const W0 = '........', WL = ['...ooooo', 'ooIIIIII', 'oIiiGiia', 'ooaaaaaa', '...ooooo'], WR = ['ooooo...', 'IIIIIioo', 'iiGiiiao', 'aaaaaaoo', 'ooooo...'];
const CREST_RISE = 4; // art px the gem stands above the frame's top edge
// wings on rows 5–9: on the stone, just under its outline row (crest row 4)
const CREST = GEM.map((row, y) => (WL[y - 5] ?? W0) + row + (WR[y - 5] ?? W0));

/** Pastes rows of keys ('.' = keep what is there) into a grid. */
const paste = (g, rows, x0, y0) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') g[y0 + y][x0 + x] = ch; }));

/** The full frame at art size: border on the four sides, plates on the corners, flat page inside. */
function frame(W, H) {
  const g = grid(W, H, 'p');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // page rim: lit along the top / left, shaded along the bottom / right
    if (y === EDGE || x === EDGE) g[y][x] = 'P';
    if (y === H - EDGE - 1 || x === W - EDGE - 1) g[y][x] = 'q';
  }
  stoneRun(W, (u, v, k) => { g[v][u] = k; }, 11);
  stoneRun(W, (u, v, k) => { g[H - 1 - v][u] = k; }, 23, { flipV: true });
  // sides between the top and bottom runs (the corners are under the plates anyway)
  stoneRun(H - 2 * EDGE, (u, v, k) => { g[EDGE + u][v] = k; }, 37);
  stoneRun(H - 2 * EDGE, (u, v, k) => { g[EDGE + u][W - 1 - v] = k; }, 41, { flipV: true });
  // corners: the plate sits on the outer outline, covering the stone and 6 px of the page
  for (const [cx, cy] of [[0, 0], [W - CORNER, 0], [0, H - CORNER], [W - CORNER, H - CORNER]])
    PLATE.forEach((row, y) => [...row].forEach((ch, x) => { g[cy + y][cx + x] = ch === '.' ? (g[cy + y][cx + x] === 'o' ? null : g[cy + y][cx + x]) : ch; }));
  return g;
}

function toPng(g, scale = 1) {
  const H = g.length, W = g[0].length;
  const png = new PNG({ width: W * scale, height: H * scale });
  for (let y = 0; y < H * scale; y++) for (let x = 0; x < W * scale; x++) {
    const k = g[Math.floor(y / scale)][Math.floor(x / scale)];
    if (!k) continue;
    const o = (y * W * scale + x) * 4;
    [png.data[o], png.data[o + 1], png.data[o + 2]] = rgb(C[k]);
    png.data[o + 3] = 255;
  }
  return png;
}

for (const f of ['art/gen/ui_modal_crest_01.png', 'client/public/art/ui/ui_modal_crest_01.png']) fs.writeFileSync(f, PNG.sync.write(toPng(CREST.map((r) => [...r].map((c) => (c === '.' ? null : c))))));

const nine = frame(CORNER * 2 + 4, CORNER * 2 + 4); // 9-slice source: corners 14, a 4-px repeatable middle
fs.mkdirSync('client/public/art/ui', { recursive: true });
for (const f of ['art/gen/ui_modal_frame_01.png', 'client/public/art/ui/ui_modal_frame_01.png']) fs.writeFileSync(f, PNG.sync.write(toPng(nine)));

/** Review capture: `art` (a grid) at 2× centred over the dimmed board, and a 6× zoom of the 40 × 40 art px at (zx, zy). */
function capture(file, art, zx, zy) {
  const board = PNG.sync.read(fs.readFileSync('client/public/art/boss-room-final.png'));
  const SW = 500, SH = 620, ZOOM = 6, ZW = 40;
  const out = new PNG({ width: SW + 24 + ZW * ZOOM, height: SH });
  const set = (x, y, [r, g, b]) => { const o = (y * out.width + x) * 4; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
  const bg = rgb('#1e150a');
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) set(x, y, bg);
  const ox = Math.floor((board.width - SW) / 2), oy = Math.floor((board.height - SH) / 2);
  const back = [];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const o = ((oy + y) * board.width + ox + x) * 4;
    back[y * SW + x] = [0, 1, 2].map((c) => Math.round(board.data[o + c] * 0.28 + bg[c] * 0.72)); // the 72 % backdrop
    set(x, y, back[y * SW + x]);
  }
  const fx = Math.floor((SW - art[0].length * 2) / 2), fy = Math.floor((SH - art.length * 2) / 2);
  art.forEach((row, y) => row.forEach((k, x) => {
    if (!k) return;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) set(fx + x * 2 + dx, fy + y * 2 + dy, rgb(C[k]));
  }));
  for (let y = 0; y < ZW; y++) for (let x = 0; x < ZW; x++) {
    const k = art[zy + y]?.[zx + x];
    const under = back[(fy + (zy + y) * 2) * SW + fx + (zx + x) * 2] ?? bg;
    for (let dy = 0; dy < ZOOM; dy++) for (let dx = 0; dx < ZOOM; dx++) set(SW + 24 + x * ZOOM + dx, (SH - ZW * ZOOM) / 2 + y * ZOOM + dy, k ? rgb(C[k]) : under);
  }
  fs.writeFileSync(`client/public/art/${file}`, PNG.sync.write(out));
}

// 01: border + corner plates (approved 2026-10-01); 02: + the gem crest
capture('modal-frame-01.png', frame(170, 240), 0, 0);
const withCrest = [...Array.from({ length: CREST_RISE }, () => Array(171).fill(null)), ...frame(171, 240)];
paste(withCrest, CREST, (171 - CREST[0].length) / 2, 0);
capture('modal-frame-02.png', withCrest, 66, 0);
console.log('wrote ui_modal_frame_01', nine[0].length, nine.length, '+ modal-frame-01.png');
