import type { FeedEntry } from '@runecrawl/shared';

/**
 * The item log's rules (item-log-widget, owner 2026-11-20): which feed entries the play screen's log shows and how each
 * reads. Pure, so it is tested without a DOM; ItemLog.tsx only draws these lines.
 *  - `got`: the team received an item (a reward, a rune, a relic);
 *  - `ours`: the team used an item (on itself or on a rival);
 *  - `against`: a rival used an item on the team.
 * Boss clears are event-wide news, not items: they stay out.
 */
export type LogTone = 'got' | 'ours' | 'against';
export interface LogLine { id: string; at: string; tone: LogTone; text: string; item?: string }

/** The feed (newest first) as log lines, oldest first — a chat reads downward. */
export function logLines(feed: readonly FeedEntry[]): LogLine[] {
  return feed
    .filter((e) => e.kind === 'reward' || e.kind === 'item')
    .map((e) => ({ id: e.id, at: e.at, tone: e.kind === 'reward' ? ('got' as const) : e.mine ? ('ours' as const) : ('against' as const), text: e.text, ...(e.item ? { item: e.item } : {}) }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** Whether a scrolled list is at (or within `slack` px of) its bottom: only then does a new line pull it down. */
export const atBottom = (el: { scrollTop: number; clientHeight: number; scrollHeight: number }, slack = 24): boolean => el.scrollHeight - el.scrollTop - el.clientHeight <= slack;
