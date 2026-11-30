import { randomUUID } from 'node:crypto';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { buildTeamView, claimChoices, springBait, type BaitTrap, expireHall, hallLeft, initialState, lootVaultOn, seededRng, move, normalizeState, openChestFor, portalTravel, teleport, visibleTokens, type Board, type EngineResult, type EventRules, type TeamState, type TeamToken, type TeamView } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { bossStandings, feedForTeam } from './feed.js';
import { logDrops, taskDrops } from './teamDrops.js';
import { passwordsNear, pendingClaims } from './claims.js';
import { settleOnLeave, type RewardContext } from './rewardLog.js';
import { getBoard } from './boards/index.js';
import { rulesFor } from './rules.js';

export interface GameContext {
  event: typeof schema.events.$inferSelect;
  board: Board;
  team: typeof schema.teams.$inferSelect;
  /** The event's effective rules (sys-01). */
  rules: EventRules;
}

/** The running event + the user's team in it, or null when there is nothing to play. */
export async function contextForUser(db: Db, userId: string): Promise<GameContext | null> {
  const event = await db.query.events.findFirst({ where: eq(schema.events.status, 'running') });
  if (!event) return null;
  const rows = await db
    .select({ team: schema.teams })
    .from(schema.teamMembers)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.teamMembers.teamId))
    .where(and(eq(schema.teamMembers.userId, userId), eq(schema.teams.eventId, event.id)))
    .limit(1);
  const team = rows[0]?.team;
  if (!team) return null;
  const rules = rulesFor(event);
  return { event, board: getBoard(event.boardId, rules), team, rules };
}

export async function loadState(db: Db, ctx: Pick<GameContext, 'event' | 'team' | 'board'>): Promise<TeamState> {
  const row = await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, ctx.team.id) });
  if (row) return normalizeState(ctx.board, row.state);
  const state = initialState(ctx.board);
  await db.insert(schema.teamState).values({ teamId: ctx.team.id, state }).onConflictDoNothing();
  return state;
}

/** A transaction handle; everything a `withTeamStates` callback writes goes through it. */
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
/** Either the pool or a transaction: read helpers accept both. */
export type Queryable = Db | Tx;

export type TxOutcome<T> = { ok: true; value: T } | { ok: false; reason: string };

/** The reason of an action refused because the team changed since its player looked (sys-16). */
export const STALE = 'stale';

/** The team state revision a player's action was based on (sys-16); absent = no guard (Dink, admin, dev tools). */
export interface Seen {
  teamId: string;
  rev: number;
}

export interface TeamStatesTx {
  tx: Tx;
  /** The locked, normalized state of one of the requested teams (throws for any other team). */
  get(teamId: string): TeamState;
  /** Replaces a requested team's state; written when the callback succeeds. */
  set(teamId: string, state: TeamState): void;
}

/** Thrown inside the transaction to roll back a rejected callback (claims and other rows it wrote included). */
class Rejected extends Error {
  constructor(public readonly reason: string) {
    super(reason);
  }
}

/**
 * Runs `fn` on the states of `teamIds` inside ONE transaction (sys-03, `docs/DUNGEON-SYSTEMS.md` §9): missing rows are
 * created from `initialState`, every row is locked `FOR UPDATE` in team-id order (two actions on teams A and B always
 * lock A first, so they never deadlock), and only the states `fn` changed are written. Every state change in the
 * server goes through here: the Dink webhook, player actions and admin fixes can no longer overwrite each other.
 *
 * `fn` returns `{ ok: false, reason }` to reject: the transaction rolls back and NOTHING is written — also not the
 * event-table rows it inserted through `tx` (chest claims, logs). New event tables (item_events, reward_log, …) are
 * written through `tx` inside `fn` the same way, so they commit or roll back together with the states.
 *
 * Every written state gets `rev` + 1 (sys-16). `seen` = the rev of the acting team its player was looking at: if the
 * team changed since, the call is refused with STALE before `fn` runs (checked under the lock, so it is atomic).
 */
