import { useEffect, useRef } from 'react';
import { Application, Container, Graphics, Sprite, Text, TextStyle } from 'pixi.js';
import type { RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { loadSheet, pick, T, tile, TILE } from './tiles';

/** Board geometry: each room is a 3×3 tile block on a grid with one grid unit = UNIT px. */
const SCALE = 3;
const TP = TILE * SCALE; // tile pixels
const ROOM = 3 * TP; // room block size
const UNIT = 5 * TP; // grid spacing between room origins

export interface PixiBoardProps {
  view: TeamView;
  teams: TeamToken[];
  myTeamId: string;
  onMove: (to: string) => void;
}

interface Scene {
  app: Application;
  world: Container;
  layer: Container;
}

const style = (size: number, fill = '#e8d9b0') =>
  new TextStyle({ fontFamily: 'ui-monospace, "Courier New", monospace', fontSize: size, fill, fontWeight: 'bold', stroke: { color: '#14110f', width: 4 } });

/** PixiJS rendering of the fogged view. Rebuilds the scene on every view change (boards are small). */
export function PixiBoard({ view, teams, myTeamId, onMove }: PixiBoardProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const latest = useRef<PixiBoardProps>({ view, teams, myTeamId, onMove });
  const centeredOnce = useRef(false);

  // One Application per mounted component. Async init + StrictMode double-mount are handled with a cancelled flag.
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
    latest.current = { view, teams, myTeamId, onMove };
    if (sceneRef.current) draw(sceneRef.current, latest.current, centeredOnce);
  }, [view, teams, myTeamId, onMove]);

  return <div ref={hostRef} className="pixi-host" />;
}

function roomOrigin(r: { x: number; y: number }) {
  return { x: r.x * UNIT, y: r.y * UNIT };
}
function roomCenter(r: { x: number; y: number }) {
  const o = roomOrigin(r);
  return { x: o.x + ROOM / 2, y: o.y + ROOM / 2 };
}

