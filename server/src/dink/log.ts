import { desc, lt } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';

/** How many Dink messages the debug log keeps (the newest). */
export const DINK_LOG_KEEP = 300;

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** What the admin table shows next to the raw payload: Dink's type and the boss / source it names (`extra.boss` on a
 * KILL_COUNT, `extra.source` on LOOT), exactly as sent — never normalised, this is what names are checked against. */
export function dinkSummary(payload: unknown): { type: string; boss: string | null } {
  const p = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const extra = p.extra && typeof p.extra === 'object' ? (p.extra as Record<string, unknown>) : {};
  return { type: text(p.type) ?? '(none)', boss: text(extra.boss) ?? text(extra.source) };
}

/**
 * Debug log (owner 2026-11-17): one row per Dink call of a known token — the payload as received and the server's
 * answer — then everything older than the newest `DINK_LOG_KEEP` rows is dropped. Never throws: a failing log must not
 * cost a player their drop.
 */
export async function logDink(db: Db, entry: { userId: string; payload: unknown; status: number; result: unknown }): Promise<void> {
  try {
    await db.insert(schema.dinkLog).values({ userId: entry.userId, ...dinkSummary(entry.payload), payload: entry.payload ?? null, status: entry.status, result: entry.result ?? null });
    const [edge] = await db.select({ at: schema.dinkLog.createdAt }).from(schema.dinkLog).orderBy(desc(schema.dinkLog.createdAt)).limit(1).offset(DINK_LOG_KEEP);
    if (edge) await db.delete(schema.dinkLog).where(lt(schema.dinkLog.createdAt, edge.at));
  } catch {
    /* debug aid only */
  }
}

/** The newest messages first, for the admin page. */
export const recentDink = (db: Db, limit = 100) => db.select().from(schema.dinkLog).orderBy(desc(schema.dinkLog.createdAt)).limit(limit);