export async function withTeamStates<T>(
  db: Db,
  board: Board,
  teamIds: readonly string[],
  fn: (s: TeamStatesTx) => Promise<TxOutcome<T>> | TxOutcome<T>,
  seen?: Seen,
  /** reward-02: with the event given, a team that changed rooms settles its open reward offers before the write. */
  settle?: RewardContext,
): Promise<TxOutcome<T>> {
  const ids = [...new Set(teamIds)].sort();
  try {
    return await db.transaction(async (tx) => {
      // create missing rows first (sorted, one statement) so every team has a row to lock
      await tx
        .insert(schema.teamState)
        .values(ids.map((teamId) => ({ teamId, state: initialState(board) })))
        .onConflictDoNothing();
      const rows = await tx.select().from(schema.teamState).where(inArray(schema.teamState.teamId, ids)).orderBy(asc(schema.teamState.teamId)).for('update');
      const before = new Map(rows.map((r) => [r.teamId, normalizeState(board, r.state)]));
      const after = new Map<string, TeamState>();
      // ca-06: a Hall trial whose time ran out puts the team back where it came from, before anything else reads it
      const now = new Date();
      for (const [teamId, state] of before) {
        const expired = expireHall(board, state, now);
        if (expired !== state) after.set(teamId, expired);
      }
      const known = (teamId: string) => {
        if (!before.has(teamId)) throw new Error(`team ${teamId} was not locked by this transaction`);
      };
      if (seen) {
        known(seen.teamId);
        if (before.get(seen.teamId)!.rev !== seen.rev) throw new Rejected(STALE);
      }
      const outcome = await fn({
        tx,
        get: (teamId) => {
          known(teamId);
          return after.get(teamId) ?? before.get(teamId)!;
        },
        set: (teamId, state) => {
          known(teamId);
          after.set(teamId, state);
        },
      });
      if (!outcome.ok) throw new Rejected(outcome.reason);
      for (const [teamId, state] of after) after.set(teamId, hallLeft(before.get(teamId)!, state)); // ca-06: leaving the Hall gives its trial up
      if (settle) for (const [teamId, state] of after) after.set(teamId, await settleOnLeave(tx, settle, teamId, before.get(teamId)!, state));
      // room-types-11: walking into a vault the team has not looted pops up its treasure (after settling, so it stays open)
      if (settle) for (const [teamId, state] of after) after.set(teamId, lootVaultOn(board, before.get(teamId)!, state, settle.rules, seededRng(settle.event.seed, 'vault', teamId, state.currentRoom), { id: randomUUID(), now }));
      if (settle) await springBaits(tx, board, settle, before, after, now);
      for (const [teamId, state] of after) {
        const old = before.get(teamId)!;
        if (JSON.stringify(state) === JSON.stringify(old)) continue;
        await tx.update(schema.teamState).set({ state: { ...state, rev: old.rev + 1 }, updatedAt: new Date() }).where(eq(schema.teamState.teamId, teamId));
      }
      return outcome;
    });
  } catch (err) {
    if (err instanceof Rejected) return { ok: false, reason: err.reason };
    throw err;
  }
}

/**
 * room-types-07: a team that changed rooms in this transaction walks into any rival Bait Chest there (`springBait`).
 * The traps are read from every team's state (the locked teams' fresh ones); a catch or a Shield block is logged as
 * the placer's `bait-chest` event aimed at the caught team, so both read it in their feed.
 */
async function springBaits(tx: Tx, board: Board, ctx: RewardContext, before: Map<string, TeamState>, after: Map<string, TeamState>, now: Date): Promise<void> {
  const moved = [...after].filter(([teamId, s]) => s.currentRoom !== before.get(teamId)!.currentRoom);
  if (!moved.length) return;
  const traps: BaitTrap[] = (await allTeamStates(tx, ctx.event.id, board)).flatMap(({ team, state }) => (after.get(team.id) ?? before.get(team.id) ?? state).traps.map((room) => ({ room, team: team.id })));
  if (!traps.length) return;
  for (const [teamId, state] of moved) {
    const sprung = springBait(board, teamId, before.get(teamId)!, state, traps, ctx.rules);
    if (!sprung) continue;
    after.set(teamId, sprung.state);
    await tx.insert(schema.itemEvents).values({ eventId: ctx.event.id, teamId: sprung.trap.team, userId: null, item: 'bait-chest', target: { room: sprung.trap.room }, targetTeamId: teamId, outcome: sprung.outcome, detail: { sprung: true, room: sprung.trap.room }, createdAt: now });
  }
}

