import { describe, expect, it } from 'vitest';
import { compareStanding } from './standings.js';

const t = (name: string, roomsCompleted?: number, finishPlace?: number) => ({ name, roomsCompleted, finishPlace });
const order = (xs: ReturnType<typeof t>[]) => [...xs].sort(compareStanding).map((x) => x.name);

// layout-03 (owner 2026-10-20): rooms completed until a team beats the end boss, then finish order
describe('compareStanding', () => {
  it('ranks by rooms completed, most first', () => {
    expect(order([t('A', 2), t('B', 9), t('C', 4)])).toEqual(['B', 'C', 'A']);
  });
  it('end-boss finishers rank above everyone still playing, in finish order', () => {
    expect(order([t('A', 30), t('B', 12, 2), t('C', 15, 1), t('D', 3)])).toEqual(['C', 'B', 'A', 'D']);
  });
  it('ties keep the name order; a missing count is 0', () => {
    expect(order([t('Gold', 4), t('Blue', 4), t('Red')])).toEqual(['Blue', 'Gold', 'Red']);
  });
});
