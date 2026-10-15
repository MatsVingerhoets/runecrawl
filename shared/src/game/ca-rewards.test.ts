import { describe, expect, it } from 'vitest';
import { caById, CA_REGISTRY } from './ca.js';
import { initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { itemDef } from './items.js';
import { acceptReward, autoResolve, grantCaReward, rerollOffer } from './pending.js';
import { DEFAULT_RULES, mergeRules } from './rules.js';
import { seededRng } from './rng.js';
import type { TeamState } from './types.js';

const board = tinyBoard();
const now = new Date('2026-10-15T12:00:00Z');
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as { reason?: string }).reason); return r as Extract<T, { ok: true }>; };
const inA = (): TeamState => ok(move(board, initialState(board), 'a')).state;
const grant = (caId: string, s: TeamState = inA(), rules = DEFAULT_RULES, seed = 'ca') => grantCaReward(s, rules, seededRng(seed), { caId, source: 'ca-hall', id: 'c1', now });

describe('grantCaReward (ca-02)', () => {
  it('pays each tier one item of its rarity (owner 2026-10-15: hard uncommon, extreme rare, prestige legendary)', () => {
    for (const [caId, rarity] of [['fight-caves-speed-chaser', 'uncommon'], ['wolf-puncher-ii', 'rare'], ['showboating', 'legendary']] as const) {
      for (let i = 0; i < 20; i++) {
        const r = grant(caId, inA(), DEFAULT_RULES, `s${i}`);
        expect(r.pending).toMatchObject({ id: 'c1', source: 'ca-hall', stage: 'offer', room: 'a', pool: 'general', mode: 'all', ca: caId });
        expect(r.pending!.items).toHaveLength(1);
        expect(r.pending!.items[0]!.rarity).toBe(rarity);
        expect(itemDef(r.pending!.items[0]!.item)?.pools).toContain('general');
        expect(r.state.pendingRewards).toEqual([r.pending]);
      }
    }
  });

  it('every CA of the registry pays (no tier without a reward)', () => {
    for (const d of CA_REGISTRY) expect(grant(d.id).pending?.items).toHaveLength(1);
  });

  it('changing ca.tierRewards in an event override changes the reward without a code change', () => {
    const rules = mergeRules(DEFAULT_RULES, { ca: { tierRewards: { hard: { items: 2, rarity: 'rare' } } } });
    const r = grant('fight-caves-speed-chaser', inA(), rules);
    expect(r.pending!.items.map((i) => i.rarity)).toEqual(['rare', 'rare']);
  });

  it('Greedy Hands turns the item into a pick-one of its rarity; a Lucky Coin rerolls it at the same rarity', () => {
    const greedy: TeamState = { ...inA(), armed: [{ item: 'greedy-hands', since: now.toISOString() }] };
    const g = grant('wolf-puncher-ii', greedy);
    expect(g.pending).toMatchObject({ mode: 'pick-one', choice: DEFAULT_RULES.greedyHands.options });
    expect(g.pending!.items.every((i) => i.rarity === 'rare')).toBe(true);
    expect(g.state.armed).toEqual([]);
    const coin: TeamState = { ...inA(), inventory: { 'lucky-coin': 1 } };
    const c = grant('wolf-puncher-ii', coin);
    const re = ok(rerollOffer(c.state, 'c1', { ...DEFAULT_RULES, luckyCoin: { keepRarity: false } }, seededRng('re')));
    expect(re.pending.items[0]!.rarity).toBe('rare'); // a forced rarity always stays
  });

  it('is accepted like any offer, and leaving the room accepts it', () => {
    const r = grant('showboating');
    const taken = ok(acceptReward(r.state, 'c1'));
    expect(taken.granted).toEqual([r.pending!.items[0]!.item]);
    const left = autoResolve(r.state, DEFAULT_RULES, () => seededRng('a'));
    expect(left.state.pendingRewards).toEqual([]);
    expect(left.resolved.map((x) => x.pending.id)).toEqual(['c1']);
  });

  it('two teams completing the same CA each get their own reward; an unknown CA grants nothing', () => {
    const a = grant('doom-racer', inA(), DEFAULT_RULES, 'team-a');
    const b = grant('doom-racer', inA(), DEFAULT_RULES, 'team-b');
    expect(a.pending).not.toBeNull();
    expect(b.pending).not.toBeNull();
    expect(grant('no-such-ca')).toEqual({ state: inA(), pending: null });
    expect(caById('no-such-ca')).toBeUndefined();
  });
});
