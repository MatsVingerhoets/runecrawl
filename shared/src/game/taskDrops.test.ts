import { describe, expect, it } from 'vitest';
import { attemptDrops, type TaskDrop } from './taskDrops.js';

const d = (item: string, by: string, at: string, quantity = 1): TaskDrop => ({ item, quantity, by, at });

describe('attemptDrops (task-card-drop-checklist)', () => {
  it('keeps the newest drops that add up to the progress, oldest first', () => {
    const rows = [d('Magic fang', 'Durial321', '3'), d('Serpentine visage', 'TheMatss', '2'), d('Magic fang', 'Old', '1')];
    expect(attemptDrops(rows, { 'magic fang': 1, 'serpentine visage': 1 })).toEqual([d('Serpentine visage', 'TheMatss', '2'), d('Magic fang', 'Durial321', '3')]);
  });

  it('a previous attempt (progress reset on re-entry) falls outside; nothing when there is no progress', () => {
    const rows = [d('Magic fang', 'A', '2'), d('Magic fang', 'B', '1')];
    expect(attemptDrops(rows, {})).toEqual([]);
    expect(attemptDrops(rows, { 'Magic Fang': 1 })).toEqual([d('Magic fang', 'A', '2')]);
  });

  it('a stack is cut to the units that count', () => {
    expect(attemptDrops([d('Zulrah scales', 'A', '2', 300), d('Zulrah scales', 'B', '1', 500)], { 'zulrah scales': 400 })).toEqual([d('Zulrah scales', 'B', '1', 100), d('Zulrah scales', 'A', '2', 300)]);
  });
});
