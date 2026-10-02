import { edgeKey, exits, otherEnd } from './engine.js';
import { addHint, revealKind } from './intel.js';
import type { EventRules } from './rules.js';
import type { Board, EngineResult, Room, RoomId, TeamState } from './types.js';

/**
 * Locator items (item-09): Boss Locator, Dungeon Compass, Ancient Compass. Pure path helpers over the board graph —
 * walkable = keyless exits plus doors this team opened, honouring one-way tunnels, never a teleport edge — and the three
 * rules on top of them. Each rule returns the new state (intel + a hint) or a reason that keeps the item.
 */
export type Direction = 'N' | 'E' | 'S' | 'W';

const walkable = (board: Board, at: RoomId, openedDoors: readonly string[]) =>
  exits(board, at).filter((e) => !e.teleport && (!e.door || openedDoors.includes(edgeKey(e.from, e.to)))).map((e) => otherEnd(e, at));

/** BFS from `from`: every reachable room with its walking distance and the first step of one shortest route (ties → lower id). */
export function walkFrom(board: Board, from: RoomId, openedDoors: readonly string[]): Map<RoomId, { dist: number; via: RoomId | null }> {
  const seen = new Map<RoomId, { dist: number; via: RoomId | null }>([[from, { dist: 0, via: null }]]);
  const queue = [from];
  while (queue.length) {
    const at = queue.shift()!;
    const here = seen.get(at)!;
    for (const next of [...walkable(board, at, openedDoors)].sort()) {
      if (seen.has(next)) continue;
      seen.set(next, { dist: here.dist + 1, via: here.via ?? next });
      queue.push(next);
    }
  }
  return seen;
}

/** The rooms of one shortest walk from → to (inclusive), or null when `to` is out of reach. */
export function shortestPath(board: Board, from: RoomId, to: RoomId, openedDoors: readonly string[]): RoomId[] | null {
  if (from === to) return [from];
  const prev = new Map<RoomId, RoomId>();
  const queue = [from];
  const seen = new Set<RoomId>([from]);
  while (queue.length) {
    const at = queue.shift()!;
    for (const next of [...walkable(board, at, openedDoors)].sort()) {
      if (seen.has(next)) continue;
      seen.add(next);
      prev.set(next, at);
      if (next === to) {
        const path = [to];
        for (let p = at; p !== from; p = prev.get(p)!) path.unshift(p);
        return [from, ...path];
      }
      queue.push(next);
    }
  }
  return null;
}

/** Compass direction from one room to an adjacent one, by grid position. */
export const stepDirection = (a: Pick<Room, 'x' | 'y'>, b: Pick<Room, 'x' | 'y'>): Direction | null =>
  b.y < a.y ? 'N' : b.y > a.y ? 'S' : b.x > a.x ? 'E' : b.x < a.x ? 'W' : null;

/** The dominant grid axis towards a far room; null on a tie (the caller falls back to the path step). */
export const straightDirection = (a: Pick<Room, 'x' | 'y'>, b: Pick<Room, 'x' | 'y'>): Direction | null => {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.abs(dx) === Math.abs(dy)) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
};

export const labyrinthOf = (board: Board, room: RoomId) => board.labyrinths.find((l) => l.id === board.rooms[room]?.labyrinth);
/** The teleport room of a labyrinth (the way to its boss), or null for a labyrinth without one. */
export const teleportRoomOf = (board: Board, labyrinthId: string): Room | null => Object.values(board.rooms).find((r) => r.labyrinth === labyrinthId && r.kind === 'teleport') ?? null;

const NO_WAY_BACK = 'no way back from the boss room';

/**
 * Dungeon Compass (item-09): one direction towards the teleport room. 'path' = the first step of the shortest keyless
 * walk (opened doors count); 'straight' = the dominant grid axis (tie → the path step). Never names the room.
 */
