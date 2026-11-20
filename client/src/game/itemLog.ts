import type { FeedEntry, LogDrop } from '@runecrawl/shared';

/**
 * The item log's rules (item-log-widget, owner 2026-11-20): what the play screen's log shows and how each line reads.
 * Pure, so it is tested without a DOM; ItemLog.tsx only draws these lines.
 *  - `got`: the team received a game item (a reward, a rune, a relic);
 *  - `ours`: the team used a game item (on itself or on a rival);
 *  - `against`: a rival used a game item on the team;
 *  - `drop`: a member got an OSRS drop that counted (Dink);
 *  - `event`: event news — a boss cleared, by any team.
 */
export type LogTone = 'got' | 'ours' | 'against' | 'drop' | 'event';
export interface LogLine { id: string; at: string; tone: LogTone; text: string; item?: string; osrs?: string }

/** The log's tabs (owner 2026-11-20: "lets add tabs, for drops, items and what else?"): everything, the game's items,
 * the team's OSRS drops, and the event's news. */
export const LOG_TABS = ['all', 'items', 'drops', 'event'] as const;
export type LogTab = (typeof LOG_TABS)[number];
export const LOG_TAB_LABEL: Record<LogTab, string> = { all: 'All', items: 'Items', drops: 'Drops', event: 'Event' };
const TAB_OF: Record<LogTone, Exclude<LogTab, 'all'>> = { got: 'items', ours: 'items', against: 'items', drop: 'drops', event: 'event' };

const dropText = (d: LogDrop): string => `${d.by} got ${d.quantity > 1 ? `${d.quantity} × ` : ''}${d.item}${d.source ? ` from ${d.source}` : ''}.`;

/** The feed and the team's drops (both newest first) as log lines, oldest first — a chat reads downward. */
export function logLines(feed: readonly FeedEntry[], drops: readonly LogDrop[] = []): LogLine[] {
  const fromFeed = feed.map((e): LogLine => ({ id: e.id, at: e.at, tone: e.kind === 'boss' ? 'event' : e.kind === 'reward' ? 'got' : e.mine ? 'ours' : 'against', text: e.text, ...(e.item ? { item: e.item } : {}) }));
  const fromDrops = drops.map((d): LogLine => ({ id: `drop-${d.id}`, at: d.at, tone: 'drop', text: dropText(d), osrs: d.item }));
  return [...fromFeed, ...fromDrops].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** The lines one tab shows. */
export const tabLines = (lines: readonly LogLine[], tab: LogTab): LogLine[] => (tab === 'all' ? [...lines] : lines.filter((l) => TAB_OF[l.tone] === tab));

/** Whether a scrolled list is at (or within `slack` px of) its bottom: only then does a new line pull it down. */
export const atBottom = (el: { scrollTop: number; clientHeight: number; scrollHeight: number }, slack = 24): boolean => el.scrollHeight - el.scrollTop - el.clientHeight <= slack;
