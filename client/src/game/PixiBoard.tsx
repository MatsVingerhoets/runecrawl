import { useEffect, useRef } from 'react';
import { Application, BitmapText, Container, Graphics, type Sprite } from 'pixi.js';
import type { LabyrinthTheme, RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { DEFAULT_THEME, FLOORS, FONT, FONT_SIZE, hasArt, heroFor, isThemed, loadArt, pick, size, sprite, THEMES, TILE } from './art';

/**
 * Grid renderer at a 32px native tile scale. Each labyrinth sits on a themed background plate
 * (frame, title band, boss alcove to the right); cells are 5×4 tiles with an art zone above a
 * label band; walls/doorways are drawn from the edges the team knows. Three fog states: unknown
 * (dark stone, no label), known-but-unvisited (dim, doorway + label + ?), visited (full).
 * Rebuilt from scratch on every view change — boards are small and correctness of fog wins.
 */
const CW = 5 * TILE; // 160 cell width
const CH = 4 * TILE; // 128 cell height
const WALL = TILE; // wall cap band, centred on cell borders
const FACE = 24; // wall face hanging below every horizontal cap (3/4 perspective)
const DOOR = 48; // doorway opening in a horizontal wall
const DOOR_V = 80; // doorway opening in a vertical wall (the end face of the wall above takes FACE of it)
const PAD = 48; // plate padding around the grid
const TITLE_H = 48; // title band on top of the plate
const CORRIDOR = 48; // grid → boss alcove
const ALCOVE_W = CW;
const PLATE_GAP = 32;
const WIN_W = 220;
const PASSAGE = 0x15100b; // inside of a doorway: dark passage floor, not pure black
const LABEL_Y = CH - WALL / 2 - 4; // label baseline (just above the bottom wall band)
const FEET_Y = CH - WALL / 2 - 2 * FONT_SIZE - 6; // where cell art stands (tall sprites overlap the back wall's face)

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
  for (const lab of view.board.labyrinths) {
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

/** A run of wall tiles from (x,y) along one axis; the last tile is cropped so any length works. */
function wallStrip(x: number, y: number, length: number, horizontal: boolean, tint: number, theme: LabyrinthTheme): Container {
  const c = new Container();
  const base = horizontal ? 'wall_h' : 'wall_v';
  const period = horizontal ? size(base, theme).w : size(base, theme).h; // the texture may be wider than one tile
  const variants = variantsPresent(CAP_VARIANTS.map((v) => (horizontal ? v : v.replace('wall_h', 'wall_v'))), theme);
  let pos = 0;
  while (pos < length) {
    // walk through the texture in world space so a seamless band stays continuous across segments
    const world = horizontal ? x + pos : y + pos;
    const off = ((world % period) + period) % period;
    const len = Math.min(period - off, length - pos);
    // one chunk in five gets a cracked cap, chosen from the chunk's world position
    const hv = hashStr(`cap:${horizontal ? 'h' : 'v'}:${Math.floor(world / period)},${horizontal ? y : x}`);
    const name = variants.length && hv % 5 === 0 ? variants[(hv >>> 8) % variants.length]! : base;
    const s = horizontal ? sprite(name, len, TILE, theme, off, 0) : sprite(name, TILE, len, theme, 0, off);
    if (!isThemed(name, theme)) s.tint = tint; // stand-ins are grey and get the theme colour by tint
    s.position.set(horizontal ? x + pos : x - WALL / 2, horizontal ? y - WALL / 2 : y + pos);
    c.addChild(s);
    pos += len;
  }
  return c;
}

/**
 * The face of a horizontal wall: a brick band hanging FACE px below the cap, plus a shadow
 * gradient on the floor beneath it. Uses the generated `wall_face` tile when present.
 */
function wallFace(x: number, y: number, length: number, th: (typeof THEMES)[LabyrinthTheme], theme: LabyrinthTheme): Container {
  const c = new Container();
  const top = y + WALL / 2;
  if (hasArt('wall_face', theme)) {
    const period = size('wall_face', theme).w;
    const variants = variantsPresent(FACE_VARIANTS, theme);
    let pos = 0;
    while (pos < length) {
      const off = (((x + pos) % period) + period) % period;
      const len = Math.min(period - off, length - pos);
      // one chunk in four is a worn variant, chosen from the chunk's world position
      const hv = hashStr(`face:${Math.floor((x + pos) / period)},${y}`);
      const name = variants.length && hv % 4 === 0 ? variants[(hv >>> 8) % variants.length]! : 'wall_face';
      const s = sprite(name, len, FACE, theme, off, 0);
      if (!isThemed(name, theme)) s.tint = th.wall;
      s.position.set(x + pos, top);
      c.addChild(s);
      pos += len;
    }
  } else {
    const g = new Graphics();
    const base = darken(th.wall, 0.62);
    g.rect(x, top, length, FACE).fill({ color: base });
    const mortar = darken(th.wall, 0.38);
    for (let row = 0; row < 3; row++) {
      const ry = top + row * 8;
      g.rect(x, ry + 7, length, 1).fill({ color: mortar });
      const stagger = row % 2 ? 16 : 0;
      for (let bx = ((stagger - (((x % 32) + 32) % 32)) % 32) - 32; bx < length; bx += 32) {
        const jx = x + bx;
        if (jx > x && jx < x + length) g.rect(jx, ry, 1, 7).fill({ color: mortar });
      }
      g.rect(x, ry, length, 1).fill({ color: darken(th.wall, 0.72) });
    }
    g.rect(x, top + FACE - 3, length, 3).fill({ color: darken(th.wall, 0.22) });
    c.addChild(g);
  }
  // shadow on the floor below the face
  const sh = new Graphics();
  [0.3, 0.18, 0.08].forEach((alpha, i) => sh.rect(x, top + FACE + i * 4, length, 4).fill({ color: 0x000000, alpha }));
  c.addChild(sh);
  return c;
}

/**
 * Props inside rooms (decor, chests, stairs, gravestones). Off while the rooms themselves are being
 * worked on (owner, 2026-09-28); flip back on when the room look is approved. Labels and team
 * tokens are not props and always show.
 */
const PROPS = false;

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
  place(floorPool[(h >>> 5) % floorPool.length]!, left ? 40 : CW - 40, FEET_Y - 2);
  if (n >= 2) place(DECOR_WALL[(h >>> 9) % DECOR_WALL.length]!, left ? CW - 40 : 40, WALL / 2 + FACE - 4);
  if (n >= 3) place(floorPool[(h >>> 13) % floorPool.length]!, left ? CW - 40 : 40, FEET_Y - 2);
}

/** Drop shadow under a prop or character standing at (0,0). */
function dropShadow(rx = 14, ry = 5): Graphics {
  const g = new Graphics();
  g.ellipse(0, 0, rx, ry).fill({ color: 0x000000, alpha: 0.4 });
  return g;
}

/** Floor tiles covering a rect (tile-aligned to the rect origin). */
/**
 * Room variation. Every room is the same seamless floor and the same wall bands, so a few tiles
 * per room are swapped for "worn" variants (cracked slab, rubble, drain; cracked or holed bricks;
 * a cracked cap) chosen from a hash of the room / world position — stable across renders, and
 * silently absent while the variant tiles are not generated (see art/PROMPTS.md batch 5).
 */
const FLOOR_VARIANTS = ['floor_crack', 'floor_rubble', 'floor_drain'];
const FACE_VARIANTS = ['wall_face_crack', 'wall_face_hole'];
const CAP_VARIANTS = ['wall_h_crack'];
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
 * Doorway. Horizontal wall: a dark arch cut through cap and face (the generated `arch_h` tile
 * when present). Vertical wall: the wall above the gap ends with a small face, then the opening.
 */
function arch(cx: number, cy: number, horizontal: boolean, th: (typeof THEMES)[LabyrinthTheme], theme: LabyrinthTheme): Container {
  const c = new Container();
  if (horizontal) {
    if (hasArt('arch_h', theme)) {
      const s = sprite('arch_h', undefined, undefined, theme);
      s.anchor.set(0.5, 0);
      s.position.set(cx, cy - WALL / 2);
      c.addChild(s);
      return c;
    }
    const g = new Graphics();
    const top = cy - WALL / 2;
    g.roundRect(cx - DOOR / 2, top, DOOR, WALL + FACE, 14).fill({ color: PASSAGE });
    g.rect(cx - DOOR / 2, top + WALL, DOOR, FACE).fill({ color: PASSAGE });
    g.roundRect(cx - DOOR / 2 + 1, top + 1, DOOR - 2, WALL + FACE - 2, 13).stroke({ width: 2, color: darken(th.wall, 0.45) });
    c.addChild(g);
  } else {
    const g = new Graphics();
    const top = cy - DOOR_V / 2;
    // end face of the wall segment above the gap
    if (hasArt('wall_face', theme)) {
      const f = sprite('wall_face', WALL, FACE, theme, 0, 0);
      if (!isThemed('wall_face', theme)) f.tint = th.wall;
      f.position.set(cx - WALL / 2, top);
      c.addChild(f);
    } else {
      g.rect(cx - WALL / 2, top, WALL, FACE).fill({ color: darken(th.wall, 0.62) });
      g.rect(cx - WALL / 2, top + 7, WALL, 1).fill({ color: darken(th.wall, 0.38) });
      g.rect(cx - WALL / 2, top + 15, WALL, 1).fill({ color: darken(th.wall, 0.38) });
      g.rect(cx - WALL / 2, top + FACE - 3, WALL, 3).fill({ color: darken(th.wall, 0.22) });
    }
    // the opening
    g.rect(cx - WALL / 2, top + FACE, WALL, DOOR_V - FACE).fill({ color: PASSAGE });
    g.rect(cx - WALL / 2 + 1, top + FACE + 1, WALL - 2, DOOR_V - FACE - 2).stroke({ width: 2, color: darken(th.wall, 0.45) });
    c.addChild(g);
  }
  return c;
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
  const walls = new Container();
  const contents = new Container();
  const frames = new Graphics();
  const tokens = new Container();
  const chrome = new Container();
  layer.addChild(plates, floors, faces, walls, contents, frames, tokens, chrome);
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
        const floor = floorFill({ x: o.x, y: o.y, w: CW, h: CH }, `${lab.id}:${x},${y}`, tint, lab.theme, dim);
        floors.addChild(floor);
        if (!r) continue;
        anchors.set(r.id, { x: o.x, y: o.y, w: CW, h: CH });
        const cell = new Container();
        cell.position.set(o.x, o.y);
        cell.hitArea = { contains: (px, py) => px >= WALL / 2 && py >= WALL / 2 && px <= CW - WALL / 2 && py <= CH - WALL / 2 };
        if (PROPS && state === 'visited') decorate(cell, r.id, lab.theme);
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
        const label = text(r.name, FONT.label, { wrap: CW - WALL - 8 });
        label.anchor.set(0.5, 1);
        label.position.set(CW / 2, LABEL_Y);
        cell.addChild(label);
        makeInteractive(cell, r);
        contents.addChild(cell);
      }
    }

    // --- walls: outer boundary + known cells' sides
    const w = lab.cols * CW;
    const h = lab.rows * CH;
    const wallTint = th.wall;
    const band = (x: number, y: number, length: number, horizontal: boolean) => {
      if (length <= 0) return;
      walls.addChild(wallStrip(x, y, length, horizontal, wallTint, lab.theme));
      if (horizontal) faces.addChild(wallFace(x, y, length, th, lab.theme));
    };
    band(lab.ox, lab.oy, w, true);
    band(lab.ox, lab.oy + h, w, true);
    band(lab.ox, lab.oy, h, false);
    band(lab.ox + w, lab.oy, h, false);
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
            if (inside) band(x1, y1, horizontal ? x2 - x1 : y2 - y1, horizontal);
            continue;
          }
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          if (horizontal) {
            band(x1, y1, mx - DOOR / 2 - x1, true);
            band(mx + DOOR / 2, y1, x2 - mx - DOOR / 2, true);
          } else {
            band(x1, y1, my - DOOR_V / 2 - y1, false);
            band(x1, my + DOOR_V / 2, y2 - my - DOOR_V / 2, false);
          }
          overlays.push(arch(mx, my, horizontal, th, lab.theme));
          if (isBossExit) {
            // corridor to the alcove: floor + wall strips above and below
            const corridor = floorFill({ x: x1, y: my - DOOR / 2, w: lab.alcove.x - x1, h: DOOR }, `${lab.id}:corridor`, th.floor, lab.theme);
            floors.addChild(corridor);
            band(x1 + WALL / 2, my - DOOR / 2 - WALL / 2, lab.alcove.x - x1 - WALL / 2, true);
            band(x1 + WALL / 2, my + DOOR / 2 + WALL / 2, lab.alcove.x - x1 - WALL / 2, true);
          }
          if (edge?.door) {
            const d = sprite(edge.door.open ? 'door_open' : 'door_closed');
            d.anchor.set(0.5, 1);
            // a door stands in the arch: at the bottom of the face for horizontal walls
            d.position.set(mx, horizontal ? my + WALL / 2 + FACE - 2 : my + DOOR_V / 2 - 4);
            overlays.push(d);
            const l = text(edge.door.open ? 'open' : `${edge.door.key.replace('key:', '')} key`, edge.door.open ? FONT.dim : FONT.plain);
            l.anchor.set(0.5, 0);
            l.position.set(mx, horizontal ? my + WALL / 2 + FACE + 2 : my + DOOR_V / 2 + 2);
            overlays.push(l);
          }
          if (edge?.oneWay) {
            const a = new Graphics();
            a.moveTo(-9, -8).lineTo(9, 0).lineTo(-9, 8).closePath().fill({ color: 0xffff00 }).stroke({ width: 2, color: 0x000000 });
            a.position.set(mx, my);
            a.rotation = Math.atan2(dy, dx) + (edge.from === r.id ? 0 : Math.PI);
            overlays.push(a);
          }
        }
      }
    }
    for (const ov of overlays) contents.addChild(ov);

    // --- boss alcove (structure always visible; content once the boss room is known)
    const a = lab.alcove;
    floors.addChild(floorFill(a, `${lab.id}:alcove`, bossRoom ? th.alcove : th.fog, lab.theme, bossRoom ? 0.7 : 0.34));
    band(a.x, a.y, a.w, true);
    band(a.x, a.y + a.h, a.w, true);
    band(a.x + a.w, a.y, a.h, false);
    if (exitRow !== undefined) {
      const my = lab.oy + exitRow * CH + CH / 2;
      band(a.x, a.y, my - DOOR_V / 2 - a.y, false);
      band(a.x, my + DOOR_V / 2, a.y + a.h - my - DOOR_V / 2, false);
    } else band(a.x, a.y, a.h, false);
    const alc = new Container();
    alc.position.set(a.x, a.y);
    const bossTitle = text('! BOSS !', FONT.title, { size: FONT_SIZE * 2 });
    bossTitle.anchor.set(0.5, 0);
    bossTitle.position.set(a.w / 2, WALL);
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
      const name = text(bossRoom.name, FONT.label, { wrap: a.w - WALL - 8 });
      name.anchor.set(0.5, 0);
      name.position.set(a.w / 2, feet + 12);
      alc.addChild(name);
      if (bossRoom.task) {
        const task = text(bossRoom.task.title, FONT.plain, { wrap: a.w - WALL - 8 });
        task.anchor.set(0.5, 0);
        task.position.set(a.w / 2, feet + 12 + name.height + 8);
        alc.addChild(task);
      }
      alc.hitArea = { contains: (px, py) => px >= WALL / 2 && py >= WALL / 2 && px <= a.w - WALL / 2 && py <= a.h - WALL / 2 };
      makeInteractive(alc, bossRoom);
    }
    const next = text(li + 1 < labs.length ? 'then on to the\nnext labyrinth >' : 'then claim\nthe prize >', FONT.dim);
    next.anchor.set(0.5, 1);
    next.position.set(a.w / 2, a.h - WALL);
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
    frames.roundRect(a.x + WALL / 2 + 4, a.y + WALL / 2 + 4, a.w - WALL - 8, a.h - WALL - 8, 4).stroke({ width: isCurrent ? 4 : 3, color });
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
      plateC.position.set(a.x + a.w / 2 + off, a.y + WALL / 2 + 4);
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
