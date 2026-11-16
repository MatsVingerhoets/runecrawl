import { routeCrypt } from './crypt.js';
import { applyDrop, norm, taskComplete, taskWants } from './engine.js';
import { DEFAULT_RULES, type EventRules } from './rules.js';
import type { Board, ContractState, TeamState } from './types.js';

/**
 * Progress router (sys-10): one Dink unit advances exactly one tracker. Order, from `docs/DUNGEON-SYSTEMS.md` §5:
 *   1. `encounter` — a mimic fight / bait trap in the current room; the room's own task waits.
 *   2. `contract`  — an active Blood Contract; NO dungeon task (room, boss) progresses while it is set (contract-03).
 *                    With `contract.locksOptional` (default) it comes BEFORE the encounter, which is frozen too; with
 *                    `contract.locksBoss` off, a boss room's own task still counts what the contract does not want.
 *                    The unit that completes the contract clears it (`RouteResult.fulfilled`): the frozen task is open
 *                    again with the progress it had.
 *   3. `crypt`     — a started crypt (crypt-04): only its task counts until it is done; the completing unit grants the relic.
 *   4. `room`      — the current room's task as this team faces it (`effectiveTask`, sys-08).
 * `ca-bonus` is the one parallel tracker: a Combat Achievement never touches the room task (`routeAchievement`).
 * Trackers whose feature is not built yet are no-ops behind their state field being null, so this lands first.
 */
export type Tracker = 'room' | 'encounter' | 'contract' | 'crypt' | 'ca-bonus';
export const TRACKERS: readonly Tracker[] = ['room', 'encounter', 'contract', 'crypt', 'ca-bonus'];

export interface ProgressUnit {
  item: string;
  quantity: number;
  /** The line's GE value in gp (Dink `priceEach` × quantity); absent when the source sent no price. */
  value?: number;
}

export type RoutedUnit = ProgressUnit & ({ tracker: Tracker } | { tracker: null; reason: string });

export interface RouteResult {
  state: TeamState;
  units: RoutedUnit[];
  /** Units that advanced a tracker, in order. */
  counted: (ProgressUnit & { tracker: Tracker })[];
  /** Units nothing wanted, with the reason (for the log). */
  ignored: (ProgressUnit & { reason: string })[];
  /** Units that went into the Forager's Pouch instead (crypt-03): one per ignored item line worth `crypt.pouchMinValue`+, only with the relic. */
  pouched: number;
  /** contract-03: the Blood Contract these units completed (it is gone from `state`). */
  fulfilled?: ContractState;
}

type Rules = Pick<EventRules, 'taskModifiers' | 'crypt' | 'contract'>;

const add = (progress: Record<string, number>, item: string, quantity: number): Record<string, number> => ({ ...progress, [norm(item)]: (progress[norm(item)] ?? 0) + quantity });

/** Routes ONE unit (one loot item line); pure. */
export function routeUnit(board: Board, state: TeamState, item: string, quantity: number, rules: Rules = DEFAULT_RULES): { state: TeamState; tracker: Tracker } | { state: TeamState; tracker: null; reason: string } {
  if (quantity < 1) return { state, tracker: null, reason: 'nothing dropped' };
  const contract = state.contract;
  const encounter = state.encounter && state.encounter.room === state.currentRoom ? state.encounter : null;
  if (encounter && !(contract && rules.contract.locksOptional)) {
    if (!taskWants(encounter.task, item)) return { state, tracker: null, reason: `${item} is not needed for the ${encounter.kind} fight` };
    return { state: { ...state, encounter: { ...encounter, progress: add(encounter.progress, item, quantity) } }, tracker: 'encounter' };
  }
  if (contract) {
    if (taskWants(contract.task, item)) {
      const progress = add(contract.progress, item, quantity);
      // the completing unit ends the contract: every frozen task is open again, its progress untouched
      return { state: { ...state, contract: taskComplete(contract.task, progress) ? null : { ...contract, progress } }, tracker: 'contract' };
    }
    const bossOpen = board.rooms[state.currentRoom]?.kind === 'boss' && !rules.contract.locksBoss;
    if (!bossOpen) return { state, tracker: null, reason: 'a Blood Contract is active' };
    const boss = applyDrop(board, state, item, quantity, rules);
    return boss.ok ? { state: boss.state, tracker: 'room' } : { state, tracker: null, reason: boss.reason };
  }
  const crypt = routeCrypt(board, state, item, quantity, rules);
  if (crypt) return crypt;
  const room = applyDrop(board, state, item, quantity, rules);
  if (room.ok) return { state: room.state, tracker: 'room' };
  return { state, tracker: null, reason: room.reason };
}

