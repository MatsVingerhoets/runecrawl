import { describe, expect, it } from 'vitest';
import { dinkSummary } from './log.js';

describe('dinkSummary (debug log)', () => {
  it('reads the type and the boss or source exactly as Dink sent them', () => {
    expect(dinkSummary({ type: 'KILL_COUNT', extra: { boss: 'Corrupted Hunllef', count: 3 } })).toEqual({ type: 'KILL_COUNT', boss: 'Corrupted Hunllef' });
    expect(dinkSummary({ type: 'LOOT', extra: { source: 'Zulrah', items: [] } })).toEqual({ type: 'LOOT', boss: 'Zulrah' });
    expect(dinkSummary({ type: 'LEVEL' })).toEqual({ type: 'LEVEL', boss: null });
  });
  it('survives anything that is not a Dink message', () => {
    expect(dinkSummary(null)).toEqual({ type: '(none)', boss: null });
    expect(dinkSummary('x')).toEqual({ type: '(none)', boss: null });
    expect(dinkSummary({ type: 7, extra: 'nope' })).toEqual({ type: '(none)', boss: null });
  });
});
