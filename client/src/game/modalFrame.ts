/**
 * The item-use modal frame (ticket item-modal-01, art/ITEM-MODAL.md), generated at any size instead of a 9-slice: the
 * stone runs, the page wear and the accents are irregular, and a stretched or repeated slice would show it. Pure — the
 * modal paints `modalArt(W, H)` into a canvas at art size and CSS scales it ×2 (1 art px = 2 screen px, the board's
 * density); `scripts/modal-kit.mjs` imports this file for the review captures and the reference sprites.
 * Owner-approved pieces (2026-10-01): stone border + iron corner plates, gem crest, worn page, brass studs + diamond.
 */

/** Palette keys → UI neutral rows (ITEM-MODAL.md §3b). */
const BASE_COLORS: Readonly<Record<string, string>> = {
  o: '#2c1f10', // outline
  j: '#6f5a40', s: '#977c5a', m: '#b89b75', l: '#cdb48c', // stone: joint / shade, mid-dark, block, lit edge
  p: '#e3c590', P: '#e8d9b0', q: '#c29d68', // parchment page, its lit rim, its shaded rim
  D: '#d6b882', c: '#b8955f', L: '#ecd3a2', // parchment wear: stain / aged edge, crack, light fleck
  a: '#3a3430', i: '#4b4642', I: '#6a625a', g: '#8a8178', // iron: shadow, plate, lit edge, glint
  d: '#7a5c28', G: '#b8923c', H: '#d0a048', // brass: shadow, body, light
  r: '#5a1a16', R: '#a02622', E: '#c8402e', e: '#e88a6a', // gem: shadow, body, lit facet, glint
  b: '#5c1a18', B: '#7e2120', t: '#a2392e', // button red: shadow, fill, top light
  n: '#3f2c20', N: '#604330', w: '#7d5a40', // button brown: shadow, fill, top light
  // buttons copied from the owner's reference (art/ref/item-modal-target.png, sampled 2026-10-01)
  K: '#0b0806', // button outline (the reference's near-black)
  Y: '#f9c450', A: '#e3a034', Q: '#de9d37', O: '#d88a30', Z: '#ffe7a0', // Use item ring: top, left, right, bottom, corner glint
  T: '#a6302f', k: '#56151a', u: '#611a1b', v: '#5b1516', x: '#741e1e', z: '#721b1c', // Use item: top band, left / right / bottom band, lower fill, last row
  C: '#f6c67c', f: '#b3824d', h: '#ab7b46', F: '#b0824e', // Cancel ring: top, left, right, bottom
  S: '#7b5a42', M: '#453024', V: '#4c3325', W: '#412c20', X: '#5c412f', U: '#563b2b', // Cancel: top band, left / right / bottom band, lower fill, last row
  // hover (owner, 2026-10-01: option 1): the face one shade lighter — key + "1" is the lit twin of that key
  T1: '#b9423a', k1: '#6a1d20', u1: '#752322', v1: '#6d1d1d', B1: '#8f2a26', x1: '#862625', z1: '#842424',
  S1: '#8a6849', M1: '#523a2c', V1: '#5a3d2d', W1: '#4e3628', N1: '#6e4e38', X1: '#6a4b36', U1: '#634532',
};

/** The red face of the Use button (and its hover twins): what the tier looks recolour. The gold ring stays. */
const FACE_KEYS = ['T', 'k', 'u', 'v', 'B', 'x', 'z'];
export type TierLook = 'hard' | 'extreme' | 'prestige';
/**
 * ca-07 (owner 2026-10-16: "going from grayish red to clear red from hard to prestige"): the Hall's difficulty buttons
 * share the Use button's face, shifted in HSL — saturation × `sat`, lightness × `light` — so Hard reads greyish, Prestige
 * a clear red, Extreme in between.
 */
