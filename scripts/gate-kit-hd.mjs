// Gate kit HD (board-hd-04 v3, owner 2026-10-11: the RD gates were "atrocious", "try something yourself").
// Hand-authored at 1× from the board's own value range, quiet like the walls (art/BOARD-HD.md loudness layers):
// the wall and door piece ARE the frame (the gate's margins stay transparent, so the stone shows through); the
// gate itself is one dark oxidised-bronze panel exactly the size of the opening — a top rail, thick bars with a lit
// left edge over a deep passage shadow, one or two cross braces with a rivet on every bar, a sill, and a 1-px
// outline that bites into the jambs so the panel reads as set into the stone. Open = the rail, the bar tips, the
// sill and the outline only (the raised gate), the door piece visible between.
//   gate_top_*_01     64×24  panel rows 4–23 under the lintel's 4 rows, x 8–55 (the doorway)
//   gate_bottom_*_01  64×32  panel x 8–55, all 32 rows (8 px onto the room floor, 16 wall, 8 corridor — GATE_SPILL)
//   gate_left/right_*_01  32×64  panel x 0–31, rows 8–55 (the doorway); bars run along the doorway
// Usage: node scripts/gate-kit-hd.mjs → art/gen/gate_*_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = {
  outline: '#1a120c', // bites into the jambs
  gap: '#211810', // the passage behind the bars (darker than the floor's mortar #2d2016)
  dark: '#322618', // bar shadow side, rail/sill underside
  body: '#574428', // bronze body
  lit: '#806a3a', // lit left edge / rail top (hue 40°, the wall stone's brightness, a touch yellower)
  rivet: '#9a8148', // one pixel per bar on each brace
};
const BAR = 4, PITCH = 8, RAIL = 2, TIP = 3;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H }); // transparent
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect };
};

/** One gate panel at (px, py) of size pw×ph on the canvas; braces = rows (relative) of the cross braces. */
function panel({ put, rect }, px, py, pw, ph, braces, open) {
  rect(px, py, pw, ph, C.gap);
  const bars = []; for (let x = 2; x + BAR <= pw - 2; x += PITCH) bars.push(x);
  const barH = open ? TIP : ph - RAIL * 2;
  for (const bx of bars) { // lit edge, body, body, shadow; dark foot
    rect(px + bx, py + RAIL, 1, barH, C.lit); rect(px + bx + 1, py + RAIL, 2, barH, C.body); rect(px + bx + 3, py + RAIL, 1, barH, C.dark);
    rect(px + bx, py + RAIL + barH - 1, BAR, 1, C.dark);
  }
  if (!open) for (const by of braces) { rect(px, py + by, pw, 1, C.lit); rect(px, py + by + 1, pw, 1, C.dark); for (const bx of bars) put(px + bx + 1, py + by, C.rivet); }
  rect(px, py, pw, 1, C.lit); rect(px, py + 1, pw, 1, C.dark); // top rail
  rect(px, py + ph - 2, pw, 1, C.body); rect(px, py + ph - 1, pw, 1, C.dark); // sill
  if (open) { for (let y = py + RAIL + TIP; y < py + ph - RAIL; y++) for (let x = px; x < px + pw; x++) clear(x, y); } // the raised gate: the door piece shows through
  // outline biting into the jambs (left / right only — the rail and sill meet the wall rows themselves)
  rect(px - 1, py, 1, ph, C.outline); rect(px + pw, py, 1, ph, C.outline);
  function clear(x, y) { const o = (y * cur.width + x) * 4; cur.data[o + 3] = 0; }
}
let cur;
const save = (name, { png }) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

for (const open of [false, true]) {
  const s = open ? 'open' : 'closed';
  let c = canvas(64, 24); cur = c.png; panel(c, 8, 4, 48, 20, [10], open); save(`gate_top_${s}_01`, c);
  c = canvas(64, 32); cur = c.png; panel(c, 8, 0, 48, 32, [15], open); save(`gate_bottom_${s}_01`, c);
  c = canvas(32, 64); cur = c.png; panel(c, 0, 8, 32, 48, [14, 32], open); save(`gate_left_${s}_01`, c);
  c = canvas(32, 64); cur = c.png; panel(c, 0, 8, 32, 48, [14, 32], open); save(`gate_right_${s}_01`, c);
}
