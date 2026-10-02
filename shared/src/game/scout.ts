import { exits, otherEnd } from './engine.js';
import { addHint, revealContent, revealExits } from './intel.js';
import { stepDirection, type Direction } from './locate.js';
import type { EventRules } from './rules.js';
import { inShape, type Board, type EngineResult, type RoomId, type TeamState } from './types.js';
import { knownRooms } from './view.js';

/**
 * Scouting items (item-10): Clairvoyance (one room's kind + contents), Cartographer's Ink (one room's exits), Oracle Eye
 * (the contents of the next rooms in a direction). Pure rules over the board + team state; the projection into the
 * team's view is `buildTeamView` (sys-06): contents never include chest loot or the mimic flag.
 */
const DIRECTION_NAME: Record<Direction, string> = { N: 'north', E: 'east', S: 'south', W: 'west' };
const DELTA: Record<Direction, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

/** A room this team may scout: in its labyrinth and on its map (visited, fog-adjacent or intel), not visited. */
function scoutable(board: Board, state: TeamState, room: RoomId): string | null {
  const r = board.rooms[room];
  const here = board.rooms[state.currentRoom]!;
  if (!r || r.labyrinth !== here.labyrinth || !knownRooms(board, state).has(room)) return 'you do not know that room';
  if (state.visited.includes(room)) return 'you have been there already';
  return null;
}

/** Clairvoyance: the room's kind and contents (task / chest present / special kind) — never a visit, never a completion. */
export function useClairvoyance(board: Board, state: TeamState, room: RoomId, at: string): EngineResult & { room?: RoomId } {
  const why = scoutable(board, state, room);
  if (why) return { ok: false, reason: why };
  if (state.intel[room]?.content) return { ok: false, reason: 'you already know what is there' };
  const r = board.rooms[room]!;
  return { ok: true, room, state: addHint(revealContent(state, room), { item: 'clairvoyance', from: state.currentRoom, text: `Clairvoyance: ${r.name} is on your map.`, room, at }) };
}

/** Cartographer's Ink: the room's exits (doors with their metal, one-way tunnels) and where they lead — no kind, no contents. */
export function useCartographersInk(board: Board, state: TeamState, room: RoomId, at: string): EngineResult & { room?: RoomId } {
  const why = scoutable(board, state, room);
  if (why) return { ok: false, reason: why };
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
