import { describe, expect, it } from 'vitest';
import type { FeedEntry } from '@runecrawl/shared';
import { catchUpSteps } from './useCatchUp';

const e = (id: string, minute: number, over: Partial<FeedEntry> = {}): FeedEntry => ({ id, at: `2026-11-19T10:${String(minute).padStart(2, '0')}:00.000Z`, kind: 'item', text: `line ${id}`, mine: false, ...over });

describe('catch-up steps (feed-catch-up)', () => {
  it('tells each missed rival event in the order it happened, then how many older ones there were', () => {
    const feed = [7, 6, 5, 4, 3, 2, 1].map((m) => e(`e${m}`, m));
    const steps = catchUpSteps(feed, '2026-11-19T10:00:00.000Z');
    expect(steps.map((s) => s.text)).toEqual(['line e3', 'line e4', 'line e5', 'line e6', 'line e7', '...and 2 more things happened before that.']);
    expect(steps.at(-1)!.entry).toBeUndefined();
  });
  it('says nothing when nothing was missed, on a first look, or for the own team', () => {
    expect(catchUpSteps([e('a', 1)], '2026-11-19T10:01:00.000Z')).toEqual([]);
    expect(catchUpSteps([e('a', 1)], null)).toEqual([]);
    expect(catchUpSteps([e('a', 5, { mine: true })], '2026-11-19T10:00:00.000Z')).toEqual([]);
  });
});