export function compassHint(board: Board, state: TeamState, rules: Pick<EventRules, 'dungeonCompass'>): { ok: true; direction: Direction } | { ok: false; reason: string } {
  const here = board.rooms[state.currentRoom]!;
  if (here.kind === 'boss') return { ok: false, reason: NO_WAY_BACK };
  const tp = teleportRoomOf(board, here.labyrinth);
  if (!tp) return { ok: false, reason: 'this labyrinth has no portal to find' };
  if (tp.id === here.id) return { ok: false, reason: 'you are standing in the portal room' };
  const path = shortestPath(board, here.id, tp.id, state.openedDoors);
  const step = path && path.length > 1 ? stepDirection(here, board.rooms[path[1]!]!) : null;
  const direction = rules.dungeonCompass.mode === 'straight' ? (straightDirection(here, tp) ?? step) : step;
  if (!direction) return { ok: false, reason: 'the needle only spins here' };
  return { ok: true, direction };
}

const DIRECTION_NAME: Record<Direction, string> = { N: 'North', E: 'East', S: 'South', W: 'West' };

export function useDungeonCompass(board: Board, state: TeamState, rules: Pick<EventRules, 'dungeonCompass'>, at: string): EngineResult & { direction?: Direction } {
  const r = compassHint(board, state, rules);
  if (!r.ok) return r;
  const here = board.rooms[state.currentRoom]!;
  return { ok: true, direction: r.direction, state: addHint(state, { item: 'dungeon-compass', from: here.id, text: `Compass (from ${here.name}): ${DIRECTION_NAME[r.direction]}`, direction: r.direction, at }) };
}

/** Boss Locator (item-09): the labyrinth's teleport room shows on the map (kind only). Refused once the team knows it. */
export function useBossLocator(board: Board, state: TeamState, at: string): EngineResult & { room?: RoomId } {
  const here = board.rooms[state.currentRoom]!;
  if (here.kind === 'boss') return { ok: false, reason: NO_WAY_BACK };
  const tp = teleportRoomOf(board, here.labyrinth);
  if (!tp) return { ok: false, reason: 'this labyrinth has no portal to find' };
  if (state.visited.includes(tp.id) || state.intel[tp.id]?.kind) return { ok: false, reason: 'you already know the way' };
  const next = addHint(revealKind(state, tp.id), { item: 'boss-locator', from: here.id, text: 'Boss Locator: the portal room is marked on your map.', room: tp.id, at });
  return { ok: true, room: tp.id, state: next };
}

/**
 * Ancient Compass (item-09): the nearest unvisited room of one of `kinds` (the special-room kinds, `rules.rooms.specialPool`)
 * by walking distance in the current labyrinth, lower id on a tie; its kind and position become intel.
 */
export function nearestUnvisited(board: Board, state: TeamState, kinds: readonly string[]): { room: RoomId; dist: number } | null {
  const lab = board.rooms[state.currentRoom]!.labyrinth;
  const dists = walkFrom(board, state.currentRoom, state.openedDoors);
  let best: { room: RoomId; dist: number } | null = null;
  for (const [id, { dist }] of dists) {
    const r = board.rooms[id]!;
    if (r.labyrinth !== lab || state.visited.includes(id) || !kinds.includes(r.kind as string)) continue;
    if (!best || dist < best.dist || (dist === best.dist && id < best.room)) best = { room: id, dist };
  }
  return best;
}

export function useAncientCompass(board: Board, state: TeamState, rules: Pick<EventRules, 'rooms'>, at: string): EngineResult & { room?: RoomId } {
  const here = board.rooms[state.currentRoom]!;
  if (here.kind === 'boss') return { ok: false, reason: NO_WAY_BACK };
  const found = nearestUnvisited(board, state, Object.keys(rules.rooms.specialPool));
  if (!found) return { ok: false, reason: 'nothing left to find in this labyrinth' };
  const kind = board.rooms[found.room]!.kind as string;
  const next = addHint(revealKind(state, found.room), { item: 'ancient-compass', from: here.id, text: `Ancient Compass: ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind.replace('-', ' ')} room lies ${found.dist} room${found.dist === 1 ? '' : 's'} away, marked on your map.`, room: found.room, at });
  return { ok: true, room: found.room, state: next };
}
