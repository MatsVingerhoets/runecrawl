import { describe, expect, it } from 'vitest';
import type { FeedEntry } from '@runecrawl/shared';
import { atBottom, logLines } from './itemLog';

const e = (id: string, min: number, over: Partial<FeedEntry>): FeedEntry => ({ id, at: new Date(Date.UTC(2026, 10, 20, 12, min)).toISOString(), kind: 'item', text: id, mine: false, ...over });

describe('item log', () => {
  const feed = [e('boss', 9, { kind: 'boss' }), e('hit', 7, { item: 'curse-of-burden' }), e('used', 5, { mine: true, item: 'shield' }), e('got', 3, { kind: 'reward', mine: true, item: 'shield' })];
  it('shows items got, used and used on the team — oldest first, no boss clears', () => {
    expect(logLines(feed).map((l) => [l.id, l.tone])).toEqual([['got', 'got'], ['used', 'ours'], ['hit', 'against']]);
  });
  it('keeps the feed wording and the item for the icon', () => {
    expect(logLines(feed)[2]).toEqual({ id: 'hit', at: feed[1]!.at, tone: 'against', text: 'hit', item: 'curse-of-burden' });
    expect(logLines([e('x', 1, {})])[0]).not.toHaveProperty('item');
  });
  it('follows new lines only from the bottom', () => {
    expect(atBottom({ scrollTop: 300, clientHeight: 200, scrollHeight: 500 })).toBe(true);
    expect(atBottom({ scrollTop: 280, clientHeight: 200, scrollHeight: 500 })).toBe(true);
    expect(atBottom({ scrollTop: 100, clientHeight: 200, scrollHeight: 500 })).toBe(false);
  });
});
