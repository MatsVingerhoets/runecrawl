import { describe, expect, it } from 'vitest';
import type { FeedEntry, LogDrop } from '@runecrawl/shared';
import { atBottom, logLines, tabLines } from './itemLog';

const at = (min: number) => new Date(Date.UTC(2026, 10, 20, 12, min)).toISOString();
const e = (id: string, min: number, over: Partial<FeedEntry>): FeedEntry => ({ id, at: at(min), kind: 'item', text: id, mine: false, ...over });
const drop = (id: string, min: number, over: Partial<LogDrop> = {}): LogDrop => ({ id, at: at(min), item: 'Magic fang', quantity: 1, by: 'Mats', source: 'Zulrah', ...over });

describe('item log', () => {
  const feed = [e('boss', 9, { kind: 'boss' }), e('hit', 7, { item: 'curse-of-burden' }), e('used', 5, { mine: true, item: 'shield' }), e('got', 3, { kind: 'reward', mine: true, item: 'shield' })];
  const lines = logLines(feed, [drop('a', 8), drop('b', 4, { quantity: 2, item: 'Dragon bones', source: null })]);
  it('reads like a chat: everything in one list, oldest first, each line with its kind', () => {
    expect(lines.map((l) => [l.id, l.tone])).toEqual([['got', 'got'], ['drop-b', 'drop'], ['used', 'ours'], ['hit', 'against'], ['drop-a', 'drop'], ['boss', 'event']]);
  });
  it('keeps the feed wording and the item for the icon; words a drop itself', () => {
    expect(lines[3]).toEqual({ id: 'hit', at: feed[1]!.at, tone: 'against', text: 'hit', item: 'curse-of-burden' });
    expect(lines[4]).toMatchObject({ text: 'Mats got Magic fang from Zulrah.', osrs: 'Magic fang' });
    expect(lines[1]!.text).toBe('Mats got 2 × Dragon bones.');
    expect(logLines([e('x', 1, {})])[0]).not.toHaveProperty('item');
  });
  it('each tab shows its own kind; All shows everything', () => {
    expect(tabLines(lines, 'all')).toHaveLength(6);
    expect(tabLines(lines, 'items').map((l) => l.id)).toEqual(['got', 'used', 'hit']);
    expect(tabLines(lines, 'drops').map((l) => l.id)).toEqual(['drop-b', 'drop-a']);
    expect(tabLines(lines, 'event').map((l) => l.id)).toEqual(['boss']);
  });
  it('follows new lines only from the bottom', () => {
    expect(atBottom({ scrollTop: 300, clientHeight: 200, scrollHeight: 500 })).toBe(true);
    expect(atBottom({ scrollTop: 280, clientHeight: 200, scrollHeight: 500 })).toBe(true);
    expect(atBottom({ scrollTop: 100, clientHeight: 200, scrollHeight: 500 })).toBe(false);
  });
});
