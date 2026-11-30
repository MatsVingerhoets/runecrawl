import { BONE_RUNE, caFor, hallCanOffer, inShape, roll, VAULT_RUNE, type Board, type DropTask, type Edge, type EventRules, type ItemType, type Labyrinth, type LabyrinthGrid, type LabyrinthTheme, type Range, type Room, type RoomKind } from '@runecrawl/shared';

/**
 * Generates one grid labyrinth (a rectangle, or any shape given by `mask`): a perfect maze (recursive backtracker) plus a few loops,
 * chests on the deepest dead ends, a teleport room in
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
  /** Assigned to cells in BFS order from the start (easy → deep), cycling if short. Empty: the board's pool draw fills the
   * Monster Rooms (`gridBoard` with a pool, task-pool-02). */
  tasks: DropTask[];
  /** Chest contents, one entry per chest; placed on the deepest dead ends. */
  chests: ItemType[][];
  /** Extra openings added to the perfect maze so routes have choices. */
  loops: number;
  boss: { name: string; task: DropTask };
  /** Row the boss room is drawn beside (data only: the boss is reached by the teleport; default: middle row). */
  exitRow?: number;
  /**
   * The room-type distribution (room-types-02, `docs/DUNGEON-SYSTEMS.md` §7): extra chests (some mimics), special rooms,
   * and the hall. Without rules the labyrinth has only the fixed chests, the teleport and Monster Rooms.
   */
  rules?: GridRules;
  /** This labyrinth holds a crypt behind a crypt barrier (crypt-05; `gridBoard` sets it from `crypt.relics`). */
  crypt?: boolean;
  /** This labyrinth holds a Hall of Champions (`gridBoard` picks `ca.hall.perBoard` labyrinths; owner 2026-10-15: at least 2 over the board). */
  hall?: boolean;
}

