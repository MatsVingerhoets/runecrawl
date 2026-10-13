// Side doorways, round 5 (doorway-west-01, owner 2026-10-13): a COPY of the owner's RD concept render
// (~/.claude-state/uploads/paste-20261013-203924-61433b5b.png, ≈2.5× the board scale) brought to 1× and hand-cleaned:
//   • housing_west_01 / housing_east_01 — 12 × 48: a WOODEN PLANK PANEL standing inside the room against the wall face at
//     the threshold (the leaves' housing): sandstone cap blocks top and bottom, a dark frame, three vertical planks with
//     a cross rail at two thirds, a 1-px shadow gap against the wall. Tones sampled from the render's own panel.
//   • gate_leaves_01 — 16 × 44 over the opening: two barred leaves meeting in the doorway (the render's north gate
//     construction: wood frame + cross rail, iron bars, floor showing between the bars), a dark seam where they meet.
//   Closed = panel + leaves; open = panel alone, the opening clear.
// Usage: node scripts/doorway-wood.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const blank = (w, h) => new PNG({ width: w, height: h });
const putter = (png) => (x, y, c) => { if (x < 0 || y < 0 || x >= png.width || y >= png.height) return; const o = (y * png.width + x) * 4; const [r, g, b] = hex(c); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
const save = (name, png) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };
const flipX = (png) => { const o = blank(png.width, png.height); for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) { const s = (y * png.width + x) * 4, d = (y * png.width + (png.width - 1 - x)) * 4; o.data.set(png.data.subarray(s, s + 4), d); } return o; };

// sampled from the render: planks 584028 / 604028 / 805840 / 886048, frame 301808, seams 403020, caps 785838 / 705038, shadow 382010
const WOOD = { frame: '301808', seam: '403020', dark: '584028', mid: '604028', lit: '805840', hi: '886048', rail: '503820' };
const CAP = { fill: '785838', shade: '705038', lit: '886850' };
const SHADOW = '382010';
const IRON = { dark: '402818', mid: '504038', lit: '605848' };

const PW = 12, PH = 48, CAPH = 5;
function panel() { // west: the wall is on the LEFT (x 0 = the shadow gap against the wall face)
  const out = blank(PW, PH), put = putter(out);
  for (let y = 0; y < PH; y++) {
    put(0, y, SHADOW); // the gap between panel and wall
    const cap = y < CAPH || y >= PH - CAPH;
    for (let x = 1; x < PW; x++) {
      if (cap) { const cy = y < CAPH ? y : PH - 1 - y; put(x, y, cy === CAPH - 1 ? WOOD.frame : x === 1 || cy === 0 ? CAP.lit : x === PW - 1 || cy === CAPH - 2 ? CAP.shade : CAP.fill); continue; }
      if (x === 1 || x === PW - 1) { put(x, y, WOOD.frame); continue; } // the frame
      // three planks across x 2–10 (3 px each): lit edge, body, seam
      const px = (x - 2) % 3;
      put(x, y, px === 0 ? WOOD.lit : px === 1 ? WOOD.mid : WOOD.seam);
    }
  }
  const rail = Math.round(CAPH + (PH - 2 * CAPH) * 2 / 3); // the cross rail at two thirds
  for (let x = 2; x < PW - 1; x++) { put(x, rail - 1, WOOD.rail); put(x, rail, WOOD.frame); }
  for (const [x, y] of [[3, 12], [6, 20], [9, 31], [4, 39], [8, 9]]) put(x, y, WOOD.hi); // grain highlights
  for (const [x, y] of [[5, 16], [8, 26], [3, 36]]) put(x, y, WOOD.dark);
  return out;
}
const west = panel();
save('housing_west_01', west);
save('housing_east_01', flipX(west));

const GW = 16, GH = 44, LEAF = GH / 2;
function leaf(put, y0, meetAtBottom) { // a 16 × 22 barred leaf; the meeting rail on its bottom (upper leaf) or top (lower leaf)
  for (let y = 0; y < LEAF; y++) for (let x = 0; x < GW; x++) {
    const py = y0 + y, ly = meetAtBottom ? y : LEAF - 1 - y; // ly 0 = the far (housing-side) edge, LEAF-1 = the meeting edge
    const outline = x === 0 || x === GW - 1 || ly === 0 || ly === LEAF - 1;
    if (outline) { put(x, py, WOOD.frame); continue; }
    const frame = x === 1 || x === GW - 2 || ly === 1 || ly >= LEAF - 3; // wood frame; the meeting rail is 2 px thick
    if (frame) { put(x, py, x === 1 || ly === 1 ? WOOD.lit : ly === LEAF - 2 ? WOOD.mid : WOOD.dark); continue; }
    if (ly === 10 || ly === 11) { put(x, py, ly === 10 ? WOOD.mid : WOOD.rail); continue; } // the cross rail
    const bar = (x - 2) % 4; // iron bars at x 3–4, 7–8, 11–12; the floor shows between them
    if (bar === 1) put(x, py, IRON.lit);
    else if (bar === 2) put(x, py, IRON.dark);
  }
}
{
  const out = blank(GW, GH), put = putter(out);
  leaf(put, 0, true);
  leaf(put, LEAF, false);
  save('gate_leaves_01', out);
}
