import type { FeedEntry } from '@runecrawl/shared';

/** Which page of the journal is open (hud-03). */
export type JournalTab = 'happened' | 'rewards' | 'bosses' | 'hints';
export const JOURNAL_TABS: { id: JournalTab; label: string }[] = [
  { id: 'happened', label: 'What happened' },
  { id: 'rewards', label: 'Your rewards' },
  { id: 'bosses', label: 'Boss clears' },
  { id: 'hints', label: 'Hints' },
];

/** Feed entries newer than the last time the journal was opened (`seen`, ISO; null = never opened → all count). */
export function unreadCount(entries: readonly Pick<FeedEntry, 'at'>[], seen: string | null): number {
  if (!seen) return entries.length;
  const t = Date.parse(seen);
  return entries.filter((e) => Date.parse(e.at) > t).length;
}

const key = (teamId: string) => `rc-journal-seen:${teamId}`;

/** The per-team "last opened" mark, kept in localStorage so a reload does not re-flag old lines. */
export const journalSeen = (teamId: string): string | null => {
  try { return localStorage.getItem(key(teamId)); } catch { return null; }
};
export const markJournalSeen = (teamId: string, at = new Date().toISOString()): void => {
  try { localStorage.setItem(key(teamId), at); } catch { /* private mode: the badge just stays */ }
};
