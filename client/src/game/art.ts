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
/** team characters (team-characters-roster): their own sheet of 64-px frames, `hero_<id>_{idle,walk}_f00…f07` */
const HERO_ATLAS_URL = '/tiles/heroes-64.json';
/** room bosses (task-pool-04): `enemy_<boss>_fNN` idle frames and their base props, their own sheet — looked up after the board atlas */
const BOSS_ATLAS_URL = '/tiles/bosses.json';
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
/** the name plates' font size over the tokens, in the speech bubble's face Jersey 10 (owner, 2026-10-01: 14 px) */
export const SMALL_FONT_SIZE = 14;
export const FONT_SIZE = 16;
/** The hero's speech bubble face (owner, 2026-10-01: Tiny5 is hard to read as running text; Jersey 10 picked over
 * Pixelify Sans and VT323 on /art/speech-fonts-compare.png). OFL, `client/public/fonts/`. Drawn at 2× its 10-px grid. */
export const SPEECH_FONT = { family: 'Jersey 10', src: '/fonts/Jersey10-Regular.ttf' } as const;
/** the speech bubble's font size (screen px; the bubble is drawn in screen space so zoom never shrinks it) */
export const SPEECH_FONT_SIZE = 20;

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
  // team character stand-ins: only when the hero atlas is missing (HERO_ROSTER is the real roster)
  hero_knight: { src: 'knight_m_idle_anim_f0', w: 32, h: 56 },
  hero_elf: { src: 'elf_m_idle_anim_f0', w: 32, h: 56 },
  hero_wizard: { src: 'wizzard_m_idle_anim_f0', w: 32, h: 56 },
  hero_dwarf: { src: 'dwarf_m_idle_anim_f0', w: 32, h: 56 },
};

const HEROES = Object.keys(STANDIN).filter((k) => k.startsWith('hero_'));

/** A team character (team-characters-roster, art/PROMPTS.md batch 21): RD idle + walk loops of 8 frames on a 64 × 64 canvas.
 * `feet`: the canvas row the feet stand on; `head`: the top row of the head (the name plate sits over it); `faces`: the way
 * the art looks — the sprite is mirrored to face the other way; `idleFps`: the owner-tuned idle speed. */
export interface HeroCharacter {
  id: string;
  name: string;
  feet: number;
  /** the feet's centre column in the frame (RD drew the small characters left of the frame centre): the token's anchor x */
  cx: number;
  head: number;
  /** the face's centre in the idle loop's first frame: the legend portrait is the PORTRAIT-px square around it */
  face: [number, number];
  faces: 'left' | 'right';
  idleFps: number;
}
export const HERO_FRAME = 64;
/** The walk loop's speed (the roster review page's default). */
export const HERO_WALK_FPS = 8;
/** Values from the owner-approved roster page (client/public/art/heroes/index.html); cx = the idle loop's mean feet centre (heroes-64), whole px so the sprite stays on the pixel grid; head = the sprite's top over its head columns (Bob: his ears, not the raised tail). */
export const HERO_ROSTER: readonly HeroCharacter[] = [
  { id: 'wise_old_man', name: 'Wise Old Man', feet: 58, cx: 32, head: 14, face: [33, 25], faces: 'left', idleFps: 8 },
  { id: 'nieve', name: 'Nieve', feet: 59, cx: 32, head: 14, face: [30, 21], faces: 'right', idleFps: 8 },
  { id: 'bob', name: 'Bob the Cat', feet: 45, cx: 24, head: 18, face: [33, 23], faces: 'right', idleFps: 8 },
  { id: 'durial321', name: 'Durial321', feet: 59, cx: 32, head: 10, face: [32, 21], faces: 'left', idleFps: 8 },
  { id: 'duradel', name: 'Duradel', feet: 59, cx: 34, head: 10, face: [33, 20], faces: 'left', idleFps: 5 },
  { id: 'thurgo', name: 'Thurgo', feet: 48, cx: 26, head: 15, face: [29, 22], faces: 'right', idleFps: 6 },
  { id: 'gnome_child', name: 'Gnome child', feet: 47, cx: 26, head: 11, face: [26, 25], faces: 'left', idleFps: 6 },
  { id: 'king_roald', name: 'King Roald', feet: 59, cx: 32, head: 9, face: [32, 21], faces: 'right', idleFps: 6 },
  { id: 'awowogei', name: 'Awowogei', feet: 59, cx: 32, head: 11, face: [26, 32], faces: 'left', idleFps: 6 },
  { id: 'sir_amik_varze', name: 'Sir Amik Varze', feet: 59, cx: 32, head: 13, face: [28, 21], faces: 'left', idleFps: 6 },
];

let source: TextureSource | null = null;
let atlas: Spritesheet | null = null;
let heroAtlas: Spritesheet | null = null;
let bossAtlas: Spritesheet | null = null;
const rects = new Map<string, Rectangle>();
const cache = new Map<string, Texture>();
let loading: Promise<void> | null = null;

