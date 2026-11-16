import type { Board, DropRequirement, DropTask, Edge, EngineResult, ItemType, RoomId, TeamState } from './types.js';
import { DEFAULT_RULES, type EventRules } from './rules.js';
import { dropLabyrinthItems, migrateInventory } from './items.js';
import { bindModifiers, dropRoomModifiers, effectiveTask } from './modifiers.js';
import { CRYPT_HOLDS, cryptHolds } from './crypt.js';

export const edgeKey = (a: RoomId, b: RoomId): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Bump when TeamState gains or changes fields; `normalizeState` fills what older saves miss. 2 = sys-03 dungeon-system fields, 3 = `rev` (sys-16), 4 = intel layers `sightings` / `footprints` / `hints` (sys-06), 5 = `crypts` (crypt-01), 6 = `relics` (crypt-02), 7 = `pouch` (crypt-03). */
export const STATE_VERSION = 8;

export function initialState(board: Board): TeamState {
  const entry = board.labyrinths[0]?.entry;
  if (!entry) throw new Error('board has no labyrinths');
  const room = board.rooms[entry]!;
  return {
    currentRoom: entry,
    currentRoomDone: !room.task,
    visited: [entry],
    completed: [],
    progress: {},
    inventory: {},
    openedDoors: [],
    finished: false,
    stateVersion: STATE_VERSION,
    rev: 0,
    previousRoom: null,
    bypassed: [],
    armed: [],
    pouched: {},
    intel: {},
    sightings: [],
    footprints: {},
    hints: [],
    taskModifiers: [],
    rewardModifiers: [],
    contract: null,
    encounter: null,
    pendingRewards: [],
    cryptRun: null,
    portals: [],
    specialUses: {},
    shrine: null,
    crypts: [],
    relics: [],
    pouch: 0,
    ca: { roomBonus: [], halls: {}, doors: [] },
    traps: [],
    baited: [],
    killSeen: {},
    contractOffer: null,
    contractOffers: 0,
  };
}

/** Edges leaving `room`, honouring one-way tunnels (a teleport is always one-way). */
export function exits(board: Board, room: RoomId): Edge[] {
  return board.edges.filter((e) => e.from === room || (e.to === room && !e.oneWay && !e.teleport));
}

export const otherEnd = (edge: Edge, from: RoomId): RoomId => (edge.from === from ? edge.to : edge.from);

export interface MoveOption {
  to: RoomId;
  /** Present when the move is currently not allowed. */
  blocked?: 'task-incomplete' | 'locked' | 'finished';
  door?: ItemType;
  /** The way on is a teleport: taken with `teleport()` after the team confirms (no way back), not with `move()`. */
  teleport?: true;
}

/** Every adjacent room, with why it is (not) enterable right now. Locked doors are enterable once opened by this team. */
export function availableMoves(board: Board, state: TeamState): MoveOption[] {
  return exits(board, state.currentRoom).map((edge) => {
    const to = otherEnd(edge, state.currentRoom);
    const option: MoveOption = { to };
    if (edge.door) option.door = edge.door.key;
    if (edge.teleport) option.teleport = true;
    if (state.finished) option.blocked = 'finished';
    else if (!state.currentRoomDone) option.blocked = 'task-incomplete';
    else if (edge.door && !state.openedDoors.includes(edgeKey(edge.from, edge.to))) option.blocked = 'locked';
    return option;
  });
}

/** Move exactly one room, by choice, only after completing the current one and never through a locked door. */
export function move(board: Board, state: TeamState, to: RoomId): EngineResult {
  const option = availableMoves(board, state).find((o) => o.to === to);
  if (!option) return { ok: false, reason: `${to} is not adjacent to ${state.currentRoom}` };
  if (option.blocked) return { ok: false, reason: option.blocked };
  if (option.teleport) return { ok: false, reason: 'use-teleport' };
  return { ok: true, state: arrive(board, state, to) };
}

/** Take the current room's teleport to the boss room. There is no way back (owner, 2026-09-30). */
export function teleport(board: Board, state: TeamState): EngineResult {
  const option = availableMoves(board, state).find((o) => o.teleport);
  if (!option) return { ok: false, reason: 'no teleport here' };
  if (option.blocked) return { ok: false, reason: option.blocked };
  return { ok: true, state: arrive(board, state, option.to) };
}

