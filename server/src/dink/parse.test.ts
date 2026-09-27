import { describe, expect, it } from 'vitest';
import loot from './fixtures/loot.json' with { type: 'json' };
import { parseDinkPayload, sameRsn } from './parse.js';

describe('parseDinkPayload', () => {
  it('parses a LOOT notification', () => {
    const r = parseDinkPayload(loot);
    expect(r.kind).toBe('loot');
    if (r.kind !== 'loot') return;
    expect(r.loot.playerName).toBe('TheMatss');
    expect(r.loot.source).toBe('Giant rat');
    expect(r.loot.items).toEqual([
      { name: 'Giant rat bones', quantity: 1, id: 2860 },
      { name: 'Coins', quantity: 12, id: 995 },
    ]);
  });
  it('flags other notification types and garbage', () => {
    expect(parseDinkPayload({ type: 'LEVEL', playerName: 'x' })).toEqual({ kind: 'other', type: 'LEVEL' });
    expect(parseDinkPayload('nope').kind).toBe('invalid');
    expect(parseDinkPayload({ type: 'LOOT' }).kind).toBe('invalid');
  });
});

describe('sameRsn', () => {
  it('ignores case and space/underscore/dash differences', () => {
    expect(sameRsn('TheMatss', 'thematss')).toBe(true);
    expect(sameRsn('Lynx Titan', 'lynx_titan')).toBe(true);
    expect(sameRsn('Lynx Titan', 'Lynx-Titan ')).toBe(true);
    expect(sameRsn('Zezima', 'Zezimaa')).toBe(false);
    expect(sameRsn(null, 'x')).toBe(false);
  });
});
