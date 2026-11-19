import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { bossFeedEntry, feedEntry, placementReward, rewardFeedEntry, type BossStanding, type FeedEntry } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import type { GameContext } from './service.js';

/**
 * The team's feed (sys-11): the newest `rules.feed.size` item uses the team made or suffered, read from `item_events`
 * on every view build so a reload or reconnect shows the same list, merged with the team's own `reward_log` rows
 * (reward-02). Names are resolved here; the words and what each side may know are `feedEntry` / `rewardFeedEntry`
 * (shared). Boss clears join when their table exists.
 */
/** The event's boss clears that still stand (voided ones dropped), with team name and colour, in place order (boss-reward-02). */
export async function loadBossClears(db: Db, ctx: Pick<GameContext, 'event' | 'board'>) {
  return db
    .select({ id: schema.bossClears.id, bossRoom: schema.bossClears.bossRoom, place: schema.bossClears.place, at: schema.bossClears.clearedAt, team: { id: schema.teams.id, name: schema.teams.name, color: schema.teams.color } })
    .from(schema.bossClears)
    .innerJoin(schema.teams, eq(schema.teams.id, schema.bossClears.teamId))
    .where(and(eq(schema.bossClears.eventId, ctx.event.id), eq(schema.bossClears.voided, false)))
    .orderBy(schema.bossClears.bossRoom, schema.bossClears.place);
}

/** Standings per boss room, in the board's labyrinth order; bosses nobody cleared are left out. */
export async function bossStandings(db: Db, ctx: Pick<GameContext, 'event' | 'board'>): Promise<BossStanding[]> {
  const clears = await loadBossClears(db, ctx);
  return ctx.board.labyrinths
    .map((l) => ({ room: l.boss, name: ctx.board.rooms[l.boss]?.name ?? l.name, clears: clears.filter((c) => c.bossRoom === l.boss).map((c) => ({ team: c.team, place: c.place, at: c.at.toISOString() })) }))
    .filter((s) => s.clears.length > 0);
}

export async function feedForTeam(db: Db, ctx: GameContext): Promise<FeedEntry[]> {
  const me = ctx.team.id;
  const rows = await db
    .select()
    .from(schema.itemEvents)
    .where(and(eq(schema.itemEvents.eventId, ctx.event.id), or(eq(schema.itemEvents.teamId, me), eq(schema.itemEvents.targetTeamId, me))))
    .orderBy(desc(schema.itemEvents.createdAt))
    .limit(ctx.rules.feed.size);
  const rewards = await db
    .select()
    .from(schema.rewardLog)
    .where(and(eq(schema.rewardLog.eventId, ctx.event.id), eq(schema.rewardLog.teamId, me)))
    .orderBy(desc(schema.rewardLog.createdAt))
    .limit(ctx.rules.feed.size);
  const teamIds = [...new Set(rows.flatMap((r) => [r.teamId, ...(r.targetTeamId ? [r.targetTeamId] : [])]))];
  const userIds = [...new Set([...rows, ...rewards].flatMap((r) => (r.userId ? [r.userId] : [])))];
  const teams = new Map(teamIds.length ? (await db.select({ id: schema.teams.id, name: schema.teams.name }).from(schema.teams).where(inArray(schema.teams.id, teamIds))).map((t) => [t.id, t]) : []);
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
  for (const r of rewards) entries.push(rewardFeedEntry({ id: r.id, at: r.createdAt.toISOString(), source: r.source, pool: r.pool, items: r.items, auto: r.auto, byUser: r.userId ? users.get(r.userId) : null }));
  // boss-reward-02: every team reads every clear (places are public; the item stays with its team)
  for (const c of await loadBossClears(db, ctx)) {
    entries.push(bossFeedEntry({ id: c.id, at: c.at.toISOString(), team: { id: c.team.id, name: c.team.name }, bossName: ctx.board.rooms[c.bossRoom]?.name ?? c.bossRoom, place: c.place, rarity: placementReward(c.place, ctx.rules) }, me));
  }
  return entries.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, ctx.rules.feed.size);
}

/**
 * feed-catch-up: the moment up to which this member has seen the team's feed, for the client's catch-up on opening the
 * board. A member's first look starts the clock (stored as now, answered as null: nothing was missed before it).
 */
export async function feedSeenAt(db: Db, teamId: string, userId: string): Promise<string | null> {
  const where = and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, userId));
  const [row] = await db.select({ at: schema.teamMembers.feedSeenAt }).from(schema.teamMembers).where(where);
  if (row?.at) return row.at.toISOString();
  if (row) await db.update(schema.teamMembers).set({ feedSeenAt: new Date() }).where(where);
  return null;
}

/** The member has seen the feed up to `at`: the mark only ever moves forward, and never past now. */
export async function markFeedSeen(db: Db, teamId: string, userId: string, at: Date): Promise<void> {
  const to = new Date(Math.min(at.getTime(), Date.now()));
  await db
    .update(schema.teamMembers)
    .set({ feedSeenAt: sql`greatest(coalesce(${schema.teamMembers.feedSeenAt}, ${to.toISOString()}::timestamptz), ${to.toISOString()}::timestamptz)` })
    .where(and(eq(schema.teamMembers.teamId, teamId), eq(schema.teamMembers.userId, userId)));
}
