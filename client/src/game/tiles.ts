import { Assets, Rectangle, Texture, type TextureSource } from 'pixi.js';

/** Kenney "Tiny Dungeon" (CC0): 12×11 tiles of 16px with 1px gaps. Indices are row*12+col. */
export const TILE = 16;
const COLS = 12;
const GAP = 1;
export const SHEET_URL = '/tiles/tiny-dungeon.png';

/** Named tile indices (see /tiles/index.html for the contact sheet). */
export const T = {
  floor: [0, 1, 25, 27, 0, 1, 13],
  floorRubble: 24,
  floorTan: [48, 49, 50, 51, 52, 53],
  wallTop: 36,
  wallTop2: 37,
  wallBlock: 40,
  doorClosed: 45,
  doorOpen: 46,
  doorwayDark: 33,
  chestClosed: 89,
  chestOpen: 91,
  chestMimic: 92,
  skull: 19,
  torch: 20,
  banner: 29,
  stairs: 41,
  pillar: 18,
  heroes: [84, 85, 86, 87, 88, 96, 97, 98, 99, 100],
} as const;

let source: TextureSource | null = null;
const cache = new Map<number, Texture>();

export async function loadSheet(): Promise<void> {
  if (source) return;
  const tex = await Assets.load<Texture>(SHEET_URL);
  tex.source.scaleMode = 'nearest';
  source = tex.source;
}

export function tile(index: number): Texture {
  if (!source) throw new Error('tile sheet not loaded');
  let t = cache.get(index);
  if (!t) {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    t = new Texture({ source, frame: new Rectangle(col * (TILE + GAP), row * (TILE + GAP), TILE, TILE) });
    cache.set(index, t);
  }
  return t;
}

/** Deterministic pick so a room always shows the same floor variant. */
export function pick<Tn extends readonly number[]>(variants: Tn, seed: string): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return variants[h % variants.length]!;
}
