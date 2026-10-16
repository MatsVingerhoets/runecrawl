/**
 * Hall of Champions (ca-06, `docs/DUNGEON-SYSTEMS.md` §8): the CA trial room. A dead end with three CA trials of rising
 * tier; the team picks one, and the other two close for it. Owner 2026-10-15: the team gets `ca.hall.timeLimitMinutes`
 * from its choice; success pays the CA's tier item; when the time runs out the team is put back in the room it came
 * from and the Hall is spent. Leaving the Hall during the trial gives it up the same way (`abandoned`). Pure.
 */
import { caById, caFor } from './ca.js';
import { exits, otherEnd, relocate } from './engine.js';
import { grantCaReward } from './pending.js';
import type { EventRules } from './rules.js';
import type { Board, EngineResult, HallRun, PendingReward, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'ca'>;

/**
 * A Hall's three trials (generation): one CA per `ca.hall.slots` entry from the event's enabled `hall` CAs of that slot's
 * tiers, three distinct activities. Null when a slot finds no candidate — then the labyrinth gets no Hall, never a
 * partial one.
 */
export function hallTrials(rules: Rules, rnd: () => number): string[] | null {
  const pool = caFor(rules, { context: 'hall' });
  const used = new Set<string>();
  const out: string[] = [];
  for (const slot of rules.ca.hall.slots) {
    const options = pool.filter((d) => slot.includes(d.dungeonTier) && !used.has(d.activity));
    if (!options.length) return null;
    const pick = options[Math.floor(rnd() * options.length)]!;
    used.add(pick.activity);
    out.push(pick.id);
  }
  return out;
}

/** This team's trial in the Hall `room`, if it chose one there. */
export const hallRun = (state: Pick<TeamState, 'ca'>, room: RoomId): HallRun | undefined => state.ca.halls[room];

const withRun = (state: TeamState, room: RoomId, run: HallRun): TeamState => ({ ...state, ca: { ...state.ca, halls: { ...state.ca.halls, [room]: run } } });

/**
 * The choice (`POST /api/game/room-action` hall `choose { slot }`): only in the Hall, once per team per Hall. The time
 * limit starts now; `from` is the room the team will be put back in when it runs out.
 */
export function chooseHallTrial(board: Board, state: TeamState, slot: unknown, rules: Rules, now: Date): EngineResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'hall' || room.hall?.challenges.length !== 3) return { ok: false, reason: 'there is no Hall here' };
  if (hallRun(state, room.id)) return { ok: false, reason: 'your team has chosen its trial here already' };
  if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot > 2) return { ok: false, reason: 'pick trial 1, 2 or 3' };
  if (!caById(room.hall.challenges[slot]!)) return { ok: false, reason: 'that trial is not in this event' };
  const from = state.previousRoom ?? exits(board, room.id).map((e) => otherEnd(e, room.id)).find((r) => board.rooms[r]?.kind !== 'boss');
  if (!from) return { ok: false, reason: 'there is no way back from here' };
  const until = new Date(now.getTime() + rules.ca.hall.timeLimitMinutes * 60_000);
  return { ok: true, state: withRun(state, room.id, { choice: slot, state: 'active', at: now.toISOString(), until: until.toISOString(), from }) };
}

/** The team left a Hall with its trial running (`before` → `after`, any move or relocation): the trial is given up. */
export function hallLeft(before: TeamState, after: TeamState): TeamState {
  const room = before.currentRoom, run = hallRun(after, room);
  if (after.currentRoom === room || run?.state !== 'active') return after;
  return withRun(after, room, { ...run, state: 'abandoned' });
}

/** The time ran out on the team's trial (checked on every locked load and by the server's sweep): back to `from`, spent. */
export function expireHall(board: Board, state: TeamState, now: Date): TeamState {
  const room = state.currentRoom, run = hallRun(state, room);
  if (run?.state !== 'active' || now.getTime() <= Date.parse(run.until)) return state;
  const spent = withRun(state, room, { ...run, state: 'expired' });
  const back = relocate(board, spent, run.from);
  return back.ok ? back.state : spent;
}

/**
 * A completed CA (ca-03 `recordCaCompletion`) pays the team's running trial when it is that CA and inside the time:
 * the CA's tier reward as a `ca-hall` offer, and the trial is `done`. Completions of the unchosen trials pay nothing.
 */
export function hallOn(board: Board, state: TeamState, caId: string, rules: Parameters<typeof grantCaReward>[1] & Rules, rng: () => number, o: { id: string; now: Date }): { state: TeamState; pending: PendingReward | null } {
  const room = state.currentRoom, run = hallRun(state, room), trials = board.rooms[room]?.hall?.challenges;
  if (run?.state !== 'active' || trials?.[run.choice] !== caId || o.now.getTime() > Date.parse(run.until)) return { state, pending: null };
  const granted = grantCaReward(state, rules, rng, { caId, source: 'ca-hall', id: o.id, now: o.now });
  return { state: withRun(granted.state, room, { ...run, state: 'done' }), pending: granted.pending };
}
