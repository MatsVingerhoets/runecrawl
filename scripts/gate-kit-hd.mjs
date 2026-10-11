// Gate kit HD v4 (board-hd-04; owner 2026-10-11 "this looks like a good direction" after the research round).
// What the references with our projection do (Raou TDRPG, Zelda-like sets, Isaac): a gate is cut INTO the wall — the
// wall's own jamb stones are the frame, a dark reveal marks the recess, the bars sit behind it in the passage shadow,
// nothing ever reaches past the wall footprint, and the opening is weathered like the stone around it.
// So every gate is drawn ONLY over its door piece (art/gen/door_*_01.png, passages v2: 2-px jamb lines, 2-px sill on the
// room edge), inside the wall footprint, from six tones of the board's value range:
//   reveal rows/columns (outline tone) under the jamb blocks · 3-px bars (lit edge, body, shadow) over the passage shadow ·
//   two braces with one rivet per bar · wear: one bar end broken off, a rust streak, a chipped reveal.
// Open = the reveal + 3-px bar tips under it (the gate winched up into the wall), the door floor visible.
//   gate_top_*_01    64×24 at (DOOR_X-8, 0): door region x 8–55; bars hang from the top reveal to the sill (rows 22–23)
//   gate_bottom_*_01 64×16 at (DOOR_X-8, CELL-16): door region x 8–55; sill rows 0–1 stay, bars rows 2–15
//   gate_left/right_*_01 16×64 at (0|144, DOOR_Y-8): door region rows 8–55; bars between the jamb lines, x 0–13 (sill x 14–15 stays)
// Usage: node scripts/gate-kit-hd.mjs → art/gen/gate_*_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = { reveal: '#1a120c', gap: '#221911', dark: '#322618', body: '#574428', lit: '#806a3a', rivet: '#9a8148', rust: '#3e2a16' };
const BAR = 3, TIP = 3;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect };
};
const save = (name, { png }) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

/**
 * Bars hanging DOWN the screen (top / bottom gates): opening x0..x0+w, rows y0..y0+h. reveal = rows of recess shadow at
 * the top (under the lintel / jamb blocks). bars pitch 6 (3 bar + 3 gap), 2-px reveal columns at both sides.
 */
function barsDown(c, x0, y0, w, h, open, braces, wear) {
  const { put, rect } = c;
  rect(x0, y0, w, open ? 2 + TIP : h, C.gap);
  rect(x0, y0, w, 2, C.reveal); // recess under the lintel
  rect(x0, y0, 2, open ? 2 + TIP : h, C.reveal); rect(x0 + w - 2, y0, 2, open ? 2 + TIP : h, C.reveal); // side reveals
  const xs = []; for (let x = x0 + 2; x + BAR <= x0 + w - 2; x += BAR * 2) xs.push(x);
  const barH = open ? TIP : h - 2;
  xs.forEach((bx, i) => {
    let bh = barH; if (!open && wear && i === wear.broken) bh -= wear.by;
    rect(bx, y0 + 2, 1, bh, C.lit); rect(bx + 1, y0 + 2, 1, bh, C.body); rect(bx + 2, y0 + 2, 1, bh, C.dark);
    rect(bx, y0 + 2 + bh - 1, BAR, 1, C.dark); // foot / tip
    if (!open && wear && i === wear.rusty) rect(bx + 1, y0 + 2 + wear.rustAt, 1, wear.rustLen, C.rust);
  });
  if (!open) for (const by of braces) { rect(x0 + 2, y0 + by, w - 4, 1, C.lit); rect(x0 + 2, y0 + by + 1, w - 4, 1, C.dark); for (const bx of xs) put(bx + 1, y0 + by, C.rivet); }
  if (wear) put(x0 + wear.chipX, y0 + 1, C.gap); // a chip in the reveal
}
/** Bars running ALONG the doorway (side gates): opening x0..x0+w, rows y0..y0+h; reveal rows top + bottom, bars vertical. */
function barsAlong(c, x0, y0, w, h, open, braces, wear) {
  const { put, rect } = c;
  rect(x0, y0, w, h, open ? null : C.gap) ; // (null = skip, open gates keep the door floor)
  rect(x0, y0, w, 1, C.reveal); rect(x0, y0 + h - 1, w, 1, C.reveal); // recess under the jamb blocks
  rect(x0, y0, 1, h, C.reveal); // corridor-side reveal
  const xs = [x0 + 1, x0 + 6, x0 + 11]; // three 3-px bars, 2-px gaps, ending on the sill
  const barH = open ? TIP : h - 2;
  xs.forEach((bx, i) => {
    let bh = barH; if (!open && wear && i === wear.broken) bh -= wear.by;
    if (open) rect(bx, y0 + 1, BAR, TIP, C.gap);
    rect(bx, y0 + 1, 1, bh, C.lit); rect(bx + 1, y0 + 1, 1, bh, C.body); rect(bx + 2, y0 + 1, 1, bh, C.dark);
    rect(bx, y0 + 1 + bh - 1, BAR, 1, C.dark);
    if (!open && wear && i === wear.rusty) rect(bx + 1, y0 + 1 + wear.rustAt, 1, wear.rustLen, C.rust);
  });
  if (!open) for (const by of braces) { rect(x0 + 1, y0 + by, w - 1, 1, C.lit); rect(x0 + 1, y0 + by + 1, w - 1, 1, C.dark); for (const bx of xs) put(bx + 1, y0 + by, C.rivet); }
  if (wear) put(x0 + wear.chipX, y0, C.gap);
}
// rect with null colour = no-op (open side gate keeps the floor)
const guard = (c) => ({ ...c, rect: (x, y, w, h, col) => { if (col) c.rect(x, y, w, h, col); } });

for (const open of [false, true]) {
  const s = open ? 'open' : 'closed';
  let c = guard(canvas(64, 24)); barsDown(c, 10, 0, 44, 22, open, [11], { broken: 4, by: 4, rusty: 1, rustAt: 6, rustLen: 5, chipX: 23 }); save(`gate_top_${s}_01`, c);
  c = guard(canvas(64, 16)); barsDown(c, 10, 2, 44, 14, open, [8], { broken: 2, by: 3, rusty: 5, rustAt: 3, rustLen: 4, chipX: 31 }); save(`gate_bottom_${s}_01`, c);
  c = guard(canvas(16, 64)); barsAlong(c, 0, 10, 14, 43, open, [13, 29], { broken: 1, by: 6, rusty: 2, rustAt: 18, rustLen: 6, chipX: 8 }); save(`gate_left_${s}_01`, c);
  c = guard(canvas(16, 64)); barsAlong(c, 0, 10, 14, 43, open, [13, 29], { broken: 2, by: 5, rusty: 0, rustAt: 22, rustLen: 5, chipX: 4 }); save(`gate_right_${s}_01`, c);
}