function arrive(board: Board, state: TeamState, to: RoomId): TeamState {
  const room = board.rooms[to]!;
  // sys-08: the left room's task modifiers end with it (completed, bypassed or abandoned); floating ones settle on arrival
  const left = dropRoomModifiers(state, state.currentRoom, !state.completed.includes(state.currentRoom));
  // §7a: Bone Rune Shards and the Bone Rune stay behind in the labyrinth they were found in
  const crossed = room.labyrinth !== board.rooms[state.currentRoom]?.labyrinth;
  return bindModifiers(board, {
    ...(crossed ? dropLabyrinthItems(left) : left),
    previousRoom: state.currentRoom,
    currentRoom: to,
    encounter: state.encounter?.room === to ? state.encounter : null, // room-types-04: walking out drops a fight (its progress too)
    cryptRun: null, // a run only ends by its task (every way out is refused); an admin move abandons it
    currentRoomDone: !room.task || state.completed.includes(to) || state.bypassed.includes(to), // a cloaked room stays passable (item-02)
    progress: {},
    visited: state.visited.includes(to) ? state.visited : [...state.visited, to],
    // room-types-15: arriving at an Ancient Portal (any way in) wakes it for this team
    portals: room.kind === 'ancient-portal' && !state.portals.includes(to) ? [...state.portals, to] : state.portals,
  }, to);
}

/**
 * Cloak of Invisibility (item-02, spec §3 row 1 + §5): sneak past the current room's task. The room becomes BYPASSED —
 * passable for this team, never completed, no reward (reward / CA code reads `completed`, never `currentRoomDone`).
 * Pure; the server handler validates with it and applies its state.
 */
export function cloakRoom(board: Board, state: TeamState, rules: Pick<EventRules, 'cloak'>): EngineResult {
  const room = board.rooms[state.currentRoom]!;
  if (!room.task) return { ok: false, reason: 'nothing to sneak past here' };
  if (state.completed.includes(room.id) || state.currentRoomDone) return { ok: false, reason: 'this room is already done' };
  if (room.kind === 'boss' && !rules.cloak.allowBoss) return { ok: false, reason: 'the boss sees through it' };
  if (state.encounter) return { ok: false, reason: 'you are in a fight: use a Smoke Bomb' };
  if (state.contract && !rules.cloak.allowDuringContract) return { ok: false, reason: 'a Blood Contract binds you here' };
  return {
    ok: true,
    state: {
      ...state,
      bypassed: state.bypassed.includes(room.id) ? state.bypassed : [...state.bypassed, room.id],
      currentRoomDone: true,
      progress: {},
    },
  };
}

/**
 * A relocation (item-03/04, later Swap Stone and portals): the team lands in `to` by normal arrival rules — progress
 * reset (the attempt is abandoned, no loot), `previousRoom` set, `visited` updated, a completed / bypassed room is done
 * on arrival — and any fight in the left room is abandoned (`encounter` cleared, nothing granted). Edges, doors and
 * one-way tunnels do not matter: it is not a walk. Pending-reward auto-resolve (spec §6.4) joins when reward-02 exists.
 */
export function relocate(board: Board, state: TeamState, to: RoomId): EngineResult {
  if (!board.rooms[to]) return { ok: false, reason: `no room ${to}` };
  if (to === state.currentRoom) return { ok: false, reason: 'already there' };
  return { ok: true, state: arrive(board, { ...state, encounter: null }, to) };
}

const labyrinthOf = (board: Board, room: RoomId) => board.labyrinths.find((l) => l.id === board.rooms[room]?.labyrinth);

/** Smoke Bomb (item-03): retreat to the room you came from, abandoning the task or fight you are in. */
export function escapeTo(board: Board, state: TeamState): EngineResult {
  const room = board.rooms[state.currentRoom]!;
  if (cryptHolds(state)) return { ok: false, reason: CRYPT_HOLDS };
  if (room.kind === 'boss') return { ok: false, reason: 'no way back from the boss room' };
  if (!state.encounter && (!room.task || state.currentRoomDone)) return { ok: false, reason: 'nothing to escape from' };
  if (!state.previousRoom) return { ok: false, reason: 'nowhere to run back to' };
  if (board.rooms[state.previousRoom]?.labyrinth !== room.labyrinth) return { ok: false, reason: 'the way back is sealed' };
  return relocate(board, state, state.previousRoom);
}

