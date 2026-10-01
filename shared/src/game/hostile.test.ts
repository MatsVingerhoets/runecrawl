import { describe, expect, it } from 'vitest';
import { hostileKind, hostileNotice, resolveHostile, type HostileKind } from './hostile.js';
import { ITEMS } from './items.js';
import { DEFAULT_RULES, type Protection } from './rules.js';

const rules = DEFAULT_RULES; // order: portal-anchor, mirror-charm, shield
const inv = (...items: Protection[]) => Object.fromEntries(items.map((i) => [i, 1]));
const SUBSETS: Protection[][] = [[], ['portal-anchor'], ['mirror-charm'], ['shield'], ['portal-anchor', 'mirror-charm'], ['portal-anchor', 'shield'], ['mirror-charm', 'shield'], ['portal-anchor', 'mirror-charm', 'shield']];

/** Spec §4 written out per kind, independent of the implementation. */
function expected(kind: HostileKind, held: Protection[]): string {
  const has = (p: Protection) => held.includes(p);
  if (kind === 'relocation') return has('portal-anchor') ? 'blocked:portal-anchor' : has('shield') ? 'blocked:shield' : 'applied';
  if (kind === 'team') return has('mirror-charm') ? 'reflected' : has('shield') ? 'blocked:shield' : 'applied';
  return has('shield') ? 'blocked:shield' : 'applied'; // trap: no Mirror, no Anchor
}

describe('resolveHostile (sys-05)', () => {
  it('matches spec §4 for every protection set the target holds × every kind of effect', () => {
    for (const kind of ['relocation', 'team', 'trap'] as const)
      for (const held of SUBSETS) {
        const r = resolveHostile(kind, inv(...held), {}, rules);
        expect(r.outcome, `${kind} vs [${held.join(', ')}]`).toBe(expected(kind, held));
        expect(r.spent.length, `${kind} vs [${held.join(', ')}] spends one unit`).toBe(r.outcome === 'applied' ? 0 : 1);
        expect(r.lands).toBe(r.outcome === 'applied' ? 'target' : r.outcome === 'reflected' ? 'user' : null);
      }
  });

  it('never reflects twice: a reflected effect meets only the user\'s Anchor or Shield', () => {
    expect(resolveHostile('team', inv('mirror-charm'), inv('mirror-charm'), rules)).toEqual({ outcome: 'reflected', lands: 'user', spent: [{ team: 'target', item: 'mirror-charm' }], reflected: 'applied' });
    expect(resolveHostile('team', inv('mirror-charm', 'shield'), inv('mirror-charm', 'shield'), rules)).toEqual({
      outcome: 'reflected',
      lands: null,
      spent: [{ team: 'target', item: 'mirror-charm' }, { team: 'user', item: 'shield' }],
      reflected: 'blocked:shield',
    });
  });

  it('follows the configured order', () => {
    const shieldFirst = { hostile: { ...rules.hostile, order: ['shield', 'mirror-charm', 'portal-anchor'] as Protection[] } };
    expect(resolveHostile('team', inv('mirror-charm', 'shield'), {}, rules).outcome).toBe('reflected');
    expect(resolveHostile('team', inv('mirror-charm', 'shield'), {}, shieldFirst).outcome).toBe('blocked:shield');
    expect(resolveHostile('relocation', inv('portal-anchor', 'shield'), {}, shieldFirst).outcome).toBe('blocked:shield');
  });

  it('a pouched protective unit still protects (the pouch only stops theft)', () => {
    expect(resolveHostile('team', { shield: 1 }, {}, rules).outcome).toBe('blocked:shield'); // pouched counts are part of the inventory
  });

  it('classifies the registry: Swap Stone relocates, the other three are team-targeted, Bait Chest is a trap', () => {
    expect(hostileKind(ITEMS['swap-stone']!)).toBe('relocation');
    for (const id of ['curse-of-burden', 'thiefs-hand', 'blood-contract']) expect(hostileKind(ITEMS[id]!)).toBe('team');
    expect(hostileKind(ITEMS['bait-chest']!)).toBe('trap');
    expect(hostileKind(ITEMS.cloak!)).toBeNull();
  });
});

describe('hostileNotice', () => {
  const e = { item: 'curse-of-burden', byTeam: 'red', targetTeam: 'green', outcome: 'blocked:shield' };
  it('tells the target what and how, and who only with revealAttacker; third teams learn nothing', () => {
    expect(hostileNotice(e, 'green', rules)).toEqual({ item: 'curse-of-burden', outcome: 'blocked:shield', byTeam: 'red' });
    expect(hostileNotice(e, 'green', { hostile: { ...rules.hostile, revealAttacker: false } })).toEqual({ item: 'curse-of-burden', outcome: 'blocked:shield' });
    expect(hostileNotice(e, 'red', rules)).toEqual({ item: 'curse-of-burden', outcome: 'blocked:shield', targetTeam: 'green' });
    expect(hostileNotice(e, 'blue', rules)).toBeNull();
  });
});
