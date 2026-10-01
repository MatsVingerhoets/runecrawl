import { Assets, BitmapFont, Rectangle, Sprite, Texture, type Spritesheet, type TextureSource } from 'pixi.js';
import type { LabyrinthTheme } from '@runecrawl/shared';

/**
 * Board art at a 32px native tile scale. The renderer only knows tile NAMES (art/manifest.json).
 * Names are resolved in this order: the generated atlas (`/tiles/runecrawl-32.json`, built by
 * `npm run art:build`) — themed variant `<theme>/<name>` first, then `<name>` — and finally a
 * stand-in cut from the 0x72 16px sheet scaled to native size. So tiles can arrive one at a time.
 */
export const TILE = 32;

const ATLAS_URL = '/tiles/runecrawl-32.json';
const SHEET_URL = '/tiles/dungeon-ii.png';
const LIST_URL = '/tiles/dungeon-ii-tiles.txt';
const FONT_URL = '/fonts/Tiny5-Regular.ttf';

/** Per-labyrinth palette: plate/frame behind the grid, tints for the grey stand-in tiles. */
export const THEMES: Record<LabyrinthTheme, { plate: number; frame: number; floor: number; wall: number; alcove: number; fog: number }> = {
  toa: { plate: 0x2c2214, frame: 0x8a6a2a, floor: 0xd8b978, wall: 0xcfb07a, alcove: 0x6a4a22, fog: 0x3a3020 },
  cox: { plate: 0x161e18, frame: 0x4d6a4a, floor: 0x9cb397, wall: 0x93a893, alcove: 0x3c5a44, fog: 0x2a342c },
  tob: { plate: 0x220f1a, frame: 0x7a2a3a, floor: 0xb58aa0, wall: 0xa8809a, alcove: 0x5a2434, fog: 0x36222e },
};
export const DEFAULT_THEME: LabyrinthTheme = 'cox';

/** Bitmap fonts installed by loadArt(). Tiny5 has 8 units per pixel, so 16px = crisp 2× pixels. */
export const FONT = { label: 'rc-label', title: 'rc-title', plain: 'rc-plain', dim: 'rc-dim', small: 'rc-small', speech: 'rc-speech', answer: 'rc-answer' } as const;
/** the small font's native size (team name plates over the tokens) */
export const SMALL_FONT_SIZE = 8;
export const FONT_SIZE = 16;
/**
 * Candidate faces for the hero's speech bubble (owner, 2026-10-01: Tiny5 is hard to read as running text — a plainer
 * dialogue face at the old size). Each at its own pixel grid. Dev: `?speechFont=<key>` picks one for comparison.
 */
export const SPEECH_FONTS = {
  pixelify: { family: 'Pixelify Sans', src: '/fonts/PixelifySans.ttf', size: 16 },
  vt323: { family: 'VT323', src: '/fonts/VT323-Regular.ttf', size: 20 },
  jersey: { family: 'Jersey 10', src: '/fonts/Jersey10-Regular.ttf', size: 20 },
  tiny5: { family: 'Tiny5', src: undefined, size: 16 },
} as const;
export type SpeechFontKey = keyof typeof SPEECH_FONTS;
export const DEFAULT_SPEECH_FONT: SpeechFontKey = 'jersey'; // picked from /art/speech-fonts-compare.png (awaiting the owner)
export function speechFont(): (typeof SPEECH_FONTS)[SpeechFontKey] {
  const q = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('speechFont') : null;
  return SPEECH_FONTS[q && q in SPEECH_FONTS ? (q as SpeechFontKey) : DEFAULT_SPEECH_FONT];
}
/** the speech bubble's font size (screen px; the bubble is drawn in screen space so zoom never shrinks it) */
export const SPEECH_FONT_SIZE = speechFont().size;

interface StandIn {
  src: string;
  w: number;
  h: number;
}

