// Barrier kit (barrier-01, art/ROOM-KIT.md §Barriers; owner brief 2026-10-14): the MASTER magical seal that fills a locked
// corridor — not a beam or a line but a glowing, slightly translucent veil with body, seen from straight above like the
// rest of the board. Built like the portal (scripts/portal-kit.mjs): quantised tones, baked frames.
//   1 body     — the veil across the corridor's whole 44-px floor, a slab ~26 px deep; translucent (the floor shows
//                through), its two faces (towards each room) wobble like a membrane
//   2 shimmer  — wisps of light drifting through the veil (two domain-warped waves), so it has body and ripples
//   3 rims     — the faces glow brightest, with a faint halo onto the floor and onto the corridor walls' inner faces
//                (the veil is set INTO the passage, wall to wall)
//   4 runes    — faint ancient glyphs inside the veil that brighten and fade in turn
//   5 motes    — a few pale specks drifting along the veil
// 48 × 38 screen px (44 floor + 2 px halo onto each wall; 26 deep + wobble + 3 px light spill), centred on the corridor floor's centre.
// 24 frames at 12 fps = a 2-s seamless loop. Variants (barrier-02) swap SEAL (colour ramp), the glyph set and the motes.
// Usage: node scripts/barrier-kit.mjs → art/gen/barrier_seal_01_f00.png … _f23.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

export const SEAL = { // soft cyan / turquoise, old and mystical: deep sea-teal → turquoise → pale aqua (no pure white)
  tones: ['#123d48', '#175a66', '#1e7a82', '#2a9c9c', '#4cc2b8', '#94e4d6', '#d2f6ec'],
  alpha: [96, 120, 150, 180, 210, 235, 250], // the dark body stays see-through, the light rims and ripples carry the glow
};
export const W = 48, H = 38, FRAMES = 24, FPS = 12;
const CX = (W - 1) / 2, CY = (H - 1) / 2, HALF = 13, WALL_HALO = 2; // the veil: x 2–45 (the floor), half-depth 13 ± wobble
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const TAU = 2 * Math.PI;

// 5 × 5 glyphs: carved-looking, no single culture's script (like the portal's notches)
const GLYPHS = [
  ['..#..', '.#.#.', '..#..', '..#..', '.###.'], // looped staff
  ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], // crossed
  ['.###.', '#...#', '#.#.#', '#...#', '.###.'], // eye ring
  ['#.#.#', '#.#.#', '#####', '..#..', '..#..'], // trident
];
const RUNES = [ // glyph, top-left (screen px), brightening phase — around the sigil, never on it
  { g: 0, x: 7, y: 10, p: 0 },
  { g: 1, x: 35, y: 18, p: 1 / 3 },
  { g: 3, x: 34, y: 9, p: 2 / 3 },
  { g: 2, x: 8, y: 19, p: 0.5 },
];
const MOTES = Array.from({ length: 6 }, (_, i) => ({ x0: (i * 37 + 5) % 44, y: 9 + ((i * 7) % 16), dir: i % 2 ? 1 : -1, ph: i / 6 }));

/** The veil's half-depth at column x (its faces wobble like a membrane; two waves, whole cycles per loop → seamless). */
const halfDepth = (x, t, side) => HALF + 1.3 * Math.sin(TAU * (x / 23) + t + side * 1.7) + 0.7 * Math.sin(TAU * (x / 9) - 2 * t + side);

// the seal's sigil at the veil's centre: a ring with a slow pulse (variants put their gate's glyph inside, barrier-02)
const SIGIL_R = 5.6;

