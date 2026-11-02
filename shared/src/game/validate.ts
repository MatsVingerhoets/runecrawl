import { caById, DUNGEON_TIERS } from './ca.js';
import { exits, otherEnd } from './engine.js';
import { inShape, isSpecialKind, type Board, type RoomId } from './types.js';

export interface ValidationResult {
  ok: boolean;
  problems: string[];
}

/**
 * No-soft-lock guarantee. Chests race (first team empties them), so keys are never guaranteed:
 * every room must reach the final boss through edges WITHOUT locked doors, honouring one-way edges.
 * Locked doors only ever guard optional rooms (vault, crypt).
 */
export function validateBoard(board: Board): ValidationResult {
  const problems: string[] = [];
  const rooms = Object.values(board.rooms);

  if (board.labyrinths.length === 0) problems.push('board has no labyrinths');
  for (const room of rooms) {
    if (room.id !== board.rooms[room.id]?.id) problems.push(`room key/id mismatch for ${room.id}`);
    if (!board.labyrinths.some((l) => l.id === room.labyrinth)) problems.push(`room ${room.id} belongs to unknown labyrinth ${room.labyrinth}`);
    if ((room.kind === 'task' || room.kind === 'boss') && !room.task) problems.push(`room ${room.id} (${room.kind}) has no task`);
    if (room.kind === 'chest' && !room.chest) problems.push(`chest room ${room.id} has no chest`);
    if (room.kind === 'teleport') {
      const out = board.edges.filter((e) => e.teleport && e.from === room.id);
      const boss = board.labyrinths.find((l) => l.id === room.labyrinth)?.boss;
      if (out.length !== 1 || out[0]!.to !== boss) problems.push(`teleport room ${room.id} must have exactly one teleport, to its labyrinth's boss room`);
      if (room.task) problems.push(`teleport room ${room.id} must not have a task`);
    }
    // room-types-01: special rooms never carry a task of their own
    if (isSpecialKind(room.kind) && room.task) problems.push(`${room.kind} room ${room.id} must not have a task`);
    if (room.kind === 'crypt' && !room.crypt?.task) problems.push(`crypt room ${room.id} has no crypt task`);
    if (room.kind === 'hall') { // ca-06: three difficulties on offer, in a dead end (one way in, no barrier)
      const slots = room.hall?.slots ?? [];
      if (slots.length !== 3 || slots.some((t) => !DUNGEON_TIERS.includes(t))) problems.push(`hall ${room.id} needs three difficulties`);
      const ways = board.edges.filter((e) => e.from === room.id || e.to === room.id);
      if (ways.length !== 1 || ways[0]!.door) problems.push(`hall ${room.id} must be a dead end with an open way in`);
    }
    if (room.caBonus) { // ca-04: a Monster Room of the CA's own activity, never another kind
      const ca = caById(room.caBonus.caId);
      if (!ca) problems.push(`room ${room.id} has an unknown CA bonus ${room.caBonus.caId}`);
      else if (room.kind !== 'task' || !ca.contexts.includes('monster-bonus') || room.task?.activity !== ca.activity) problems.push(`room ${room.id}: CA bonus ${ca.id} needs a Monster Room of ${ca.activity}`);
    }
    if (room.task && (room.task.options.length === 0 || room.task.options.some((g) => g.length === 0 || g.some((r) => r.items.length === 0 || r.count <= 0)))) {
      problems.push(`room ${room.id} task has an empty option/requirement`);
    }
  }
  for (const e of board.edges) {
    if (!board.rooms[e.from]) problems.push(`edge from unknown room ${e.from}`);
    if (!board.rooms[e.to]) problems.push(`edge to unknown room ${e.to}`);
    if (e.from === e.to) problems.push(`edge ${e.from} loops to itself`);
    if (e.teleport && board.rooms[e.from]?.kind !== 'teleport') problems.push(`teleport edge ${e.from}→${e.to} must start in a teleport room`);
    if (e.teleport && e.door) problems.push(`teleport edge ${e.from}→${e.to} cannot have a door`);
  }
  if (problems.length) return { ok: false, problems };

  board.labyrinths.forEach((lab, i) => {
    if (lab.grid) {
      const cells = rooms.filter((r) => r.labyrinth === lab.id && r.id !== lab.boss);
      for (const c of cells) {
        if (c.x < 0 || c.y < 0 || c.x >= lab.grid.cols || c.y >= lab.grid.rows) problems.push(`cell ${c.id} lies outside the ${lab.grid.cols}×${lab.grid.rows} grid`);
        else if (!inShape(lab.grid, c.x, c.y)) problems.push(`cell ${c.id} lies outside the labyrinth's shape`);
      }
      const m = lab.grid.mask;
      if (m && (m.length !== lab.grid.rows || m.some((row) => row.length !== lab.grid!.cols || /[^#.]/.test(row)))) problems.push(`labyrinth ${lab.id} mask is not ${lab.grid.cols}×${lab.grid.rows} of '#' / '.'`);
      const seen = new Set(cells.map((c) => `${c.x},${c.y}`));
      if (seen.size !== cells.length) problems.push(`labyrinth ${lab.id} has two cells on one grid position`);
      // room-types-02: Monster Rooms are the majority of a generated labyrinth
      const monsters = cells.filter((c) => c.kind === 'task').length;
      if (monsters * 2 <= cells.length) problems.push(`labyrinth ${lab.id} has ${monsters} Monster Rooms of ${cells.length} cells, not the majority`);
    }
    const entry = board.rooms[lab.entry];
    const boss = board.rooms[lab.boss];
    if (!entry || entry.labyrinth !== lab.id) problems.push(`labyrinth ${lab.id} entry ${lab.entry} missing or elsewhere`);
    if (!boss || boss.labyrinth !== lab.id) problems.push(`labyrinth ${lab.id} boss ${lab.boss} missing or elsewhere`);
    if (boss && boss.kind !== 'boss') problems.push(`labyrinth ${lab.id} boss room ${lab.boss} is kind ${boss.kind}`);
    if (i === 0 && entry && entry.kind !== 'start') problems.push(`first room ${lab.entry} must be kind start`);
    const bossCount = rooms.filter((r) => r.labyrinth === lab.id && r.kind === 'boss').length;
    if (bossCount !== 1) problems.push(`labyrinth ${lab.id} has ${bossCount} boss rooms, expected 1`);
    const count = (kind: string) => rooms.filter((r) => r.labyrinth === lab.id && r.kind === kind).length;
    // portal-links-01: every Ancient Portal is half of a mutual pair inside its labyrinth
    for (const p of rooms.filter((r) => r.labyrinth === lab.id && r.kind === 'ancient-portal')) {
      const q = p.portalLink ? board.rooms[p.portalLink] : undefined;
      if (!q || q.kind !== 'ancient-portal' || q.labyrinth !== lab.id || q.portalLink !== p.id || q.id === p.id || q.portalPair !== p.portalPair) problems.push(`ancient portal ${p.id} has no partner portal in ${lab.id} linking back`);
    }
    for (const kind of ['hall', 'crypt']) if (count(kind) > 1) problems.push(`labyrinth ${lab.id} has ${count(kind)} ${kind} rooms, at most 1`);
    const next = board.labyrinths[i + 1];
    if (next) {
      const gate = board.edges.find((e) => e.from === lab.boss && e.to === next.entry && !e.door);
      if (!gate) problems.push(`boss ${lab.boss} has no open edge to next labyrinth entry ${next.entry}`);
    }
    // Rooms only connect within their labyrinth, except the boss → next entry gate.
    for (const e of board.edges) {
      const a = board.rooms[e.from]!;
      const b = board.rooms[e.to]!;
      if (a.labyrinth === lab.id && a.labyrinth !== b.labyrinth && !(e.from === lab.boss && e.to === next?.entry)) {
        problems.push(`edge ${e.from}→${e.to} crosses labyrinths outside a boss gate`);
      }
    }
  });
  if (problems.length) return { ok: false, problems };

  // room-types-02: the way to the boss never needs a key, nor a pass through a vault, crypt or hall room
  for (const lab of board.labyrinths) {
    const goal = rooms.find((r) => r.labyrinth === lab.id && r.kind === 'teleport')?.id ?? lab.boss;
    if (!flood(board, lab.entry, false, false, OFF_ROUTE).has(goal)) problems.push(`labyrinth ${lab.id}: ${goal} is unreachable from the entrance without keys or passing a vault, crypt or hall`);
  }

  const start = board.labyrinths[0]!.entry;
  const finalBoss = board.labyrinths[board.labyrinths.length - 1]!.boss;

  // Everything must be reachable from the start (keys allowed: unreachable rooms are wasted design).
  const reachableWithKeys = flood(board, start, true);
  for (const room of rooms) if (!reachableWithKeys.has(room.id)) problems.push(`room ${room.id} is unreachable from the start`);

  // Soft-lock check: from every room, the final boss is reachable without keys. A room that can only be ENTERED
  // through doors (a vault, a crypt behind its barrier) has those doors open for the team inside: they walk out the
  // way they came (room-types-01).
  for (const room of rooms) {
    if (!flood(board, room.id, false, doorOnly(board, room.id)).has(finalBoss)) problems.push(`soft-lock: from ${room.id} the final boss is unreachable without a key`);
  }

  return { ok: problems.length === 0, problems };
}

/** Every way INTO the room has a door (and there is at least one): whoever stands inside opened one of them. */
function doorOnly(board: Board, room: RoomId): boolean {
  const into = board.edges.filter((e) => !e.teleport && (e.to === room || (e.from === room && !e.oneWay)));
  return into.length > 0 && into.every((e) => e.door);
}

/** Rooms a route may end in but never pass through (room-types-02). */
const OFF_ROUTE: ReadonlySet<string> = new Set(['vault', 'crypt', 'hall']);

/**
 * Rooms reachable from `from`; doors only with `throughDoors`, or the doors of `from` itself with `ownDoorsOpen`. Rooms
 * of a `noPass` kind are reached but never walked on from.
 */
function flood(board: Board, from: RoomId, throughDoors: boolean, ownDoorsOpen = false, noPass?: ReadonlySet<string>): Set<RoomId> {
  const seen = new Set<RoomId>([from]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const edge of exits(board, cur)) {
      if (edge.door && !throughDoors && !(ownDoorsOpen && cur === from)) continue;
      const next = otherEnd(edge, cur);
      if (!seen.has(next)) {
        seen.add(next);
        if (!noPass?.has(board.rooms[next]!.kind)) queue.push(next);
      }
    }
  }
  return seen;
}