/** Names that still come from the 0x72 stand-in sheet when the atlas has no frame for them (everything else is kit/content art in the atlas, art/ROOM-KIT.md "Asset usage"). */
const STANDIN: Record<string, StandIn> = {
  // plate chrome until board-plates-and-bosses
  win_chest_closed: { src: 'chest_full_open_anim_f0', w: 64, h: 64 },
  win_chest_open: { src: 'chest_empty_open_anim_f2', w: 64, h: 64 },
  // team character stand-ins (the roster comes with team-tokens-pixellab)
  hero_knight: { src: 'knight_m_idle_anim_f0', w: 32, h: 56 },
  hero_elf: { src: 'elf_m_idle_anim_f0', w: 32, h: 56 },
  hero_wizard: { src: 'wizzard_m_idle_anim_f0', w: 32, h: 56 },
  hero_dwarf: { src: 'dwarf_m_idle_anim_f0', w: 32, h: 56 },
};

const HEROES = Object.keys(STANDIN).filter((k) => k.startsWith('hero_'));

let source: TextureSource | null = null;
let atlas: Spritesheet | null = null;
const rects = new Map<string, Rectangle>();
const cache = new Map<string, Texture>();
let loading: Promise<void> | null = null;

export function loadArt(): Promise<void> {
  loading ??= (async () => {
    const [tex, list, , sheet] = await Promise.all([
      Assets.load<Texture>(SHEET_URL),
      fetch(LIST_URL).then((r) => r.text()),
      Promise.all([Assets.load({ src: FONT_URL, data: { family: 'Tiny5' } }), ...Object.values(SPEECH_FONTS).filter((f) => f.src).map((f) => Assets.load({ src: f.src!, data: { family: f.family } }))]),
      loadAtlas(),
    ]);
    tex.source.scaleMode = 'nearest';
    source = tex.source;
    atlas = sheet;
    for (const line of list.split('\n')) {
      const [name, x, y, w, h] = line.trim().split(/\s+/);
      if (name && x && y && w && h) rects.set(name, new Rectangle(Number(x), Number(y), Number(w), Number(h)));
    }
    installFonts();
  })();
  return loading;
}