export type GridRules = Pick<EventRules, 'rooms' | 'ca' | 'rewards' | 'crypt' | 'mimic'>;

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
export const TELEPORT_FAR_SHARE = 0.1; // portal-links-01 (owner 2026-11-01): was 0.25 — the Mossy Chambers' route came out at 15 rooms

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
  const unlink = (x1: number, y1: number, x2: number, y2: number) => {
    const a = key(x1, y1);
    const b = key(x2, y2);
    open.delete(a < b ? `${a}|${b}` : `${b}|${a}`);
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

  // the teleport: a random room among the ~10 % (TELEPORT_FAR_SHARE) farthest from the start by walking distance (locked doors do not count
  // — they are added below), never the start or a chest (owner, 2026-09-30: it must not be found by luck)
  const ranked = [...order].sort((a, b) => dist.get(key(...b))! - dist.get(key(...a))!);
  const cutoff = dist.get(key(...ranked[Math.max(0, Math.round(order.length * TELEPORT_FAR_SHARE) - 1)]!))!; // ties at the cutoff count as far
  const far = ranked.filter(([x, y]) => dist.get(key(x, y))! >= cutoff && key(x, y) !== key(sx, sy) && !chestCells.has(key(x, y)));
  if (!far.length) throw new Error(`labyrinth ${id}: no room left for the teleport among the farthest ones`);
  const tp = far[Math.floor(rnd() * far.length)]!;
  const teleportCell = key(...tp);

  // locked doors: only the vault / crypt gates `assignKinds` adds (the shortcut barriers are gone, owner 2026-10-15)
  const doors: { a: [number, number]; b: [number, number]; key: ItemType }[] = [];

  // room kinds (room-types-02): a separate random stream, so the maze, the fixed chests, the teleport and the doors
  // stay exactly what this seed always gave
  const special = spec.rules ? assignKinds(spec, spec.rules, { order, dist, teleportCell, startCell: key(sx, sy), chestCells, doors, key, linked, unlink, neighbours }) : new Map<string, SpecialCell>();

  // rooms
  const rooms: Room[] = [];
  let taskIndex = 0;
  for (const [x, y] of order) {
    const k = key(x, y);
    const rid = cellId(id, x, y);
    const extra = special.get(k);
    if (k === key(sx, sy)) rooms.push({ id: rid, labyrinth: id, kind: 'start', name: 'Entrance', x, y });
    else if (k === teleportCell) rooms.push({ id: rid, labyrinth: id, kind: 'teleport', name: 'Teleport', x, y });
    else if (chestCells.has(k)) rooms.push({ id: rid, labyrinth: id, kind: 'chest', name: 'Chest', x, y, chest: { contents: chestCells.get(k)!, ...(extra?.mimic ? { mimic: true } : {}), ...(extra?.mimicTask ? { mimicTask: extra.mimicTask } : {}) } });
    else if (extra && extra.kind !== 'chest') rooms.push({ id: rid, labyrinth: id, kind: extra.kind, name: KIND_NAME[extra.kind] ?? extra.kind, x, y, ...extra.fields });
    else if (!spec.tasks.length) rooms.push({ id: rid, labyrinth: id, kind: 'task', name: 'Monster Room', x, y }); // the board's pool draw fills it
    else {
      const task = spec.tasks[taskIndex++ % spec.tasks.length]!;
      rooms.push({ id: rid, labyrinth: id, kind: 'task', name: task.title, x, y, task });
    }
  }
  if (spec.rules) addCaBonuses(spec, spec.rules, rooms);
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
  // a door edge points INTO the room behind the door (the deeper one by walking distance), so a renderer knows which side is locked off
  for (const d of doors) { const [a, b] = dist.get(key(...d.a))! <= dist.get(key(...d.b))! ? [d.a, d.b] : [d.b, d.a]; edges.push({ from: cellId(id, ...a), to: cellId(id, ...b), door: { key: d.key } }); }
  // vault and crypt: their only way in becomes a door
  const gates = new Map([...special].flatMap(([k, c]) => (c.door ? [[cellId(id, ...(k.split(',').map(Number) as [number, number])), c.door] as const] : [])));
  for (const e of edges) {
    const gate = gates.get(e.from) ?? gates.get(e.to);
    if (gate && !e.door) e.door = { key: gate };
  }
  edges.push({ from: cellId(id, ...tp), to: bossId, teleport: true });

  return { labyrinth: { id, name: spec.name, ...(spec.theme ? { theme: spec.theme } : {}), entry: cellId(id, sx, sy), boss: bossId, grid }, rooms, edges };
}

type Cell = [number, number];
type SpecialKind = Exclude<RoomKind, 'start' | 'task' | 'chest' | 'teleport' | 'boss'>;
interface SpecialCell {
  kind: SpecialKind | 'chest';
  /** Extra fields of the room (a hall's difficulties). */
  fields?: Partial<Room>;
  /** Its only edge becomes a barrier taking this rune (vault, crypt). */
  door?: ItemType;
  mimic?: boolean;
  mimicTask?: DropTask;
}

const KIND_NAME: Partial<Record<SpecialKind, string>> = {
  anvil: 'Anvil', joker: 'Joker', shrine: 'Shrine', vault: 'Vault', altar: 'Altar', 'ancient-portal': 'Ancient Portal', hall: 'Hall of Champions', crypt: 'Crypt',
};

/** Rooms of a ~49-room labyrinth scaled to this one, then a random count in that range. */
const scaled = (range: Range, n: number, rnd: () => number): number => {
  const lo = Math.round((range[0] * n) / 49);
  const hi = Math.max(lo, Math.round((range[1] * n) / 49));
  return lo + Math.floor(rnd() * (hi - lo + 1));
};

