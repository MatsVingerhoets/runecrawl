import { describe, expect, it } from 'vitest';
import { bossSeen, markBossSeen, replayKey } from './bossReplay';

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe('boss sequence once per browser', () => {
  it('is owed until marked, per board, team and boss room', () => {
    const s = memory();
    const k = replayKey('b1', 't1', 'toa:boss');
    expect(bossSeen(k, s)).toBe(false);
    markBossSeen(k, s);
    expect(bossSeen(k, s)).toBe(true);
    expect(bossSeen(replayKey('b1', 't2', 'toa:boss'), s)).toBe(false);
    expect(bossSeen(replayKey('b2', 't1', 'toa:boss'), s)).toBe(false);
    expect(bossSeen(replayKey('b1', 't1', 'cox:boss'), s)).toBe(false);
  });

  it('counts as seen when there is no usable storage, so nothing waits forever', () => {
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(bossSeen('k', broken)).toBe(true);
    expect(() => markBossSeen('k', broken)).not.toThrow();
  });
});
