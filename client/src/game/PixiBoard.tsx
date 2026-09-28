import { useEffect, useRef } from 'react';
import { Application, BitmapText, Container, Graphics, TilingSprite, type Sprite } from 'pixi.js';
import type { LabyrinthTheme, RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { DEFAULT_THEME, FLOORS, FONT, FONT_SIZE, hasArt, heroFor, isThemed, loadArt, pick, sprite, tex, THEMES, TILE } from './art';

/**
 * Grid renderer at a 32px native tile scale. Each labyrinth sits on a themed background plate
 * (frame, title band, boss alcove to the right); cells are 5×4 tiles with an art zone above a
 * label band; walls/doorways are drawn from the edges the team knows. Three fog states: unknown
 * (dark stone, no label), known-but-unvisited (dim, doorway + label + ?), visited (full).
 * Rebuilt from scratch on every view change — boards are small and correctness of fog wins.
 */
const CW = 5 * TILE; // 160 cell width
const CH = 4 * TILE; // 128 cell height
// Wall proportions follow the reference board (measured): a thin lit cap, a tall brick face
// hanging into the room below (~35% of the room), thin lit dividers between rooms side by side.
// Side walls are only ever seen as their lit top (Zelda convention); the reference's hand-drawn
// perspective side faces need slanted brick courses that a flat texture cannot fake at this size.
const CAP = 8; // lit top edge of a back wall, centred on the cell border
const FACE = 44; // brick face below every back wall
const DIV = 8; // divider between two rooms side by side
const OUTER_V = 12; // outer left/right wall column, drawn outside the grid
const BOTTOM_CAP = 12; // outer front wall: only its top is visible
const DOOR = 48; // arch opening in a back wall
const DOOR_V = 56; // gap in a divider
const RING = 12; // width of the edge-on arch frame around a divider gap
const CORR_H = 88; // corridor to the boss alcove: cap + face + visible floor
const PAD = 48; // plate padding around the grid
const TITLE_H = 48; // title band on top of the plate
const CORRIDOR = 96; // grid → boss alcove (a real passage: two columns + visible floor)
const ALCOVE_W = CW;
const PLATE_GAP = 32;
const WIN_W = 220;
const PASSAGE = 0x15100b; // inside of a doorway: dark passage floor, not pure black
const FLOOR_TOP = CAP / 2 + FACE; // first floor row a room shows below its back wall
const LABEL_Y = CH - CAP / 2 - 6; // label baseline (just above the bottom wall edge)
const FEET_Y = CH - CAP / 2 - 2 * FONT_SIZE - 8; // where cell art stands (tall sprites overlap the back wall's face)

export interface PixiBoardProps {
  view: TeamView;
  teams: TeamToken[];
  myTeamId: string;
  onMove: (to: string) => void;
  /** Admin preview: every cell's walls are known. */
  revealAll?: boolean;
}

interface Scene {
  app: Application;
  world: Container;
  layer: Container;
}

export function PixiBoard({ view, teams, myTeamId, onMove, revealAll = false }: PixiBoardProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const latest = useRef<PixiBoardProps>({ view, teams, myTeamId, onMove, revealAll });
  const centeredOnce = useRef(false);

  useEffect(() => {
    const host = hostRef.current!;
    let cancelled = false;
    let scene: Scene | null = null;
    (async () => {
      const app = new Application();
      await app.init({ background: '#0b0908', resizeTo: host, antialias: false, roundPixels: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
      await loadArt();
      if (cancelled) {
        app.destroy(true, { children: true });
        return;
      }
      host.appendChild(app.canvas);
      const world = new Container();
      const layer = new Container();
      world.addChild(layer);
      app.stage.addChild(world);
      scene = { app, world, layer };
      sceneRef.current = scene;
      installPanZoom(app, world);
      draw(scene, latest.current, centeredOnce);
    })();
    return () => {
      cancelled = true;
      sceneRef.current = null;
      if (scene) {
        scene.app.destroy(true, { children: true });
        scene = null;
      }
    };
  }, []);

  useEffect(() => {
    latest.current = { view, teams, myTeamId, onMove, revealAll };
    if (sceneRef.current) draw(sceneRef.current, latest.current, centeredOnce);
  }, [view, teams, myTeamId, onMove, revealAll]);

  return <div ref={hostRef} className="pixi-host" />;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LabLayout {
  id: string;
  name: string;
  theme: LabyrinthTheme;
  cols: number;
  rows: number;
  ox: number;
  oy: number;
  plate: Rect;
  alcove: Rect;
}

function layouts(view: TeamView): LabLayout[] {
  const list: LabLayout[] = [];
  let ox = PAD;
  const oy = PAD + TITLE_H;
  for (const lab of view.board.labyrinths.slice(0, LABYRINTHS_SHOWN)) {
    const cols = lab.grid?.cols ?? 7;
    const rows = lab.grid?.rows ?? 7;
    const plate = { x: ox - PAD, y: oy - PAD - TITLE_H, w: cols * CW + CORRIDOR + ALCOVE_W + 2 * PAD, h: rows * CH + 2 * PAD + TITLE_H };
    const alcove = { x: ox + cols * CW + CORRIDOR, y: oy + CH / 2, w: ALCOVE_W, h: (rows - 1) * CH };
    list.push({ id: lab.id, name: lab.name, theme: lab.theme ?? DEFAULT_THEME, cols, rows, ox, oy, plate, alcove });
    ox = plate.x + plate.w + PLATE_GAP + PAD;
  }
  return list;
}

const text = (str: string, font: string, opts: { size?: number; wrap?: number; align?: 'left' | 'center' | 'right' } = {}) =>
  new BitmapText({
    text: str,
    style: { fontFamily: font, fontSize: opts.size ?? FONT_SIZE, wordWrap: opts.wrap !== undefined, wordWrapWidth: opts.wrap ?? 0, align: opts.align ?? 'center', lineHeight: (opts.size ?? FONT_SIZE) + 2 },
  });

type Theme = (typeof THEMES)[LabyrinthTheme];

/**
 * A world-aligned tiling band of a wall texture (cap, divider, bricks). `f` scales brightness
 * (faces are darker than caps). Falls back to a flat theme colour when the tile is not generated.
 */
function band(name: string, x: number, y: number, w: number, h: number, th: Theme, theme: LabyrinthTheme, f = 1): Container {
  if (!hasArt(name, theme)) {
    const g = new Graphics();
    g.rect(x, y, w, h).fill({ color: darken(th.wall, f * 0.9) });
    return g;
  }
  const t = tex(name, undefined, undefined, theme);
  const s = new TilingSprite({ texture: t, width: w, height: h });
  s.tilePosition.set(-(((x % t.width) + t.width) % t.width), -(((y % t.height) + t.height) % t.height));
  s.tint = darken(isThemed(name, theme) ? 0xffffff : th.wall, f);
  s.position.set(x, y);
  return s;
}

/** Back wall along a horizontal border at y: lit cap + brick face hanging below it + floor shadow. */
function backWall(x: number, y: number, length: number, th: Theme, theme: LabyrinthTheme, f = 1, faceF = f, withFace = true): { cap: Container; face: Container } {
  const cap = new Container();
  cap.addChild(band('wall_h', x, y - CAP / 2, length, CAP, th, theme, f));
  const capEdge = new Graphics();
  capEdge.rect(x, y - CAP / 2, length, 1).fill({ color: 0x000000, alpha: 0.5 }); // outline above the cap
  cap.addChild(capEdge);
  const face = new Container();
  if (!withFace) return { cap, face }; // the base room image carries its own face (see roomBase)
  face.addChild(band('wall_bricks', x, y + CAP / 2, length, FACE, th, theme, 0.66 * faceF));
  const g = new Graphics();
  g.rect(x, y + CAP / 2, length, 1).fill({ color: 0x000000, alpha: 0.55 }); // seam under the cap
  [0.12, 0.2, 0.32].forEach((alpha, i) => g.rect(x, y + CAP / 2 + FACE - 3 + i, length, 1).fill({ color: 0x000000, alpha })); // foot
  [0.3, 0.18, 0.08].forEach((alpha, i) => g.rect(x, y + CAP / 2 + FACE + i * 4, length, 4).fill({ color: 0x000000, alpha })); // floor shadow
  face.addChild(g);
  return { cap, face };
}

/** Outer front wall along y: only the top of the wall is visible, a thicker lit band. */
function frontWall(x: number, y: number, length: number, th: Theme, theme: LabyrinthTheme): Container {
  const c = new Container();
  c.addChild(band('wall_h', x, y - CAP / 2, length, BOTTOM_CAP, th, theme));
  const g = new Graphics();
  g.rect(x, y - CAP / 2 + BOTTOM_CAP - 1, length, 1).fill({ color: 0x000000, alpha: 0.6 });
  c.addChild(g);
  return c;
}

/** Vertical lit column: a divider centred on x, or an outer wall column just outside the grid. */
function column(x: number, y: number, length: number, kind: 'divider' | 'left' | 'right', th: Theme, theme: LabyrinthTheme): Container {
  if (length <= 0) return new Container();
  const w = kind === 'divider' ? DIV : OUTER_V;
  const left = kind === 'divider' ? x - DIV / 2 : kind === 'left' ? x - OUTER_V : x;
  const c = new Container();
  c.addChild(band('wall_v', left, y, w, length, th, theme));
  const g = new Graphics();
  g.rect(left, y, 1, length).fill({ color: 0x000000, alpha: 0.45 });
  g.rect(left + w - 1, y, 1, length).fill({ color: 0x000000, alpha: 0.45 });
  c.addChild(g);
  return c;
}

/** Soft shadow an outer wall throws onto the floor beside it (inside the room). */
function edgeShadow(x: number, y: number, h: number, left: boolean): Graphics {
  const g = new Graphics();
  [0.28, 0.16, 0.07].forEach((alpha, i) => g.rect(left ? x + i * 4 : x - (i + 1) * 4, y, 4, h).fill({ color: 0x000000, alpha }));
  return g;
}

/**
 * Props inside rooms (decor, chests, stairs, gravestones). Off while the rooms themselves are being
 * worked on (owner, 2026-09-28); flip back on when the room look is approved. Labels and team
 * tokens are not props and always show.
 */
const LABYRINTHS_SHOWN = 1; // the room look is being worked out on ToA alone (owner, 2026-09-28); 3 shows all
const PROPS = false;
/** Props hanging on the back wall's face (torch, banner, chains): the reference hangs these in most rooms. */
const WALL_PROPS = false; // off while the ToA base room is judged bare (owner brief, 2026-09-28)

const DECOR_FLOOR = ['decor_bones', 'decor_skulls', 'decor_rubble', 'decor_barrel', 'decor_crate', 'decor_mushrooms', 'decor_candles', 'decor_web'];
const DECOR_WALL = ['decor_torch', 'decor_banner', 'decor_chains'];
const DECOR_THEME: Record<LabyrinthTheme, string> = { toa: 'decor_sand', cox: 'decor_moss', tob: 'decor_blood' };

const hashStr = (s: string) => {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
};

/**
 * Room decor: 1–3 small props per visited room, chosen and placed from the room id so they never
 * move. Floor props sit in the art zone's corners, wall props hang on the back wall's face.
 */
function decorate(cell: Container, roomId: string, theme: LabyrinthTheme) {
  if (!hasArt('decor_bones')) return; // the decor set is not generated yet
  const h = hashStr(roomId);
  const n = 1 + (h % 3);
  const floorPool = [...DECOR_FLOOR, DECOR_THEME[theme], DECOR_THEME[theme]];
  const place = (name: string, x: number, y: number) => {
    const s = sprite(name);
    s.anchor.set(0.5, 1);
    s.position.set(x, y);
    cell.addChild(s);
  };
  const left = (h >>> 4) & 1; // `>>>`: the hash fills 32 bits, a signed shift would go negative
  // wall props: two rooms in three get one, hung on the face away from the arch
  if (WALL_PROPS && (h >>> 7) % 3 !== 0) place(DECOR_WALL[(h >>> 9) % DECOR_WALL.length]!, left ? CW - 40 : 40, FLOOR_TOP - 4);
  if (!PROPS) return;
  place(floorPool[(h >>> 5) % floorPool.length]!, left ? 40 : CW - 40, FEET_Y - 2);
  if (n >= 3) place(floorPool[(h >>> 13) % floorPool.length]!, left ? CW - 40 : 40, FEET_Y - 2);
}

/**
 * Worn patch: the lighter, irregular area of floor every reference room has, with its own
 * outline per room (from the room hash). Drawn over the floor tiles, under walls and props.
 */
function wornPatch(roomId: string, dim = 1): Graphics {
  const h = hashStr(roomId);
  const g = new Graphics();
  const top = FLOOR_TOP + 6;
  const bottom = CH - CAP / 2 - 6;
  const cx = CW / 2 + (((h >>> 3) % 33) - 16);
  const cy = (top + bottom) / 2 + (((h >>> 9) % 9) - 4);
  const rx = 38 + ((h >>> 14) % 16);
  const ry = 16 + ((h >>> 19) % 8);
  const pts: number[] = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 0.78 + ((hashStr(`${roomId}:p${i}`) >>> 4) % 34) / 100; // 0.78–1.11, ragged but not spiky
    pts.push(Math.min(CW - DIV / 2 - 4, Math.max(DIV / 2 + 4, cx + Math.cos(a) * rx * k)), Math.min(bottom, Math.max(top, cy + Math.sin(a) * ry * k)));
  }
  g.poly(pts).fill({ color: 0xffffff, alpha: 0.09 * dim }).stroke({ width: 1, color: 0x000000, alpha: 0.1 * dim });
  const inner = pts.map((v, i) => (i % 2 === 0 ? cx + (v - cx) * 0.6 : cy + (v - cy) * 0.6));
  g.poly(inner).fill({ color: 0xffffff, alpha: 0.07 * dim });
  return g;
}

/** One floor overlay cut-out (puddle, pebbles, slab, rune) in about half the rooms, placed from the hash. */
const OVERLAYS: string[] = []; // generated puddle/pebbles/rune cut-outs read as water and clutter (owner, 2026-09-28) — off; files stay in art/gen
function floorOverlay(roomId: string, dim = 1): Sprite | undefined {
  const present = OVERLAYS.filter((n) => hasArt(n));
  if (!present.length) return undefined;
  const h = hashStr(`${roomId}:overlay`);
  if (h % 4) return undefined; // one room in four
  const s = sprite(present[(h >>> 8) % present.length]!);
  s.anchor.set(0.5, 0.5);
  s.scale.set(0.75); // 48×36: fits the floor strip between the face and the label band
  s.position.set(44 + ((h >>> 12) % (CW - 88)), FLOOR_TOP + 18);
  s.tint = darken(0xffffff, 0.7 * dim); // sits into the dark floor instead of glowing on it
  return s;
}

/**
 * The generated base room (art/PROMPTS.md, "base room"): one image of the cell interior between the
 * wall bands — sandstone face under the cap, flagstone floor below. Rooms differ only through the
 * overlays composed on top (none yet: the base room is judged bare first). `dim` = fog level.
 */
const ROOM_BASE = 'room_base';
const hasRoomBase = () => hasArt(ROOM_BASE);
function roomBase(o: { x: number; y: number }, dim: number): Sprite {
  const s = sprite(ROOM_BASE);
  s.position.set(o.x + DIV / 2, o.y + CAP / 2);
  s.tint = darken(0xffffff, dim);
  return s;
}

/** Drop shadow under a prop or character standing at (0,0). */
function dropShadow(rx = 14, ry = 5): Graphics {
  const g = new Graphics();
  g.ellipse(0, 0, rx, ry).fill({ color: 0x000000, alpha: 0.4 });
  return g;
}

/**
 * Floor tiles covering a rect (tile-aligned to the rect origin). Room variation: a few tiles per
 * room are swapped for "worn" variants chosen from a hash of the room id — stable across renders,
 * silently absent while the variant tiles are not generated (see art/PROMPTS.md batch 5).
 */
const FLOOR_VARIANTS = ['floor_crack', 'floor_rubble', 'floor_drain'];
const variantsPresent = (names: string[], theme: LabyrinthTheme, quads = false): string[] =>
  names.flatMap((n) => (quads ? [1, 2, 3, 4].map((q) => `${n}_${q}`) : [n])).filter((n) => hasArt(n, theme));

function floorFill(r: Rect, seed: string, tint: number, theme: LabyrinthTheme, dim = 1): Container {
  const c = new Container();
  const h = hashStr(seed);
  // worn tiles: 0–2 per room, only on tiles that are fully inside the room (not under a wall band)
  const worn = new Map<string, string>();
  const variants = variantsPresent(FLOOR_VARIANTS, theme, true);
  if (variants.length && r.w >= 3 * TILE && r.h >= 3 * TILE) {
    const n = (h >>> 3) % 3;
    const cols = Math.floor(r.w / TILE) - 2;
    const rows = Math.floor(r.h / TILE) - 2;
    for (let i = 0; i < n; i++) {
      const hi = hashStr(`${seed}:worn${i}`);
      worn.set(`${1 + (hi % cols)},${1 + ((hi >>> 8) % rows)}`, variants[(hi >>> 16) % variants.length]!);
    }
  }
  // a touch of per-room brightness so neighbouring rooms are not identical
  const jitter = 0.9 + ((h >>> 20) % 5) * 0.025; // never above 1: tints cannot exceed white
  for (let ty = 0; ty < r.h; ty += TILE) {
    for (let tx = 0; tx < r.w; tx += TILE) {
      // generated floors are one seamless 64px texture split into quadrants floor_1..4: lay them by
      // world position so the pattern continues across cells; stand-ins pick a random variant
      const themed = isThemed('floor_1', theme);
      const base = themed ? `floor_${1 + (Math.floor((r.x + tx) / TILE) & 1) + 2 * (Math.floor((r.y + ty) / TILE) & 1)}` : pick(FLOORS, `${seed}:${tx}:${ty}`);
      const name = worn.get(`${tx / TILE},${ty / TILE}`) ?? base;
      const f = sprite(name, Math.min(TILE, r.w - tx), Math.min(TILE, r.h - ty), theme);
      // themed art is already coloured: only darken it for fog; stand-ins get the full tint
      f.tint = isThemed(name, theme) ? darken(0xffffff, dim * jitter) : tint;
      f.position.set(r.x + tx, r.y + ty);
      c.addChild(f);
    }
  }
  return c;
}

/**
 * Doorway in a back wall at (cx, cy): an arched opening cut through cap and face, framed by a
 * light stone ring whose legs run down the face to the floor (as on the reference board).
 */
function archH(cx: number, cy: number, th: Theme): Graphics {
  const g = new Graphics();
  const r = DOOR / 2;
  const top = cy - CAP / 2 + 2;
  const bottom = cy + CAP / 2 + FACE;
  const path = (inset: number, close: boolean) => {
    g.moveTo(cx - r + inset, bottom).lineTo(cx - r + inset, top + r).arc(cx, top + r, r - inset, Math.PI, 0).lineTo(cx + r - inset, bottom);
    if (close) g.closePath();
  };
  path(0, false);
  g.stroke({ width: 10, color: 0x000000, alpha: 0.75 });
  path(0, false);
  g.stroke({ width: 6, color: th.wall });
  path(3, true);
  g.fill({ color: PASSAGE });
  path(3, false);
  g.stroke({ width: 1, color: darken(th.wall, 0.5) });
  return g;
}

/** Doorway in a divider at (cx, cy): the arch seen edge-on, a rounded stone ring with a dark slit. */
function archV(cx: number, cy: number, gap: number, th: Theme): Graphics {
  const g = new Graphics();
  g.roundRect(cx - RING / 2, cy - gap / 2, RING, gap, RING / 2).fill({ color: th.wall }).stroke({ width: 2, color: 0x000000, alpha: 0.7 });
  g.roundRect(cx - 2, cy - gap / 2 + 4, 4, gap - 8, 2).fill({ color: PASSAGE });
  return g;
}

/** Code-drawn gravestone: what a completed task cell shows instead of its boss. */
function gravestone(): Container {
  const c = new Container();
  if (hasArt('gravestone')) {
    const s = sprite('gravestone');
    s.anchor.set(0.5, 1);
    c.addChild(s);
    return c;
  }
  const g = new Graphics();
  g.roundRect(-12, -30, 24, 30, 10).fill({ color: 0x8c8c8c }).stroke({ width: 2, color: 0x2a2a2a });
  g.rect(-16, -2, 32, 5).fill({ color: 0x5a5a5a }).stroke({ width: 2, color: 0x2a2a2a });
  g.rect(-2, -24, 4, 14).fill({ color: 0x4a4a4a });
  g.rect(-6, -20, 12, 4).fill({ color: 0x4a4a4a });
  c.addChild(g);
  return c;
}

const darken = (color: number, f: number) => {
  const r = Math.round(((color >> 16) & 0xff) * f);
  const g = Math.round(((color >> 8) & 0xff) * f);
  const b = Math.round((color & 0xff) * f);
  return (r << 16) | (g << 8) | b;
};

function draw(scene: Scene, props: PixiBoardProps, centeredOnce: { current: boolean }) {
  const { view, teams, myTeamId, onMove, revealAll } = props;
  const { layer, app, world } = scene;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const labs = layouts(view);
  const byPos = new Map(view.rooms.map((r) => [`${r.labyrinth}:${r.x},${r.y}`, r]));
  const moves = new Map(view.state.moves.map((m) => [m.to, m]));
  const cur = view.state.currentRoom;
  const edgeBetween = (a: string, b: string) => view.edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const known = (r: RoomView | undefined) => !!r && (r.visited || !!revealAll);
  const cellOrigin = (lab: LabLayout, x: number, y: number) => ({ x: lab.ox + x * CW, y: lab.oy + y * CH });
  const completed = (r: RoomView) => r.visited && (r.id !== cur || view.state.currentRoomDone);

  const plates = new Container();
  const floors = new Container();
  const faces = new Container();
  const sides = new Container(); // shadows of the outer walls, above the back faces
  const walls = new Container();
  const contents = new Container();
  const frames = new Graphics();
  const tokens = new Container();
  const chrome = new Container();
  layer.addChild(plates, floors, faces, sides, walls, contents, frames, tokens, chrome);
  if (import.meta.env.DEV) (window as unknown as { __rc?: unknown }).__rc = { world, layer }; // dev only: lets headless screenshots frame a region exactly
  const anchors = new Map<string, { x: number; y: number; w: number; h: number }>(); // room → screen rect (for frames/tokens)

  const makeInteractive = (c: Container, r: RoomView) => {
    const move = moves.get(r.id);
    if (!move) return;
    c.eventMode = 'static';
    c.cursor = move.blocked ? 'not-allowed' : 'pointer';
    c.on('pointertap', () => {
      if (!move.blocked) onMove(r.id);
    });
  };

  labs.forEach((lab, li) => {
    const th = THEMES[lab.theme];
    const bossRoom = view.rooms.find((r) => r.labyrinth === lab.id && r.kind === 'boss');
    const exitRow = bossRoom?.y;

    // --- plate: frame + title band (placeholder for the generated plate art)
    const p = lab.plate;
    const plate = new Graphics();
    plate.roundRect(p.x, p.y, p.w, p.h, 12).fill({ color: th.plate }).stroke({ width: 6, color: th.frame });
    plate.roundRect(p.x + 10, p.y + 10, p.w - 20, p.h - 20, 8).stroke({ width: 2, color: darken(th.frame, 0.6) });
    plates.addChild(plate);
    const title = text(lab.name.toUpperCase(), FONT.title, { size: FONT_SIZE * 2 });
    title.anchor.set(0.5, 0.5);
    title.position.set(p.x + p.w / 2, p.y + TITLE_H / 2 + PAD / 2);
    plates.addChild(title);
    const sub = text(`${li + 1} / ${labs.length}`, FONT.dim);
    sub.anchor.set(1, 0.5);
    sub.position.set(p.x + p.w - PAD / 2, p.y + TITLE_H / 2 + PAD / 2);
    plates.addChild(sub);

    // --- cells: floor per fog state
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        const o = cellOrigin(lab, x, y);
        const state = !r ? 'unknown' : known(r) ? 'visited' : 'known';
        const tint = state === 'unknown' ? th.fog : state === 'known' ? darken(th.floor, 0.5) : th.floor;
        const dim = state === 'unknown' ? 0.34 : state === 'known' ? 0.55 : 1;
        if (hasRoomBase()) floors.addChild(roomBase(o, dim));
        else floors.addChild(floorFill({ x: o.x, y: o.y, w: CW, h: CH }, `${lab.id}:${x},${y}`, tint, lab.theme, dim));
        if (state !== 'unknown' && !hasRoomBase()) {
          const patch = wornPatch(`${lab.id}:${x},${y}`, dim);
          patch.position.set(o.x, o.y);
          floors.addChild(patch);
          const ov = floorOverlay(`${lab.id}:${x},${y}`, dim);
          if (ov) {
            ov.position.set(o.x + ov.position.x, o.y + ov.position.y);
            floors.addChild(ov);
          }
        }
        if (!r) continue;
        anchors.set(r.id, { x: o.x, y: o.y, w: CW, h: CH });
        const cell = new Container();
        cell.position.set(o.x, o.y);
        cell.hitArea = { contains: (px, py) => px >= DIV / 2 && py >= FLOOR_TOP && px <= CW - DIV / 2 && py <= CH - CAP / 2 };
        if ((PROPS || WALL_PROPS) && state === 'visited') decorate(cell, r.id, lab.theme);
        // art zone
        if (state === 'known') {
          const q = text('?', FONT.title, { size: FONT_SIZE * 2 });
          q.anchor.set(0.5, 1);
          q.position.set(CW / 2, FEET_Y);
          cell.addChild(q);
        } else if (!PROPS) {
          // rooms stay bare: label only
        } else if (r.kind === 'start') {
          const s = sprite('stairs');
          cell.addChild(Object.assign(dropShadow(), { position: { x: CW / 2, y: FEET_Y } }) as Graphics);
          s.anchor.set(0.5, 1);
          s.position.set(CW / 2, FEET_Y);
          cell.addChild(s);
        } else if (r.kind === 'chest') {
          const s = sprite(r.chest?.emptied ? 'chest_open' : 'chest_closed');
          cell.addChild(Object.assign(dropShadow(), { position: { x: CW / 2, y: FEET_Y } }) as Graphics);
          s.anchor.set(0.5, 1);
          s.position.set(CW / 2, FEET_Y);
          cell.addChild(s);
        } else if (r.task && completed(r)) {
          // an open task shows nothing until cell-task-illustrations lands; done → gravestone
          const g = gravestone();
          g.position.set(CW / 2, FEET_Y);
          cell.addChild(g);
        }
        // label band
        const label = text(r.name, FONT.label, { wrap: CW - 16 });
        label.anchor.set(0.5, 1);
        label.position.set(CW / 2, LABEL_Y);
        cell.addChild(label);
        makeInteractive(cell, r);
        contents.addChild(cell);
      }
    }

    // --- walls. Outer boundary always: back wall on top, front wall at the bottom, lit columns
    // left/right (the right one opens onto the boss corridor); interior walls only for known cells.
    const w = lab.cols * CW;
    const h = lab.rows * CH;
    const a = lab.alcove;
    const exitY = exitRow !== undefined ? lab.oy + exitRow * CH + CH / 2 : undefined; // corridor centre line
    const gap = exitY !== undefined ? { y1: exitY - CORR_H / 2 - CAP / 2, y2: exitY + CORR_H / 2 - CAP / 2 + BOTTOM_CAP } : undefined;
    const back = (x: number, y: number, length: number, f = 1, faceF = f, withFace = true) => {
      if (length <= 0) return;
      const bw = backWall(x, y, length, th, lab.theme, f, faceF, withFace);
      walls.addChild(bw.cap);
      faces.addChild(bw.face);
    };
    back(lab.ox, lab.oy, w, 1, 1, !hasRoomBase());
    walls.addChild(frontWall(lab.ox, lab.oy + h, w, th, lab.theme));
    const colTop = lab.oy - CAP / 2;
    const colBot = lab.oy + h - CAP / 2 + BOTTOM_CAP;
    walls.addChild(column(lab.ox, colTop, colBot - colTop, 'left', th, lab.theme));
    if (gap) {
      walls.addChild(column(lab.ox + w, colTop, gap.y1 - colTop, 'right', th, lab.theme));
      walls.addChild(column(lab.ox + w, gap.y2, colBot - gap.y2, 'right', th, lab.theme));
    } else walls.addChild(column(lab.ox + w, colTop, colBot - colTop, 'right', th, lab.theme));
    const dimOf = (x: number, y: number) => {
      const r = byPos.get(`${lab.id}:${x},${y}`);
      return !r ? 0.34 : known(r) ? 1 : 0.55;
    };
    // the outer walls throw a shadow into the edge rooms
    for (let y = 0; y < lab.rows; y++) {
      const oL = cellOrigin(lab, 0, y);
      sides.addChild(edgeShadow(oL.x, oL.y + FLOOR_TOP, CH - FLOOR_TOP - CAP / 2, true));
      if (y === exitRow) continue;
      const oR = cellOrigin(lab, lab.cols - 1, y);
      sides.addChild(edgeShadow(oR.x + CW, oR.y + FLOOR_TOP, CH - FLOOR_TOP - CAP / 2, false));
    }
    const overlays: Container[] = [];
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r || !known(r)) continue; // walls are only known for visited cells
        const o = cellOrigin(lab, x, y);
        const sides: [dx: number, dy: number, x1: number, y1: number, x2: number, y2: number][] = [
          [1, 0, o.x + CW, o.y, o.x + CW, o.y + CH],
          [0, 1, o.x, o.y + CH, o.x + CW, o.y + CH],
          [-1, 0, o.x, o.y, o.x, o.y + CH],
          [0, -1, o.x, o.y, o.x + CW, o.y],
        ];
        for (const [dx, dy, x1, y1, x2, y2] of sides) {
          const nx = x + dx;
          const ny = y + dy;
          const inside = nx >= 0 && ny >= 0 && nx < lab.cols && ny < lab.rows;
          if (inside && known(byPos.get(`${lab.id}:${nx},${ny}`)) && (dx < 0 || dy < 0)) continue; // shared side drawn once
          const neighbour = byPos.get(`${lab.id}:${nx},${ny}`);
          const edge = neighbour ? edgeBetween(r.id, neighbour.id) : undefined;
          const isBossExit = dx === 1 && nx === lab.cols && !!bossRoom && !!edgeBetween(r.id, bossRoom.id);
          const horizontal = y1 === y2;
          if (!edge && !isBossExit) {
            if (!inside) continue; // the outer boundary is drawn above
            if (horizontal) back(x1, y1, x2 - x1, 1, dimOf(x, dy === 1 ? y + 1 : y), !hasRoomBase());
            else walls.addChild(column(x1, y1, y2 - y1, 'divider', th, lab.theme));
            continue;
          }
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          if (isBossExit) {
            // structure (corridor, gap, ring) is drawn with the alcove; only door/one-way marks here
          } else if (horizontal) {
            const below = dimOf(x, dy === 1 ? y + 1 : y);
            back(x1, y1, mx - DOOR / 2 - x1, 1, below, !hasRoomBase());
            back(mx + DOOR / 2, y1, x2 - mx - DOOR / 2, 1, below, !hasRoomBase());
            overlays.push(archH(mx, my, th));
          } else {
            walls.addChild(column(x1, y1, my - DOOR_V / 2 - y1, 'divider', th, lab.theme));
            walls.addChild(column(x1, my + DOOR_V / 2, y2 - my - DOOR_V / 2, 'divider', th, lab.theme));
            overlays.push(archV(mx, my, DOOR_V, th));
          }
          if (edge?.door) {
            const d = sprite(edge.door.open ? 'door_open' : 'door_closed');
            d.anchor.set(0.5, 1);
            // a door stands in the arch: at the foot of the face for back walls
            d.position.set(mx, horizontal ? my + CAP / 2 + FACE - 2 : my + DOOR_V / 2 - 4);
            overlays.push(d);
            const l = text(edge.door.open ? 'open' : `${edge.door.key.replace('key:', '')} key`, edge.door.open ? FONT.dim : FONT.plain);
            l.anchor.set(0.5, 0);
            l.position.set(mx, horizontal ? my + CAP / 2 + FACE + 2 : my + DOOR_V / 2 + 2);
            overlays.push(l);
          }
          if (edge?.oneWay) {
            const ar = new Graphics();
            ar.moveTo(-9, -8).lineTo(9, 0).lineTo(-9, 8).closePath().fill({ color: 0xffff00 }).stroke({ width: 2, color: 0x000000 });
            ar.position.set(mx, my);
            ar.rotation = Math.atan2(dy, dx) + (edge.from === r.id ? 0 : Math.PI);
            overlays.push(ar);
          }
        }
      }
    }
    for (const ov of overlays) contents.addChild(ov);

    // --- boss alcove + corridor (structure always visible; content once the boss room is known)
    const alcDim = bossRoom ? 0.7 : 0.34;
    floors.addChild(floorFill(a, `${lab.id}:alcove`, bossRoom ? th.alcove : th.fog, lab.theme, alcDim));
    back(a.x, a.y, a.w);
    walls.addChild(frontWall(a.x, a.y + a.h, a.w, th, lab.theme));
    const aTop = a.y - CAP / 2;
    const aBot = a.y + a.h - CAP / 2 + BOTTOM_CAP;
    walls.addChild(column(a.x + a.w, aTop, aBot - aTop, 'right', th, lab.theme));
    sides.addChild(edgeShadow(a.x + a.w, a.y + FLOOR_TOP, a.h - FLOOR_TOP - CAP / 2, false));
    sides.addChild(edgeShadow(a.x, a.y + FLOOR_TOP, a.h - FLOOR_TOP - CAP / 2, true));
    if (exitY !== undefined && gap) {
      walls.addChild(column(a.x, aTop, gap.y1 - aTop, 'left', th, lab.theme));
      walls.addChild(column(a.x, gap.y2, aBot - gap.y2, 'left', th, lab.theme));
      const cx1 = lab.ox + w + OUTER_V;
      const cx2 = a.x - OUTER_V;
      floors.addChild(floorFill({ x: lab.ox + w, y: exitY - CORR_H / 2, w: a.x - lab.ox - w, h: CORR_H }, `${lab.id}:corridor`, th.floor, lab.theme, alcDim));
      back(cx1, exitY - CORR_H / 2, cx2 - cx1, alcDim);
      walls.addChild(frontWall(cx1, exitY + CORR_H / 2, cx2 - cx1, th, lab.theme));
      contents.addChild(archV(lab.ox + w + OUTER_V / 2, exitY + (BOTTOM_CAP - CAP) / 2, CORR_H - CAP + BOTTOM_CAP, th));
    } else walls.addChild(column(a.x, aTop, aBot - aTop, 'left', th, lab.theme));
    const alc = new Container();
    alc.position.set(a.x, a.y);
    const bossTitle = text('! BOSS !', FONT.title, { size: FONT_SIZE * 2 });
    bossTitle.anchor.set(0.5, 0);
    bossTitle.position.set(a.w / 2, FLOOR_TOP + 6);
    alc.addChild(bossTitle);
    if (bossRoom) {
      anchors.set(bossRoom.id, a);
      const feet = a.h * 0.45;
      if (PROPS && known(bossRoom) && completed(bossRoom)) {
        const g = gravestone();
        g.position.set(a.w / 2, feet);
        alc.addChild(g);
      } else if (!known(bossRoom)) {
        // a known, open boss room shows only its name until board-plates-and-bosses lands
        const q = text('?', FONT.title, { size: FONT_SIZE * 3 });
        q.anchor.set(0.5, 1);
        q.position.set(a.w / 2, feet);
        alc.addChild(q);
      }
      const name = text(bossRoom.name, FONT.label, { wrap: a.w - 16 });
      name.anchor.set(0.5, 0);
      name.position.set(a.w / 2, feet + 12);
      alc.addChild(name);
      if (bossRoom.task) {
        const task = text(bossRoom.task.title, FONT.plain, { wrap: a.w - 16 });
        task.anchor.set(0.5, 0);
        task.position.set(a.w / 2, feet + 12 + name.height + 8);
        alc.addChild(task);
      }
      alc.hitArea = { contains: (px, py) => px >= 0 && py >= FLOOR_TOP && px <= a.w && py <= a.h - CAP / 2 };
      makeInteractive(alc, bossRoom);
    }
    const next = text(li + 1 < labs.length ? 'then on to the\nnext labyrinth >' : 'then claim\nthe prize >', FONT.dim);
    next.anchor.set(0.5, 1);
    next.position.set(a.w / 2, a.h - CAP - 6);
    alc.addChild(next);
    contents.addChild(alc);

    // --- chrome: start marker on the first labyrinth, prize after the last
    if (li === 0) {
      const start = text('START HERE >', FONT.title, { size: FONT_SIZE * 2 });
      start.anchor.set(0, 0.5);
      start.position.set(p.x + PAD / 2, p.y + TITLE_H / 2 + PAD / 2);
      chrome.addChild(start);
    }
    if (li === labs.length - 1) {
      const wx = p.x + p.w + PLATE_GAP;
      const wy = lab.oy + h / 2;
      const chest = sprite(view.state.finished ? 'win_chest_open' : 'win_chest_closed');
      chest.anchor.set(0.5, 1);
      chest.position.set(wx + WIN_W / 2, wy);
      chrome.addChild(chest);
      const gz = text('GZ YOU WIN!', FONT.title, { size: FONT_SIZE * 2 });
      gz.anchor.set(0.5, 0);
      gz.position.set(wx + WIN_W / 2, wy + 8);
      chrome.addChild(gz);
    }
  });

  // --- frames for current / enterable / locked
  for (const r of view.rooms) {
    const a = anchors.get(r.id);
    if (!a) continue;
    const move = moves.get(r.id);
    const isCurrent = r.id === cur;
    if (!isCurrent && !move) continue;
    const color = isCurrent ? 0xffb000 : move && !move.blocked ? 0x8fd18f : move?.blocked === 'locked' ? 0xc0392b : 0x5a4632;
    frames.roundRect(a.x + DIV / 2 + 3, a.y + FLOOR_TOP + 2, a.w - DIV - 6, a.h - FLOOR_TOP - CAP / 2 - 4, 4).stroke({ width: isCurrent ? 4 : 3, color });
  }

  // --- tokens (only in rooms we know)
  const perRoom = new Map<string, TeamToken[]>();
  for (const t of teams) if (anchors.has(t.room)) perRoom.set(t.room, [...(perRoom.get(t.room) ?? []), t]);
  for (const [roomId, list] of perRoom) {
    const a = anchors.get(roomId)!;
    const feet = a.h === CH ? FEET_Y + 6 : a.h * 0.45 + 40;
    list.forEach((t, i) => {
      const token = new Container();
      const off = (i - (list.length - 1) / 2) * 44;
      token.position.set(a.x + a.w / 2 + off, a.y + feet);
      const color = parseInt(t.color.replace('#', ''), 16) || 0x888888;
      const shadow = new Graphics();
      shadow.ellipse(0, 0, 16, 6).fill({ color: 0x000000, alpha: 0.45 });
      if (t.teamId === myTeamId) shadow.ellipse(0, 0, 18, 8).stroke({ width: 2, color: 0xffb000 });
      token.addChild(shadow);
      const hero: Sprite = sprite(heroFor(t.teamId));
      hero.anchor.set(0.5, 1);
      hero.position.set(0, 2);
      token.addChild(hero);
      tokens.addChild(token);
      // name plate pinned to the top of the room (never over the label band or the cell above)
      const name = text(t.name.replace(/^team\s+/i, ''), FONT.plain);
      name.anchor.set(0.5, 0);
      const plateBg = new Graphics();
      plateBg.roundRect(-name.width / 2 - 5, -3, name.width + 10, name.height + 6, 3).fill({ color, alpha: 0.9 }).stroke({ width: 2, color: 0x000000 });
      const plateC = new Container();
      plateC.position.set(a.x + a.w / 2 + off, a.y + FLOOR_TOP - 26);
      plateC.addChild(plateBg, name);
      tokens.addChild(plateC);
    });
  }

  // --- initial camera
  if (!centeredOnce.current && revealAll) {
    let maxX = 0;
    let maxY = 0;
    for (const lab of labs) {
      maxX = Math.max(maxX, lab.plate.x + lab.plate.w + PLATE_GAP + WIN_W);
      maxY = Math.max(maxY, lab.plate.y + lab.plate.h);
    }
    const s = Math.min(app.screen.width / (maxX + PAD), app.screen.height / (maxY + PAD), 2.5);
    world.scale.set(s);
    world.position.set((app.screen.width - maxX * s) / 2, (app.screen.height - maxY * s) / 2);
    centeredOnce.current = true;
  } else if (!centeredOnce.current) {
    const a = anchors.get(cur);
    if (a) {
      const s = 1;
      world.scale.set(s);
      world.position.set(app.screen.width / 2 - (a.x + a.w / 2) * s, app.screen.height / 2 - (a.y + a.h / 2) * s);
      centeredOnce.current = true;
    }
  }
}

