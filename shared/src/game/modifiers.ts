/**
 * Per-team task modifiers (sys-08, `docs/DUNGEON-SYSTEMS.md` §5 `taskModifiers`): Curse of Burden, Cursed Shrine and
 * Blood Altar change what ONE team needs in a room without touching the shared board. Pure helpers; the engine binds
 * and drops them on arrival / completion, `effectiveTask` is what drops and views read.
 */
import type { EventRules } from './rules.js';
import type { Board, DropRequirement, DropTask, RoomId, TaskModifier, TeamState } from './types.js';

type Rules = Pick<EventRules, 'taskModifiers'>;

/** The modifiers bound to this room. */
export const roomModifiers = (state: Pick<TeamState, 'taskModifiers'>, room: RoomId): TaskModifier[] =>
  state.taskModifiers.filter((m) => typeof m.target === 'object' && m.target.room === room);

/** The total delta on a room, in steps, clamped to ±`rules.taskModifiers.maxStack` (extra modifiers stay listed but add nothing). */
export function roomDelta(state: Pick<TeamState, 'taskModifiers'>, room: RoomId, rules: Rules): number {
  const sum = roomModifiers(state, room).reduce((n, m) => n + m.delta, 0);
  const cap = rules.taskModifiers.maxStack;
  return Math.max(-cap, Math.min(cap, sum));
}

/** One step of a requirement: 1 unit, or for points requirements the lowest item value (else `rules.taskModifiers.pointsStep`). */
export function requirementStep(req: DropRequirement, rules: Rules): number {
  if (!req.points) return 1;
  const values = Object.values(req.points).filter((v) => v > 0);
  return values.length ? Math.min(...values) : rules.taskModifiers.pointsStep;
}

/** The task as this team faces it: every requirement of every option moved by the room's delta, never below one step. */
export function effectiveTask(task: DropTask, state: Pick<TeamState, 'taskModifiers'>, room: RoomId, rules: Rules): DropTask {
  const delta = roomDelta(state, room, rules);
  if (delta === 0) return task;
  return {
    ...task,
    options: task.options.map((group) =>
      group.map((req) => {
        const step = requirementStep(req, rules);
        return { ...req, count: Math.max(step, req.count + delta * step) };
      }),
    ),
  };
}

/**
 * Arrival at `room`: floating modifiers settle. `'next-monster'` binds to the first task room (not a boss) the team
 * arrives in that it has not completed or bypassed; `'next-boss'` to the next boss room. Other rooms leave them floating.
 */
export function bindModifiers(board: Board, state: TeamState, room: RoomId): TeamState {
  const r = board.rooms[room];
  if (!r?.task || state.completed.includes(room) || state.bypassed.includes(room)) return state;
  const binds = (m: TaskModifier) => (m.target === 'next-boss' ? r.kind === 'boss' : m.target === 'next-monster' ? r.kind !== 'boss' : false);
  if (!state.taskModifiers.some(binds)) return state;
  return { ...state, taskModifiers: state.taskModifiers.map((m) => (binds(m) ? { ...m, target: { room } } : m)) };
}

/**
 * A room's modifiers end with its task: completed, bypassed, or left behind. Leaving a boss unbeaten (`unbeaten`) puts
 * a Cursed Shrine's curse back on the next boss instead (room-types-10): its better loot still waits, so must its price.
 */
export function dropRoomModifiers(state: TeamState, room: RoomId, unbeaten = false): TeamState {
  if (!roomModifiers(state, room).length) return state;
  const bound = (m: TaskModifier) => typeof m.target === 'object' && m.target.room === room;
  return { ...state, taskModifiers: state.taskModifiers.flatMap((m) => (!bound(m) ? [m] : unbeaten && m.source === 'cursed-shrine' ? [{ ...m, target: 'next-boss' as const }] : [])) };
}

/** What the view tells about a room's modifiers: source item + delta each, in order. */
export const modifierSummary = (state: Pick<TeamState, 'taskModifiers'>, room: RoomId): { source: string; delta: number }[] =>
  roomModifiers(state, room).map((m) => ({ source: m.source, delta: m.delta }));
