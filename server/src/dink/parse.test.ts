import { describe, expect, it } from 'vitest';
import ca from './fixtures/combat-achievement.json' with { type: 'json' };
import kill from './fixtures/kill-count.json' with { type: 'json' };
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
      { name: 'Bones', quantity: 1, id: 526, priceEach: 0 },
      { name: 'Coins', quantity: 12, id: 995, priceEach: 1 },
    ]);
  });
  it("keeps Dink's GE price per unit (the Forager's Pouch threshold); a missing or negative price is null", () => {
    const r = parseDinkPayload({ type: 'LOOT', playerName: 'x', extra: { items: [{ name: 'Whip', quantity: 1, priceEach: 1_500_000 }, { name: 'Odd', quantity: 1, priceEach: -5 }, { name: 'Bare', quantity: 2 }] } });
    expect(r.kind === 'loot' && r.loot.items.map((i) => i.priceEach)).toEqual([1_500_000, null, null]);
  });
  it('parses a COMBAT_ACHIEVEMENT notification (ca-03); a repeat completion looks the same', () => {
    expect(parseDinkPayload(ca)).toEqual({ kind: 'ca', ca: { type: 'COMBAT_ACHIEVEMENT', playerName: 'TheMatss', task: 'Doom Racer', tier: 'ELITE' } });
    expect(parseDinkPayload({ type: 'COMBAT_ACHIEVEMENT', playerName: 'x', extra: {} })).toEqual({ kind: 'invalid', reason: 'missing extra.task' });
  });
  it('parses a KILL_COUNT notification with its time in seconds; a missing or malformed time is null', () => {
    const r = parseDinkPayload(kill);
    expect(r.kind === 'kill' && r.kill).toMatchObject({ playerName: 'TheMatss', boss: 'Corrupted Hunllef', count: 69 });
    expect(r.kind === 'kill' && r.kill.seconds).toBeCloseTo(362.4);
    for (const time of [undefined, '6:02', 'PT']) {
      const p = parseDinkPayload({ type: 'KILL_COUNT', playerName: 'x', extra: { boss: 'Corrupted Hunllef', count: 1, time } });
      expect(p.kind === 'kill' && p.kill.seconds).toBeNull();
    }
    expect(parseDinkPayload({ type: 'KILL_COUNT', playerName: 'x', extra: { count: 3 } }).kind).toBe('invalid');
  });
  it('reads a PET notification as one drop of that pet (owner 2026-10-22: a pet clears its boss)', () => {
    expect(parseDinkPayload({ type: 'PET', playerName: 'TheMatss', extra: { petName: 'Vorki', milestone: '50 killcount', duplicate: false } })).toEqual({
      kind: 'loot', loot: { type: 'LOOT', playerName: 'TheMatss', source: 'Pet', items: [{ name: 'Vorki', quantity: 1, id: null, priceEach: null }] },
    });
    expect(parseDinkPayload({ type: 'PET', playerName: 'TheMatss', extra: {} }).kind).toBe('other'); // Dink could not tell which pet
  });
  it('ignores a CLUE notification: the loot notifier already reports the casket (task-pool-03, Dink "Include Clue Loot" default on)', () => {
    expect(parseDinkPayload({ type: 'CLUE', playerName: 'TheMatss', extra: { clueType: 'Beginner', items: [{ id: 1, quantity: 1, name: 'Mole slippers' }] } })).toEqual({ kind: 'other', type: 'CLUE' });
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
