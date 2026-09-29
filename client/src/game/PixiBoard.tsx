import { useEffect, useRef } from 'react';
import { Application, BitmapText, Container, Graphics, type Sprite, type Ticker, TilingSprite } from 'pixi.js';
import type { LabyrinthTheme, RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { DEFAULT_THEME, fogTexture, FONT, FONT_SIZE, hasArt, heroFor, loadArt, sprite, THEMES } from './art';
import { CELL, CONTENT_ART, FLOOR_RECT, FLOORS, GAP, PITCH, roomParts, WEAR } from './roomKit';

import { mazeLayout, type MazeCell } from './mazeLayout';
import { enemyFor, enemySprite } from './enemies';
import { cloudRects, FOG, fogCells, veilRects } from './fog';

const KIT_ART = [...FLOORS, ...WEAR.map((d) => d.name), ...CONTENT_ART];

/**
 * Grid renderer for the modular room kit (epic "Modular Egyptian Maze Room System", owner, 2026-09-28;
 * spec in art/ROOM-KIT.md). A cell is ASSEMBLED from parts, never a painted whole: floor variant,
 * four wall strips, four corners, door pieces on open sides, 0–3 wear overlays. Parts arrive one at a
 * time (each judged on the board before the next is generated): until a part exists it is a flat
 * placeholder rectangle. Three fog states: unknown (dimmed to a silhouette, no label),
 * known-but-unvisited (dim, label + ?), visited (full). Rebuilt from scratch on every view change.
 */
const CW = CELL; // 160 (art/ROOM-KIT.md; geometry lives in roomKit.ts)
const CH = CELL;
const FLOOR_TOP = FLOOR_RECT.y;
const FLOOR_BOTTOM = FLOOR_RECT.y + FLOOR_RECT.h;
const FLOOR_LEFT = FLOOR_RECT.x;
const FLOOR_RIGHT = FLOOR_RECT.x + FLOOR_RECT.w;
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
const WALL_PLACEHOLDER = 0x3a2c18; // flat band under the wall strips (shows through until every part exists)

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
  /** the fog-of-war cloud animation, replaced on every draw */
  fogTick?: (t: Ticker) => void;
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
    const gridW = cols * PITCH - GAP; // cells at the corridor pitch, no gap after the last one
    const gridH = rows * PITCH - GAP;
    const plate = { x: ox - PAD, y: oy - PAD - TITLE_H, w: gridW + CORRIDOR + ALCOVE_W + 2 * PAD, h: gridH + 2 * PAD + TITLE_H };
    const alcove = { x: ox + gridW + CORRIDOR, y: oy + CH / 2, w: ALCOVE_W, h: (rows - 1) * PITCH };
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

/**
 * One cell of the room kit, tinted down for fog (`dim` 1 = visited): the parts from `roomParts()`
 * (floor, walls, corners, doors) and its wear overlays (`overlayParts()`) as sprites over a flat
 * placeholder band; a part whose art does not exist yet is skipped so the placeholder shows through.
 */
/**
 * The room-content layer (content-kit ticket 10): independent of the room shell, drawn from `cell.config` /
 * `cell.content` — sprites on their lane contact points (placement rules) and the label (label rules).
 * Swap a sprite name in the config and nothing else changes.
 */
function roomContent(o: { x: number; y: number }, dim: number, cell: MazeCell): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  for (const part of cell.content) {
    if (!hasArt(part.name)) continue;
    const sp = sprite(part.name);
    sp.position.set(part.x, part.y);
    sp.tint = darken(0xffffff, dim);
    c.addChild(sp);
  }
  c.hitArea = { contains: (px, py) => px >= FLOOR_LEFT && py >= FLOOR_TOP && px <= FLOOR_RIGHT && py <= FLOOR_BOTTOM };
  // no '?' marker for known-but-unvisited rooms any more: the fog-of-war veil is what says "not entered yet" (owner, 2026-09-29)
  if (cell.config.label) {
    const label = text(cell.config.label, FONT.label, { wrap: CW - 40 });
    label.anchor.set(0.5, 1);
    label.position.set(CW / 2, LABEL_Y);
    c.addChild(label);
  }
  return c;
}

/** relative drift speed and alpha per cloud layer (back → front); everything else comes from FOG */
const FOG_LAYER_SPEED = [0.5, 1, 1.7];
const FOG_LAYER_ALPHA = [0.9, 0.7, 0.55];

/**
 * The cloud fog of one labyrinth (fog-of-war ticket 2): an opaque charcoal base plus up to FOG.cloudLayers tiling mist
 * layers, all masked to the hidden cells (+ half gaps), so the mist is one mass that ends exactly where the hidden
 * area ends. The TilingSprites are returned in `clouds` for the ticker to drift.
 */