/** Every team of the event with its (normalized) state — server-side only; handlers copy out single facts (item-11). */
export async function allTeamStates(db: Queryable, eventId: string, board: Board): Promise<{ team: typeof schema.teams.$inferSelect; state: TeamState }[]> {
  const rows = await db
    .select({ team: schema.teams, state: schema.teamState.state })
    .from(schema.teams)
    .leftJoin(schema.teamState, eq(schema.teamState.teamId, schema.teams.id))
    .where(eq(schema.teams.eventId, eventId));
  return rows.map(({ team, state }) => ({ team, state: state ? normalizeState(board, state) : initialState(board) }));
}

/**
 * Every team of the event with its current room (the raw positions: only for the server and the admin), plus the legend's
 * public facts (layout-03): rooms completed, member names and the end-boss finish place.
 */
export async function allTeamTokens(db: Queryable, eventId: string, board: Board): Promise<TeamToken[]> {
  const teams = await allTeamStates(db, eventId, board);
  const ids = teams.map((t) => t.team.id);
  const members = ids.length
    ? await db
        .select({ teamId: schema.teamMembers.teamId, rsn: schema.users.rsn, displayName: schema.users.displayName, username: schema.users.username })
        .from(schema.teamMembers)
        .innerJoin(schema.users, eq(schema.users.id, schema.teamMembers.userId))
        .where(inArray(schema.teamMembers.teamId, ids))
        .orderBy(asc(schema.users.username))
    : [];
  const endBoss = board.labyrinths[board.labyrinths.length - 1]?.boss;
  const finishes = endBoss
    ? await db
        .select({ teamId: schema.bossClears.teamId, place: schema.bossClears.place })
        .from(schema.bossClears)
        .where(and(eq(schema.bossClears.eventId, eventId), eq(schema.bossClears.bossRoom, endBoss), eq(schema.bossClears.voided, false)))
    : [];
  return teams.map(({ team, state: s }) => ({
    teamId: team.id,
    name: team.name,
    color: team.color,
    room: s.currentRoom,
    labyrinth: board.rooms[s.currentRoom]?.labyrinth,
    finished: s.finished,
    roomsVisited: s.visited.length,
    roomsCompleted: s.completed.length,
    members: members.filter((m) => m.teamId === team.id).map((m) => m.rsn || m.displayName || m.username),
    finishPlace: finishes.find((f) => f.teamId === team.id)?.place,
    ...(s.contract ? { contracted: true } : {}),
  }));
}

/**
 * The tokens a viewer gets (sys-07): rivals follow `rules.visibility.rivals` — out of sight their room is blank and a
 * Tracking Rune sighting may stand in as a ghost (`visibleTokens`). This is the only place positions leave the server.
 */
export async function teamTokens(db: Db, ctx: GameContext, revealAll = false): Promise<TeamToken[]> {
  const tokens = await allTeamTokens(db, ctx.event.id, ctx.board);
  if (revealAll || ctx.rules.visibility.rivals === 'always') return visibleTokens(ctx.board, initialState(ctx.board), ctx.team.id, tokens, ctx.rules, true);
  return visibleTokens(ctx.board, await loadState(db, ctx), ctx.team.id, tokens, ctx.rules);
}

export async function viewForTeam(db: Db, ctx: GameContext, revealAll = false): Promise<TeamView> {
  const state = await loadState(db, ctx);
  const view = buildTeamView(ctx.board, state, [], revealAll, ctx.rules); // every team its own chests (owner 2026-10-17)
  return {
    ...view,
    feed: await feedForTeam(db, ctx),
    bossStandings: await bossStandings(db, ctx),
    taskDrops: await taskDrops(db, ctx, state),
    logDrops: await logDrops(db, ctx),
    // manual-upload-approval: the team's unchecked screenshot claims, what it may claim now, and the day's password
    claims: await pendingClaims(db, ctx),
    claimChoices: state.finished ? { items: [], kills: [], cas: [] } : claimChoices(ctx.board, state, ctx.rules),
    passwords: await passwordsNear(db, ctx),
  }; // sys-11 / boss-reward-02 / task-card-drop-checklist: read on every build, so reloads show the truth
}