/** Ancient portals stand at least this many rooms' walk apart (owner 2026-11-01), when the labyrinth has room for it. */
export const PORTAL_GAP = 8;
/** …and never within 3 rooms' walk of the entrance or the boss teleport (owner 2026-11-01): at least this far from both. */
export const PORTAL_FROM_START = 4;
/** Portals of different pairs stand at least this many rooms' walk apart (a second pair rarely fits at PORTAL_GAP). */
export const PORTAL_SPACING = 6;
/** A linked pair's two ends lie at most this many rooms apart in depth (walk from the entrance): a sideways jump (portal-links-01). */
export const PORTAL_DEPTH_SPREAD = 2;
/** The portal pairs together may shorten the walk entrance → boss teleport by at most this many rooms (portal-links-01). */
export const PORTAL_ROUTE_SAVING = 2;

/** Separates the kind stream from the maze stream of the same seed. */
const KIND_SEED = 0x5eed_c0de;

/**
 * The room-type step (room-types-02, §7 Distribution): crypt and vault on unused dead ends behind a door, extra chests
 * (rolled `general` contents; mimics by `rooms.mimicChance`, never a chest holding a key), the hall (when `spec.hall`),
 * specials drawn from `rooms.specialPool` by weight up to each max (a lone ancient portal gets a twin or goes).
 * Monster Rooms keep at least `rooms.monsterMinShare` of the cells: specials go first, then extra chests.
 * The Hall sits in a dead end, so it never cuts the keyless walk from the entrance to the teleport.
 */