export function loadArt(): Promise<void> {
  loading ??= (async () => {
    const [tex, list, , sheet, heroes, bosses] = await Promise.all([
      Assets.load<Texture>(SHEET_URL),
      fetch(LIST_URL).then((r) => r.text()),
      Promise.all([Assets.load({ src: FONT_URL, data: { family: 'Tiny5' } }), Assets.load({ src: SPEECH_FONT.src, data: { family: SPEECH_FONT.family } })]),
      loadAtlas(ATLAS_URL),
      loadAtlas(HERO_ATLAS_URL),
      loadAtlas(BOSS_ATLAS_URL),
    ]);
    tex.source.scaleMode = 'nearest';
    source = tex.source;
    atlas = sheet;
    heroAtlas = heroes;
    bossAtlas = bosses;
    for (const line of list.split('\n')) {
      const [name, x, y, w, h] = line.trim().split(/\s+/);
      if (name && x && y && w && h) rects.set(name, new Rectangle(Number(x), Number(y), Number(w), Number(h)));
    }
    installFonts();
  })();
  return loading;
}

/** The generated atlas is optional until the art tickets land: a missing file is not an error. */
async function loadAtlas(url: string): Promise<Spritesheet | null> {
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok || !(head.headers.get('content-type') ?? '').includes('json')) return null;
    const sheet = await Assets.load<Spritesheet>(url);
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
  // — a plainer dialogue face (SPEECH_FONT, Jersey 10), not Tiny5: easier to read as sentences (owner, 2026-10-01)
  BitmapFont.install({ name: FONT.speech, style: { fontFamily: SPEECH_FONT.family, fontSize: SPEECH_FONT_SIZE, fill: '#2c1f10' }, ...opts });
  BitmapFont.install({ name: FONT.answer, style: { fontFamily: SPEECH_FONT.family, fontSize: SPEECH_FONT_SIZE, fill: '#7f2a18' }, ...opts });
  // name plates (owner, 2026-10-01: "really hard to read"): the board zooms, so a 14-px raster blew up soft — rasterised at
  // 4× with smooth filtering it stays sharp up to 4× zoom; 1.2 px letter spacing (owner); no outline, the plate gives the contrast
  BitmapFont.install({ name: FONT.small, style: { fontFamily: SPEECH_FONT.family, fontSize: SMALL_FONT_SIZE, fill: '#ffffff', letterSpacing: 1.2 }, ...opts, resolution: 4, textureStyle: { scaleMode: 'linear' } });
}

function standin(name: string): StandIn {
  return STANDIN[name] ?? STANDIN.floor_1!;
}

/** Atlas texture for a name, themed variant first; room bosses from their own sheet. */
function fromAtlas(name: string, theme?: LabyrinthTheme): Texture | undefined {
  return (theme && atlas?.textures[`${theme}/${name}`]) || atlas?.textures[name] || bossAtlas?.textures[name];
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

/** Stand-in hero tile for a team, used only when the hero atlas is missing. */
export const heroFor = (seed: string): string => pick(HEROES, seed);

/** The 8 frames of a character's idle or walk loop, or null when the hero atlas (or a frame) is missing — show the stand-in then. */
export function heroFrames(id: string, loop: 'idle' | 'walk'): Texture[] | null {
  if (!heroAtlas) return null;
  const frames: Texture[] = [];
  for (let i = 0; i < 8; i++) {
    const t = heroAtlas.textures[`hero_${id}_${loop}_f${String(i).padStart(2, '0')}`];
    if (!t) return null;
    frames.push(t);
  }
  return frames;
}

/** The legend's head portrait (team-legend): a PORTRAIT-px square of the idle loop's first frame around the face, as a
 * spot in the hero atlas image (CSS background) — null when the hero atlas is missing. */
export const PORTRAIT = 20;
export function heroPortrait(id: string): { url: string; x: number; y: number } | null {
  const c = HERO_ROSTER.find((h) => h.id === id);
  const f = heroFrames(id, 'idle')?.[0]?.frame;
  if (!c || !f) return null;
  const image = heroAtlas?.data.meta.image; // the versioned sheet name (cache-busted like the board's)
  return { url: image ? `/tiles/${image}` : HERO_ATLAS_URL.replace(/\.json$/, '.png'), x: f.x + c.face[0] - PORTRAIT / 2, y: f.y + c.face[1] - PORTRAIT / 2 };
}

const hash = (s: string): number => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

/**
 * Each team's character (team-characters-roster): random by team id, and distinct within the event while there are no more
 * teams than characters — teams are taken in a fixed order (hash, then id), each gets its hashed pick or the next free one;
 * once all are used a new round starts. The same team set always gives the same characters (a reload keeps them).
 */
export function assignHeroes(teamIds: readonly string[], roster: readonly HeroCharacter[] = HERO_ROSTER): Map<string, HeroCharacter> {
  const ids = [...new Set(teamIds)].sort((a, b) => hash(a) - hash(b) || (a < b ? -1 : a > b ? 1 : 0));
  const out = new Map<string, HeroCharacter>();
  let taken = new Set<number>();
  for (const id of ids) {
    if (taken.size === roster.length) taken = new Set();
    let i = hash(id) % roster.length;
    while (taken.has(i)) i = (i + 1) % roster.length;
    taken.add(i);
    out.set(id, roster[i]!);
  }
  return out;
}