export type MoveOutcome = { ok: true; view: TeamView } | { ok: false; reason: string };

/** `rev` = the team state revision the player saw (sys-16); undefined skips the stale guard. */
export async function moveTeam(db: Db, ctx: GameContext, to: string, rev?: number): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => move(ctx.board, state, to), rev);
}

/** One engine step on the caller's team inside `withTeamStates`, answered with the fogged view. */
async function engineAction(db: Db, ctx: GameContext, step: (state: TeamState) => EngineResult, rev?: number): Promise<MoveOutcome> {
  const r = await withTeamStates(
    db,
    ctx.board,
    [ctx.team.id],
    ({ get, set }) => {
      const result = step(get(ctx.team.id));
      if (!result.ok) return result;
      set(ctx.team.id, result.state);
      return { ok: true, value: null };
    },
    seenRev(ctx, rev),
    ctx,
  );
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx) };
}

/** The stale guard for the caller's own team, when the client sent the rev it saw. */
export const seenRev = (ctx: GameContext, rev: number | undefined): Seen | undefined => (rev === undefined ? undefined : { teamId: ctx.team.id, rev });

export type ChestOutcome = { ok: true; view: TeamView; items: string[]; mimic: boolean } | { ok: false; reason: string };

/**
 * Open the chest in the team's room (owner 2026-10-17: every team loots every chest once, its own seeded roll — no race):
 * the items go straight into the bag, or a mimic is revealed to the team (room-types-04) and gives nothing yet.
 */
export async function openChestForTeam(db: Db, ctx: GameContext, rev?: number): Promise<ChestOutcome> {
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], ({ get, set }) => {
    const state = get(ctx.team.id);
    const result = openChestFor(ctx.board, state, ctx.rules, seededRng(ctx.event.seed, 'chest', ctx.team.id, state.currentRoom));
    if (!result.ok) return result;
    set(ctx.team.id, result.state);
    return { ok: true, value: { items: result.items, mimic: result.mimic } };
  }, seenRev(ctx, rev));
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), items: r.value.items, mimic: r.value.mimic };
}

/** Take the current room's teleport to the boss room (the client asks the team first: there is no way back). */
export async function teleportTeam(db: Db, ctx: GameContext, rev?: number): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => teleport(ctx.board, state), rev);
}

/** room-types-15: travel from the awake Ancient Portal the team stands on to another awake one of its labyrinth (settles like walking out). */
export async function portalTravelTeam(db: Db, ctx: GameContext, to: string, rev?: number): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => portalTravel(ctx.board, state, to), rev);
}

/**
 * ca-06: every Hall trial of the running event whose time ran out is settled (the team put back, the Hall spent) — the
 * server's sweep, so a team that is not acting still sees it happen. Returns the teams that changed.
 */
export async function expireHallTrials(db: Db): Promise<{ eventId: string; teams: string[] } | null> {
  const event = await db.query.events.findFirst({ where: eq(schema.events.status, 'running') });
  if (!event) return null;
  const rows = await db
    .select({ teamId: schema.teamState.teamId, state: schema.teamState.state })
    .from(schema.teamState)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.teamState.teamId))
    .where(eq(schema.teams.eventId, event.id));
  const now = Date.now();
  const due = rows.filter((r) => Object.values((r.state as TeamState).ca?.halls ?? {}).some((h) => h.state === 'active' && !h.held?.length && Date.parse(h.until) < now)).map((r) => r.teamId);
  if (!due.length) return { eventId: event.id, teams: [] };
  const board = getBoard(event.boardId, rulesFor(event));
  await withTeamStates(db, board, due, () => ({ ok: true, value: null }));
  return { eventId: event.id, teams: due };
}
