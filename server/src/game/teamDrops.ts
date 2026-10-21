import { and, desc, eq, inArray } from 'drizzle-orm';
import { attemptDrops, type TaskDrop, type TeamDrop, type TeamState } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import type { GameContext } from './service.js';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/**
 * The team panel's drop list (team-panel-01): the current team's latest Dink drops, filtered by `rules.dropFeed`,
 * newest first. Scoped by the context's team — never by a parameter — so another team's drops cannot be asked for.
 * Returns up to four pages of `maxVisible` so the panel can show "older" without another round trip.
 */
export async function recentDrops(db: Db, ctx: GameContext): Promise<{ visible: number; drops: TeamDrop[] }> {
  const f = ctx.rules.dropFeed;
  const statuses: ('counted' | 'ignored')[] = f.showCommonDrops ? ['counted', 'ignored'] : ['counted'];
  const rows = await db
    .select()
    .from(schema.drops)
    .where(and(eq(schema.drops.eventId, ctx.event.id), eq(schema.drops.teamId, ctx.team.id), inArray(schema.drops.status, statuses)))
    .orderBy(desc(schema.drops.createdAt), desc(schema.drops.id))
    .limit(Math.min(f.maxVisible * 4, 60));
  const userIds = [...new Set(rows.map((r) => r.userId).filter((x): x is string => !!x))];
  const users = userIds.length ? await db.select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName, rsn: schema.users.rsn }).from(schema.users).where(inArray(schema.users.id, userIds)) : [];
  const name = new Map(users.map((u) => [u.id, u.rsn ?? u.displayName ?? u.username]));
  const drops = rows
    .map((r): TeamDrop => {
      const room = ctx.board.rooms[r.tileId];
      const rarity: TeamDrop['rarity'] = r.status === 'ignored' ? 'common' : room?.kind === 'boss' ? 'unique' : 'tracked';
      return {
        id: r.id,
        playerId: r.userId,
        playerName: r.userId ? (name.get(r.userId) ?? 'a teammate') : 'a teammate',
        itemId: slug(r.itemName),
        itemName: r.itemName,
        quantity: r.quantity,
        sourceId: r.npc ? slug(r.npc) : r.tileId,
        sourceName: r.npc ?? room?.name ?? r.tileId,
        at: r.createdAt.toISOString(),
        rarity,
      };
    })
    .filter((d) => (f.showUniquesOnly ? d.rarity === 'unique' : d.rarity === 'unique' || (d.rarity === 'tracked' && f.showTaskRelevant) || (d.rarity === 'common' && f.showCommonDrops)));
  return { visible: f.maxVisible, drops };
}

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
