import { inShape, type Board, type DropTask, type Edge, type ItemType, type Labyrinth, type LabyrinthGrid, type LabyrinthTheme, type Room } from '@runecrawl/shared';

/**
 * Generates one grid labyrinth (a rectangle, or any shape given by `mask`): a perfect maze (recursive backtracker) plus a few loops,
 * chests on the deepest dead ends, locked shortcut doors on the walls that save the most steps, a teleport room in
 * one of the farthest rooms (the ONLY way to the boss room, which stands apart from the grid; boss-teleport-02).
 * Deterministic per seed so boards are reproducible.
 */
export interface GridSpec {
  id: string;
  name: string;
  theme?: LabyrinthTheme;
  cols: number;
  rows: number;
  /** The labyrinth's shape (board-layouts-01): one string per row, '#' = a room, '.' = none. Default: the full rectangle.
   * Must include the start and the boss exit cell, and be connected. */
  mask?: string[];
  /** The entrance cell (owner, 2026-09-30: any corner, for variety between labyrinths). Default (0, 0), top-left. */
  start?: { x: number; y: number };
  seed: number;
  /** Assigned to cells in BFS order from the start (easy → deep), cycling if short. */
  tasks: DropTask[];
  /** Chest contents, one entry per chest; placed on the deepest dead ends. */
  chests: ItemType[][];
  /** One locked shortcut door per key type. The matching key should be in one of the chests. */
  doorKeys: ItemType[];
  /** Extra openings added to the perfect maze so routes have choices. */
  loops: number;
  boss: { name: string; task: DropTask };
  /** Row the boss room is drawn beside (data only: the boss is reached by the teleport; default: middle row). */
  exitRow?: number;
}

export interface GridResult {
  labyrinth: Labyrinth;
  rooms: Room[];
  edges: Edge[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The teleport is placed among this share of rooms farthest from the start (by walking distance). */
export const TELEPORT_FAR_SHARE = 0.25;

export const cellId = (lab: string, x: number, y: number): string => `${lab}-${y}-${x}`;

export function gridLabyrinth(spec: GridSpec): GridResult {
  const { cols, rows, id } = spec;
  const grid: LabyrinthGrid = { cols, rows, ...(spec.mask ? { mask: spec.mask } : {}) };
  const [sx, sy] = [spec.start?.x ?? 0, spec.start?.y ?? 0];
  const rnd = mulberry32(spec.seed);
  const key = (x: number, y: number) => `${x},${y}`;
  const open = new Set<string>(); // "x1,y1|x2,y2" with the lexically smaller first
  const link = (x1: number, y1: number, x2: number, y2: number) => {
    const a = key(x1, y1);
    const b = key(x2, y2);
    open.add(a < b ? `${a}|${b}` : `${b}|${a}`);
  };
  const linked = (x1: number, y1: number, x2: number, y2: number) => {
    const a = key(x1, y1);
    const b = key(x2, y2);
    return open.has(a < b ? `${a}|${b}` : `${b}|${a}`);
  };
  const neighbours = (x: number, y: number) =>
    [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ].filter(([nx, ny]) => inShape(grid, nx!, ny!)) as [number, number][];

  // perfect maze
  const visited = new Set<string>([key(sx, sy)]);
  const stack: [number, number][] = [[sx, sy]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1]!;
    const options = neighbours(x, y).filter(([nx, ny]) => !visited.has(key(nx, ny)));
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nx, ny] = options[Math.floor(rnd() * options.length)]!;
    link(x, y, nx, ny);
    visited.add(key(nx, ny));
    stack.push([nx, ny]);
  }
  // loops
  let added = 0;
  let guard = 0;
  while (added < spec.loops && guard++ < 1000) {
    const x = Math.floor(rnd() * cols);
    const y = Math.floor(rnd() * rows);
    if (!inShape(grid, x, y)) continue;
    const cand = neighbours(x, y).filter(([nx, ny]) => !linked(x, y, nx, ny));
    if (!cand.length) continue;
    const [nx, ny] = cand[Math.floor(rnd() * cand.length)]!;
    link(x, y, nx, ny);
    added++;
  }

  // BFS distances from the start
  const dist = new Map<string, number>([[key(sx, sy), 0]]);
  const order: [number, number][] = [[sx, sy]];
  for (let i = 0; i < order.length; i++) {
    const [x, y] = order[i]!;
    for (const [nx, ny] of neighbours(x, y)) {
      if (linked(x, y, nx, ny) && !dist.has(key(nx, ny))) {
        dist.set(key(nx, ny), dist.get(key(x, y))! + 1);
        order.push([nx, ny]);
      }
    }
  }
  const degree = (x: number, y: number) => neighbours(x, y).filter(([nx, ny]) => linked(x, y, nx, ny)).length;

