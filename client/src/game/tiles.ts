import { Assets, Rectangle, Texture, type TextureSource } from 'pixi.js';

/**
 * 0x72 "16x16 DungeonTileset II" v1.7 (CC0). The sheet ships with a tile list
 * ("name x y w h" per line, animations as name_fN) which we parse at runtime, so tiles are
 * referenced by name and a different sheet with the same names could be dropped in.
 */
export const TILE = 16;
export const SHEET_URL = '/tiles/dungeon-ii.png';
const LIST_URL = '/tiles/dungeon-ii-tiles.txt';

let source: TextureSource | null = null;
const rects = new Map<string, Rectangle>();
const cache = new Map<string, Texture>();

export async function loadSheet(): Promise<void> {
  if (source) return;
  const [tex, list] = await Promise.all([Assets.load<Texture>(SHEET_URL), fetch(LIST_URL).then((r) => r.text())]);
  tex.source.scaleMode = 'nearest';
  source = tex.source;
  for (const line of list.split('\n')) {
    const [name, x, y, w, h] = line.trim().split(/\s+/);
    if (name && x && y && w && h) rects.set(name, new Rectangle(Number(x), Number(y), Number(w), Number(h)));
  }
}

export function has(name: string): boolean {
  return rects.has(name);
}

/** Texture by tile name; unknown names fall back to a floor tile so a typo never blanks the board. */
export function tile(name: string): Texture {
  if (!source) throw new Error('tile sheet not loaded');
  let t = cache.get(name);
  if (!t) {
    const frame = rects.get(name) ?? rects.get('floor_1')!;
    t = new Texture({ source, frame });
    cache.set(name, t);
  }
  return t;
}

/** Deterministic pick so a cell always shows the same floor variant. */
export function pick<Tn extends readonly string[]>(variants: Tn, seed: string): string {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return variants[h % variants.length]!;
}

export const T = {
  floor: ['floor_1', 'floor_1', 'floor_1', 'floor_2', 'floor_3', 'floor_4', 'floor_5', 'floor_6', 'floor_7', 'floor_8'],
  wallCap: 'wall_top_mid',
  wallFace: 'wall_mid',
  wallBanner: ['wall_banner_red', 'wall_banner_blue', 'wall_banner_green', 'wall_banner_yellow'],
  doorClosed: 'doors_leaf_closed',
  doorOpen: 'doors_leaf_open',
  chestClosed: 'chest_full_open_anim_f0',
  chestOpen: 'chest_empty_open_anim_f2',
  chestMimic: 'chest_mimic_open_anim_f0',
  stairs: 'floor_ladder',
  boss: 'big_demon_idle_anim_f0',
  skull: 'skull',
} as const;