function draw(scene: Scene, props: PixiBoardProps, centeredOnce: { current: boolean }) {
  const { view, teams, myTeamId, onMove } = props;
  const { layer, app, world } = scene;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const byId = new Map(view.rooms.map((r) => [r.id, r]));
  const moves = new Map(view.state.moves.map((m) => [m.to, m]));

  // corridors first (under rooms)
  const corridors = new Graphics();
  for (const e of view.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const ca = roomCenter(a);
    const cb = roomCenter(b);
    const known = a.visited || b.visited;
    corridors.moveTo(ca.x, ca.y).lineTo(cb.x, cb.y).stroke({ width: TP, color: known ? 0x3a2a1a : 0x241a12, alpha: 1 });
    corridors.moveTo(ca.x, ca.y).lineTo(cb.x, cb.y).stroke({ width: TP - 12, color: known ? 0x5a4632 : 0x2e2318 });
  }
  layer.addChild(corridors);

  // corridor decorations: doors and one-way arrows
  for (const e of view.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const ca = roomCenter(a);
    const cb = roomCenter(b);
    const mx = (ca.x + cb.x) / 2;
    const my = (ca.y + cb.y) / 2;
    if (e.door) {
      const s = new Sprite(tile(e.door.open ? T.doorOpen : T.doorClosed));
      s.scale.set(SCALE);
      s.anchor.set(0.5);
      s.position.set(mx, my);
      layer.addChild(s);
      const label = new Text({ text: e.door.open ? 'open' : `${e.door.key.replace('key:', '')} key`, style: style(14, e.door.open ? '#8fd18f' : '#ffb000') });
      label.anchor.set(0.5, 0);
      label.position.set(mx, my + TP / 2 + 2);
      layer.addChild(label);
    }
    if (e.oneWay) {
      const ang = Math.atan2(cb.y - ca.y, cb.x - ca.x);
      const arrow = new Graphics();
      arrow.moveTo(-10, -8).lineTo(8, 0).lineTo(-10, 8).closePath().fill({ color: 0xffb000 });
      arrow.position.set(mx, my);
      arrow.rotation = ang;
      layer.addChild(arrow);
    }
  }

  // rooms
  for (const r of view.rooms) {
    const g = new Container();
    const o = roomOrigin(r);
    g.position.set(o.x, o.y);
    const dim = !r.visited;
    for (let ty = 0; ty < 3; ty++) {
      for (let tx = 0; tx < 3; tx++) {
        const floorVariants = r.kind === 'boss' ? T.floorTan : T.floor;
        const s = new Sprite(tile(pick(floorVariants, `${r.id}:${tx}:${ty}`)));
        s.scale.set(SCALE);
        s.position.set(tx * TP, ty * TP);
        g.addChild(s);
      }
    }
    // top wall strip
    for (let tx = 0; tx < 3; tx++) {
      const w = new Sprite(tile(tx === 1 ? T.wallTop2 : T.wallTop));
      w.scale.set(SCALE);
      w.position.set(tx * TP, -TP / 2);
      g.addChild(w);
    }
    // centrepiece
    const centre = r.kind === 'chest' ? (r.chest?.emptied ? T.chestOpen : T.chestClosed) : r.kind === 'boss' ? T.skull : r.kind === 'start' ? T.stairs : null;
    if (centre !== null) {
      const c = new Sprite(tile(centre));
      c.scale.set(SCALE);
      c.position.set(TP, TP);
      g.addChild(c);
    }
    if (!r.visited) {
      const q = new Text({ text: '?', style: style(40, '#ffb000') });
      q.anchor.set(0.5);
      q.position.set(ROOM / 2, ROOM / 2);
      g.addChild(q);
    }
    // frame: current room glows; enterable rooms pulse gold; locked shows red
    const frame = new Graphics();
    const move = moves.get(r.id);
    const isCurrent = r.id === view.state.currentRoom;
    const color = isCurrent ? 0xffb000 : move && !move.blocked ? 0x8fd18f : move?.blocked === 'locked' ? 0xc0392b : 0x2b1f16;
    frame.rect(-3, -3, ROOM + 6, ROOM + 6).stroke({ width: isCurrent ? 6 : 4, color });
    g.addChild(frame);
    // name
    const name = new Text({ text: r.name, style: style(16) });
    name.anchor.set(0.5, 0);
    name.position.set(ROOM / 2, ROOM + 6);
    g.addChild(name);
    if (r.task && r.visited) {
      const done = view.state.currentRoom === r.id ? view.state.currentRoomDone : true;
      const t = new Text({ text: done && r.id !== view.state.currentRoom ? '✓' : r.task.title, style: style(12, done ? '#8fd18f' : '#e8d9b0') });
      t.anchor.set(0.5, 0);
      t.position.set(ROOM / 2, ROOM + 26);
      g.addChild(t);
    }
    g.alpha = dim ? 0.55 : 1;
    if (move) {
      g.eventMode = 'static';
      g.cursor = move.blocked ? 'not-allowed' : 'pointer';
      g.on('pointertap', () => {
        if (!move.blocked) onMove(r.id);
      });
    }
    layer.addChild(g);
  }

  // team tokens (only for rooms we can see)
  const perRoom = new Map<string, TeamToken[]>();
  for (const t of teams) {
    if (!byId.has(t.room)) continue;
    perRoom.set(t.room, [...(perRoom.get(t.room) ?? []), t]);
  }
  for (const [roomId, list] of perRoom) {
    const r = byId.get(roomId)!;
    const c = roomCenter(r);
    list.forEach((t, i) => {
      const token = new Container();
      const off = (i - (list.length - 1) / 2) * 44;
      token.position.set(c.x + off, c.y - 10);
      const ring = new Graphics();
      ring.circle(0, 0, 18).fill({ color: parseInt(t.color.replace('#', ''), 16) || 0x888888 }).stroke({ width: 3, color: t.teamId === myTeamId ? 0xffffff : 0x14110f });
      token.addChild(ring);
      const letter = new Text({ text: t.name.replace(/^team\s+/i, '').slice(0, 1).toUpperCase(), style: style(18, '#14110f') });
      letter.anchor.set(0.5);
      token.addChild(letter);
      layer.addChild(token);
    });
  }

  if (!centeredOnce.current) {
    const cur = byId.get(view.state.currentRoom);
    if (cur) {
      const c = roomCenter(cur);
      world.scale.set(0.6);
      world.position.set(app.screen.width / 2 - c.x * 0.6, app.screen.height / 2 - c.y * 0.6);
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
    // a drag must not count as a tap on a room
    if (moved) app.stage.eventMode = 'none';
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
