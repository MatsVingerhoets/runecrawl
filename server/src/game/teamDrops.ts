import { and, desc, eq, inArray } from 'drizzle-orm';
import type { TeamDrop } from '@runecrawl/shared';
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
