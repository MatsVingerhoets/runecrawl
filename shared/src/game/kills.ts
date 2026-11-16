import type { DropTask } from './types.js';

/**
 * Kill-count tasks (sys-09, owner 2026-10-01). A kill is a progress unit like a drop: its "item" is `kill:<boss>`, the
 * boss exactly as Dink's `KILL_COUNT` names it (`extra.boss`: "Zulrah", "Barrows", "Corrupted Hunllef"). So a kill
 * requirement is an ordinary `DropRequirement` (`{ items: ['kill:Zulrah'], count: 50 }`) and everything built for drops —
 * the progress router, mixed options ("50 kills or 1 Tanzanite fang"), task modifiers, the drops log, admin undo — works
 * for kills unchanged. Only two things are kill-specific: how many kills one Dink message is worth (`killIncrease`) and
 * how the unit is worded for players (`killLabel`).
 */
export const KILL_PREFIX = 'kill:';
export const killItem = (boss: string): string => `${KILL_PREFIX}${boss.trim()}`;
/** The boss of a kill unit, or null for an ordinary item. */
export const killBoss = (item: string): string | null => (item.trim().toLowerCase().startsWith(KILL_PREFIX) ? item.trim().slice(KILL_PREFIX.length).trim() : null);
/** A kill unit as players read it: "Zulrah kills". Dink reports Barrows by its chest count and the Corrupted Gauntlet by
 *  its boss, so those two read as what the player actually does. */
const KILL_WORDING: Record<string, string> = { barrows: 'Barrows chests', 'corrupted hunllef': 'Corrupted Gauntlet completions', 'crystalline hunllef': 'Gauntlet completions' };
export const killLabel = (item: string): string => {
  const boss = killBoss(item);
  if (boss === null) return item;
  return KILL_WORDING[boss.toLowerCase()] ?? `${boss} kills`;
};
/** Convenience for authoring: "Kill `count` `boss`". */
export const killTask = (title: string, boss: string, count: number): DropTask => ({ title, options: [[{ items: [killItem(boss)], count }]] });

/** The key of one player's last reported count for one boss (`TeamState.killSeen`). */
export const killSeenKey = (userId: string, boss: string): string => `${userId}|${boss.trim().toLowerCase()}`;

/**
 * How many kills one `KILL_COUNT` message adds (owner 2026-10-01): the INCREASE of the player's own count for that boss
 * since their last message this event — never the total, which could have been stacked before the event. The first
 * message counts 1 (the kill that sent it); Dink's kill-count interval above 1 makes the count jump by N, which adds N; a
 * count that did not rise adds nothing; without a count the message is the one kill it reports.
 */
export function killIncrease(seen: number | undefined, count: number | null): { add: number; seen: number | undefined } {
  if (count === null) return { add: 1, seen };
  if (seen === undefined) return { add: 1, seen: count };
  return { add: Math.max(0, count - seen), seen: Math.max(seen, count) };
}
