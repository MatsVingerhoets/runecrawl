import { and, desc, eq, inArray, or } from 'drizzle-orm';
import { feedEntry, type FeedEntry } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import type { GameContext } from './service.js';

/**
 * The team's feed (sys-11): the newest `rules.feed.size` item uses the team made or suffered, read from `item_events`
 * on every view build so a reload or reconnect shows the same list. Names are resolved here; the words and what each
 * side may know are `feedEntry` (shared). Rewards and boss clears join when their tables exist.
 */
export async function feedForTeam(db: Db, ctx: GameContext): Promise<FeedEntry[]> {
  const me = ctx.team.id;
  const rows = await db
    .select()
    .from(schema.itemEvents)
    .where(and(eq(schema.itemEvents.eventId, ctx.event.id), or(eq(schema.itemEvents.teamId, me), eq(schema.itemEvents.targetTeamId, me))))
    .orderBy(desc(schema.itemEvents.createdAt))
    .limit(ctx.rules.feed.size);
  if (rows.length === 0) return [];
  const teamIds = [...new Set(rows.flatMap((r) => [r.teamId, ...(r.targetTeamId ? [r.targetTeamId] : [])]))];
  const userIds = [...new Set(rows.flatMap((r) => (r.userId ? [r.userId] : [])))];
  const teams = new Map((await db.select({ id: schema.teams.id, name: schema.teams.name }).from(schema.teams).where(inArray(schema.teams.id, teamIds))).map((t) => [t.id, t]));
  const users = new Map(
    userIds.length ? (await db.select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName }).from(schema.users).where(inArray(schema.users.id, userIds))).map((u) => [u.id, u.displayName || u.username]) : [],
  );
  const entries: FeedEntry[] = [];
  for (const r of rows) {
    const byTeam = teams.get(r.teamId);
    if (!byTeam) continue;
    const e = feedEntry(
      { id: r.id, at: r.createdAt.toISOString(), item: r.item, outcome: r.outcome, detail: r.detail, byTeam, byUser: r.userId ? users.get(r.userId) : null, targetTeam: r.targetTeamId ? teams.get(r.targetTeamId) ?? null : null },
      me,
      ctx.rules,
    );
    if (e) entries.push(e);
  }
  return entries;
}
