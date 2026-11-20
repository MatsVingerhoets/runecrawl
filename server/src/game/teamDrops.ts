import { and, desc, eq, inArray, notIlike } from 'drizzle-orm';
import { attemptDrops, KILL_PREFIX, type LogDrop, type TaskDrop, type TeamState } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import type { GameContext } from './service.js';

/**
 * task-card-drop-checklist (owner 2026-10-21): the drops that counted towards the current attempt, for the task card's
 * checklist — the tracker the plaque shows (a fight or bait in this room, a crypt run, else the room task) and its live
 * progress decide which of the team's counted drops in this room are this attempt's (`attemptDrops`). Own team only.
 */
export async function taskDrops(db: Db, ctx: GameContext, state: TeamState): Promise<TaskDrop[]> {
  const room = state.currentRoom;
  const [tracker, progress] =
    state.encounter?.room === room ? (['encounter', state.encounter.progress] as const)
    : state.cryptRun?.room === room ? (['crypt', state.cryptRun.progress] as const)
    : (['room', state.progress] as const);
  if (!Object.values(progress).some((n) => n > 0)) return [];
  const rows = await db
    .select({ item: schema.drops.itemName, quantity: schema.drops.quantity, userId: schema.drops.userId, at: schema.drops.createdAt })
    .from(schema.drops)
    .where(and(eq(schema.drops.eventId, ctx.event.id), eq(schema.drops.teamId, ctx.team.id), eq(schema.drops.tileId, room), eq(schema.drops.tracker, tracker), eq(schema.drops.status, 'counted')))
    .orderBy(desc(schema.drops.createdAt), desc(schema.drops.id))
    .limit(200);
  const userIds = [...new Set(rows.map((r) => r.userId).filter((x): x is string => !!x))];
  const users = userIds.length ? await db.select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, rsn: schema.users.rsn }).from(schema.users).where(inArray(schema.users.id, userIds)) : [];
  const name = new Map(users.map((u) => [u.id, u.rsn ?? u.displayName ?? u.username]));
  return attemptDrops(rows.map((r) => ({ item: r.item, quantity: r.quantity, by: r.userId ? (name.get(r.userId) ?? 'a teammate') : 'a teammate', at: r.at.toISOString() })), progress);
}

/**
 * The log's Drops tab (item-log-widget, owner 2026-11-20): the team's latest counted OSRS drops in the whole event, any
 * room, newest first — as many as the feed holds (`rules.feed.size`). Kill units (`kill:<boss>`) are progress, not loot,
 * and stay out. Scoped by the context's team, never by a parameter.
 */
export async function logDrops(db: Db, ctx: GameContext): Promise<LogDrop[]> {
  const rows = await db
    .select({ id: schema.drops.id, item: schema.drops.itemName, quantity: schema.drops.quantity, userId: schema.drops.userId, npc: schema.drops.npc, at: schema.drops.createdAt })
    .from(schema.drops)
    .where(and(eq(schema.drops.eventId, ctx.event.id), eq(schema.drops.teamId, ctx.team.id), eq(schema.drops.status, 'counted'), notIlike(schema.drops.itemName, `${KILL_PREFIX}%`)))
    .orderBy(desc(schema.drops.createdAt), desc(schema.drops.id))
    .limit(ctx.rules.feed.size);
  const userIds = [...new Set(rows.map((r) => r.userId).filter((x): x is string => !!x))];
  const users = userIds.length ? await db.select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, rsn: schema.users.rsn }).from(schema.users).where(inArray(schema.users.id, userIds)) : [];
  const name = new Map(users.map((u) => [u.id, u.rsn ?? u.displayName ?? u.username]));
  return rows.map((r) => ({ id: r.id, item: r.item, quantity: r.quantity, by: r.userId ? (name.get(r.userId) ?? 'a teammate') : 'a teammate', source: r.npc, at: r.at.toISOString() }));
}
