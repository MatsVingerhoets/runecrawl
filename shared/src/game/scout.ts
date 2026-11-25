import { exits, otherEnd } from './engine.js';
import { addHint, revealContent, revealExits, revealSides } from './intel.js';
import { stepDirection, type Direction } from './locate.js';
import type { EventRules } from './rules.js';
import { inShape, type Board, type EngineResult, type RoomId, type TeamState } from './types.js';

/**
 * Scouting items (item-10): Clairvoyance (one room's kind + contents + which sides it opens to), Cartographer's Ink (one room's exits), Oracle Eye
 * (the contents of the next rooms in a direction). Pure rules over the board + team state; the projection into the
 * team's view is `buildTeamView` (sys-06): contents never include chest loot or the mimic flag.
 */
const DIRECTION_NAME: Record<Direction, string> = { N: 'north', E: 'east', S: 'south', W: 'west' };
const DELTA: Record<Direction, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

/** The room at a grid position of a labyrinth, if any (the boss room sits outside the grid). */
export const roomAt = (board: Board, labyrinth: string, x: number, y: number): RoomId | undefined =>
  Object.values(board.rooms).find((r) => r.labyrinth === labyrinth && r.x === x && r.y === y && r.kind !== 'boss')?.id;

/** A room target as the client sends it: an id, or a position still under the mist (owner, 2026-10-02). */
export type RoomTarget = RoomId | { labyrinth: string; x: number; y: number };

/**
 * A room this team may scout: anywhere in its labyrinth, under the mist included (owner, 2026-10-02: "clairvoyance
 * should also work on rooms where the mist still is"), but not a room it has been in, never the boss room.
 */
function scoutable(board: Board, state: TeamState, target: RoomTarget): { ok: true; room: RoomId } | { ok: false; reason: string } {
  const here = board.rooms[state.currentRoom]!;
  const id = typeof target === 'string' ? target : roomAt(board, target.labyrinth, target.x, target.y);
  const r = id ? board.rooms[id] : undefined;
  if (!id || !r || r.labyrinth !== here.labyrinth || r.kind === 'boss') return { ok: false, reason: 'there is no room there' };
  if (state.visited.includes(id)) return { ok: false, reason: 'you have been there already' };
  return { ok: true, room: id };
}

/** Clairvoyance: the room's kind and contents (task / chest present / special kind) and which sides it opens to (owner 2026-11-25: "should also show the entries … so players know which side it's connected to, but the rooms beside them should not light up") — never a visit, never a completion. */
export function useClairvoyance(board: Board, state: TeamState, target: RoomTarget, at: string): EngineResult & { room?: RoomId } {
  const t = scoutable(board, state, target);
  if (!t.ok) return t;
  const room = t.room;
  if (state.intel[room]?.content && (state.intel[room]?.sides || state.intel[room]?.exits)) return { ok: false, reason: 'you already know what is there' };
  const r = board.rooms[room]!;
  return { ok: true, room, state: addHint(revealSides(revealContent(state, room), room), { item: 'clairvoyance', from: state.currentRoom, text: `Clairvoyance: ${r.name} is on your map.`, room, at }) };
}

/** Cartographer's Ink: the room's exits (doors with their metal, one-way tunnels) and where they lead — no kind, no contents. */
export function useCartographersInk(board: Board, state: TeamState, target: RoomTarget, at: string): EngineResult & { room?: RoomId } {
  const t = scoutable(board, state, target);
  if (!t.ok) return t;
  const room = t.room;
  if (state.intel[room]?.exits) return { ok: false, reason: 'you already know its exits' };
  return { ok: true, room, state: addHint(revealExits(state, room), { item: 'cartographers-ink', from: state.currentRoom, text: "Cartographer's Ink: that room's exits are on your map.", room, at }) };
}

/**
 * The rooms an Oracle Eye reveals in a direction: 'line' = the next grid positions in a straight line while they are
 * inside the labyrinth shape; 'corridor' = follow the exit that leaves in that direction, room after room (one-way
 * honoured, doors looked through, never a teleport). Visited rooms and rooms whose contents are known are skipped and
 * not counted; up to `rules.oracleEye.rooms` are returned.
 */
export function oracleRooms(board: Board, state: TeamState, direction: Direction, rules: Pick<EventRules, 'oracleEye'>): RoomId[] {
  const here = board.rooms[state.currentRoom]!;
  const fresh = (id: RoomId) => !state.visited.includes(id) && !state.intel[id]?.content;
  const out: RoomId[] = [];
  if (rules.oracleEye.mode === 'corridor') {
    let at = here.id;
    const seen = new Set<RoomId>([at]);
    while (out.length < rules.oracleEye.rooms) {
      const next = exits(board, at).filter((e) => !e.teleport).map((e) => otherEnd(e, at)).find((id) => !seen.has(id) && stepDirection(board.rooms[at]!, board.rooms[id]!) === direction);
      if (!next) break;
      seen.add(next);
      if (fresh(next)) out.push(next);
      at = next;
    }
    return out;
  }
  const lab = board.labyrinths.find((l) => l.id === here.labyrinth);
  const byPos = new Map(Object.values(board.rooms).filter((r) => r.labyrinth === here.labyrinth).map((r) => [`${r.x},${r.y}`, r.id]));
  const [dx, dy] = DELTA[direction];
  let x = here.x + dx, y = here.y + dy;
  while (out.length < rules.oracleEye.rooms) {
    if (lab?.grid ? !inShape(lab.grid, x, y) : !byPos.has(`${x},${y}`)) break; // the labyrinth ends here (the boss room sits outside the grid)
    const id = byPos.get(`${x},${y}`);
    if (id && fresh(id) && board.rooms[id]!.kind !== 'boss') out.push(id);
    x += dx; y += dy;
  }
  return out;
}

export function useOracleEye(board: Board, state: TeamState, direction: Direction, rules: Pick<EventRules, 'oracleEye'>, at: string): EngineResult & { rooms?: RoomId[] } {
  const rooms = oracleRooms(board, state, direction, rules);
  if (!rooms.length) return { ok: false, reason: 'nothing to see that way' };
  let next = state;
  for (const id of rooms) next = revealContent(next, id);
  const n = rooms.length;
  next = addHint(next, { item: 'oracle-eye', from: state.currentRoom, text: `Oracle Eye: ${n} room${n === 1 ? '' : 's'} to the ${DIRECTION_NAME[direction]} ${n === 1 ? 'is' : 'are'} on your map.`, direction, at });
  return { ok: true, rooms, state: next };
}
