import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import type { RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { loadSheet, pick, T, tile, TILE } from './tiles';

/**
 * Grid renderer: each labyrinth is a cols×rows grid of cells drawn side by side. Unknown cells are
 * fog (dark), known cells show floor + task, visited cells show their walls/doorways, the boss room
 * hangs off the right edge. Rebuilt from scratch on every view change (boards are small).
 */
const SCALE = 2;
const TP = TILE * SCALE; // 32px tile
const CELL = 3 * TP; // 96px cell
const WALL = TP; // wall band thickness (one tile)
const GAP = 40; // doorway width
const LAB_GAP = 2.5 * CELL; // space between labyrinths (boss room lives in it)
const TITLE_H = 48;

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

const font = 'ui-monospace, "Courier New", monospace';
const style = (size: number, fill = '#e8d9b0', extra: Partial<ConstructorParameters<typeof TextStyle>[0] & object> = {}) =>
  new TextStyle({ fontFamily: font, fontSize: size, fill, fontWeight: 'bold', stroke: { color: '#14110f', width: 3 }, ...extra });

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
      await loadSheet();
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

interface LabLayout {
  id: string;
  name: string;
  cols: number;
  rows: number;
  ox: number;
  oy: number;
}

function layouts(view: TeamView): Map<string, LabLayout> {
  const map = new Map<string, LabLayout>();
  let ox = 0;
  for (const lab of view.board.labyrinths) {
    const cols = lab.grid?.cols ?? 7;
    const rows = lab.grid?.rows ?? 7;
    map.set(lab.id, { id: lab.id, name: lab.name, cols, rows, ox, oy: TITLE_H });
    ox += cols * CELL + LAB_GAP;
  }
  return map;
}

const cellOrigin = (lab: LabLayout, x: number, y: number) => ({ x: lab.ox + x * CELL, y: lab.oy + y * CELL });

function draw(scene: Scene, props: PixiBoardProps, centeredOnce: { current: boolean }) {
  const { view, teams, myTeamId, onMove, revealAll } = props;
  const { layer, app, world } = scene;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const labs = layouts(view);
  const byId = new Map(view.rooms.map((r) => [r.id, r]));
  const byPos = new Map(view.rooms.map((r) => [`${r.labyrinth}:${r.x},${r.y}`, r]));
  const moves = new Map(view.state.moves.map((m) => [m.to, m]));
  const edgeBetween = (a: string, b: string) => view.edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));

  // --- fog + outer walls per labyrinth
  for (const lab of labs.values()) {
    const title = new Text({ text: lab.name, style: style(22, '#ffb000') });
    title.position.set(lab.ox, 8);
    layer.addChild(title);
    const fog = new Graphics();
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const o = cellOrigin(lab, x, y);
        fog.rect(o.x, o.y, CELL, CELL).fill({ color: 0x120e0b }).stroke({ width: 1, color: 0x1f1813 });
      }
    }
    layer.addChild(fog);
  }

  // --- known cells
  const roomContainers = new Map<string, Container>();
  for (const r of view.rooms) {
    const lab = labs.get(r.labyrinth);
    if (!lab) continue;
    const isBoss = r.kind === 'boss';
    const o = cellOrigin(lab, r.x, r.y);
    if (isBoss) o.x += CELL * 0.5; // boss room floats in the gap right of the grid
    const g = new Container();
    g.position.set(o.x, o.y);
    // floor: 3×3 stone tiles
    for (let ty = 0; ty < 3; ty++) {
      for (let tx = 0; tx < 3; tx++) {
        const f = new Sprite(tile(pick(T.floor, `${r.id}:${tx}:${ty}`)));
        f.scale.set(SCALE);
        f.position.set(tx * TP, ty * TP);
        g.addChild(f);
      }
    }
    if (isBoss) {
      const tint = new Graphics();
      tint.rect(0, 0, CELL, CELL).fill({ color: 0x8b1a1a, alpha: 0.25 });
      g.addChild(tint);
    }
    // centrepiece
    const centre = r.kind === 'chest' ? (r.chest?.emptied ? T.chestOpen : T.chestClosed) : isBoss ? T.boss : r.kind === 'start' ? T.stairs : null;
    if (centre !== null) {
      const c = new Sprite(tile(centre));
      c.scale.set(SCALE);
      c.anchor.set(0.5, 0.5);
      c.position.set(CELL / 2, isBoss ? CELL * 0.4 : CELL * 0.36);
      g.addChild(c);
    }
    // label
    // every known cell shows its name: the server only sends cells the team is allowed to know
    const label = new Text({
      text: r.name,
      style: style(12, '#e8d9b0', { wordWrap: true, wordWrapWidth: CELL - 8, align: 'center', lineHeight: 14 }),
    });
    label.anchor.set(0.5, 1);
    label.position.set(CELL / 2, CELL - WALL / 2 - 2);
    g.addChild(label);
    if (!r.visited && !revealAll) {
      const q = new Text({ text: '?', style: style(30, '#ffb000') });
      q.anchor.set(0.5);
      q.position.set(CELL / 2, CELL * 0.3);
      g.addChild(q);
    }
    if (r.task && r.visited && r.id !== view.state.currentRoom) {
      const tick = new Text({ text: '✓', style: style(20, '#8fd18f') });
      tick.anchor.set(0.5);
      tick.position.set(CELL / 2, CELL * 0.3);
      g.addChild(tick);
    }
    g.alpha = r.visited || revealAll ? 1 : 0.7;
    const move = moves.get(r.id);
    if (move) {
      g.eventMode = 'static';
      g.cursor = move.blocked ? 'not-allowed' : 'pointer';
      g.on('pointertap', () => {
        if (!move.blocked) onMove(r.id);
      });
    }
    layer.addChild(g);
    roomContainers.set(r.id, g);
  }

  // --- walls and doorways (drawn above floors) as tile bands centred on cell borders
  const wallLayer = new Container();
  const doorSprites: Container[] = [];
  /** A wall band from (x1,y1) to (x2,y2) (axis-aligned), made of wall cap tiles. */
  const band = (x1: number, y1: number, x2: number, y2: number) => {
    const horizontal = y1 === y2;
    const len = horizontal ? x2 - x1 : y2 - y1;
    if (len <= 0) return;
    const n = Math.max(1, Math.round(len / TP));
    for (let i = 0; i < n; i++) {
      const sp = new Sprite(tile(T.wallCap));
      sp.scale.set(SCALE);
      sp.anchor.set(0.5);
      if (horizontal) sp.position.set(x1 + (i + 0.5) * (len / n), y1);
      else {
        sp.position.set(x1, y1 + (i + 0.5) * (len / n));
        sp.rotation = Math.PI / 2;
      }
      wallLayer.addChild(sp);
    }
  };
  const knownWall = (lab: LabLayout, x: number, y: number) => revealAll || byPos.get(`${lab.id}:${x},${y}`)?.visited;
  for (const lab of labs.values()) {
    const w = lab.cols * CELL;
    const h = lab.rows * CELL;
    // outer boundary
    band(lab.ox, lab.oy, lab.ox + w, lab.oy);
    band(lab.ox, lab.oy + h, lab.ox + w, lab.oy + h);
    band(lab.ox, lab.oy, lab.ox, lab.oy + h);
    band(lab.ox + w, lab.oy, lab.ox + w, lab.oy + h);
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r || !(revealAll || r.visited)) continue; // walls are only known for visited cells
        const o = cellOrigin(lab, x, y);
        // right and bottom sides only: the left/top ones are drawn by the neighbour or the boundary
        const sides: [dx: number, dy: number, x1: number, y1: number, x2: number, y2: number][] = [
          [1, 0, o.x + CELL, o.y, o.x + CELL, o.y + CELL],
          [0, 1, o.x, o.y + CELL, o.x + CELL, o.y + CELL],
          [-1, 0, o.x, o.y, o.x, o.y + CELL],
          [0, -1, o.x, o.y, o.x + CELL, o.y],
        ];
        for (const [dx, dy, x1, y1, x2, y2] of sides) {
          const nx = x + dx;
          const ny = y + dy;
          const inside = nx >= 0 && ny >= 0 && nx < lab.cols && ny < lab.rows;
          // a side shared with a visited neighbour is drawn once (by the right/bottom owner)
          if (inside && knownWall(lab, nx, ny) && (dx < 0 || dy < 0)) continue;
          const neighbour = byPos.get(`${lab.id}:${nx},${ny}`);
          const edge = neighbour ? edgeBetween(r.id, neighbour.id) : undefined;
          const isBossExit = dx === 1 && nx === lab.cols && view.edges.some((e) => (e.from === r.id || e.to === r.id) && byId.get(e.from === r.id ? e.to : e.from)?.kind === 'boss');
          if (!edge && !isBossExit) {
            if (inside) band(x1, y1, x2, y2);
            continue;
          }
          // doorway: wall with a gap in the middle
          const mx = (x1 + x2) / 2;
          const my = (y1 + y2) / 2;
          if (y1 === y2) {
            band(x1, y1, mx - GAP / 2, y1);
            band(mx + GAP / 2, y1, x2, y1);
          } else {
            band(x1, y1, x1, my - GAP / 2);
            band(x1, my + GAP / 2, x1, y2);
          }
          if (isBossExit) {
            // corridor to the boss room: re-open the boundary and lay floor
            const corridor = new Graphics();
            corridor.rect(x1 - WALL / 2, my - GAP / 2, CELL * 0.5 + WALL, GAP).fill({ color: 0x2b2118 });
            wallLayer.addChild(corridor);
          }
          if (edge?.door) {
            const sp = new Sprite(tile(edge.door.open ? T.doorOpen : T.doorClosed));
            sp.scale.set(1.5);
            sp.anchor.set(0.5);
            sp.position.set(mx, my);
            if (y1 !== y2) sp.rotation = Math.PI / 2;
            doorSprites.push(sp);
            const l = new Text({ text: edge.door.open ? 'open' : `${edge.door.key.replace('key:', '')} key`, style: style(10, edge.door.open ? '#8fd18f' : '#ffb000') });
            l.anchor.set(0.5, 0);
            l.position.set(mx, my + 26);
            doorSprites.push(l);
          }
          if (edge?.oneWay) {
            const a = new Graphics();
            a.moveTo(-8, -7).lineTo(8, 0).lineTo(-8, 7).closePath().fill({ color: 0xffb000 });
            a.position.set(mx, my);
            a.rotation = Math.atan2(dy, dx) + (edge.from === r.id ? 0 : Math.PI);
            doorSprites.push(a);
          }
        }
      }
    }
  }
  layer.addChild(wallLayer);
  for (const d of doorSprites) layer.addChild(d);

  // --- frames for current / enterable / locked
  const frames = new Graphics();
  for (const r of view.rooms) {
    const g = roomContainers.get(r.id);
    if (!g) continue;
    const move = moves.get(r.id);
    const isCurrent = r.id === view.state.currentRoom;
    if (!isCurrent && !move) continue;
    const color = isCurrent ? 0xffb000 : move && !move.blocked ? 0x8fd18f : move?.blocked === 'locked' ? 0xc0392b : 0x5a4632;
    frames.rect(g.position.x + 5, g.position.y + 5, CELL - 10, CELL - 10).stroke({ width: isCurrent ? 5 : 3, color });
  }
  layer.addChild(frames);

  // --- tokens (only in cells we know)
  const perRoom = new Map<string, TeamToken[]>();
  for (const t of teams) if (roomContainers.has(t.room)) perRoom.set(t.room, [...(perRoom.get(t.room) ?? []), t]);
  for (const [roomId, list] of perRoom) {
    const g = roomContainers.get(roomId)!;
    list.forEach((t, i) => {
      const token = new Container();
      const off = (i - (list.length - 1) / 2) * 30;
      token.position.set(g.position.x + CELL / 2 + off, g.position.y + CELL * 0.32);
      const ring = new Graphics();
      ring.circle(0, 0, 13).fill({ color: parseInt(t.color.replace('#', ''), 16) || 0x888888 }).stroke({ width: 3, color: t.teamId === myTeamId ? 0xffffff : 0x14110f });
      token.addChild(ring);
      const letter = new Text({ text: t.name.replace(/^team\s+/i, '').slice(0, 1).toUpperCase(), style: style(14, '#14110f', { stroke: { color: '#ffffff', width: 0 } }) });
      letter.anchor.set(0.5);
      token.addChild(letter);
      layer.addChild(token);
    });
  }

  if (!centeredOnce.current && revealAll) {
    // fit every labyrinth into the viewport
    let maxX = 0;
    let maxY = 0;
    for (const lab of labs.values()) {
      maxX = Math.max(maxX, lab.ox + lab.cols * CELL + LAB_GAP);
      maxY = Math.max(maxY, lab.oy + lab.rows * CELL);
    }
    const s = Math.min(app.screen.width / (maxX + 40), app.screen.height / (maxY + 40), 2.5);
    world.scale.set(s);
    world.position.set((app.screen.width - maxX * s) / 2 + 10, (app.screen.height - maxY * s) / 2);
    centeredOnce.current = true;
  } else if (!centeredOnce.current) {
    const cur = roomContainers.get(view.state.currentRoom);
    if (cur) {
      const s = 0.8;
      world.scale.set(s);
      world.position.set(app.screen.width / 2 - (cur.position.x + CELL / 2) * s, app.screen.height / 2 - (cur.position.y + CELL / 2) * s);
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
    const s = Math.min(2.5, Math.max(0.25, world.scale.x * factor));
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
