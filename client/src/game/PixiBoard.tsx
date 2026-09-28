import { useEffect, useRef } from 'react';
import { Application, BitmapText, Container, Graphics, type Sprite } from 'pixi.js';
import type { LabyrinthTheme, RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { DEFAULT_THEME, FONT, FONT_SIZE, hasArt, heroFor, loadArt, sprite, THEMES, TILE } from './art';

/**
 * Grid renderer for the modular room kit (epic "Modular Egyptian Maze Room System", owner, 2026-09-28;
 * spec in art/ROOM-KIT.md). A cell is ASSEMBLED from parts, never a painted whole: floor variant,
 * four wall strips, four corners, door pieces on open sides, 0–3 wear overlays. Parts arrive one at a
 * time (each judged on the board before the next is generated): until a part exists it is a flat
 * placeholder rectangle. Three fog states: unknown (dimmed to a silhouette, no label),
 * known-but-unvisited (dim, label + ?), visited (full). Rebuilt from scratch on every view change.
 */
const CW = 5 * TILE; // 160 cell width  (art/ROOM-KIT.md: 80×80 authored, ×2)
const CH = 5 * TILE; // 160 cell height
const WALL_TOP = 24; // the decorative top band (owner 2026-09-28: 32 was too heavy, −25%)
const WALL = 16; // left / right / bottom strips
const FLOOR_TOP = WALL_TOP;
const FLOOR_BOTTOM = CH - WALL;
const FLOOR_LEFT = WALL;
const FLOOR_RIGHT = CW - WALL;
const LABEL_Y = FLOOR_BOTTOM - 8; // label baseline (two lines of 16px fit above it)
const FEET_Y = FLOOR_BOTTOM - 2 * FONT_SIZE - 8; // where a token stands (tall sprites overlap the top band)
const PAD = 48; // plate padding around the grid
const TITLE_H = 48; // title band on top of the plate
const CORRIDOR = 96; // grid → boss alcove
const ALCOVE_W = CW;
const PLATE_GAP = 32;
const WIN_W = 220;
const PASSAGE = 0x15100b; // corridor / alcove ground until they get their own art (board-plates-and-bosses)
const LABYRINTHS_SHOWN = 1; // the room look is being worked out on ToA alone (owner, 2026-09-28); 3 shows all
const FLOORS = ['floor_base_01', 'floor_base_02', 'floor_base_03']; // room-kit tickets 1–2; a 128×128 floor sits under the walls
const WALL_PLACEHOLDER = 0x3a2c18; // flat band where the wall strips go until they exist (tickets 3–6)
const WALL_TOP_ART = 'wall_top_01'; // room-kit ticket 3: 128×24 strip between the top corners
const WALL_SIDE_ART = ['wall_left_01', 'wall_right_01'] as const; // room-kit ticket 4: 16×120 strips beside the floor
const WALL_BOTTOM_ART = 'wall_bottom_01'; // room-kit ticket 5: 128×16 strip over the floor's last rows
const CORNER_ART = ['corner_tl_01', 'corner_tr_01', 'corner_bl_01', 'corner_br_01'] as const; // room-kit ticket 6
// room-kit ticket 7: door pieces drawn over the middle of a wall strip on a connected side (art/ROOM-KIT.md)
const DOORS: [dx: number, dy: number, name: string, x: number, y: number][] = [
  [0, -1, 'door_top_01', 56, 0],
  [0, 1, 'door_bottom_01', 56, CH - WALL],
  [-1, 0, 'door_left_01', 0, 60],
  [1, 0, 'door_right_01', CW - WALL, 60],
];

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

const darken = (color: number, f: number) => {
  const r = Math.round(((color >> 16) & 0xff) * f);
  const g = Math.round(((color >> 8) & 0xff) * f);
  const b = Math.round((color & 0xff) * f);
  return (r << 16) | (g << 8) | b;
};

/** FNV-1a: a stable per-room number so a room keeps its floor variant across renders. */
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** The floor variant a room gets (ticket 10 will own the full placement rules); undefined until any floor exists. */
function floorVariant(key: string): string | undefined {
  const have = FLOORS.filter((n) => hasArt(n));
  return have.length ? have[hash(key) % have.length] : undefined;
}

/**
 * One cell of the room kit, tinted down for fog (`dim` 1 = visited): the floor variant under flat
 * placeholder wall bands. Walls, corners, doors and overlays replace the placeholders as they arrive.
 */
function roomCell(o: { x: number; y: number }, th: (typeof THEMES)[LabyrinthTheme], dim: number, key: string): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  const floor = floorVariant(key);
  if (floor) {
    const f = sprite(floor);
    f.position.set(FLOOR_LEFT, FLOOR_TOP);
    f.tint = darken(0xffffff, dim);
    c.addChild(f);
  } else {
    c.addChild(new Graphics().rect(FLOOR_LEFT, FLOOR_TOP, CW - 2 * WALL, CH - WALL_TOP).fill({ color: darken(th.floor, dim) }));
  }
  const walls = new Graphics();
  walls.rect(0, 0, CW, WALL_TOP).rect(0, CH - WALL, CW, WALL).rect(0, 0, WALL, CH).rect(CW - WALL, 0, WALL, CH);
  walls.fill({ color: darken(WALL_PLACEHOLDER, dim) });
  c.addChild(walls);
  const part = (name: string, x: number, y: number) => {
    if (!hasArt(name)) return;
    const p = sprite(name);
    p.position.set(x, y);
    p.tint = darken(0xffffff, dim);
    c.addChild(p);
  };
  part(WALL_TOP_ART, WALL, 0);
  part(WALL_SIDE_ART[0], 0, WALL_TOP);
  part(WALL_SIDE_ART[1], CW - WALL, WALL_TOP);
  part(WALL_BOTTOM_ART, WALL, CH - WALL);
  part(CORNER_ART[0], 0, 0);
  part(CORNER_ART[1], CW - WALL, 0);
  part(CORNER_ART[2], 0, CH - WALL);
  part(CORNER_ART[3], CW - WALL, CH - WALL);
  return c;
}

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

  const plates = new Container();
  const rooms = new Container();
  const contents = new Container();
  const frames = new Graphics();
  const tokens = new Container();
  const chrome = new Container();
  layer.addChild(plates, rooms, contents, frames, tokens, chrome);
  if (import.meta.env.DEV) (window as unknown as { __rc?: unknown }).__rc = { world, layer }; // dev only: lets headless screenshots frame a region exactly
  const anchors = new Map<string, Rect>(); // room → world rect (for frames/tokens)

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

    // --- cells: floor + wall bands each, dimmed per fog state
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        const o = cellOrigin(lab, x, y);
        const state = !r ? 'unknown' : known(r) ? 'visited' : 'known';
        const dim = state === 'unknown' ? 0.34 : state === 'known' ? 0.55 : 1;
        rooms.addChild(roomCell(o, th, dim, r?.id ?? `${lab.id}:${x},${y}`));
        if (!r) continue;
        anchors.set(r.id, { x: o.x, y: o.y, w: CW, h: CH });
        const cell = new Container();
        cell.position.set(o.x, o.y);
        cell.hitArea = { contains: (px, py) => px >= FLOOR_LEFT && py >= FLOOR_TOP && px <= FLOOR_RIGHT && py <= FLOOR_BOTTOM };
        if (state === 'known') {
          const q = text('?', FONT.title, { size: FONT_SIZE * 2 });
          q.anchor.set(0.5, 1);
          q.position.set(CW / 2, FEET_Y);
          cell.addChild(q);
        }
        // label band (the per-task art comes with cell-task-illustrations)
        const label = text(r.name, FONT.label, { wrap: CW - 40 });
        label.anchor.set(0.5, 1);
        label.position.set(CW / 2, LABEL_Y);
        cell.addChild(label);
        makeInteractive(cell, r);
        contents.addChild(cell);
      }
    }

    // --- doorways on known cells: one door piece per connected side (the corridor between them is corridor-kit-04)
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r || !known(r)) continue;
        const o = cellOrigin(lab, x, y);
        for (const [dx, dy, name, px, py] of DOORS) {
          const neighbour = byPos.get(`${lab.id}:${x + dx},${y + dy}`);
          if (!neighbour || !edgeBetween(r.id, neighbour.id) || !hasArt(name)) continue;
          const d = sprite(name);
          d.position.set(o.x + px, o.y + py);
          rooms.addChild(d);
        }
      }
    }

    // --- edge markers on known cells: door keys and one-way arrows (gameplay info only, no art yet)
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r || !known(r)) continue;
        const o = cellOrigin(lab, x, y);
        const sides: [dx: number, dy: number, mx: number, my: number][] = [
          [1, 0, o.x + CW, o.y + CH / 2],
          [0, 1, o.x + CW / 2, o.y + CH],
        ];
        for (const [dx, dy, mx, my] of sides) {
          const neighbour = byPos.get(`${lab.id}:${x + dx},${y + dy}`);
          const edge = neighbour ? edgeBetween(r.id, neighbour.id) : undefined;
          if (!edge) continue;
          if (edge.door) {
            const l = text(edge.door.open ? 'open' : `${edge.door.key.replace('key:', '')} key`, edge.door.open ? FONT.dim : FONT.plain);
            l.anchor.set(0.5, 0.5);
            l.position.set(mx, my);
            contents.addChild(l);
          }
          if (edge.oneWay) {
            const ar = new Graphics();
            ar.moveTo(-9, -8).lineTo(9, 0).lineTo(-9, 8).closePath().fill({ color: 0xffff00 }).stroke({ width: 2, color: 0x000000 });
            ar.position.set(mx, my);
            ar.rotation = Math.atan2(dy, dx) + (edge.from === r.id ? 0 : Math.PI);
            contents.addChild(ar);
          }
        }
      }
    }

    // --- boss alcove + corridor: flat ground and text until board-plates-and-bosses
    const a = lab.alcove;
    const exitRow = bossRoom?.y;
    const ground = new Graphics();
    ground.roundRect(a.x, a.y, a.w, a.h, 6).fill({ color: bossRoom ? th.alcove : th.fog }).stroke({ width: 2, color: 0x000000, alpha: 0.6 });
    if (exitRow !== undefined) {
      const cy = lab.oy + exitRow * CH + CH / 2;
      ground.rect(lab.ox + lab.cols * CW, cy - 20, CORRIDOR, 40).fill({ color: PASSAGE });
    }
    rooms.addChild(ground);
    const alc = new Container();
    alc.position.set(a.x, a.y);
    const bossTitle = text('! BOSS !', FONT.title, { size: FONT_SIZE * 2 });
    bossTitle.anchor.set(0.5, 0);
    bossTitle.position.set(a.w / 2, 16);
    alc.addChild(bossTitle);
    if (bossRoom) {
      anchors.set(bossRoom.id, a);
      const feet = a.h * 0.45;
      if (!known(bossRoom)) {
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
      alc.hitArea = { contains: (px, py) => px >= 0 && py >= 0 && px <= a.w && py <= a.h };
      makeInteractive(alc, bossRoom);
    }
    const next = text(li + 1 < labs.length ? 'then on to the\nnext labyrinth >' : 'then claim\nthe prize >', FONT.dim);
    next.anchor.set(0.5, 1);
    next.position.set(a.w / 2, a.h - 10);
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
      const wy = lab.oy + (lab.rows * CH) / 2;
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

  // --- frames for current / enterable / locked (around the floor of the room)
  for (const r of view.rooms) {
    const a = anchors.get(r.id);
    if (!a) continue;
    const move = moves.get(r.id);
    const isCurrent = r.id === cur;
    if (!isCurrent && !move) continue;
    const color = isCurrent ? 0xffb000 : move && !move.blocked ? 0x8fd18f : move?.blocked === 'locked' ? 0xc0392b : 0x5a4632;
    const isCell = a.h === CH;
    const fx = a.x + (isCell ? FLOOR_LEFT : 0) + 2;
    const fy = a.y + (isCell ? FLOOR_TOP : 0) + 2;
    const fw = (isCell ? FLOOR_RIGHT - FLOOR_LEFT : a.w) - 4;
    const fh = (isCell ? FLOOR_BOTTOM - FLOOR_TOP : a.h) - 4;
    frames.roundRect(fx, fy, fw, fh, 4).stroke({ width: isCurrent ? 4 : 3, color });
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
      plateC.position.set(a.x + a.w / 2 + off, a.y + (a.h === CH ? 18 : 40));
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