/** Recall Stone (item-04): back to the entrance of the labyrinth you are in. */
export function recallTo(board: Board, state: TeamState): EngineResult {
  const room = board.rooms[state.currentRoom]!;
  if (room.kind === 'boss') return { ok: false, reason: 'no way back from the boss room' };
  if (cryptHolds(state)) return { ok: false, reason: CRYPT_HOLDS };
  const lab = labyrinthOf(board, state.currentRoom);
  if (!lab) return { ok: false, reason: 'no labyrinth here' };
  if (lab.entry === state.currentRoom) return { ok: false, reason: 'you are at the entrance already' };
  return relocate(board, state, lab.entry);
}

/**
 * Where a Random Teleport may land (item-04): rooms of the current labyrinth, not the current one, kind not in
 * `rules.randomTeleport.exclude`, reachable from the entry without keys — through doors only when this team opened
 * them, never through a teleport — honouring one-way tunnels. Sorted by id, so a seeded pick is deterministic.
 */
export function randomTeleportCandidates(board: Board, state: TeamState, rules: Pick<EventRules, 'randomTeleport'>): RoomId[] {
  const lab = labyrinthOf(board, state.currentRoom);
  if (!lab) return [];
  const reach = new Set<RoomId>([lab.entry]);
  const queue = [lab.entry];
  while (queue.length) {
    const at = queue.shift()!;
    for (const e of exits(board, at)) {
      if (e.teleport) continue;
      if (e.door && !state.openedDoors.includes(edgeKey(e.from, e.to))) continue;
      const next = otherEnd(e, at);
      if (board.rooms[next]?.labyrinth !== lab.id || reach.has(next)) continue;
      reach.add(next);
      queue.push(next);
    }
  }
  return [...reach].filter((id) => id !== state.currentRoom && !rules.randomTeleport.exclude.includes(board.rooms[id]!.kind)).sort();
}

/** Random Teleport (item-04): one uniform pick among the candidates with the caller's seeded `rng`. */
export function randomTeleport(board: Board, state: TeamState, rules: Pick<EventRules, 'randomTeleport'>, rng: () => number): EngineResult {
  if (board.rooms[state.currentRoom]!.kind === 'boss') return { ok: false, reason: 'no way back from the boss room' };
  if (cryptHolds(state)) return { ok: false, reason: CRYPT_HOLDS };
  const options = randomTeleportCandidates(board, state, rules);
  if (options.length === 0) return { ok: false, reason: 'nowhere to teleport to' };
  return relocate(board, state, options[Math.min(options.length - 1, Math.floor(rng() * options.length))]!);
}

export const norm = (s: string) => s.trim().toLowerCase();

/** Score of one requirement on its own: units (or points) collected across its items; for `distinct` the different items
 * got, for `sources` the bosses a drop can be credited to (one boss per drop: `bossesMatched`). */
export function requirementScore(req: DropRequirement, progress: Record<string, number>): number {
  if (req.sources) return bossesMatched(req.sources, progress);
  if (req.distinct) return req.items.filter((item) => (progress[norm(item)] ?? 0) > 0).length;
  let score = 0;
  for (const item of req.items) {
    const have = progress[norm(item)] ?? 0;
    const weight = req.points ? (Object.entries(req.points).find(([k]) => norm(k) === norm(item))?.[1] ?? 1) : 1;
    score += have * weight;
  }
  return score;
}

/** task-pool-02: how many bosses can each be credited with a different unit of their items (a bipartite matching). */
function bossesMatched(sources: Record<string, string[]>, progress: Record<string, number>): number {
  const bosses = Object.values(sources).map((items) => new Set(items.map(norm)));
  const units = [...new Set(bosses.flatMap((b) => [...b]))].flatMap((item) => Array<string>(Math.min(progress[item] ?? 0, bosses.length)).fill(item));
  const owner = units.map(() => -1);
  const assign = (b: number, seen: Set<number>): boolean =>
    units.some((item, u) => {
      if (!bosses[b]!.has(item) || seen.has(u)) return false;
      seen.add(u);
      if (owner[u] === -1 || assign(owner[u]!, seen)) return (owner[u] = b), true;
      return false;
    });
  return bosses.filter((_, b) => assign(b, new Set())).length;
}

/** A requirement's name on the task card: its `label`, else the one item, else "Points", "Any unique" or "Any 4 uniques"
 * (owner 2026-10-22: the card's title names the boss, so the line never repeats it). */
