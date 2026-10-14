// wall_top_door_01: the north wall band WITH its doorway baked in (owner 2026-10-14, "option A" — one piece instead of
// wall_top_01 + door_top_01 + a doorway overlay stacked). 128 × 24, drawn at (16, 0) of the cell in place of wall_top_01.
//   • wall_top_01 is the base; the pillars at cell x 40–57 / 102–119 are the corridor bands' full 18-px width: the band's own edge
//     columns (corridor_vertical_01) around the render pillar's stone (doorway_north_02) widened to fill them, so the hallway
//     wall runs straight down into the room; the wall's mortar joint at x 39 / x 120 is the only joint.
//   • the pillars stand on the wall's base line (row 23 = wall_top_01's own row).
//   • the lintel (the render's, mapped to the wall palette) spans the 44-px opening on rows 0–3 with its underside shadow on row 4.
//   • under the lintel the corridor floor continues (corridor_vertical_01's floor columns, lit edge and all), the lintel's
//     shadow on its first row — an opening, no base line, so the floor runs into the room.
// Sheet: client/public/art/wall-top-door.png (the piece at 4×). Run: node scripts/wall-top-door.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const rd = (f) => PNG.sync.read(fs.readFileSync(f));
const wall = rd('art/gen/wall_top_01.png'); // 128 × 24
const dw = rd('art/gen/candidates/doorway_north_02.png'); // 80 × 24: pillars cols 0–17 / 62–79, lintel cols 18–61 rows 1–4
const cor = rd('art/gen/corridor_vertical_01.png'); // 80 × 48: bands cols 0–17 / 62–79, floor 18–61
const OX = 16; // cell x → sprite col
const PILLAR = { x: 40, w: 18 }; // left pillar in cell px; right = mirror at 102
const OPEN = { x: 58, w: 44 };
const LINTEL_ROWS = 4;

const WALL_PAL = ['2c2016', '3d2c1e', '4b3524', '593f2b', '634630', '6d4e35', '77553a', '825c3f', '8c6444', '966b49'].map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const nearest = (r, g, b) => WALL_PAL.reduce((best, c) => { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; return d < best.d ? { d, c } : best; }, { d: Infinity, c: WALL_PAL[0] }).c;

const get = (p, x, y) => { const o = (y * p.width + x) * 4; return [p.data[o], p.data[o + 1], p.data[o + 2], p.data[o + 3]]; };
const out = new PNG({ width: 128, height: 24 });
out.data.set(wall.data);
const set = (x, y, [r, g, b, a = 255]) => { const o = (y * 128 + x) * 4; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = a; };

// pillars, as wide as the corridor's wall band (owner 2026-10-14: "widen the pillars until they hit the width of the wall of
// the pathway"): the band's own edge columns (corridor_vertical_01 — left: the lit outer col 0 + the inner face cols 14–17;
// right: the inner face cols 62–65 + the shadowed outer col 79) with the render pillar's stone (doorway_north_02 cols 6–16, the
// blocks between its outlines) widened to fill the 13 columns between — the render's own columns repeated, nothing drawn.
const STONE = [6, 16]; // the render pillar's block columns
const CAP = 6; // the cap block + its shade row (the mortar line under it is row 7) — kept as the render drew it (owner: the top parts show there are pillars)
const widen = (c, n) => STONE[0] + Math.round((c * (STONE[1] - STONE[0])) / (n - 1)); // local col → source col
for (const side of ['left', 'right']) {
  const cx = side === 'left' ? PILLAR.x : CELL_R();
  for (let y = 0; y < 23; y++) for (let c = 0; c < PILLAR.w; c++) {
    let px;
    if (y <= CAP) { // the capital: the render's cap rows at their full width (its outline marks the pillar), the band's lit edge outside it
      if (side === 'left') px = c < 2 ? get(cor, c, 24 + y) : get(dw, c, y);
      else px = c >= 16 ? get(cor, 62 + c, 24 + y) : get(dw, 17 - c, y);
    } else if (side === 'left') px = c === 0 || c >= 14 ? get(cor, c, 24 + y) : get(dw, widen(c - 1, 13), y);
    else px = c <= 3 || c === 17 ? get(cor, 62 + c, 24 + y) : get(dw, widen(12 - (c - 4), 13), y);
    set(cx + c - OX, y, px);
  }
  for (let c = 0; c < PILLAR.w; c++) set(cx + c - OX, 23, get(wall, cx + c - OX, 23)); // the wall's base line under the foot
}
function CELL_R() { return 160 - PILLAR.x - PILLAR.w; } // 102

// the opening: corridor floor continued (lit edge included), then the lintel on top with its shadow
for (let y = 0; y < 24; y++) for (let i = 0; i < OPEN.w; i++) {
  const px = get(cor, 18 + i, 24 + y);
  if (y === LINTEL_ROWS + 1) set(OPEN.x + i - OX, y, [px[0] * 0.55 | 0, px[1] * 0.55 | 0, px[2] * 0.55 | 0]); // the lintel's shadow
  else set(OPEN.x + i - OX, y, px);
}
for (let y = 0; y < LINTEL_ROWS; y++) for (let i = 0; i < OPEN.w; i++) {
  const px = get(dw, 18 + i, y + 1); // the render's lintel rows 1–4, lifted to the band's top edge
  const c = px[3] > 127 ? nearest(px[0], px[1], px[2]) : WALL_PAL[7];
  set(OPEN.x + i - OX, y, c);
}
for (let i = 0; i < OPEN.w; i++) set(OPEN.x + i - OX, LINTEL_ROWS, WALL_PAL[0]); // underside line

fs.writeFileSync('art/gen/wall_top_door_01.png', PNG.sync.write(out));

// sheet: the piece at 4× over the plain wall for comparison
const Z = 4;
const sheet = new PNG({ width: 128 * Z, height: (24 * 2 + 4) * Z });
const blit = (p, ox, oy) => { for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const [r, g, b, a] = get(p, x, y); if (a < 128) continue; for (let j = 0; j < Z; j++) for (let i = 0; i < Z; i++) { const o = (((oy + y) * Z + j) * sheet.width + (ox + x) * Z + i) * 4; sheet.data[o] = r; sheet.data[o + 1] = g; sheet.data[o + 2] = b; sheet.data[o + 3] = 255; } } };
blit(wall, 0, 0);
blit(out, 0, 28);
fs.writeFileSync('client/public/art/wall-top-door.png', PNG.sync.write(sheet));
console.log('wrote art/gen/wall_top_door_01.png + client/public/art/wall-top-door.png');