/**
 * Routes every unit of one Dink event, in order, each to the first tracker that wants it. With the Forager's Pouch
 * (crypt-03, §7a) every unit no tracker wanted AND worth at least `crypt.pouchMinValue` gp fills the pouch by one —
 * one per loot line (a stack counts once, by its total value); a line without a price never counts. The payout is the
 * caller's (`pouchRewardOn`).
 */
export function routeProgress(board: Board, state: TeamState, units: readonly ProgressUnit[], rules: Rules = DEFAULT_RULES): RouteResult {
  const out: RouteResult = { state, units: [], counted: [], ignored: [], pouched: 0 };
  const forager = state.relics.includes('foragers-pouch');
  for (const u of units) {
    const bound = out.state.contract;
    const r = routeUnit(board, out.state, u.item, u.quantity, rules);
    out.state = r.state;
    if (bound && !r.state.contract && r.tracker === 'contract') out.fulfilled = bound;
    if (r.tracker) {
      out.units.push({ ...u, tracker: r.tracker });
      out.counted.push({ ...u, tracker: r.tracker });
    } else {
      out.units.push({ ...u, tracker: null, reason: r.reason });
      out.ignored.push({ ...u, reason: r.reason });
      if (forager && u.quantity >= 1 && u.value !== undefined && u.value >= rules.crypt.pouchMinValue) out.pouched++;
    }
  }
  if (out.pouched) out.state = { ...out.state, pouch: out.state.pouch + out.pouched };
  return out;
}

/** Is the encounter / contract the unit went to now complete? (Their follow-ups belong to their own tickets.) */
export function trackerComplete(board: Board, state: TeamState, tracker: Tracker): boolean {
  switch (tracker) {
    case 'encounter':
      return !!state.encounter && taskComplete(state.encounter.task, state.encounter.progress);
    case 'contract':
      return !state.contract; // the completing unit cleared it (contract-03)
    case 'crypt':
      return !state.cryptRun; // the completing unit ends the run (and granted the relic)
    case 'room':
      return state.currentRoomDone;
    case 'ca-bonus':
      return state.ca.roomBonus.includes(state.currentRoom);
  }
}

/**
 * A Combat Achievement completion (Dink `COMBAT_ACHIEVEMENT`, ca-03): the current room's CA bonus counts in parallel with
 * the task, only while the team stands in that room and has not bypassed or already earned it. Hall choices, Challenge
 * Doors and prestige join here with their tickets. Never touches `progress`, `currentRoomDone` or `completed`.
 */
export function routeAchievement(board: Board, state: TeamState, caId: string, rules: Pick<EventRules, 'contract'> = DEFAULT_RULES): { state: TeamState; tracker: 'ca-bonus' } | { state: TeamState; tracker: null; reason: string } {
  if (state.contract && rules.contract.locksOptional) return { state, tracker: null, reason: 'a Blood Contract is active' }; // contract-03: optional objectives are frozen too
  const room = board.rooms[state.currentRoom];
  if (!room?.caBonus) return { state, tracker: null, reason: 'this room has no CA bonus' };
  if (room.caBonus.caId !== caId) return { state, tracker: null, reason: `${caId} is not this room's CA bonus` };
  if (state.bypassed.includes(room.id)) return { state, tracker: null, reason: 'the room was bypassed' };
  if (state.ca.roomBonus.includes(room.id)) return { state, tracker: null, reason: 'CA bonus already earned here' };
  return { state: { ...state, ca: { ...state.ca, roomBonus: [...state.ca.roomBonus, room.id] } }, tracker: 'ca-bonus' };
}

/** Takes `quantity` of `item` back off the tracker a drop advanced (admin undo); the room tracker is recomputed by the caller. */
export function reverseUnit(state: TeamState, tracker: Exclude<Tracker, 'room'>, item: string, quantity: number, room: string): TeamState {
  const sub = (progress: Record<string, number>): Record<string, number> => {
    const key = norm(item);
    const left = (progress[key] ?? 0) - quantity;
    const next = { ...progress };
    if (left > 0) next[key] = left;
    else delete next[key];
    return next;
  };
  switch (tracker) {
    case 'encounter':
      return state.encounter && state.encounter.room === room ? { ...state, encounter: { ...state.encounter, progress: sub(state.encounter.progress) } } : state;
    case 'contract':
      return state.contract ? { ...state, contract: { ...state.contract, progress: sub(state.contract.progress) } } : state;
    case 'crypt': // a finished crypt keeps its relic (§7a: never lost); an open run gives the units back
      return state.cryptRun && state.cryptRun.room === room ? { ...state, cryptRun: { ...state.cryptRun, progress: sub(state.cryptRun.progress) } } : state;
    case 'ca-bonus':
      return { ...state, ca: { ...state.ca, roomBonus: state.ca.roomBonus.filter((r) => r !== room) } };
  }
}