/** Drag to pan, wheel to zoom, pinch on touch. */
function installPanZoom(app: Application, world: Container) {
  const canvas = app.canvas;
  const pointers = new Map<number, { x: number; y: number }>();
  let last: { x: number; y: number } | null = null;
  let lastDist = 0;
  let moved = false;
  canvas.style.touchAction = 'none';
  const zoomAt = (factor: number, cx: number, cy: number) => {
    const s = Math.min(3, Math.max(0.15, world.scale.x * factor));
    const wx = (cx - world.position.x) / world.scale.x;
    const wy = (cy - world.position.y) / world.scale.y;
    world.scale.set(s);
    world.position.set(cx - wx * s, cy - wy * s);
  };
  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    last = { x: e.clientX, y: e.clientY };
    moved = false;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const rect = canvas.getBoundingClientRect();
      if (lastDist) zoomAt(dist / lastDist, (a!.x + b!.x) / 2 - rect.left, (a!.y + b!.y) / 2 - rect.top);
      lastDist = dist;
      moved = true;
    } else if (last) {
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      world.position.x += dx;
      world.position.y += dy;
      last = { x: e.clientX, y: e.clientY };
    }
  });
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastDist = 0;
    if (pointers.size === 0) last = null;
    if (moved) app.stage.eventMode = 'none'; // a drag must not count as a tap on a cell
    setTimeout(() => (app.stage.eventMode = 'auto'), 0);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - rect.left, e.clientY - rect.top);
    },
    { passive: false },
  );
}

export type { RoomView };