function cloudFog(lab: LabLayout, rects: Rect[], clouds: TilingSprite[]): Container {
  const c = new Container();
  if (rects.length === 0) return c;
  const mask = new Graphics();
  for (const r of rects) mask.rect(lab.ox + r.x, lab.oy + r.y, r.w, r.h).fill(0xffffff);
  c.addChild(mask);
  c.mask = mask;
  const x0 = lab.ox - GAP / 2, y0 = lab.oy - GAP / 2, w = lab.cols * PITCH, h = lab.rows * PITCH;
  c.addChild(new Graphics().rect(x0, y0, w, h).fill({ color: FOG.cloudTint, alpha: FOG.cloudOpacity }));
  for (let i = 0; i < FOG.cloudLayers; i++) {
    const texture = fogTexture(i);
    if (!texture) break;
    const ts = new TilingSprite({ texture, width: w, height: h });
    ts.position.set(x0, y0);
    ts.tilePosition.set(i * 37, i * 53); // layers start out of phase so their shapes never line up
    ts.tint = 0xffffff;
    clouds.push(ts);
    c.addChild(ts);
  }
  return c;
}

function roomCell(o: { x: number; y: number }, th: (typeof THEMES)[LabyrinthTheme], dim: number, cell: MazeCell): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  const walls = new Graphics();
  walls.rect(0, 0, CW, CH).fill({ color: darken(WALL_PLACEHOLDER, dim) });
  walls.rect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RECT.w, FLOOR_RECT.h).fill({ color: darken(th.floor, dim) });
  c.addChild(walls);
  for (const part of [...roomParts(cell), ...cell.overlays]) {
    if (!hasArt(part.name)) continue;
    const p = sprite(part.name);
    p.position.set(part.x, part.y);
    p.tint = darken(0xffffff, dim);
    c.addChild(p);
  }
  return c;
}