export const TIER_SHIFT: Readonly<Record<TierLook, { sat: number; light: number }>> = {
  hard: { sat: 0.3, light: 1.05 },
  extreme: { sat: 0.7, light: 1.05 },
  prestige: { sat: 1.25, light: 1.25 },
};
function shift(hex: string, { sat, light }: { sat: number; light: number }): string {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255) as [number, number, number];
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const S = Math.min(1, s * sat), L = Math.min(1, l * light), C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs((h % 2) - 1)), m = L - C / 2;
  const [R, G, B] = h < 1 ? [C, X, 0] : h < 2 ? [X, C, 0] : h < 3 ? [0, C, X] : h < 4 ? [0, X, C] : h < 5 ? [X, 0, C] : [C, 0, X];
  return `#${[R, G, B].map((c) => Math.round((c + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}
/** The full palette: the base keys plus `<key>.<tier>` (and its hover twin `<key>.<tier>1`) for each tier look. */
export const MODAL_COLORS: Readonly<Record<string, string>> = {
  ...BASE_COLORS,
  ...Object.fromEntries((Object.keys(TIER_SHIFT) as TierLook[]).flatMap((tier) => FACE_KEYS.flatMap((k) => [
    [`${k}.${tier}`, shift(BASE_COLORS[k]!, TIER_SHIFT[tier])],
    [`${k}.${tier}1`, shift(BASE_COLORS[`${k}1`]!, TIER_SHIFT[tier])],
  ]))),
};

/** A grid of palette keys, null = transparent. */
export type ArtGrid = (string | null)[][];

/** mulberry32, so every layout is the same on every run */
function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Border width in art px: outline 1 + stone 8 + inner shade 1. */
export const MODAL_EDGE = 10;
const CORNER = 18;
/** Art px the gem crest stands above the frame's top edge (the canvas is that much taller than the frame). */
export const CREST_RISE = 4;

const grid = (W: number, H: number, fill: string | null = null): ArtGrid => Array.from({ length: H }, () => Array<string | null>(W).fill(fill));

/**
 * One straight run of stone along an edge, `len` long, drawn into `put(u, v, key)` where u runs along the edge and
 * v goes inward (0 = the outer outline, MODAL_EDGE - 1 = the shade line against the parchment). Blocks are 8–15 px,
 * lit on their top/left, shaded on their bottom/right — the light comes from the top-left everywhere, so the caller
 * says which of u / v points "down-right" (`flipU`, `flipV`).
 */
function stoneRun(len: number, put: (u: number, v: number, key: string | null) => void, seed: number, { flipU = false, flipV = false } = {}) {
  const r = rng(seed);
  let u = 0;
  while (u < len) {
    const n = Math.min(len - u, 8 + Math.floor(r() * 8));
    const worn = r() < 0.3; // a darker, weathered block: mid-dark body, block tone for its lit edge
    const [lit, body, shade] = worn ? ['m', 's', 'j'] : ['l', 'm', 's'];
    const chip = r() < 0.4; // a chipped outer corner
    const pits = Array.from({ length: 1 + Math.floor(r() * 3) }, () => [1 + Math.floor(r() * Math.max(1, n - 3)), 2 + Math.floor(r() * (MODAL_EDGE - 5))]);
    for (let k = 0; k < n; k++) {
      for (let v = 0; v < MODAL_EDGE; v++) {
        let key: string | null;
        if (v === 0) key = 'o';
        else if (v === MODAL_EDGE - 1) key = 'j';
        else if (k === n - 1) key = 'j'; // joint between blocks
        else {
          const atStart = k === 0, atEnd = k === n - 2, atOut = v === 1, atIn = v === MODAL_EDGE - 2;
          const litU = flipU ? atEnd : atStart, darkU = flipU ? atStart : atEnd;
          const litV = flipV ? atIn : atOut, darkV = flipV ? atOut : atIn;
          key = darkU || darkV ? shade! : litU || litV ? lit! : body!;
          if (pits.some(([pk, pv]) => pk === k && pv === v)) key = shade!; // pitting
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
  if ((x === 0 || x === e) && (y === 0 || y === e)) return '.';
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
// wings on rows 5–9: on the stone, just under its outline row (crest row CREST_RISE)
export const CREST = GEM.map((row, y) => (WL[y - 5] ?? W0) + row + (WR[y - 5] ?? W0));

// brass accents: a diamond lit top-left; the side studs sit on a short iron rod along the edge
export const DIAMOND = [
  '....o....',
  '...oHo...',
  '..oHGdo..',
  '.oHGGGdo.',
  'oHGGGGGdo',
  '.oGGGGdo.',
  '..oGddo..',
  '...odo...',
  '....o....',
];
export const STUD = ['....o....', '...oIo...', '...oIo...', '...oio...', ...DIAMOND, '...oio...', '...oio...', '...oao...', '....o....'];

/** Pastes rows of keys ('.' = keep what is there) into a grid; off-grid pixels are dropped. */
export function paste(g: ArtGrid, rows: readonly string[], x0: number, y0: number) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.' && g[y0 + y] && x0 + x >= 0 && x0 + x < g[0]!.length) g[y0 + y]![x0 + x] = ch;
  }));
}

// the page texture is one big image, never tiled (a repeat reads as wallpaper): larger than the widest modal page; the
// modal shows its top-left part (taller modals wrap, below the fold of any real item text)
export const PAGE_W = 224, PAGE_H = 320;
/** Sparse flecks, soft ragged stains (no dark core) and a few wandering hairline cracks. Quiet on purpose — text sits on it. */
function pageTexture(seed = 7): ArtGrid {
  const r = rng(seed);
  const g = grid(PAGE_W, PAGE_H, 'p');
  const at = (x: number, y: number, k: string) => { if (x >= 0 && y >= 0 && x < PAGE_W && y < PAGE_H) g[y]![x] = k; };
  for (let n = 0; n < 14; n++) { // stains: ragged, a little wider than tall, radius 3–7
    const cx = Math.floor(r() * PAGE_W), cy = Math.floor(r() * PAGE_H), rad = 3 + r() * 4;
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const d = Math.hypot(dx, dy * 1.4) + r() * 1.6;
      if (d < rad && r() < 0.85) at(cx + dx, cy + dy, 'D');
    }
  }
  for (let n = 0; n < 7; n++) { // hairline cracks, now and then a one-pixel branch
    let x = Math.floor(r() * PAGE_W), y = Math.floor(r() * PAGE_H);
    const dx = r() < 0.5 ? 1 : -1;
    for (let k = 0; k < 6 + Math.floor(r() * 9); k++) {
      at(x, y, 'c');
      if (r() < 0.12) at(x - dx, y + 1, 'c');
      if (r() < 0.65) x += dx; else y += 1;
      if (r() < 0.5) y += 1;
    }
  }
  for (let n = 0; n < PAGE_W * PAGE_H * 0.02; n++) at(Math.floor(r() * PAGE_W), Math.floor(r() * PAGE_H), r() < 0.7 ? 'D' : 'L'); // flecks
  return g;
}
let page: ArtGrid | null = null;
export const pageArt = (): ArtGrid => (page ??= pageTexture());

/** How deep (1–4 px) the aged band reaches at position u along an edge; steps every 3–6 px, repeats every 64 px. */
function bandDepth(u: number, seed: number): number {
  const r = rng(seed);
  let at = 0, d = 1;
  const v = ((u % 64) + 64) % 64;
  while (at <= v) { d = 1 + Math.floor(r() * 4); at += 3 + Math.floor(r() * 4); }
  return d;
}

/** The frame alone at art size: border, plates on the corners, the page inside (flat, or `worn`). */
export function frameArt(W: number, H: number, { worn = false } = {}): ArtGrid {
  const g = grid(W, H, 'p');
  if (worn) {
    const t = pageArt();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g[y]![x] = t[y % PAGE_H]![x % PAGE_W]!;
    // aged band along the inside of the border (first page pixel = MODAL_EDGE + 1 from the outside)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dt = y - MODAL_EDGE - 1, db = H - MODAL_EDGE - 2 - y, dl = x - MODAL_EDGE - 1, dr = W - MODAL_EDGE - 2 - x;
      if (Math.min(dt, db, dl, dr) < 0) continue;
      if (dt < bandDepth(x, 3) || db < bandDepth(x, 5) || dl < bandDepth(y, 9) || dr < bandDepth(y, 13)) g[y]![x] = g[y]![x] === 'c' ? 'c' : 'D';
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // page rim: lit along the top / left, shaded along the bottom / right
    if (y === MODAL_EDGE || x === MODAL_EDGE) g[y]![x] = 'P';
    if (y === H - MODAL_EDGE - 1 || x === W - MODAL_EDGE - 1) g[y]![x] = 'q';
  }
  stoneRun(W, (u, v, k) => { g[v]![u] = k; }, 11);
  stoneRun(W, (u, v, k) => { g[H - 1 - v]![u] = k; }, 23, { flipV: true });
  // sides between the top and bottom runs (the corners are under the plates anyway)
  stoneRun(H - 2 * MODAL_EDGE, (u, v, k) => { g[MODAL_EDGE + u]![v] = k; }, 37);
  stoneRun(H - 2 * MODAL_EDGE, (u, v, k) => { g[MODAL_EDGE + u]![W - 1 - v] = k; }, 41, { flipV: true });
  // corners: the plate sits on the outer outline, covering the stone and 8 px of the page
  for (const [cx, cy] of [[0, 0], [W - CORNER, 0], [0, H - CORNER], [W - CORNER, H - CORNER]] as const)
    PLATE.forEach((row, y) => [...row].forEach((ch, x) => {
      const cur = g[cy + y]![cx + x]!;
      g[cy + y]![cx + x] = ch === '.' ? (cur === 'o' ? null : cur) : ch;
    }));
  return g;
}

/** Smallest frame the plates, studs and crest fit on. */
export const MODAL_MIN = { w: 2 * CORNER + CREST[0]!.length + 8, h: 2 * CORNER + 2 * STUD.length + 8 };

/**
 * The whole modal frame for a W × H art-px panel: `CREST_RISE` transparent rows on top for the gem, then the worn
 * frame with the crest centred on the top edge, two studs per side (30 % / 72 % of the height) and the diamond centred
 * on the bottom edge. Returns W × (H + CREST_RISE).
 */
export function modalArt(W: number, H: number): ArtGrid {
  W = Math.max(W, MODAL_MIN.w);
  H = Math.max(H, MODAL_MIN.h);
  const g: ArtGrid = [...grid(W, CREST_RISE), ...frameArt(W, H, { worn: true })];
  const total = g.length;
  paste(g, CREST, Math.floor((W - CREST[0]!.length) / 2), 0);
  for (const t of [0.3, 0.72]) {
    const y = Math.round(CREST_RISE + (total - CREST_RISE) * t) - 8;
    paste(g, STUD, 1, y);
    paste(g, STUD, W - 10, y);
  }
  paste(g, DIAMOND, Math.floor((W - DIAMOND[0]!.length) / 2), total - 10);
  return g;
}

/** Smallest plaque: the chamfers, the trim and the corner rivets fit. */
export const PLAQUE_MIN = { w: 26, h: 16 };

/**
 * The name plaque (item-modal-02) for a W × H art-px box: chamfered corners (2 px), a joint-brown outline, a 2-px brass
 * trim lit on its top / left, a dark brass inner line, and a light parchment field with a 1-px shade along its bottom; a small
 * brass rivet sits in each inner corner. Distances are measured to the chamfered outline, so the rings follow the cut.
 */
export function plaqueArt(W: number, H: number): ArtGrid {
  W = Math.max(W, PLAQUE_MIN.w);
  H = Math.max(H, PLAQUE_MIN.h);
  const CUT = 2;
  const g = grid(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = x, t = y, r = W - 1 - x, b = H - 1 - y;
    const d = Math.min(l, t, r, b, l + t - CUT, r + t - CUT, l + b - CUT, r + b - CUT);
    if (d < 0) continue;
    const litSide = Math.min(l, t, l + t - CUT) <= Math.min(r, b, r + b - CUT) && !(r + t - CUT === d && r < l) && !(l + b - CUT === d && b < t);
    if (d === 0) g[y]![x] = 'o';
    else if (d === 1) g[y]![x] = litSide ? 'H' : 'G';
    else if (d === 2) g[y]![x] = litSide ? 'G' : 'd';
    else if (d === 3) g[y]![x] = 'd';
    else g[y]![x] = b === 4 ? 'D' : 'P';
  }
  // rivets: 2 × 2 brass, lit top-left, one in each inner corner of the field
  for (const [x, y] of [[5, 5], [W - 7, 5], [5, H - 7], [W - 7, H - 7]] as const)
    paste(g, ['HG', 'Gd'], x, y);
  return g;
}

/** The sprite stage: 80 × 70 art px (160 × 140 screen) round a 24-px icon shown ×5 (ITEM-MODAL.md §4). */
export const STAGE = { w: 80, h: 70 };

/**
 * The sprite stage (item-modal-02): a soft halo behind the item — a light core, then a dither that thins out into the
 * page (pixel steps, no smooth gradient) — and four L-shaped corner ticks. Transparent outside, so the page shows.
 */
export function stageArt(W: number, H: number): ArtGrid {
  const g = grid(W, H);
  const cx = (W - 1) / 2, cy = (H - 1) / 2, R = Math.min(W, H) * 0.47;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, (y - cy) * 1.08) / R;
    if (d < 0.42) g[y]![x] = 'P';
    else if (d < 0.6) g[y]![x] = (x + y) % 2 === 0 ? 'P' : 'L';
    else if (d < 0.78) g[y]![x] = 'L';
    else if (d < 0.9) g[y]![x] = (x + y) % 2 === 0 ? 'L' : null;
    else if (d < 1) g[y]![x] = x % 2 === 0 && y % 2 === 0 ? 'L' : null;
  }
  // corner ticks: 7-px arms, one art px thick, crack brown with a dark brass corner pixel
  const ARM = 7;
  for (const [x0, y0, sx, sy] of [[0, 0, 1, 1], [W - 1, 0, -1, 1], [0, H - 1, 1, -1], [W - 1, H - 1, -1, -1]] as const) {
    for (let k = 0; k < ARM; k++) { g[y0]![x0 + sx * k] = 'c'; g[y0 + sy * k]![x0] = 'c'; }
    g[y0]![x0] = 'd';
  }
  return g;
}

/** Smallest description panel. */
export const PANEL_MIN = { w: 12, h: 8 };

/**
 * The description panel (item-modal-02): pressed into the page — a crack-brown outline with 1-px cut corners, a shaded
 * inner edge along the top / left and a lit one along the bottom / right, an aged-parchment field for the text.
 */
export function panelArt(W: number, H: number): ArtGrid {
  W = Math.max(W, PANEL_MIN.w);
  H = Math.max(H, PANEL_MIN.h);
  const g = grid(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = x, t = y, r = W - 1 - x, b = H - 1 - y;
    const d = Math.min(l, t, r, b, l + t - 1, r + t - 1, l + b - 1, r + b - 1);
    if (d < 0) continue;
    if (d === 0) g[y]![x] = 'c';
    else if (d === 1) g[y]![x] = t === 1 || l === 1 ? 'q' : 'L';
    else g[y]![x] = 'D';
  }
  return g;
}

/** Divider: 7 art px tall (14 screen), any width. */
export const DIVIDER_MIN = { w: 40, h: 7 };
const SMALL_DIAMOND = ['...o...', '..oHo..', '.oHGdo.', 'oHGGGdo', '.oGddo.', '..odo..', '...o...'];

/**
 * The divider (item-modal-02): an engraved line (crack brown, lit row under it) that fades out in dots at both ends,
 * broken in the middle by a small brass diamond.
 */
export function dividerArt(W: number, H: number): ArtGrid {
  W = Math.max(W, DIVIDER_MIN.w);
  H = Math.max(H, DIVIDER_MIN.h);
  const g = grid(W, H);
  const mid = Math.floor(W / 2), row = Math.floor(H / 2), FADE = 6;
  for (let x = 0; x < W; x++) {
    if (Math.abs(x - mid) <= 5) continue; // gap round the diamond
    const end = Math.min(x, W - 1 - x);
    if (end < FADE && (end % 2 === 1 || end < 2)) continue; // dotted fade: 2 px clear, then every other pixel
    g[row]![x] = 'c';
    if (end >= FADE) g[row + 1]![x] = 'L';
  }
  paste(g, SMALL_DIAMOND, mid - 3, row - 3);
  return g;
}

export type ButtonLook = 'use' | 'cancel' | 'disabled' | TierLook;
/** Buttons are 15 × n reference pixels, each 2 × 2 art px (60 screen px tall — the reference's size at our modal width). */
export const BUTTON_MIN = { w: 40, h: 30 };

/** Per look: ring top / left / right / bottom / top-left glint, band top / left / right / bottom, fill, lower fill, last fill row, spots. */
const BUTTON_KEYS: Record<ButtonLook, string[]> = {
  use: ['Y', 'A', 'Q', 'O', 'Z', 'T', 'k', 'u', 'v', 'B', 'x', 'z', 'x'],
  cancel: ['C', 'f', 'h', 'F', 'C', 'S', 'M', 'V', 'W', 'N', 'X', 'U', 'X'],
  disabled: ['c', 'c', 'c', 'c', 'c', 's', 'j', 'j', 'j', 'j', 'j', 'j', 's'],
  ...tierKeys('hard'),
  ...tierKeys('extreme'),
  ...tierKeys('prestige'),
};
/** A tier look: the Use button's gold ring with its face keys swapped for the tier's shifted twins (`TIER_SHIFT`). */
function tierKeys(tier: TierLook): Record<TierLook, string[]> {
  const [ring0, ring1, ring2, ring3, glint, ...face] = ['Y', 'A', 'Q', 'O', 'Z', 'T', 'k', 'u', 'v', 'B', 'x', 'z', 'x'];
  return { [tier]: [ring0!, ring1!, ring2!, ring3!, glint!, ...face.map((k) => `${k}.${tier}`)] } as Record<TierLook, string[]>;
}

/**
 * A modal button (item-modal-02), copied from the owner's reference (owner, 2026-10-01: "copy the buttons exactly"):
 * drawn on the reference's own grid — every button pixel is 2 × 2 art px (4 screen px) — from the outside in: a
 * near-black outline with twice-stepped corners, a gold ring (bright top, orange bottom; pale tan on Cancel) with a stud in
 * each inner corner (the top-left one a glint), an inner band (light along the top, dark along the sides and bottom),
 * and the fill, darker towards the bottom with a few faint spots. `pressed` darkens the top band and lifts the bottom
 * one so the face sinks; `hover` lights the face (bands + fill) one shade, the ring stays — pressed wins over hover, so a
 * click visibly darkens. Disabled keeps the shape in flat stone with a hatch, so it reads as off without colour.
 */
export function buttonArt(look: ButtonLook, pressed = false, hover = false) {
  return (W: number, H: number): ArtGrid => {
    W = Math.max(W, BUTTON_MIN.w);
    H = Math.max(H, BUTTON_MIN.h);
    const lit = hover && !pressed && look !== 'disabled';
    const [rTop, rLeft, rRight, rBottom, glint, ...face] = BUTTON_KEYS[look];
    const [bTop, bLeft, bRight, bBottom, fill, lower, last, spot] = lit ? face.map((k) => `${k}1`) : face;
    const uw = Math.floor(W / 2), uh = Math.floor(H / 2);
    const u = grid(uw, uh);
    const r = rng(uw * 31 + (look === 'cancel' ? 2 : look === 'disabled' ? 3 : 1)); // a tier look keeps the Use button's spots
    const spots = new Set(Array.from({ length: Math.floor(uw / 9) }, () => `${3 + Math.floor(r() * (uw - 6))},${3 + Math.floor(r() * (uh - 6))}`));
    for (let y = 0; y < uh; y++) for (let x = 0; x < uw; x++) {
      const l = x, t = y, rr = uw - 1 - x, b = uh - 1 - y;
      const d = Math.min(l, t, rr, b, l + t - 2, rr + t - 2, l + b - 2, rr + b - 2); // corners stepped twice, like the reference
      if (d < 0) continue;
      let k: string;
      if (d === 0) k = 'K';
      else if (d === 1) k = t === 1 ? rTop! : b === 1 ? rBottom! : l === 1 ? rLeft! : rRight!;
      else if (d === 2) k = t === 2 ? (pressed ? bBottom! : bTop!) : b === 2 ? (pressed ? fill! : bBottom!) : l === 2 ? bLeft! : bRight!;
      else if (look === 'disabled') k = (x + y) % 3 === 0 ? spot! : fill!;
      else if (!pressed && b === 3) k = last!;
      else k = spots.has(`${x},${y}`) ? spot! : y >= uh * 0.6 ? lower! : fill!;
      u[y]![x] = k;
    }
    // gold studs in the inner corners of the ring; the top-left one catches the light
    for (const [x, y, k] of [[2, 2, glint], [uw - 3, 2, rTop], [2, uh - 3, rBottom], [uw - 3, uh - 3, rTop]] as const) u[y]![x] = k!;
    // up to art px: each button pixel 2 × 2; an odd width or height repeats the middle column / row
    const g: ArtGrid = [];
    for (let y = 0; y < H; y++) {
      const uy = H % 2 && y >= H / 2 ? Math.floor((y - 1) / 2) : Math.floor(y / 2);
      const row = u[Math.min(uy, uh - 1)]!;
      g.push(Array.from({ length: W }, (_, x) => row[Math.min(W % 2 && x >= W / 2 ? Math.floor((x - 1) / 2) : Math.floor(x / 2), uw - 1)]!));
    }
    return g;
  };
}