function assignKinds(
  spec: GridSpec,
  rules: GridRules,
  m: {
    order: Cell[];
    dist: Map<string, number>;
    teleportCell: string;
    startCell: string;
    chestCells: Map<string, ItemType[]>;
    doors: { a: Cell; b: Cell }[];
    key: (x: number, y: number) => string;
    linked: (x1: number, y1: number, x2: number, y2: number) => boolean;
    unlink: (x1: number, y1: number, x2: number, y2: number) => void;
    neighbours: (x: number, y: number) => Cell[];
  },
): Map<string, SpecialCell> {
  const rnd = mulberry32((spec.seed ^ KIND_SEED) >>> 0);
  const { key } = m;
  const r = rules.rooms;
  const n = m.order.length;
  const out = new Map<string, SpecialCell>();
  const taken = (k: string) => k === m.startCell || k === m.teleportCell || m.chestCells.has(k) || out.has(k);
  const pick = <T>(list: T[]): T | undefined => (list.length ? list[Math.floor(rnd() * list.length)] : undefined);
  const touchesDoor = (k: string) => m.doors.some((d) => key(...d.a) === k || key(...d.b) === k);
  const open = (c: Cell) => m.neighbours(...c).filter(([nx, ny]) => m.linked(...c, nx, ny));
  const deepest = [...m.order].sort((a, b) => m.dist.get(key(...b))! - m.dist.get(key(...a))!);
  const free = (c: Cell) => !taken(key(...c)) && !touchesDoor(key(...c));
  const freeDeadEnds = () => deepest.filter((c) => free(c) && open(c).length === 1);
  /** Rooms' walking distance from `from` through open walls (the maze as it stands). */
  const walkFrom = (from: Cell): Map<string, number> => {
    const d = new Map([[key(...from), 0]]);
    const queue = [from];
    while (queue.length) {
      const c = queue.shift()!;
      for (const n of open(c)) if (!d.has(key(...n))) { d.set(key(...n), d.get(key(...c))! + 1); queue.push(n); }
    }
    return d;
  };
  /** Shortest walk entrance → boss teleport, counting `links` as one-step jumps (the portal pairs). */
  const routeLength = (links: [Cell, Cell][]): number => {
    const jump = new Map<string, Cell[]>();
    for (const [a, b] of links) {
      (jump.get(key(...a)) ?? jump.set(key(...a), []).get(key(...a))!).push(b);
      (jump.get(key(...b)) ?? jump.set(key(...b), []).get(key(...b))!).push(a);
    }
    const start = m.startCell.split(',').map(Number) as Cell;
    const d = new Map([[m.startCell, 0]]);
    const queue = [start];
    while (queue.length) {
      const c = queue.shift()!;
      if (key(...c) === m.teleportCell) return d.get(key(...c))!;
      for (const n of [...open(c), ...(jump.get(key(...c)) ?? [])]) if (!d.has(key(...n))) { d.set(key(...n), d.get(key(...c))! + 1); queue.push(n); }
    }
    return Infinity;
  };
  /**
   * portal-links-01 (owner 2026-11-01: "link, but be smart about the placement"): each pair's ends lie about as deep as
   * each other (walk from the entrance within PORTAL_DEPTH_SPREAD) yet far apart (PORTAL_GAP+ rooms' walk; PORTAL_SPACING+
   * from the other pair), 4+ rooms from the entrance and from the teleport, and no pair may cut the shortest route to the
   * teleport by more than PORTAL_ROUTE_SAVING rooms. A pair that cannot be placed is left out.
   */
  const placePortalPairs = (pairs: number) => {
    const fromStart = walkFrom(m.startCell.split(',').map(Number) as Cell);
    const fromTele = walkFrom(m.teleportCell.split(',').map(Number) as Cell);
    const base = routeLength([]);
    const links: [Cell, Cell][] = [];
    const walks = new Map<string, Map<string, number>>();
    const walk = (c: Cell) => walks.get(key(...c)) ?? walks.set(key(...c), walkFrom(c)).get(key(...c))!;
    const spaced = (c: Cell) => links.flat().every((p) => (walk(p).get(key(...c)) ?? Infinity) >= PORTAL_SPACING);
    // a small search: try first pairs in random order and keep the first set where every pair fits (a greedy first
    // pair often blocks the second); capped, and if the cap is hit the most pairs found so far are kept
    let budget = 3000;
    let best: [Cell, Cell][] = [];
    const search = (): boolean => {
      if (links.length > best.length) best = [...links];
      if (links.length === pairs) return true;
      const cands = m.order.filter((c) => !taken(key(...c)) && !links.flat().includes(c) && !besideStart(c) && fromStart.get(key(...c))! >= PORTAL_FROM_START && (fromTele.get(key(...c)) ?? 0) >= PORTAL_FROM_START && spaced(c));
      const firsts = [...cands];
      while (firsts.length && budget > 0) {
        const a = firsts.splice(Math.floor(rnd() * firsts.length), 1)[0]!;
        const da = fromStart.get(key(...a))!;
        const partners = cands.filter((b) => b !== a && Math.abs(fromStart.get(key(...b))! - da) <= PORTAL_DEPTH_SPREAD && (walk(a).get(key(...b)) ?? 0) >= PORTAL_GAP && (walk(b).get(key(...a)) ?? 0) >= PORTAL_GAP);
        while (partners.length && budget-- > 0) {
          const b = partners.splice(Math.floor(rnd() * partners.length), 1)[0]!;
          if (!links.every(([p, q]) => [p, q].every((x) => (walk(x).get(key(...b)) ?? Infinity) >= PORTAL_SPACING))) continue;
          if (routeLength([...links, [a, b]]) < base - PORTAL_ROUTE_SAVING) continue;
          links.push([a, b]);
          if (search()) return true;
          links.pop();
        }
      }
      return false;
    };
    search();
    for (const [portalPair, [a, b]] of best.entries()) {
      out.set(key(...a), { kind: 'ancient-portal', fields: { portalLink: cellId(spec.id, ...b), portalPair } });
      out.set(key(...b), { kind: 'ancient-portal', fields: { portalLink: cellId(spec.id, ...a), portalPair } });
    }
  };
  /** Owner 2026-11-01: no special room next to the entrance (any side, wall or not); chests may be. */
  const [sx, sy] = m.startCell.split(',').map(Number) as Cell;
  const besideStart = (c: Cell) => Math.abs(c[0] - sx) + Math.abs(c[1] - sy) === 1;
  /** Every cell but `without` still reachable from the entrance through open walls. */
  const connectedWithout = (without: string) => {
    const seen = new Set([m.startCell]);
    const queue = [m.startCell];
    while (queue.length) {
      const [x, y] = queue.shift()!.split(',').map(Number) as Cell;
      for (const n of open([x, y])) {
        const nk = key(...n);
        if (nk === without || seen.has(nk)) continue;
        seen.add(nk);
        queue.push(nk);
      }
    }
    return seen.size === m.order.length - 1;
  };
  /**
   * A dead end for a vault or crypt: the deepest free one, or else the deepest free cell the maze can do without —
   * its walls close except the one towards the entrance (the loops leave few natural dead ends).
   */
  const deadEnd = (): Cell | undefined => {
    const natural = freeDeadEnds().find((c) => !besideStart(c));
    if (natural) return natural;
    const c = deepest.find((c) => free(c) && !besideStart(c) && connectedWithout(key(...c)));
    if (!c) return undefined;
    const [keep, ...close] = open(c).sort((a, b) => m.dist.get(key(...a))! - m.dist.get(key(...b))!);
    if (!keep) return undefined;
    for (const n of close) m.unlink(...c, ...n);
    return c;
  };

  // budgets
  const fixedChests = m.chestCells.size;
  const budget = n - 2 - Math.ceil(r.monsterMinShare * n); // cells that may be something other than a Monster Room, besides entrance + teleport
  let chests = Math.max(0, scaled(r.chests, n, rnd) - fixedChests);
  let specials = scaled(r.specials, n, rnd);
  const crypt = spec.crypt ? 1 : 0;
  rnd(); // was the per-labyrinth hall roll: still drawn so the rest of the kind stream (and the live boards) stay put
  const hall = spec.hall ? 1 : 0;
  let over = fixedChests + crypt + hall + chests + specials + 2 * r.portalPairs - budget;
  for (const cut of ['specials', 'chests'] as const) {
    const take = Math.max(0, Math.min(over, cut === 'specials' ? specials : chests));
    if (cut === 'specials') specials -= take;
    else chests -= take;
    over -= take;
  }

  // crypt: one per relic labyrinth, on the deepest free dead end, behind the crypt barrier (Bone Rune)
  if (crypt) {
    const cell = deadEnd();
    const task = rules.crypt.taskPool[Math.floor(rnd() * rules.crypt.taskPool.length)];
    if (cell && task) out.set(key(...cell), { kind: 'crypt', door: BONE_RUNE, fields: { crypt: { task } } });
  }

  // the special draw (the hall is placed on its own, below)
  const drawn: SpecialKind[] = [];
  const used = (k: SpecialKind) => drawn.filter((d) => d === k).length;
  while (drawn.length < specials) {
    const pool = (Object.entries(r.specialPool) as [SpecialKind, { weight: number; max: number }][]).filter(
      ([k, v]) => k !== 'hall' && v.weight > 0 && used(k) < v.max && (k !== 'vault' || used('vault') < 1 || freeDeadEnds().length > used('vault')),
    );
    const total = pool.reduce((t, [, v]) => t + v.weight, 0);
    if (!total) break;
    let at = rnd() * total;
    const kind = (pool.find(([, v]) => (at -= v.weight) < 0) ?? pool[pool.length - 1]!)[0];
    drawn.push(kind);
  }

  // vaults: deepest free dead ends, behind the vault barrier (Vault Rune or Null Shard)
  for (let i = used('vault'); i > 0; i--) {
    const cell = deadEnd();
    if (cell) out.set(key(...cell), { kind: 'vault', door: VAULT_RUNE });
  }

  // the Hall of Champions (ca-06, owner 2026-10-15): always a dead end, without a barrier; a labyrinth whose difficulties
  // have no CA to draw from gets no Hall
  if (hall) {
    rnd(); // was the off-route pick: still drawn so the specials below keep their draws
    const cell = hallCanOffer(rules) ? deadEnd() : undefined;
    if (cell) out.set(key(...cell), { kind: 'hall', fields: { hall: { slots: [...rules.ca.hall.slots] } } });
  }

  // linked Ancient Portal pairs (portal-links-01), before the other specials so they get their pick of the cells
  placePortalPairs(r.portalPairs);

  // the other specials: anywhere free
  for (const kind of drawn.filter((d) => d !== 'vault' && d !== 'hall')) {
    const c = pick(m.order.filter((c) => !taken(key(...c)) && !besideStart(c)));
    if (c) out.set(key(...c), { kind });
  }

  // extra chests: free dead ends first (deepest), then anywhere; one general roll each
  for (let i = 0; i < chests; i++) {
    const c = freeDeadEnds()[0] ?? pick(m.order.filter((c) => !taken(key(...c))));
    if (!c) break;
    const rolled = roll('general', rules, rnd);
    const contents: ItemType[] = rolled.ok ? [rolled.item] : [];
    m.chestCells.set(key(...c), contents);
  }
  // mimics: any chest without a key in it
  for (const [k, contents] of m.chestCells) {
    const isMimic = rnd() < r.mimicChance;
    if (!isMimic || contents.some((it) => it.startsWith('key:'))) continue;
    // room-types-04: its fight task, picked from the cell (not `rnd`, so adding it moved no other draw)
    const pool = rules.mimic.taskPool;
    const task = pool.length ? pool[[...`${spec.id}:${k}`].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % pool.length] : undefined;
    out.set(k, { kind: 'chest', mimic: true, ...(task ? { mimicTask: task } : {}) });
  }
  return out;
}