/** The generated atlas is optional until the art tickets land: a missing file is not an error. */
async function loadAtlas(): Promise<Spritesheet | null> {
  try {
    const head = await fetch(ATLAS_URL, { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') ?? '').includes('json')) return null;
    const sheet = await Assets.load<Spritesheet>(ATLAS_URL);
    sheet.textureSource.scaleMode = 'nearest';
    return sheet;
  } catch {
    return null;
  }
}

/**
 * Room-label styling (content-kit ticket 9, art/CONTENT-KIT.md §9): Tiny5 16 px, 2 px outline in the kit's
 * joint brown (`#2c1f10`), fill = parchment beige by default. The other candidates stay installable so the
 * owner can compare them on the real board: `/preview?label=gold|parchment|white|osrs` (dev only).
 */
export const LABEL_STYLES = {
  parchment: { fill: '#e8d9b0', stroke: '#2c1f10' }, // default: warm, in the sandstone family, clearly a UI layer
  gold: { fill: '#c9a24a', stroke: '#2c1f10' }, // muted gold
  white: { fill: '#f3ebdc', stroke: '#2c1f10' }, // warm off-white
  osrs: { fill: '#ffff00', stroke: '#000000' }, // the previous OSRS-yellow on black
} as const;
export type LabelStyle = keyof typeof LABEL_STYLES;
export const DEFAULT_LABEL_STYLE: LabelStyle = 'parchment';
export function labelStyle(): LabelStyle {
  if (!import.meta.env.DEV) return DEFAULT_LABEL_STYLE;
  const q = new URLSearchParams(window.location.search).get('label');
  return q && q in LABEL_STYLES ? (q as LabelStyle) : DEFAULT_LABEL_STYLE;
}

function installFonts() {
  const label = LABEL_STYLES[labelStyle()];
  const base = { fontFamily: 'Tiny5', fontSize: FONT_SIZE, stroke: { color: '#000000', width: 2 } }; // chrome (titles, plain, dim) keeps its black outline
  const opts = { resolution: 1, padding: 2, chars: [[' ', '~']] as string[][], textureStyle: { scaleMode: 'nearest' as const } };
  BitmapFont.install({ name: FONT.label, style: { ...base, fill: label.fill, stroke: { color: label.stroke, width: 2 } }, ...opts });
  BitmapFont.install({ name: FONT.title, style: { ...base, fill: '#ff981f' }, ...opts });
  BitmapFont.install({ name: FONT.plain, style: { ...base, fill: '#ffffff' }, ...opts });
  BitmapFont.install({ name: FONT.dim, style: { ...base, fill: '#9a8f7a' }, ...opts });
  // the hero's speech bubble (owner, 2026-10-01): joint-brown ink on parchment, no outline; tappable answers in the faded kit red
  // — a plainer dialogue face (SPEECH_FONTS), not Tiny5: easier to read as sentences (owner, 2026-10-01)
  const sf = speechFont();
  BitmapFont.install({ name: FONT.speech, style: { fontFamily: sf.family, fontSize: sf.size, fill: '#2c1f10' }, ...opts });
  BitmapFont.install({ name: FONT.answer, style: { fontFamily: sf.family, fontSize: sf.size, fill: '#7f2a18' }, ...opts });
  BitmapFont.install({ name: FONT.small, style: { ...base, fontSize: SMALL_FONT_SIZE, fill: '#ffffff', stroke: { color: '#000000', width: 1 } }, ...opts }); // installed at its own size: a scaled-down 16 px font drops pixels
}

function standin(name: string): StandIn {
  return STANDIN[name] ?? STANDIN.floor_1!;
}

/** Atlas texture for a name, themed variant first. */
function fromAtlas(name: string, theme?: LabyrinthTheme): Texture | undefined {
  if (!atlas) return undefined;
  return (theme && atlas.textures[`${theme}/${name}`]) || atlas.textures[name];
}

/** True when the generated atlas has this tile (so it must not be tinted / redrawn in code). */
export const hasArt = (name: string, theme?: LabyrinthTheme): boolean => !!fromAtlas(name, theme);
/** True when the atlas has a per-theme variant (already coloured for that labyrinth). */
export const isThemed = (name: string, theme?: LabyrinthTheme): boolean => !!theme && !!atlas?.textures[`${theme}/${name}`];

/** Native size of a tile (atlas frame, else the stand-in's declared size). */
export function size(name: string, theme?: LabyrinthTheme): { w: number; h: number } {
  const real = fromAtlas(name, theme);
  return real ? { w: real.frame.width, h: real.frame.height } : { w: standin(name).w, h: standin(name).h };
}

/**
 * Texture for a tile name, optionally cropped to (w,h) starting at (ox,oy) inside the tile —
 * wall strips use this to walk through a texture wider than 32px, floors to pick a quadrant.
 */
export function tex(name: string, w?: number, h?: number, theme?: LabyrinthTheme, ox = 0, oy = 0): Texture {
  if (!source) throw new Error('art not loaded');
  const real = fromAtlas(name, theme);
  const key = `${real ? (isThemed(name, theme) ? theme + '/' : 'atlas:') : ''}${name}:${w ?? ''}:${h ?? ''}:${ox}:${oy}`;
  let t = cache.get(key);
  if (t) return t;
  if (real) {
    const f = real.frame;
    const cw = Math.min(w ?? f.width, f.width - ox);
    const ch = Math.min(h ?? f.height, f.height - oy);
    t = w === undefined && h === undefined && ox === 0 && oy === 0 ? real : new Texture({ source: real.source, frame: new Rectangle(f.x + ox, f.y + oy, cw, ch) });
  } else {
    const si = standin(name);
    const r = rects.get(si.src) ?? rects.get('floor_1')!;
    const sx = si.w / r.width;
    const sy = si.h / r.height;
    const frame = new Rectangle(r.x, r.y, Math.max(1, Math.round((w ?? si.w) / sx)), Math.max(1, Math.round((h ?? si.h) / sy)));
    t = new Texture({ source, frame });
  }
  cache.set(key, t);
  return t;
}

/** A sprite sized to the tile's native size (w×h), optionally cropped at (ox,oy); themed variant when available. */
export function sprite(name: string, w?: number, h?: number, theme?: LabyrinthTheme, ox = 0, oy = 0): Sprite {
  const t = tex(name, w, h, theme, ox, oy);
  const s = new Sprite(t);
  const real = fromAtlas(name, theme);
  if (real) {
    s.width = t.frame.width;
    s.height = t.frame.height;
  } else {
    s.width = w ?? standin(name).w;
    s.height = h ?? standin(name).h;
  }
  return s;
}

/** Deterministic pick so a cell always shows the same variant. */
export function pick<Tn extends readonly string[]>(variants: Tn, seed: string): Tn[number] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return variants[h % variants.length]!;
}

export const heroFor = (seed: string): string => pick(HEROES, seed);
