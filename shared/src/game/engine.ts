import type { Board, DropRequirement, DropTask, Edge, EngineResult, ItemType, Room, RoomId, TeamState } from './types.js';
import type { EventRules } from './rules.js';
import { migrateInventory } from './items.js';

export const edgeKey = (a: RoomId, b: RoomId): string => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Bump when TeamState gains or changes fields; `normalizeState` fills what older saves miss. 2 = sys-03 dungeon-system fields, 3 = `rev` (sys-16). */
export const STATE_VERSION = 3;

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
    taskModifiers: [],
    rewardModifiers: [],
    contract: null,
    encounter: null,
    pendingRewards: [],
    trial: null,
    trialsDone: [],
    portals: [],
    specialUses: {},
    shrine: null,
    ca: { roomBonus: [], halls: {}, doors: [] },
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
  return {
    ...state,
    previousRoom: state.currentRoom,
    currentRoom: to,
    currentRoomDone: !room.task || state.completed.includes(to) || state.bypassed.includes(to), // a cloaked room stays passable (item-02)
    progress: {},
    visited: state.visited.includes(to) ? state.visited : [...state.visited, to],
  };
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

export const norm = (s: string) => s.trim().toLowerCase();

/** Score of one requirement given the progress map: units (or points) collected across its items. */
export function requirementScore(req: DropRequirement, progress: Record<string, number>): number {
  let score = 0;
  for (const item of req.items) {
    const have = progress[norm(item)] ?? 0;
    const weight = req.points ? (Object.entries(req.points).find(([k]) => norm(k) === norm(item))?.[1] ?? 1) : 1;
    score += have * weight;
  }
  return score;
}

export const requirementMet = (req: DropRequirement, progress: Record<string, number>): boolean => requirementScore(req, progress) >= req.count;

export function taskComplete(task: DropTask, progress: Record<string, number>): boolean {
  return task.options.some((group) => group.every((r) => requirementMet(r, progress)));
}

/** Does any requirement of the task care about this item? */
export function taskWants(task: DropTask, item: string): boolean {
  const key = norm(item);
  return task.options.some((group) => group.some((r) => r.items.some((i) => norm(i) === key)));
}

/** Records a drop against the current room's task. Drops for items the task does not need are ignored. */
export function applyDrop(board: Board, state: TeamState, item: string, quantity = 1): EngineResult {
  const room = board.rooms[state.currentRoom]!;
  if (!room.task) return { ok: false, reason: 'current room has no task' };
  if (state.currentRoomDone) return { ok: false, reason: 'current room already complete' };
  const key = norm(item);
  if (!taskWants(room.task, item)) return { ok: false, reason: `${item} is not needed here` };
  const progress = { ...state.progress, [key]: (state.progress[key] ?? 0) + quantity };
  const done = taskComplete(room.task, progress);
  const isFinalBoss = room.kind === 'boss' && board.labyrinths[board.labyrinths.length - 1]?.boss === room.id;
  const completed = done && !state.completed.includes(room.id) ? [...state.completed, room.id] : state.completed;
  return { ok: true, state: { ...state, progress, currentRoomDone: done, completed, finished: done && isFinalBoss } };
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

/** Empties the chest in the current room into the team inventory. The caller enforces the board-wide race rule. */
export function openChest(board: Board, state: TeamState, alreadyEmptied: readonly RoomId[]): EngineResult {
  const room: Room = board.rooms[state.currentRoom]!;
  if (!room.chest) return { ok: false, reason: 'no chest here' };
  if (alreadyEmptied.includes(room.id)) return { ok: false, reason: 'chest is empty' };
  const inventory = { ...state.inventory };
  for (const item of room.chest.contents) inventory[item] = (inventory[item] ?? 0) + 1;
  return { ok: true, state: { ...state, inventory } };
}

/** Upgrades states saved by older engine versions (missing fields) to the current shape. */
export function normalizeState(board: Board, state: Partial<TeamState> & Pick<TeamState, 'currentRoom'>): TeamState {
  const base = initialState(board);
  // older saves miss the newer fields: the defaults fill them; `ca` merges so a partial object keeps its defaults
  const merged: TeamState = { ...base, ...state, completed: state.completed ?? [], ca: { ...base.ca, ...state.ca }, stateVersion: STATE_VERSION };
  // retired backlog items (Steal → Thief's Hand, Dash / Skip dropped; sys-02); unknown ids stay as they are
  merged.inventory = migrateInventory(merged.inventory);
  const room = board.rooms[merged.currentRoom];
  if (room?.task && merged.currentRoomDone && !merged.completed.includes(room.id)) merged.completed = [...merged.completed, room.id];
  return merged;
}

/** Convenience for authoring: a task requiring `count` of one item. */
export const simpleTask = (title: string, item: string, count = 1): DropTask => ({ title, options: [[{ items: [item], count }]] });
