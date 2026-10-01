import { and, asc, eq, inArray } from 'drizzle-orm';
import { buildTeamView, initialState, move, normalizeState, openChest, teleport, useKey, type Board, type EngineResult, type EventRules, type TeamState, type TeamToken, type TeamView } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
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
  return { event, board: getBoard(event.boardId), team, rules: rulesFor(event) };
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
 */
export async function withTeamStates<T>(
  db: Db,
  board: Board,
  teamIds: readonly string[],
  fn: (s: TeamStatesTx) => Promise<TxOutcome<T>> | TxOutcome<T>,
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
      const known = (teamId: string) => {
        if (!before.has(teamId)) throw new Error(`team ${teamId} was not locked by this transaction`);
      };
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
      for (const [teamId, state] of after) {
        if (JSON.stringify(state) === JSON.stringify(before.get(teamId))) continue;
        await tx.update(schema.teamState).set({ state, updatedAt: new Date() }).where(eq(schema.teamState.teamId, teamId));
      }
      return outcome;
    });
  } catch (err) {
    if (err instanceof Rejected) return { ok: false, reason: err.reason };
    throw err;
  }
}

export async function emptiedChests(db: Queryable, eventId: string): Promise<string[]> {
  const rows = await db.select({ roomId: schema.chestOpenings.roomId }).from(schema.chestOpenings).where(eq(schema.chestOpenings.eventId, eventId));
  return rows.map((r) => r.roomId);
}

/** Every team's token. Positions are public (shared live board); room details stay fogged per team. */
export async function teamTokens(db: Db, eventId: string): Promise<TeamToken[]> {
  const rows = await db
    .select({ team: schema.teams, state: schema.teamState.state })
    .from(schema.teams)
    .leftJoin(schema.teamState, eq(schema.teamState.teamId, schema.teams.id))
    .where(eq(schema.teams.eventId, eventId));
  const board = rows.length ? getBoard((await db.query.events.findFirst({ where: eq(schema.events.id, eventId) }))!.boardId) : null;
  return rows.map(({ team, state }) => {
    const s = state ?? (board ? initialState(board) : null);
    return {
      teamId: team.id,
      name: team.name,
      color: team.color,
      room: s?.currentRoom ?? '',
      finished: s?.finished ?? false,
      roomsVisited: s?.visited.length ?? 0,
    };
  });
}

export async function viewForTeam(db: Db, ctx: GameContext, revealAll = false): Promise<TeamView> {
  const state = await loadState(db, ctx);
  return buildTeamView(ctx.board, state, await emptiedChests(db, ctx.event.id), revealAll);
}

export type MoveOutcome = { ok: true; view: TeamView } | { ok: false; reason: string };

export async function moveTeam(db: Db, ctx: GameContext, to: string): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => move(ctx.board, state, to));
}

/** One engine step on the caller's team inside `withTeamStates`, answered with the fogged view. */
async function engineAction(db: Db, ctx: GameContext, step: (state: TeamState) => EngineResult): Promise<MoveOutcome> {
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], ({ get, set }) => {
    const result = step(get(ctx.team.id));
    if (!result.ok) return result;
    set(ctx.team.id, result.state);
    return { ok: true, value: result.state };
  });
  if (!r.ok) return r;
  return { ok: true, view: buildTeamView(ctx.board, r.value, await emptiedChests(db, ctx.event.id)) };
}

export type ChestOutcome = { ok: true; view: TeamView; items: string[] } | { ok: false; reason: string };

/** Race rule: the unique (event, room) row decides who empties the chest; losers see "chest is empty". The claim and the inventory commit together. */
export async function openChestForTeam(db: Db, ctx: GameContext): Promise<ChestOutcome> {
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], async ({ tx, get, set }) => {
    const state = get(ctx.team.id);
    const room = ctx.board.rooms[state.currentRoom]!;
    if (!room.chest) return { ok: false, reason: 'no chest here' };
    const claimed = await tx
      .insert(schema.chestOpenings)
      .values({ eventId: ctx.event.id, roomId: room.id, teamId: ctx.team.id })
      .onConflictDoNothing()
      .returning({ roomId: schema.chestOpenings.roomId });
    if (claimed.length === 0) return { ok: false, reason: 'chest is empty' };
    const result = openChest(ctx.board, state, []);
    if (!result.ok) return result;
    set(ctx.team.id, result.state);
    return { ok: true, value: { state: result.state, items: [...room.chest.contents] } };
  });
  if (!r.ok) return r;
  return { ok: true, view: buildTeamView(ctx.board, r.value.state, await emptiedChests(db, ctx.event.id)), items: r.value.items };
}

/** Take the current room's teleport to the boss room (the client asks the team first: there is no way back). */
export async function teleportTeam(db: Db, ctx: GameContext): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => teleport(ctx.board, state));
}

export async function useKeyForTeam(db: Db, ctx: GameContext, to: string): Promise<MoveOutcome> {
  return engineAction(db, ctx, (state) => useKey(ctx.board, state, to));
}
