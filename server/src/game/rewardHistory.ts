import { and, desc, eq, inArray, lt, sql, type SQL } from 'drizzle-orm';
import { RARITIES, REWARD_POOLS, type EventRules, type PendingReward, type Rarity, type RewardPool } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';

/**
 * Reward history (reward-07): what `reward_log` says, read back for the team (own rows only) and for the admin (the
 * whole event, filtered, with the Lucky Coin's replaced items and per-pool rarity counts against the configured weights).
 */

export interface RewardHistoryRow {
  id: string;
  at: string;
  source: string;
  pool: string | null;
  rarity: string;
  items: PendingReward['items'];
  /** The whole offer when the team picked one of several (Greedy Hands). */
  offered: PendingReward['items'] | null;
  modifiers: string[];
  auto: boolean;
  room: string | null;
  /** The member who answered (display name), null for an automatic resolve or a key drop. */
  by: string | null;
}

export interface AdminRewardRow extends RewardHistoryRow {
  teamId: string;
  team: string;
  /** Lucky Coin rerolls on this offer, oldest first: what was replaced by what. */
  rerolled: { from: string[]; to: string[] }[];
}

export interface RewardFilters {
  team?: string;
  source?: string;
  pool?: string;
  rarity?: string;
  page: number;
  pageSize: number;
}

export interface PoolStat {
  pool: RewardPool;
  total: number;
  rarities: { rarity: Rarity; count: number; observed: number; expected: number }[];
}

type LogRow = typeof schema.rewardLog.$inferSelect;

const toRow = (r: LogRow, by: string | null): RewardHistoryRow => ({
  id: r.id,
  at: r.createdAt.toISOString(),
  source: r.source,
  pool: r.pool,
  rarity: r.rarity,
  items: r.items,
  offered: r.offered ?? null,
  modifiers: r.modifiers,
  auto: r.auto,
  room: r.room,
  by,
});

async function namesFor(db: Db, userIds: (string | null)[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds.filter((x): x is string => !!x))];
  if (ids.length === 0) return new Map();
  const users = await db.select({ id: schema.users.id, username: schema.users.username, displayName: schema.users.displayName }).from(schema.users).where(inArray(schema.users.id, ids));
  return new Map(users.map((u) => [u.id, u.displayName ?? u.username]));
}

/** The team's own rewards, newest first; `before` pages further back. Scoped by the caller's team, never by a query param. */
export async function teamRewardHistory(db: Db, eventId: string, teamId: string, limit = 50, before?: Date): Promise<RewardHistoryRow[]> {
  const where = [eq(schema.rewardLog.eventId, eventId), eq(schema.rewardLog.teamId, teamId)];
  if (before) where.push(lt(schema.rewardLog.createdAt, before));
  const rows = await db.select().from(schema.rewardLog).where(and(...where)).orderBy(desc(schema.rewardLog.createdAt), desc(schema.rewardLog.id)).limit(Math.min(Math.max(limit, 1), 200));
  const names = await namesFor(db, rows.map((r) => r.userId));
  return rows.map((r) => toRow(r, r.userId ? (names.get(r.userId) ?? null) : null));
}

const filterWhere = (eventId: string, f: Omit<RewardFilters, 'page' | 'pageSize'>): SQL => {
  const where = [eq(schema.rewardLog.eventId, eventId)];
  if (f.team) where.push(eq(schema.rewardLog.teamId, f.team));
  if (f.source) where.push(eq(schema.rewardLog.source, f.source));
  if (f.pool) where.push(eq(schema.rewardLog.pool, f.pool));
  if (f.rarity) where.push(eq(schema.rewardLog.rarity, f.rarity));
  return and(...where)!;
};

/** Every reward of the event the filters keep, one page at a time, with team names and the Lucky Coin's replaced items. */
export async function eventRewards(db: Db, eventId: string, f: RewardFilters): Promise<{ rows: AdminRewardRow[]; total: number }> {
  const where = filterWhere(eventId, f);
  const pageSize = Math.min(Math.max(f.pageSize, 1), 500);
  const page = Math.max(f.page, 1);
  const total = (await db.select({ total: sql<number>`count(*)::int` }).from(schema.rewardLog).where(where))[0]?.total ?? 0;
  const rows = await db.select().from(schema.rewardLog).where(where).orderBy(desc(schema.rewardLog.createdAt), desc(schema.rewardLog.id)).limit(pageSize).offset((page - 1) * pageSize);
  return { rows: await decorate(db, eventId, rows), total };
}