/** Separates the CA bonus draw from the maze and kind streams of the same seed. */
const BONUS_SEED = 0xb0_7a5c_a1;

/**
 * Monster-room CA bonuses (ca-04, §8): every Monster Room whose task belongs to an activity with an enabled
 * `monster-bonus` CA rolls `ca.monsterBonusChance`, in walking order, until `ca.monsterBonusMaxPerLabyrinth`; the CA is
 * picked among that activity's candidates. Its own stream, so the maze, kinds and tasks stay what this seed gave.
 */
function addCaBonuses(spec: GridSpec, rules: GridRules, rooms: Room[]): void {
  const rnd = mulberry32((spec.seed ^ BONUS_SEED) >>> 0);
  let placed = 0;
  for (const room of rooms) {
    if (placed >= rules.ca.monsterBonusMaxPerLabyrinth) return;
    const activity = room.kind === 'task' ? room.task?.activity : undefined;
    if (!activity) continue;
    const candidates = caFor(rules, { context: 'monster-bonus', activity });
    if (!candidates.length) continue;
    const roll = rnd(), pick = rnd(); // two draws per eligible room, so a changed chance never reshuffles the picks
    if (roll >= rules.ca.monsterBonusChance) continue;
    room.caBonus = { caId: candidates[Math.floor(pick * candidates.length)]!.id };
    placed++;
  }
}

