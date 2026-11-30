/**
 * Hall of Champions (ca-06, `docs/DUNGEON-SYSTEMS.md` §8): the CA trial room. A dead end offering three difficulties;
 * the team picks one without knowing the task (owner 2026-10-16) and a CA of that tier is drawn for it then. Owner 2026-10-15: the team gets `ca.hall.timeLimitMinutes`
 * from its choice; success pays the CA's tier item; when the time runs out the team is put back in the room it came
 * from and the Hall is spent. Leaving the Hall during the trial gives it up the same way (`abandoned`). Pure.
 */
import { caFor } from './ca.js';
import { exits, otherEnd, relocate } from './engine.js';
import { grantCaReward } from './pending.js';
import type { EventRules } from './rules.js';
import type { Board, EngineResult, HallRun, PendingReward, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'ca'>;

/**
 * Whether a Hall can offer `ca.hall.slots` (generation): every difficulty has at least one enabled `hall` CA to draw
 * from. When one has none the labyrinth gets no Hall, never a partial one.
 */
export const hallCanOffer = (rules: Rules): boolean => rules.ca.hall.slots.every((tier) => caFor(rules, { context: 'hall', tier }).length > 0);

/** This team's trial in the Hall `room`, if it chose one there. */
export const hallRun = (state: Pick<TeamState, 'ca'>, room: RoomId): HallRun | undefined => state.ca.halls[room];

const withRun = (state: TeamState, room: RoomId, run: HallRun): TeamState => ({ ...state, ca: { ...state.ca, halls: { ...state.ca.halls, [room]: run } } });

/**
 * The choice (`POST /api/game/room-action` hall `choose { slot }`): only in the Hall, once per team per Hall. The CA is
 * drawn now from the slot's tier (`rng`: the action's seeded stream), so nobody knows it before picking. The time limit
 * starts now; `from` is the room the team will be put back in when it runs out.
 */
export function chooseHallTrial(board: Board, state: TeamState, slot: unknown, rules: Rules, now: Date, rng: () => number): EngineResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'hall' || room.hall?.slots.length !== 3) return { ok: false, reason: 'there is no Hall here' };
  if (hallRun(state, room.id)) return { ok: false, reason: 'your team has chosen its trial here already' };
  if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 0 || slot > 2) return { ok: false, reason: 'pick trial 1, 2 or 3' };
  const pool = caFor(rules, { context: 'hall', tier: room.hall.slots[slot]! });
  if (!pool.length) return { ok: false, reason: 'no trial of that difficulty in this event' };
  const from = state.previousRoom ?? exits(board, room.id).map((e) => otherEnd(e, room.id)).find((r) => board.rooms[r]?.kind !== 'boss');
  if (!from) return { ok: false, reason: 'there is no way back from here' };
  const caId = pool[Math.floor(rng() * pool.length)]!.id;
  const until = new Date(now.getTime() + rules.ca.hall.timeLimitMinutes * 60_000);
  return { ok: true, state: withRun(state, room.id, { choice: slot, caId, state: 'active', at: now.toISOString(), until: until.toISOString(), from }) };
}

/** manual-upload-review: a screenshot claim of the running trial's CA holds the trial open until it is checked. */
export function holdHall(state: TeamState, room: RoomId, claimId: string): TeamState {
  const run = hallRun(state, room);
  if (run?.state !== 'active' || run.held?.includes(claimId)) return state;
  return withRun(state, room, { ...run, held: [...(run.held ?? []), claimId] });
}

/** The claim was checked (accepted or rejected): it no longer holds the trial; a trial past its time then ends as usual. */
export function releaseHall(board: Board, state: TeamState, room: RoomId, claimId: string, now: Date): TeamState {
  const run = hallRun(state, room);
  if (!run?.held?.includes(claimId)) return state;
  const held = run.held.filter((id) => id !== claimId);
  const next: HallRun = { ...run, held };
  if (!held.length) delete next.held;
  return expireHall(board, withRun(state, room, next), now);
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
  if (run?.state !== 'active' || now.getTime() <= Date.parse(run.until) || run.held?.length) return state; // a waiting screenshot claim keeps it open
  const spent = withRun(state, room, { ...run, state: 'expired' });
  const back = relocate(board, spent, run.from);
  return back.ok ? back.state : spent;
}

/**
 * A completed CA (ca-03 `recordCaCompletion`) pays the team's running trial when it is that CA and inside the time:
 * the CA's tier reward as a `ca-hall` offer, and the trial is `done`. Any other CA pays nothing here.
 */
export function hallOn(
  board: Board,
  state: TeamState,
  caId: string,
  rules: Parameters<typeof grantCaReward>[1] & Rules,
  rng: () => number,
  /**
   * `claim` (manual-upload-review, owner 2026-11-30): an admin accepted a screenshot claim sent in the Hall `claim.room`
   * at `now`: it pays the trial even if the team walked out meanwhile, as long as it was sent inside the time.
   */
  o: { id: string; now: Date; claim?: { room: RoomId } },
): { state: TeamState; pending: PendingReward | null } {
  const room = o.claim?.room ?? state.currentRoom, run = hallRun(state, room);
  const open = run?.state === 'active' || (!!o.claim && run?.state === 'abandoned');
  if (board.rooms[room]?.kind !== 'hall' || !run || !open || run.caId !== caId || o.now.getTime() > Date.parse(run.until)) return { state, pending: null };
  const granted = grantCaReward(state, rules, rng, { caId, source: 'ca-hall', id: o.id, now: o.now });
  return { state: withRun(granted.state, room, { ...run, state: 'done' }), pending: granted.pending };
}