export const requirementLabel = (req: DropRequirement): string =>
  req.label ??
  (req.sources ? `Uniques from ${req.count} bosses` : req.items.length === 1 ? req.items[0]! : req.points ? 'Points' : req.distinct ? `${req.count} different uniques` : req.count === 1 ? 'Any unique' : `Any ${req.count} uniques`);

/** Has the team got the task's pet (or, for a family task, any member's pet) in this attempt? */
export const petGot = (task: DropTask, progress: Record<string, number>): boolean =>
  [...(task.pet ? [task.pet] : []), ...(task.pets ?? [])].some((pet) => (progress[norm(pet)] ?? 0) >= 1);

/** A line's own pets (multi-room-02): its boss's `pet`, or (task-pool-02) any of its `pets`. */
export const linePets = (req: DropRequirement): string[] => [...(req.pet ? [req.pet] : []), ...(req.pets ?? [])];
const linePet = (req: DropRequirement, progress: Record<string, number>) => linePets(req).some((pet) => (progress[norm(pet)] ?? 0) >= 1);

/**
 * The scores of an option's lines together (task-pool-02): an item two plain lines both list (a Virtus mask for Vardorvis
 * and Duke, a Dragon pickaxe for the Wilderness trio) counts for ONE of them — each unit goes to the line still missing
 * the most, so one drop never ticks two bosses' goals. Lines with points, `distinct` or `sources` score on their own.
 */
export function lineScores(group: DropRequirement[], progress: Record<string, number>): number[] {
  const plain = (r: DropRequirement) => !r.points && !r.distinct && !r.sources;
  const lists = group.map((r) => (plain(r) ? new Set(r.items.map(norm)) : new Set<string>()));
  const shared = new Set([...new Set(lists.flatMap((l) => [...l]))].filter((item) => lists.filter((l) => l.has(item)).length > 1));
  const scores = group.map((r, i) => (plain(r) ? [...lists[i]!].filter((item) => !shared.has(item)).reduce((n, item) => n + (progress[item] ?? 0), 0) : requirementScore(r, progress)));
  const missing = (i: number) => (linePet(group[i]!, progress) ? 0 : group[i]!.count - scores[i]!);
  for (const item of [...shared].sort()) {
    for (let unit = 0; unit < (progress[item] ?? 0); unit++) {
      const takers = group.map((_, i) => i).filter((i) => lists[i]!.has(item));
      const to = takers.reduce((a, b) => (missing(b) > missing(a) ? b : a));
      scores[to]!++;
    }
  }
  return scores;
}

/** Met by its count (`score`: its share from `lineScores`), or (multi-room-02) by its own boss's pet. */
export const requirementMet = (req: DropRequirement, progress: Record<string, number>, score = requirementScore(req, progress)): boolean =>
  score >= req.count || linePet(req, progress);

/** How far a line is, capped at its count; a line met by its boss's pet is full (multi-room-02). */
export const requirementProgress = (req: DropRequirement, progress: Record<string, number>, score = requirementScore(req, progress)): number =>
  requirementMet(req, progress, score) ? req.count : Math.min(score, req.count);

/** multi-room-02: the bosses a task's lines belong to, in card order (none for a one-boss task). */
export const taskBosses = (task: DropTask): string[] => [...new Set(task.options.flat().flatMap((r) => (r.boss ? [r.boss] : [])))];
/** A multi-boss room's task: lines from two or more bosses, every boss's goal needed. */
export const isMultiBoss = (task: DropTask | undefined): boolean => !!task && taskBosses(task).length >= 2;

export function taskComplete(task: DropTask, progress: Record<string, number>): boolean {
  return petGot(task, progress) || task.options.some((group) => { const scores = lineScores(group, progress); return group.every((r, i) => requirementMet(r, progress, scores[i])); });
}

/** Does any requirement of the task care about this item? */
export function taskWants(task: DropTask, item: string): boolean {
  const key = norm(item);
  return [...(task.pet ? [task.pet] : []), ...(task.pets ?? [])].some((pet) => norm(pet) === key) || task.options.some((group) => group.some((r) => linePets(r).some((pet) => norm(pet) === key) || r.items.some((i) => norm(i) === key)));
}

/**
 * Records a drop against the current room's task — the task as THIS team faces it (`effectiveTask`, sys-08), so a drop
 * that meets the board's count does not finish a cursed room. Drops for items the task does not need are ignored.
 */