/** Separates the board's hall draw from the labyrinths' own streams. */
const HALL_SEED = 0x4a11_c4a5;

/** Which labyrinths get a Hall of Champions: between `perBoard` min and max of them (at most one each), seeded by the board. */
export function hallLabyrinths(specs: GridSpec[], [min, max]: [number, number]): Set<number> {
  const rnd = mulberry32((specs.reduce((h, s) => Math.imul(h ^ s.seed, 0x9e3779b1), HALL_SEED)) >>> 0);
  const count = Math.min(specs.length, min + Math.floor(rnd() * (max - min + 1)));
  const order = specs.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return new Set(order.slice(0, count));
}

/** Separates the board's task draw from the labyrinths' own streams. */
const TASK_SEED = 0x7a5c_d4a3;

/**
 * task-pool-02 (owner 2026-11-01): the board's Monster Rooms draw their tasks from the pool — seeded by the board, every
 * task once before any repeats; when the board has more rooms than the pool, each repeat goes as FAR as it can from its
 * first copy: another labyrinth first, else the largest walking distance. Fills the rooms the labyrinths left empty.
 */
export function drawTasks(specs: GridSpec[], parts: GridResult[], pool: DropTask[]): void {
  const rnd = mulberry32((specs.reduce((h, s) => Math.imul(h ^ s.seed, 0x9e3779b1), TASK_SEED)) >>> 0);
  const shuffle = <T>(xs: T[]): T[] => {
    for (let i = xs.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [xs[i], xs[j]] = [xs[j]!, xs[i]!];
    }
    return xs;
  };
  const rooms = shuffle(parts.flatMap((p) => p.rooms.filter((r) => r.kind === 'task' && !r.task)));
  const deck = shuffle([...pool]);
  const first = new Map<DropTask, Room>();
  const put = (room: Room, task: DropTask) => Object.assign(room, { task, name: task.title });
  rooms.slice(0, deck.length).forEach((room, i) => { put(room, deck[i]!); first.set(deck[i]!, room); });
  const walk = new Map<string, Map<string, number>>(); // labyrinth room → walking distance to every room of its labyrinth
  const distance = (a: Room, b: Room): number => {
    if (a.labyrinth !== b.labyrinth) return Infinity;
    let d = walk.get(a.id);
    if (!d) {
      const edges = parts.find((p) => p.labyrinth.id === a.labyrinth)!.edges;
      d = new Map([[a.id, 0]]);
      for (const queue = [a.id]; queue.length; ) {
        const at = queue.shift()!;
        for (const e of edges) {
          const next = e.from === at ? e.to : e.to === at ? e.from : undefined;
          if (next && !d.has(next)) { d.set(next, d.get(at)! + 1); queue.push(next); }
        }
      }
      walk.set(a.id, d);
    }
    return d.get(b.id) ?? Infinity;
  };
  const repeated = new Set<DropTask>();
  for (const room of rooms.slice(deck.length)) {
    if (repeated.size === deck.length) repeated.clear(); // a board twice the pool: third copies
    const pick = deck.filter((t) => !repeated.has(t)).reduce((best, t) => (distance(room, first.get(t)!) > distance(room, first.get(best)!) ? t : best));
    put(room, pick);
    repeated.add(pick);
  }
}