  // boss exit + chests on the deepest dead ends (never the exit cell or start)
  const exitRow = spec.exitRow ?? Math.floor(rows / 2);
  if (!inShape(grid, sx, sy)) throw new Error(`labyrinth ${id}: the start (${sx}, ${sy}) must lie in its shape`);
  const shapeSize = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => inShape(grid, x, y))).flat().filter(Boolean).length;
  if (order.length !== shapeSize) throw new Error(`labyrinth ${id}: its shape is not connected (${order.length} of ${shapeSize} cells reachable)`);
  const deadEnds = order.filter(([x, y]) => degree(x, y) === 1 && key(x, y) !== key(sx, sy)).sort((a, b) => dist.get(key(...b))! - dist.get(key(...a))!);
  const chestCells = new Map<string, ItemType[]>();
  spec.chests.forEach((contents, i) => {
    const cell = deadEnds[i];
    if (cell) chestCells.set(key(...cell), contents);
  });

  // the teleport: a random room among the ~25 % farthest from the start by walking distance (locked doors do not count
  // — they are added below), never the start or a chest (owner, 2026-09-30: it must not be found by luck)
  const ranked = [...order].sort((a, b) => dist.get(key(...b))! - dist.get(key(...a))!);
  const cutoff = dist.get(key(...ranked[Math.max(0, Math.round(order.length * TELEPORT_FAR_SHARE) - 1)]!))!; // ties at the cutoff count as far
  const far = ranked.filter(([x, y]) => dist.get(key(x, y))! >= cutoff && key(x, y) !== key(sx, sy) && !chestCells.has(key(x, y)));
  if (!far.length) throw new Error(`labyrinth ${id}: no room left for the teleport among the farthest ones`);
  const tp = far[Math.floor(rnd() * far.length)]!;
  const teleportCell = key(...tp);

  // locked shortcut doors: closed walls whose opening saves the most steps
  const doors: { a: [number, number]; b: [number, number]; key: ItemType }[] = [];
  for (const doorKey of spec.doorKeys) {
    let best: { a: [number, number]; b: [number, number]; gain: number } | null = null;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!inShape(grid, x, y)) continue;
        for (const [nx, ny] of neighbours(x, y)) {
          if (linked(x, y, nx, ny) || doors.some((d) => (d.a[0] === x && d.a[1] === y && d.b[0] === nx && d.b[1] === ny) || (d.b[0] === x && d.b[1] === y && d.a[0] === nx && d.a[1] === ny))) continue;
          const gain = Math.abs(dist.get(key(x, y))! - dist.get(key(nx, ny))!);
          if (!best || gain > best.gain) best = { a: [x, y], b: [nx, ny], gain };
        }
      }
    }
    if (best && best.gain >= 4) doors.push({ a: best.a, b: best.b, key: doorKey });
  }

  // rooms
  const rooms: Room[] = [];
  let taskIndex = 0;
  for (const [x, y] of order) {
    const k = key(x, y);
    const rid = cellId(id, x, y);
    if (k === key(sx, sy)) rooms.push({ id: rid, labyrinth: id, kind: 'start', name: 'Entrance', x, y });
    else if (k === teleportCell) rooms.push({ id: rid, labyrinth: id, kind: 'teleport', name: 'Teleport', x, y });
    else if (chestCells.has(k)) rooms.push({ id: rid, labyrinth: id, kind: 'chest', name: 'Chest', x, y, chest: { contents: chestCells.get(k)! } });
    else {
      const task = spec.tasks[taskIndex++ % spec.tasks.length]!;
      rooms.push({ id: rid, labyrinth: id, kind: 'task', name: task.title, x, y, task });
    }
  }
  const bossId = `${id}-boss`;
  rooms.push({ id: bossId, labyrinth: id, kind: 'boss', name: spec.boss.name, x: cols, y: exitRow, task: spec.boss.task });

  // edges
  const edges: Edge[] = [];
  for (const pair of open) {
    const [a, b] = pair.split('|') as [string, string];
    const [ax, ay] = a.split(',').map(Number) as [number, number];
    const [bx, by] = b.split(',').map(Number) as [number, number];
    edges.push({ from: cellId(id, ax, ay), to: cellId(id, bx, by) });
  }
  for (const d of doors) edges.push({ from: cellId(id, ...d.a), to: cellId(id, ...d.b), door: { key: d.key } });
  edges.push({ from: cellId(id, ...tp), to: bossId, teleport: true });

  return { labyrinth: { id, name: spec.name, ...(spec.theme ? { theme: spec.theme } : {}), entry: cellId(id, sx, sy), boss: bossId, grid }, rooms, edges };
}

/** Chains grid labyrinths into a board: boss(i) → entry(i+1). */
export function gridBoard(id: string, name: string, specs: GridSpec[]): Board {
  const parts = specs.map(gridLabyrinth);
  const rooms: Room[] = parts.flatMap((p) => p.rooms);
  const edges: Edge[] = parts.flatMap((p) => p.edges);
  parts.forEach((p, i) => {
    const next = parts[i + 1];
    if (next) edges.push({ from: p.labyrinth.boss, to: next.labyrinth.entry });
  });
  return { id, name, labyrinths: parts.map((p) => p.labyrinth), rooms: Object.fromEntries(rooms.map((r) => [r.id, r])), edges };
}
