// board-hd-08 item 1 (owner 2026-10-28: "option C first with the parting doors" + "the glowing wall"): the exit door,
// drawn from wall B's own gate (art/gen/boss_wall_top_03.png) — no RD. The gate's three panels part: the outer two slide
// sideways behind the jambs, the middle one sinks into the sill, and a dark stair passage shows behind them.
// Also the back wall's emblems lit turquoise (the unlock beat), one overlay per panel pair.
// Usage: node scripts/boss-door-02.mjs → art/gen/boss_door_02_f00 … f16.png (46 × 42), boss_{eyes,ankhs,lotus}_02_lit.png (one per panel pair)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const wall = PNG.sync.read(fs.readFileSync('art/gen/boss_wall_top_03.png'));
const at = (x, y) => { const i = (y * wall.width + x) * 4; return [...wall.data.slice(i, i + 4)]; };
const save = (name, png) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

// the gate's panels in wall px: left x 145–159, middle 160–175, right 176–190, rows 23–64 (the sill is row 65, the jambs'
// inner frame x 142–144 / 191–193 stays the wall's and hides what slides past it)
const G = { x: 145, y: 23, w: 46, h: 42 };
const LEFT = [145, 159], MID = [160, 175], RIGHT = [176, 190];
export const FRAMES = 16;

// the passage behind: near-black stone, a few stair treads catching the room's light near the sill, fading upward
const DEEP = [26, 15, 9];
const TREADS = [[62, [54, 34, 20]], [58, [45, 28, 18]], [55, [38, 23, 14]], [52, [32, 19, 11]]];
const RISER = [33, 20, 12];
const passage = (x, y) => {
  const t = TREADS.find(([row]) => row === y);
  if (t) return [...t[1], 255];
  if (y > 52 && y < 64) return [...RISER, 255];
  if (y === 64) return [45, 28, 18, 255]; // the bottom step's lip on the sill
  return [...DEEP, 255];
};

for (let f = 0; f <= FRAMES; f++) {
  const slide = Math.round((f * (LEFT[1] - LEFT[0] + 1)) / FRAMES); // 0 … 15: the outer panels gone behind the jambs
  const sink = Math.round((f * G.h) / FRAMES); // 0 … 42: the middle panel gone into the sill
  const out = new PNG({ width: G.w, height: G.h });
  for (let y = G.y; y < G.y + G.h; y++)
    for (let x = G.x; x < G.x + G.w; x++) {
      let c = passage(x, y);
      if (x <= LEFT[1] - slide) c = at(x + slide, y); // left panel, shifted left
      else if (x >= RIGHT[0] + slide) c = at(x - slide, y); // right panel, shifted right
      else if (x >= MID[0] && x <= MID[1] && y - sink >= G.y) c = at(x, y - sink); // middle panel, sunk
      const o = ((y - G.y) * G.w + x - G.x) * 4;
      out.data.set(c, o);
      out.data[o + 3] = 255;
    }
  save(`boss_door_02_f${String(f).padStart(2, '0')}`, out);
}

// the emblems lit (owner 2026-10-28: "lighting all emblems on the back wall"): every turquoise pixel of each panel pair
// (glyph + the panel's painted inlay) brightened, with a 2-ring soft halo on the stone round them — one overlay per pair,
// so the renderer can light them in a cascade (lotus → ankh → eye, toward the gate)
const teal = (x, y) => { const [r, g, b] = at(x, y); return g - r > 15 && b - r > 10; };
const PAIRS = [
  { name: 'boss_eyes_02_lit', span: [95, 120], rect: { x: 93, y: 25, w: 150, h: 31 } },
  { name: 'boss_ankhs_02_lit', span: [47, 72], rect: { x: 45, y: 25, w: 246, h: 31 } },
  { name: 'boss_lotus_02_lit', span: [0, 24], rect: { x: 0, y: 25, w: 336, h: 31 } },
];
for (const { name, span: [a, b], rect: E } of PAIRS) {
  const inPanel = (x) => (x >= a && x <= b) || (x >= 335 - b && x <= 335 - a);
  const glyph = (x, y) => x >= 0 && x < wall.width && inPanel(x) && teal(x, y);
  const near = (x, y, d) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) if (glyph(x + i, y + j)) return true; return false; };
  const lit = new PNG({ width: E.w, height: E.h });
  for (let y = E.y; y < E.y + E.h; y++)
    for (let x = E.x; x < E.x + E.w; x++) {
      let c = [0, 0, 0, 0];
      if (glyph(x, y)) c = at(x, y)[1] > 110 ? [150, 232, 206, 255] : [96, 180, 156, 255];
      else if (near(x, y, 1)) c = [78, 168, 144, 128];
      else if (near(x, y, 2)) c = [78, 168, 144, 56];
      lit.data.set(c, ((y - E.y) * E.w + x - E.x) * 4);
    }
  save(name, lit);
}