/**
 * Chains grid labyrinths into a board: boss(i) → entry(i+1). With `rules`, every labyrinth gets the room-type
 * distribution, and labyrinth i a crypt when `crypt.relics[i]` exists (crypt-05).
 */
export function gridBoard(id: string, name: string, specs: GridSpec[], rules?: GridRules, pool?: DropTask[]): Board {
  const halls = rules ? hallLabyrinths(specs, rules.ca.hall.perBoard) : new Set<number>();
  const full = specs.map((s, i) => (rules ? { ...s, rules, crypt: i < rules.crypt.relics.length, hall: halls.has(i) } : s));
  const parts = full.map(gridLabyrinth);
  if (pool?.length) {
    drawTasks(specs, parts, pool);
    full.forEach((s, i) => s.rules && addCaBonuses(s, s.rules, parts[i]!.rooms)); // the drawn tasks' CA bonuses
  }
  const rooms: Room[] = parts.flatMap((p) => p.rooms);
  const edges: Edge[] = parts.flatMap((p) => p.edges);
  parts.forEach((p, i) => {
    const next = parts[i + 1];
    if (next) edges.push({ from: p.labyrinth.boss, to: next.labyrinth.entry });
  });
  return { id, name, labyrinths: parts.map((p) => p.labyrinth), rooms: Object.fromEntries(rooms.map((r) => [r.id, r])), edges };
}