export function applyDrop(board: Board, state: TeamState, item: string, quantity = 1, rules: Pick<EventRules, 'taskModifiers'> = DEFAULT_RULES): EngineResult {
  const room = board.rooms[state.currentRoom]!;
  if (!room.task) return { ok: false, reason: 'current room has no task' };
  if (state.currentRoomDone) return { ok: false, reason: 'current room already complete' };
  const key = norm(item);
  const task = effectiveTask(room.task, state, room.id, rules);
  if (!taskWants(task, item)) return { ok: false, reason: `${item} is not needed here` };
  const progress = { ...state.progress, [key]: (state.progress[key] ?? 0) + quantity };
  const done = taskComplete(task, progress);
  const isFinalBoss = room.kind === 'boss' && board.labyrinths[board.labyrinths.length - 1]?.boss === room.id;
  const completed = done && !state.completed.includes(room.id) ? [...state.completed, room.id] : state.completed;
  const next = done ? dropRoomModifiers(state, room.id) : state; // the modifier ends with the task
  return { ok: true, state: { ...next, progress, currentRoomDone: done, completed, finished: done && isFinalBoss } };
}

/** Spend a key to open the door on the edge to `to`; the door stays open for this team. */
/** The locked door between the current room and `to`, still closed for this team (shared gate check of every gate opener). */
export function lockedDoorTo(board: Board, state: TeamState, to: RoomId): { ok: true; edge: Edge; key: ItemType } | { ok: false; reason: string } {
  const edge = exits(board, state.currentRoom).find((e) => otherEnd(e, state.currentRoom) === to);
  if (!edge?.door) return { ok: false, reason: 'no door there' };
  if (state.openedDoors.includes(edgeKey(edge.from, edge.to))) return { ok: false, reason: 'door already open' };
  return { ok: true, edge, key: edge.door.key };
}

/** Marks a door open for this team (no inventory change: the use-item pipeline consumes the opener). */
export const openDoor = (state: TeamState, edge: Edge): TeamState => ({ ...state, openedDoors: [...state.openedDoors, edgeKey(edge.from, edge.to)] });

/** Opens a locked door with the matching key from the inventory (pure; the server goes through the use-item pipeline). */
export function useKey(board: Board, state: TeamState, to: RoomId): EngineResult {
  const door = lockedDoorTo(board, state, to);
  if (!door.ok) return door;
  const have = state.inventory[door.key] ?? 0;
  if (have < 1) return { ok: false, reason: `needs ${door.key}` };
  return { ok: true, state: openDoor({ ...state, inventory: { ...state.inventory, [door.key]: have - 1 } }, door.edge) };
}

/** Upgrades states saved by older engine versions (missing fields) to the current shape. */
export function normalizeState(board: Board, state: Partial<TeamState> & Pick<TeamState, 'currentRoom'>): TeamState {
  const base = initialState(board);
  // older saves miss the newer fields: the defaults fill them; `ca` merges so a partial object keeps its defaults
  // the Trial Chamber is gone (owner 2026-10-16): old saves drop its fields
  const kept: Partial<TeamState> & Record<string, unknown> = { ...state };
  delete kept.trial;
  delete kept.trialsDone;
  const merged: TeamState = { ...base, ...(kept as typeof state), completed: state.completed ?? [], ca: { ...base.ca, ...state.ca }, stateVersion: STATE_VERSION };
  // retired items (Steal → Thief's Hand, Dash / Skip / Skeleton Key dropped, keys → runes, barrier-03); unknown ids stay as they are. Sealed
  // units go through the same map, so a sealed retired item leaves no seal behind
  merged.inventory = migrateInventory(merged.inventory);
  merged.pouched = migrateInventory(merged.pouched);
  // room-types-15: portals walked into before they could wake count as woken
  const missed = merged.visited.filter((id) => board.rooms[id]?.kind === 'ancient-portal' && !merged.portals.includes(id));
  if (missed.length) merged.portals = [...merged.portals, ...missed];
  const room = board.rooms[merged.currentRoom];
  if (room?.task && merged.currentRoomDone && !merged.completed.includes(room.id)) merged.completed = [...merged.completed, room.id];
  return merged;
}

/** Convenience for authoring: a task requiring `count` of one item. */
export const simpleTask = (title: string, item: string, count = 1): DropTask => ({ title, options: [[{ items: [item], count }]] });
