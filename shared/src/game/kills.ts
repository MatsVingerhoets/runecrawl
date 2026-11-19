import type { DropTask } from './types.js';

/**
 * Kill-count tasks (sys-09, owner 2026-10-01). A kill is a progress unit like a drop: its "item" is `kill:<boss>`, the
 * boss as Dink's LOOT message names its source (`extra.source`: "Zulrah", "Barrows", "Corrupted Gauntlet" — owner
 * 2026-11-19: "lets go with loot and Corrupted Gauntlet, this way we stay consistent"). Dink's `KILL_COUNT` message uses
 * the same names except where `KILL_ALIAS` says otherwise; both messages feed the same unit (`killName`). So a kill
 * requirement is an ordinary `DropRequirement` (`{ items: ['kill:Zulrah'], count: 50 }`) and everything built for drops —
 * the progress router, mixed options ("50 kills or 1 Tanzanite fang"), task modifiers, the drops log, admin undo — works
 * for kills unchanged. Only two things are kill-specific: how many kills one Dink message is worth (`killIncrease`) and
 * how the unit is worded for players (`killLabel`).
 */
export const KILL_PREFIX = 'kill:';
/**
 * Names Dink's `KILL_COUNT` uses (`extra.boss`) that differ from the LOOT source of the same activity → the LOOT source,
 * which is the one name we keep (owner 2026-11-19). From Dink's source (KillCountService `CG_NAME` / `CG_BOSS`,
 * `THE_GAUNTLET` / `GAUNTLET_BOSS`, read 2026-11-19); the Corrupted pair was also seen in the owner's real messages.
 * For plain bosses both messages use the NPC's name.
 */
export const KILL_ALIAS: Record<string, string> = { 'corrupted hunllef': 'Corrupted Gauntlet', 'crystalline hunllef': 'The Gauntlet' };
/** The one name a boss / activity goes by, whichever Dink message reported it. */
export const killName = (boss: string): string => KILL_ALIAS[boss.trim().toLowerCase()] ?? boss.trim();
export const killItem = (boss: string): string => `${KILL_PREFIX}${killName(boss)}`;
/** The boss of a kill unit, or null for an ordinary item. */
export const killBoss = (item: string): string | null => (item.trim().toLowerCase().startsWith(KILL_PREFIX) ? item.trim().slice(KILL_PREFIX.length).trim() : null);
/** A kill unit as players read it: "Zulrah kills". Barrows counts chests and the Gauntlet completions, so those read as
 *  what the player actually does. */
const KILL_WORDING: Record<string, string> = { barrows: 'Barrows chests', 'corrupted gauntlet': 'Corrupted Gauntlet completions', 'the gauntlet': 'Gauntlet completions' };
export const killLabel = (item: string): string => {
  const boss = killBoss(item);
  if (boss === null) return item;
  return KILL_WORDING[killName(boss).toLowerCase()] ?? `${boss} kills`;
};
/** Convenience for authoring: "Kill `count` `boss`". */
export const killTask = (title: string, boss: string, count: number): DropTask => ({ title, options: [[{ items: [killItem(boss)], count }]] });

/** The key of one player's last reported count for one boss (`TeamState.killSeen`). */
export const killSeenKey = (userId: string, boss: string): string => `${userId}|${killName(boss).toLowerCase()}`;

/**
 * How many kills one Dink message adds (owner 2026-10-01), a `KILL_COUNT` or a LOOT message with its `killCount`: the
 * INCREASE of the player's own count for that boss since their last message this event — never the total, which could
 * have been stacked before the event. So the two messages of one kill count once (the second brings no higher count).
 * Which loot messages may report a kill at all is the server's call (NPC loot only: dink/service.ts). The first
 * message counts 1 (the kill that sent it); Dink's kill-count interval above 1 makes the count jump by N, which adds N; a
 * count that did not rise adds nothing; without a count the message is the one kill it reports.
 */
export function killIncrease(seen: number | undefined, count: number | null): { add: number; seen: number | undefined } {
  if (count === null) return { add: 1, seen };
  if (seen === undefined) return { add: 1, seen: count };
  return { add: Math.max(0, count - seen), seen: Math.max(seen, count) };
}