async function decorate(db: Db, eventId: string, rows: LogRow[]): Promise<AdminRewardRow[]> {
  if (rows.length === 0) return [];
  const names = await namesFor(db, rows.map((r) => r.userId));
  const teams = await db.select({ id: schema.teams.id, name: schema.teams.name }).from(schema.teams).where(eq(schema.teams.eventId, eventId));
  const teamName = new Map(teams.map((t) => [t.id, t.name]));
  const pendingIds = rows.map((r) => r.pendingId).filter((x): x is string => !!x);
  const rerolls = new Map<string, { from: string[]; to: string[] }[]>();
  if (pendingIds.length) {
    const uses = await db
      .select({ detail: schema.itemEvents.detail, at: schema.itemEvents.createdAt })
      .from(schema.itemEvents)
      .where(and(eq(schema.itemEvents.eventId, eventId), eq(schema.itemEvents.item, 'lucky-coin')))
      .orderBy(schema.itemEvents.createdAt);
    for (const u of uses) {
      const r = u.detail.reroll as { from?: unknown; to?: unknown; pending?: unknown } | undefined;
      if (!r || typeof r.pending !== 'string' || !pendingIds.includes(r.pending)) continue;
      const list = rerolls.get(r.pending) ?? [];
      list.push({ from: strings(r.from), to: strings(r.to) });
      rerolls.set(r.pending, list);
    }
  }
  return rows.map((r) => ({
    ...toRow(r, r.userId ? (names.get(r.userId) ?? null) : null),
    teamId: r.teamId,
    team: teamName.get(r.teamId) ?? r.teamId,
    rerolled: (r.pendingId && rerolls.get(r.pendingId)) || [],
  }));
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Rows for the CSV export: the same filters, no paging (capped). */
export async function eventRewardsAll(db: Db, eventId: string, f: Omit<RewardFilters, 'page' | 'pageSize'>, cap = 5000): Promise<AdminRewardRow[]> {
  const rows = await db.select().from(schema.rewardLog).where(filterWhere(eventId, f)).orderBy(desc(schema.rewardLog.createdAt), desc(schema.rewardLog.id)).limit(cap);
  return decorate(db, eventId, rows);
}

/**
 * Per pool: how many Monster Room rewards landed in each rarity against the share the rules' weights promise. Only
 * `source = 'monster'` rows count — boss places and Scavenger extras carry a fixed rarity and would skew the picture.
 */
export async function poolStats(db: Db, eventId: string, rules: EventRules): Promise<PoolStat[]> {
  const counts = await db
    .select({ pool: schema.rewardLog.pool, rarity: schema.rewardLog.rarity, count: sql<number>`count(*)::int` })
    .from(schema.rewardLog)
    .where(and(eq(schema.rewardLog.eventId, eventId), eq(schema.rewardLog.source, 'monster')))
    .groupBy(schema.rewardLog.pool, schema.rewardLog.rarity);
  return poolStatsFrom(counts, rules);
}

/** The pure half of `poolStats`: counts per (pool, rarity) → observed vs expected shares. */
export function poolStatsFrom(counts: { pool: string | null; rarity: string; count: number }[], rules: EventRules): PoolStat[] {
  return REWARD_POOLS.map((pool) => {
    const weights = rules.rewards.pools[pool].rarityWeights;
    const weightSum = RARITIES.reduce((s, r) => s + (weights[r] ?? 0), 0);
    const total = counts.filter((c) => c.pool === pool).reduce((s, c) => s + c.count, 0);
    return {
      pool,
      total,
      rarities: RARITIES.map((rarity) => {
        const count = counts.find((c) => c.pool === pool && c.rarity === rarity)?.count ?? 0;
        return { rarity, count, observed: total ? count / total : 0, expected: weightSum ? (weights[rarity] ?? 0) / weightSum : 0 };
      }),
    };
  });
}

const csvCell = (v: unknown): string => {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** One line per reward row, items joined with `;` (RFC 4180 quoting, CRLF). */
export function rewardsCsv(rows: readonly AdminRewardRow[]): string {
  const head = ['at', 'team', 'by', 'source', 'pool', 'rarity', 'items', 'offered', 'rerolled', 'modifiers', 'auto', 'room'];
  const lines = rows.map((r) =>
    [
      r.at,
      r.team,
      r.by ?? '',
      r.source,
      r.pool ?? '',
      r.rarity,
      r.items.map((i) => i.item).join(';'),
      r.offered?.map((i) => i.item).join(';') ?? '',
      r.rerolled.map((x) => `${x.from.join('+')}>${x.to.join('+')}`).join(';'),
      r.modifiers.join(';'),
      r.auto ? 'yes' : 'no',
      r.room ?? '',
    ].map(csvCell).join(','),
  );
  return [head.join(','), ...lines].join('\r\n') + '\r\n';
}

/** Query-string filters → `RewardFilters` (unknown values are dropped, never passed to SQL as-is). */
export function parseFilters(q: Record<string, string | undefined>): RewardFilters {
  const str = (v: string | undefined, max = 64) => (v && v.length <= max ? v : undefined);
  const int = (v: string | undefined, dflt: number) => {
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : dflt;
  };
  return {
    team: str(q.team),
    source: str(q.source),
    pool: REWARD_POOLS.includes(q.pool as RewardPool) ? q.pool : undefined,
    rarity: RARITIES.includes(q.rarity as Rarity) ? q.rarity : undefined,
    page: int(q.page, 1),
    pageSize: int(q.pageSize, 50),
  };
}