function frame(f) {
  const t = (TAU * f) / FRAMES;
  const png = new PNG({ width: W, height: H });
  const level = new Float32Array(W * H).fill(-1); // −1 = empty, else 0..1 brightness
  const pulse = 0.5 + 0.5 * Math.sin(t); // the sigil breathes once per loop
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const onWall = x < WALL_HALO || x >= W - WALL_HALO;
    const fx = Math.min(Math.max(x, WALL_HALO), W - 1 - WALL_HALO) - WALL_HALO; // floor column 0..43
    const dy = y - CY, side = dy < 0 ? -1 : 1;
    const edge = halfDepth(fx, t, side); // distance from the centre line to this face
    const d = edge - Math.abs(dy); // > 0 inside the veil; how far in from the face
    if (d < -3) continue; // beyond the light spill
    let v;
    if (d < 0) v = d > -1.5 ? 0.2 : 0.1; // light spilling onto the floor just outside a face
    else {
      // shimmer: flowing wisps of light — two domain-warped waves (each bends the other's phase), summed, so the light
      // drifts through the veil in soft organic streaks rather than stripes or a lattice
      const w1 = Math.sin(TAU * fx / 17 + 1.4 * Math.sin(TAU * dy / 11 + t) - t);
      const w2 = Math.sin(TAU * dy / 13 + 1.2 * Math.sin(TAU * fx / 19 - t) + t);
      const shimmer = Math.max(0, (w1 + w2) / 2) ** 1.5; // bright where both crest, gone in the troughs
      const swell = 0.5 + 0.5 * Math.sin(TAU * fx / 44 - t); // a slow broad swell travelling along the veil
      const rim = d < 1 ? 0.55 : d < 2 ? 0.3 : d < 3.5 ? 0.12 : 0; // the faces glow
      v = 0.3 + 0.12 * swell + 0.45 * shimmer + rim;
      // the sigil: a ring at the centre, brighter on the pulse; its inside slightly lit
      const r = Math.hypot(x - CX, dy);
      if (Math.abs(r - SIGIL_R) < 0.75) v = Math.max(v, 0.62 + 0.3 * pulse);
      else if (r < SIGIL_R - 0.75) v += 0.08 + 0.1 * pulse;
    }
    if (onWall) v = Math.min(v, 0.34) * 0.8; // the glow laps onto the wall's inner face, dimmer
    level[y * W + x] = Math.min(1, v);
  }
  // runes: brighten and fade in turn, never fully gone (faint carving in the light)
  for (const r of RUNES) {
    const glow = 0.5 + 0.5 * Math.cos(t - TAU * r.p); // 1 at its peak
    GLYPHS[r.g].forEach((row, j) => [...row].forEach((c, i) => {
      if (c !== '#') return;
      const o = (r.y + j) * W + r.x + i;
      if (level[o] >= 0) level[o] = Math.min(1, Math.max(level[o], 0.48 + 0.42 * glow ** 2));
    }));
  }
  // motes: pale specks drifting along the veil, twinkling
  for (const m of MOTES) {
    const x = Math.round(WALL_HALO + ((m.x0 + m.dir * 44 * (f / FRAMES) + 44) % 44));
    const tw = 0.5 + 0.5 * Math.sin(2 * t + TAU * m.ph);
    const o = m.y * W + x;
    if (level[o] >= 0 && tw > 0.35) level[o] = Math.max(level[o], 0.8 + 0.2 * tw);
  }
  // quantise to the tone ramp (pixel art, no blur)
  const n = SEAL.tones.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = level[y * W + x];
    if (v < 0) continue;
    const k = Math.min(n - 1, Math.round(v * (n - 1))); // nearest tone: clustered shading, no checker dither
    const [r, g, b] = rgb(SEAL.tones[k]);
    const o = (y * W + x) * 4;
    png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b;
    png.data[o + 3] = v <= 0.2 ? (v <= 0.1 ? 40 : 70) : SEAL.alpha[k]; // the spill is the faintest
  }
  return png;
}

if (process.argv[1]?.endsWith('barrier-kit.mjs')) {
  for (let f = 0; f < FRAMES; f++) fs.writeFileSync(`art/gen/barrier_seal_01_f${String(f).padStart(2, '0')}.png`, PNG.sync.write(frame(f)));
  console.log(`barrier_seal_01: ${FRAMES} frames ${W}×${H} → art/gen/`);
}
