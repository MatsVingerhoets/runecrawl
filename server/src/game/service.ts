import { and, eq } from 'drizzle-orm';
import { buildTeamView, initialState, move, normalizeState, openChest, teleport, useKey, type Board, type EventRules, type TeamState, type TeamToken, type TeamView } from '@runecrawl/shared';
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

export async function saveState(db: Db, teamId: string, state: TeamState): Promise<void> {
  await db
    .insert(schema.teamState)
    .values({ teamId, state, updatedAt: new Date() })
    .onConflictDoUpdate({ target: schema.teamState.teamId, set: { state, updatedAt: new Date() } });
}

export async function emptiedChests(db: Db, eventId: string): Promise<string[]> {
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
  const state = await loadState(db, ctx);
  const result = move(ctx.board, state, to);
  if (!result.ok) return result;
  await saveState(db, ctx.team.id, result.state);
  return { ok: true, view: buildTeamView(ctx.board, result.state, await emptiedChests(db, ctx.event.id)) };
}

export type ChestOutcome = { ok: true; view: TeamView; items: string[] } | { ok: false; reason: string };

/** Race rule: the unique (event, room) row decides who empties the chest; losers see "chest is empty". */
export async function openChestForTeam(db: Db, ctx: GameContext): Promise<ChestOutcome> {
  const state = await loadState(db, ctx);
  const room = ctx.board.rooms[state.currentRoom]!;
  if (!room.chest) return { ok: false, reason: 'no chest here' };
  const claimed = await db
    .insert(schema.chestOpenings)
    .values({ eventId: ctx.event.id, roomId: room.id, teamId: ctx.team.id })
    .onConflictDoNothing()
    .returning({ roomId: schema.chestOpenings.roomId });
  if (claimed.length === 0) return { ok: false, reason: 'chest is empty' };
  const result = openChest(ctx.board, state, []);
  if (!result.ok) return result;
  await saveState(db, ctx.team.id, result.state);
  return { ok: true, view: buildTeamView(ctx.board, result.state, await emptiedChests(db, ctx.event.id)), items: [...room.chest.contents] };
}

/** Take the current room's teleport to the boss room (the client asks the team first: there is no way back). */
export async function teleportTeam(db: Db, ctx: GameContext): Promise<MoveOutcome> {
  const state = await loadState(db, ctx);
  const result = teleport(ctx.board, state);
  if (!result.ok) return result;
  await saveState(db, ctx.team.id, result.state);
  return { ok: true, view: buildTeamView(ctx.board, result.state, await emptiedChests(db, ctx.event.id)) };
}

export async function useKeyForTeam(db: Db, ctx: GameContext, to: string): Promise<MoveOutcome> {
  const state = await loadState(db, ctx);
  const result = useKey(ctx.board, state, to);
  if (!result.ok) return result;
  await saveState(db, ctx.team.id, result.state);
  return { ok: true, view: buildTeamView(ctx.board, result.state, await emptiedChests(db, ctx.event.id)) };
}