function draw(scene: Scene, props: PixiBoardProps, centeredOnce: { current: boolean }) {
  const { view, teams, myTeamId, onMove, revealAll } = props;
  const { layer, app, world } = scene;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const labs = layouts(view);
  const byPos = new Map(view.rooms.map((r) => [`${r.labyrinth}:${r.x},${r.y}`, r]));
  const byId = new Map(view.rooms.map((r) => [r.id, r]));
  const moves = new Map(view.state.moves.map((m) => [m.to, m]));
  const cur = view.state.currentRoom;
  const edgeBetween = (a: string, b: string) => view.edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const known = (r: RoomView | undefined) => !!r && (r.visited || !!revealAll);
  const cellOrigin = (lab: LabLayout, x: number, y: number) => ({ x: lab.ox + x * PITCH, y: lab.oy + y * PITCH });

  const plates = new Container();
  const rooms = new Container();
  const contents = new Container();
  const veil = new Graphics(); // fog of war (art/FOG-OF-WAR.md): the adjacent-room veil and the cloud fog are their own layers above rooms + contents, below the UI (frames, tokens, chrome)
  const fog = new Container();
  const clouds: TilingSprite[] = []; // animated by the fog ticker below
  if (scene.fogTick) app.ticker.remove(scene.fogTick);
  const frames = new Graphics();
  const tokens = new Container();
  const chrome = new Container();
  layer.addChild(plates, rooms, contents, veil, fog, frames, tokens, chrome);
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

    // --- the maze: per-cell room data + corridors from the edges the client knows (mazeLayout, tested)
    const labRooms = view.rooms.filter((r) => r.labyrinth === lab.id && r.kind !== 'boss').map((r) => { const kind = enemyFor(r.task?.title); return kind ? { ...r, enemy: enemySprite(kind) } : r; });
    const maze = mazeLayout(lab.id, lab.cols, lab.rows, labRooms, view.edges, (id) => known(byId.get(id)), KIT_ART.filter((n) => hasArt(n)));

    // --- fog of war (v2): visibility per cell relative to the current room; hidden cells are not drawn at all and get
    // the cloud cover, adjacent cells are drawn and veiled, visible / discovered cells are drawn plain
    const visibility = fogCells(maze, cur);
    const visibilityAt = new Map(visibility.map((c) => [`${c.x},${c.y}`, c.visibility]));
    for (const vr of veilRects(visibility)) veil.rect(lab.ox + vr.x, lab.oy + vr.y, vr.w, vr.h).fill({ color: FOG.veilTint, alpha: FOG.veilOpacity });
    fog.addChild(cloudFog(lab, cloudRects(visibility), clouds));

    // --- cells: floor + wall bands each
    for (const mc of maze.cells) {
      {
        const { x, y } = mc;
        const r = byPos.get(`${lab.id}:${x},${y}`);
        const o = cellOrigin(lab, x, y);
        if (visibilityAt.get(`${x},${y}`) === 'hidden') continue; // under the clouds: no silhouette, no sprites
        const dim = 1; // the veil / clouds do the darkening now
        rooms.addChild(roomCell(o, th, dim, mc));
        if (!r) continue;
        anchors.set(r.id, { x: o.x, y: o.y, w: CW, h: CH });
        const cell = roomContent(o, dim, mc);
        makeInteractive(cell, r);
        contents.addChild(cell);
      }
    }

    // --- corridors in the gaps: one per connected pair with a known end (corridor-kit) + its wear; empty gap otherwise
    for (const c of maze.corridors) {
      const o = cellOrigin(lab, c.x, c.y);
      for (const part of c.parts) {
        if (!hasArt(part.name)) continue;
        const p = sprite(part.name);
        p.position.set(o.x + part.x, o.y + part.y);
        p.tint = darken(0xffffff, 1); // brightness comes from the veil / cloud layers above, not from the corridor
        rooms.addChild(p);
      }
    }

    // --- edge markers on known cells: door keys and one-way arrows (gameplay info only, no art yet)
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r || !known(r)) continue;
        const o = cellOrigin(lab, x, y);
        const sides: [dx: number, dy: number, mx: number, my: number][] = [
          [1, 0, o.x + CW + GAP / 2, o.y + CH / 2],
          [0, 1, o.x + CW / 2, o.y + CH + GAP / 2],
        ];
        for (const [dx, dy, mx, my] of sides) {
          const neighbour = byPos.get(`${lab.id}:${x + dx},${y + dy}`);
          const edge = neighbour ? edgeBetween(r.id, neighbour.id) : undefined;
          if (!edge) continue;
          if (edge.door) {
            const l = text(edge.door.open ? 'open' : `${edge.door.key.replace('key:', '')} key`, edge.door.open ? FONT.dim : FONT.label); // a locked door's key is a label (content-kit 9)
            l.anchor.set(0.5, 0.5);
            l.position.set(mx, my);
            contents.addChild(l);
            if (!edge.door.open && hasArt('content_key_01')) { // the key sprite marks the locked door (content-kit 5 / 10)
              const k = sprite('content_key_01');
              k.anchor.set(0.5, 1);
              k.position.set(mx, my - FONT_SIZE / 2 - 2);
              contents.addChild(k);
            }
          }
          if (edge.oneWay) { // one-way passage: the kit marker (marker-kit 1), pointing along the allowed direction
            const ar = sprite('ui_marker_oneway_01');
            ar.anchor.set(0.5, 0.5);
            ar.position.set(mx, my + (edge.door ? FONT_SIZE : 0)); // below the key label when the door has one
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
      const cy = lab.oy + exitRow * PITCH + CH / 2;
      ground.rect(lab.ox + lab.cols * PITCH - GAP, cy - 20, CORRIDOR, 40).fill({ color: PASSAGE });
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
      const wy = lab.oy + (lab.rows * PITCH - GAP) / 2;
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

  // --- fog-of-war clouds: slow drift, each layer at its own speed, a slight vertical roll, a subtle opacity swell
  if (clouds.length) {
    let t = 0;
    const tick = (ticker: Ticker) => {
      t += ticker.deltaMS / 1000;
      clouds.forEach((c, i) => {
        const k = FOG_LAYER_SPEED[i % FOG_LAYER_SPEED.length]!;
        c.tilePosition.x = (t * FOG.cloudSpeed * k) % c.texture.width;
        c.tilePosition.y = Math.sin(t * 0.12 * k + i) * 6 * FOG.cloudDrift;
        c.alpha = FOG_LAYER_ALPHA[i % FOG_LAYER_ALPHA.length]! * FOG.cloudOpacity * (1 + 0.06 * FOG.cloudDrift * Math.sin(t * 0.3 + i * 2));
      });
    };
    scene.fogTick = tick;
    app.ticker.add(tick);
  }

  // --- frames for current / enterable / locked (around the floor of the room)
  for (const r of view.rooms) {
    const a = anchors.get(r.id);
    if (!a) continue;
    const move = moves.get(r.id);
    const isCurrent = r.id === cur;
    if (!isCurrent && !move) continue;
    if (!isCurrent && move && !move.blocked) continue; // reachable rooms get no frame (owner, 2026-09-29: the green outline reads as noise); they stay clickable
    const color = isCurrent ? 0xffb000 : move?.blocked === 'locked' ? 0xc0392b : 0x5a4632;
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
