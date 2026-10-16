import { describe, expect, it } from 'vitest';
import { applyDrop, cloakRoom, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { itemDef } from './items.js';
import { acceptReward, autoResolve, bossRewardOn, choosePool, earnsMonsterReward, monsterRewardOn, runeDropFor, ordinal, PENDING_REASONS, placementReward, rerollOffer, withdrawRoomRewards } from './pending.js';
import { DEFAULT_RULES, type EventRules } from './rules.js';
import { seededRng } from './rng.js';
import type { PendingReward, TeamState } from './types.js';

const board = tinyBoard();
const now = new Date('2026-10-02T12:00:00Z');
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as { reason?: string }).reason); return r as Extract<T, { ok: true }>; };
const inA = (): TeamState => ok(move(board, initialState(board), 'a')).state;
const noKeys: EventRules = { ...DEFAULT_RULES, rewards: { ...DEFAULT_RULES.rewards, keyDropChance: 0 } };
const complete = (s: TeamState) => ok(applyDrop(board, s, 'Goblin mail')).state;
const earn = (rules: EventRules = noKeys, seed = 'k') => {
  const before = inA();
  return monsterRewardOn(board, before, complete(before), rules, seededRng(seed), 'p1', now);
};
/** A completed room with an unanswered `choose-pool` entry: saves from before 2026-10-16, still answered by `choosePool` / `autoResolve`. */
const pooled = (): TeamState => ({ ...complete(inA()), pendingRewards: [{ id: 'p1', source: 'monster', stage: 'choose-pool', room: 'a', items: [], mode: 'all', modifiers: [], createdAt: now.toISOString() }] });

describe('monsterRewardOn (reward-02)', () => {
  it('a first completion of a task room creates exactly one offer, its pool drawn (owner 2026-10-16: no team choice)', () => {
    const r = earn();
    expect(r.pending).toMatchObject({ id: 'p1', source: 'monster', stage: 'offer', room: 'a', mode: 'all' });
    expect(r.pending!.items).toHaveLength(1);
    expect(r.state.pendingRewards).toEqual([r.pending]);
    expect(r.key).toBeNull();
    expect(r.state.progress).toEqual(complete(inA()).progress); // completion untouched
  });
  it('bypassed rooms, boss rooms, re-completions and arrivals create none', () => {
    const before = inA();
    expect(earnsMonsterReward(board, before, ok(cloakRoom(board, before, DEFAULT_RULES)).state)).toBe(false);
    const boss = ok(move(board, complete(before), 'boss1')).state;
    expect(earnsMonsterReward(board, boss, ok(applyDrop(board, boss, 'Giant key')).state)).toBe(false);
    const again: TeamState = { ...before, completed: ['a'] }; // the room was done earlier (an admin re-opened it)
    expect(earnsMonsterReward(board, again, { ...again, currentRoomDone: true })).toBe(false);
    expect(earnsMonsterReward(board, initialState(board), before)).toBe(false); // arriving in a room is not completing it
    expect(monsterRewardOn(board, before, before, noKeys, seededRng('x'), 'p', now).pending).toBeNull();
  });
  it('keyDropChance 0 never and 1 always rolls a rune drop: a Vault Rune while the vault is shut, else nothing', () => {
    const always: EventRules = { ...DEFAULT_RULES, rewards: { ...DEFAULT_RULES.rewards, keyDropChance: 1 } };
    for (const seed of ['a', 'b', 'c']) {
      const r = earn(always, seed);
      expect(r.key).toBeNull(); // no vault in this labyrinth: no Shortcut Rune any more (2026-10-15), so nothing drops
      expect(r.pending).not.toBeNull();
      expect(earn(noKeys, seed).key).toBeNull();
    }
    // barrier-03: a Vault Rune only while this labyrinth's vault barrier is shut for the team, with rewards.vaultRuneChance
    const s0 = initialState(board); // the tiny board's L2 barrier guards a vault
    expect(runeDropFor(board, s0, 'entry2', DEFAULT_RULES, () => 0)).toBe('rune:vault');
    expect(runeDropFor(board, s0, 'entry2', DEFAULT_RULES, () => DEFAULT_RULES.rewards.vaultRuneChance)).toBeNull();
    expect(runeDropFor(board, s0, 'a', DEFAULT_RULES, () => 0)).toBeNull(); // the vault is in another labyrinth
    expect(runeDropFor(board, { ...s0, openedDoors: ['boss2|entry2'] }, 'entry2', DEFAULT_RULES, () => 0)).toBeNull(); // opened: no more Vault Runes
  });

  it('the pool is Buff with rewards.buffChance (0.7), else Sabotage', () => {
    const pools = Array.from({ length: 400 }, (_, i) => earn(noKeys, `pool${i}`).pending!.pool);
    const buff = pools.filter((p) => p === 'buff').length / pools.length;
    expect(buff).toBeGreaterThan(0.62);
    expect(buff).toBeLessThan(0.78);
    expect(new Set(pools)).toEqual(new Set(['buff', 'sabotage']));
    const all = (buffChance: number) => earn({ ...noKeys, rewards: { ...noKeys.rewards, buffChance } }, 'x').pending!.pool;
    expect([all(1), all(0)]).toEqual(['buff', 'sabotage']);
  });
});

describe('choosePool / acceptReward (saves from before the drawn pool)', () => {
  it('choose-pool rolls an offer from that pool and saves it; accept puts the item in the bag and removes the entry', () => {
    const s = pooled();
    const chosen = ok(choosePool(s, 'p1', 'sabotage', DEFAULT_RULES, seededRng('roll')));
    expect(chosen.pending.stage).toBe('offer');
    expect(chosen.pending.pool).toBe('sabotage');
    expect(chosen.pending.items).toHaveLength(1);
    const def = itemDef(chosen.pending.items[0]!.item)!;
    expect(def.pools).toContain('sabotage');
    expect(def.rarity).toBe(chosen.pending.items[0]!.rarity);
    expect(chosen.state.pendingRewards).toEqual([chosen.pending]); // the same offer is what a reload shows
    expect(choosePool(chosen.state, 'p1', 'buff', DEFAULT_RULES, seededRng('x'))).toEqual({ ok: false, reason: PENDING_REASONS.answered });
    expect(choosePool(s, 'nope', 'buff', DEFAULT_RULES, seededRng('x'))).toEqual({ ok: false, reason: PENDING_REASONS.unknown });
    expect(acceptReward(s, 'p1')).toEqual({ ok: false, reason: PENDING_REASONS.notRolled });
    const taken = ok(acceptReward(chosen.state, 'p1'));
    expect(taken.granted).toEqual([def.id]);
    expect(taken.state.inventory[def.id]).toBe(1);
    expect(taken.state.pendingRewards).toEqual([]);
    expect(acceptReward(taken.state, 'p1')).toEqual({ ok: false, reason: PENDING_REASONS.taken }); // the second member's tap
  });
  it('a Blood Altar modifier adds its extra rolls at its minimum rarity (the room item is not lifted), and is consumed and named', () => {
    const s: TeamState = { ...pooled(), rewardModifiers: [{ id: 'm1', target: 'next-monster', extraRolls: 1, minRarity: 'rare', source: 'blood-altar' }, { id: 'm2', target: 'next-boss', extraRolls: 0, source: 'cursed-shrine' }] };
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = ok(choosePool(s, 'p1', 'buff', DEFAULT_RULES, seededRng(seed)));
      expect(r.pending.items).toHaveLength(2);
      expect(['rare', 'legendary']).toContain(r.pending.items[1]!.rarity);
      expect(r.pending.modifiers).toEqual(['blood-altar']);
      expect(r.state.rewardModifiers.map((m) => m.id)).toEqual(['m2']); // the boss modifier waits for the boss
      expect(ok(acceptReward(r.state, 'p1')).granted).toHaveLength(2); // mode 'all': extra rolls are all taken
    }
  });
  it('pick-one offers take the picked option only', () => {
    const offer: PendingReward = { id: 'g', source: 'monster', stage: 'offer', room: 'a', pool: 'buff', items: [{ item: 'shield', rarity: 'rare' }, { item: 'cloak', rarity: 'rare' }], mode: 'pick-one', modifiers: [], createdAt: now.toISOString() };
    const s: TeamState = { ...inA(), pendingRewards: [offer] };
    expect(ok(acceptReward(s, 'g', 1)).granted).toEqual(['cloak']);
    expect(ok(acceptReward(s, 'g')).granted).toEqual(['shield']);
    expect(acceptReward(s, 'g', 5)).toEqual({ ok: false, reason: PENDING_REASONS.noOption });
  });
});

describe('autoResolve (leaving the room)', () => {
  it('a choose-pool entry takes the auto pool and its first option; an offer takes its first option; both leave the list', () => {
    const s = pooled();
    const offer = ok(choosePool({ ...s, pendingRewards: [...s.pendingRewards, { ...s.pendingRewards[0]!, id: 'p2' }] }, 'p2', 'sabotage', DEFAULT_RULES, seededRng('o')));
    const r = autoResolve(offer.state, DEFAULT_RULES, (p) => seededRng('auto', p.id));
    expect(r.resolved).toHaveLength(2);
    expect(r.resolved[0]!.pending).toMatchObject({ id: 'p1', pool: DEFAULT_RULES.rewards.autoPool, stage: 'offer' });
    expect(r.resolved[1]!.pending).toMatchObject({ id: 'p2', pool: 'sabotage' });
    expect(r.resolved[1]!.granted).toEqual([offer.pending.items[0]!.item]);
    expect(r.state.pendingRewards).toEqual([]);
    const total = Object.values(r.state.inventory).reduce((n, q) => n + q, 0);
    expect(total).toBe(Object.values(offer.state.inventory).reduce((n, q) => n + q, 0) + 2);
    expect(autoResolve(inA(), DEFAULT_RULES, () => seededRng('x')).resolved).toEqual([]);
  });
  it('withdrawRoomRewards drops the unanswered Monster offer of that room only', () => {
    const s = pooled();
    const other: PendingReward = { ...s.pendingRewards[0]!, id: 'c', source: 'chest' };
    expect(withdrawRoomRewards({ ...s, pendingRewards: [...s.pendingRewards, other] }, 'a').pendingRewards).toEqual([]); // every unanswered offer of the undone room
    expect(withdrawRoomRewards({ ...s, pendingRewards: [...s.pendingRewards, { ...other, room: 'b' }] }, 'a').pendingRewards).toEqual([{ ...other, room: 'b' }]);
    expect(withdrawRoomRewards(s, 'b').pendingRewards).toEqual(s.pendingRewards);
  });
});

describe('Scavenger Bag (reward-06)', () => {
  const armed = (s: TeamState, n = 1): TeamState => ({ ...s, armed: Array.from({ length: n }, (_, i) => ({ item: 'scavenger-bag', since: `2026-10-02T0${i}:00:00Z` })) });
  const rulesWith = (over: Partial<EventRules['scavengerBag']>): EventRules => ({ ...noKeys, scavengerBag: { ...noKeys.scavengerBag, ...over } });
  it('the next Monster completion adds one common offer from the general pool after the pool choice; the bag is gone', () => {
    const before = armed(inA());
    const r = monsterRewardOn(board, before, complete(before), noKeys, seededRng('s'), 'p1', now);
    expect(r.pending!.id).toBe('p1');
    expect(r.extras).toHaveLength(1);
    expect(r.extras[0]).toMatchObject({ id: 'p1:scavenger', source: 'scavenger', stage: 'offer', pool: 'general', mode: 'all', modifiers: ['scavenger-bag'] });
    expect(r.extras[0]!.items).toHaveLength(1);
    expect(r.extras[0]!.items[0]!.rarity).toBe('common');
    expect(itemDef(r.extras[0]!.items[0]!.item)!.pools).toContain('general');
    expect(r.state.pendingRewards.map((p) => p.id)).toEqual(['p1', 'p1:scavenger']);
    expect(r.state.armed).toEqual([]);
    // the extra follows the normal lifecycle
    expect(ok(acceptReward(r.state, 'p1:scavenger')).granted).toEqual([r.extras[0]!.items[0]!.item]);
    const left = autoResolve(r.state, noKeys, (p) => seededRng(p.id));
    expect(left.resolved.map((x) => x.pending.source)).toEqual(['monster', 'scavenger']);
  });
  it('two bags: one fires per completion', () => {
    const before = armed(inA(), 2);
    const r = monsterRewardOn(board, before, complete(before), noKeys, seededRng('s'), 'p1', now);
    expect(r.extras).toHaveLength(1);
    expect(r.state.armed).toHaveLength(1);
  });
  it('bypassed rooms and boss rooms (default) leave the bag armed; includesBoss triggers it on a boss clear', () => {
    const before = armed(inA());
    const cloaked = ok(cloakRoom(board, before, DEFAULT_RULES)).state;
    expect(monsterRewardOn(board, before, cloaked, noKeys, seededRng('s'), 'p', now)).toMatchObject({ extras: [], pending: null });
    expect(monsterRewardOn(board, before, cloaked, noKeys, seededRng('s'), 'p', now).state.armed).toHaveLength(1);
    const atBoss = armed(ok(move(board, complete(inA()), 'boss1')).state);
    const cleared = ok(applyDrop(board, atBoss, 'Giant key')).state;
    const plain = monsterRewardOn(board, atBoss, cleared, noKeys, seededRng('s'), 'b', now);
    expect(plain.extras).toEqual([]);
    expect(plain.state.armed).toHaveLength(1);
    const withBoss = monsterRewardOn(board, atBoss, cleared, rulesWith({ includesBoss: true }), seededRng('s'), 'b', now);
    expect(withBoss.pending).toBeNull(); // the boss pays through placements, not the pool choice
    expect(withBoss.extras).toHaveLength(1);
    expect(withBoss.state.armed).toEqual([]);
    expect(withBoss.state.pendingRewards.map((p) => p.source)).toEqual(['scavenger']);
  });
  it('count / rarity / pool come from the rules', () => {
    const before = armed(inA());
    const r = monsterRewardOn(board, before, complete(before), rulesWith({ count: 2, rarity: 'uncommon', pool: 'buff' }), seededRng('s'), 'p1', now);
    expect(r.extras[0]!.items).toHaveLength(2);
    for (const it of r.extras[0]!.items) {
      expect(it.rarity).toBe('uncommon');
      expect(itemDef(it.item)!.pools).toContain('buff');
    }
    expect(r.extras[0]!.pool).toBe('buff');
  });
});

describe('Greedy Hands (reward-05)', () => {
  const greedy = (s: TeamState): TeamState => ({ ...s, armed: [...s.armed, { item: 'greedy-hands', since: '2026-10-02T00:00:00Z' }] });
  it('the next pool offer has three distinct items of one rarity, pick one; the armed entry is gone and the log names it', () => {
    const s = greedy(pooled());
    for (const seed of ['a', 'b', 'c']) {
      const r = ok(choosePool(s, 'p1', 'buff', DEFAULT_RULES, seededRng(seed)));
      expect(r.pending.mode).toBe('pick-one');
      expect(r.pending.choice).toBe(3);
      expect(r.pending.items).toHaveLength(3);
      expect(new Set(r.pending.items.map((i) => i.item)).size).toBe(3);
      expect(new Set(r.pending.items.map((i) => i.rarity)).size).toBe(1);
      expect(r.pending.modifiers).toEqual(['greedy-hands']);
      expect(r.state.armed).toEqual([]);
      const taken = ok(acceptReward(r.state, 'p1', 2));
      expect(taken.granted).toEqual([r.pending.items[2]!.item]);
      expect(Object.values(taken.state.inventory).reduce((n, q) => n + q, 0)).toBe(1); // the other two are never granted
      expect(acceptReward(r.state, 'p1', 3)).toEqual({ ok: false, reason: PENDING_REASONS.noOption });
      expect(ok(acceptReward(r.state, 'p1')).granted).toEqual([r.pending.items[0]!.item]); // auto-resolve's pick
    }
  });
  it('a rarity with fewer candidates than options offers what exists', () => {
    // the sabotage pool has a single legendary (Swap Stone): force a legendary offer through a modifier bonus
    const s: TeamState = { ...greedy(pooled()), rewardModifiers: [{ id: 'm', target: 'next-monster', extraRolls: 0, legendaryChanceBonus: 1, source: 'cursed-shrine' }] };
    const r = ok(choosePool(s, 'p1', 'sabotage', DEFAULT_RULES, seededRng('x')));
    expect(r.pending.items).toEqual([{ item: 'swap-stone', rarity: 'legendary' }]);
    expect(r.pending.mode).toBe('all'); // one candidate: nothing to pick between
    expect(r.state.armed).toEqual([]); // the hands are still spent: they fired on this offer
  });
  it('a multi-item reward: only the first roll becomes the choice, the extra roll is always granted', () => {
    const s: TeamState = { ...greedy(pooled()), rewardModifiers: [{ id: 'm', target: 'next-monster', extraRolls: 1, source: 'blood-altar' }] };
    const r = ok(choosePool(s, 'p1', 'buff', DEFAULT_RULES, seededRng('e')));
    expect(r.pending.items).toHaveLength(4);
    expect(r.pending.choice).toBe(3);
    const taken = ok(acceptReward(r.state, 'p1', 1));
    expect(taken.granted).toEqual([r.pending.items[1]!.item, r.pending.items[3]!.item]);
  });
  it('key drops and Scavenger extras do not trigger it (and do with appliesToExtras)', () => {
    const before: TeamState = { ...greedy(inA()), armed: [{ item: 'greedy-hands', since: 't' }, { item: 'scavenger-bag', since: 't' }] };
    const always: EventRules = { ...DEFAULT_RULES, rewards: { ...DEFAULT_RULES.rewards, keyDropChance: 1 } };
    const r = monsterRewardOn(board, before, complete(before), always, seededRng('k'), 'p1', now);
    expect(r.key).toBeNull(); // no vault in this labyrinth: the rune drop gives nothing (and a Vault Rune would come plainly)
    expect(r.extras[0]!.mode).toBe('all');
    expect(r.extras[0]!.items).toHaveLength(1);
    expect(r.pending!.mode).toBe('pick-one'); // the room's own offer, rolled at once (owner 2026-10-16), takes the Greedy Hands
    expect(r.state.armed).toEqual([]);
    const applies: EventRules = { ...always, greedyHands: { ...always.greedyHands, appliesToExtras: true } };
    const r2 = monsterRewardOn(board, before, complete(before), applies, seededRng('k'), 'p1', now);
    expect(r2.extras[0]!.mode).toBe('pick-one');
    expect(r2.extras[0]!.items).toHaveLength(3);
    expect(r2.pending!.mode).toBe('all'); // the extra was rolled first and used them up
    expect(r2.state.armed).toEqual([]);
  });
});

describe('Lucky Coin (reward-04)', () => {
  const coins = (s: TeamState, n = 1): TeamState => ({ ...s, inventory: { ...s.inventory, 'lucky-coin': n } });
  const offered = (s: TeamState, pool: 'buff' | 'sabotage' = 'buff', seed = 'o') => ok(choosePool(s, 'p1', pool, DEFAULT_RULES, seededRng(seed)));
  it('spends one coin, replaces the offer from the same pool, remembers the count; the old item is never granted', () => {
    const o = offered(coins(pooled(), 2));
    expect(o.pending.roll).toMatchObject({ pool: 'buff', count: 1, extra: 0 });
    const r = ok(rerollOffer(o.state, 'p1', DEFAULT_RULES, seededRng('r1')));
    expect(r.state.inventory['lucky-coin']).toBe(1);
    expect(r.pending.rerolls).toBe(1);
    expect(r.pending.pool).toBe('buff');
    expect(r.replaced).toEqual(o.pending.items);
    expect(itemDef(r.pending.items[0]!.item)!.pools).toContain('buff');
    const again = ok(rerollOffer(r.state, 'p1', DEFAULT_RULES, seededRng('r2')));
    expect(again.state.inventory['lucky-coin']).toBe(0);
    expect(again.pending.rerolls).toBe(2);
    expect(rerollOffer(again.state, 'p1', DEFAULT_RULES, seededRng('r3'))).toEqual({ ok: false, reason: PENDING_REASONS.noCoin });
    const taken = ok(acceptReward(again.state, 'p1'));
    expect(taken.granted).toEqual([again.pending.items[0]!.item]);
    expect(taken.state.pendingRewards).toEqual([]);
    // auto-resolve after a reroll takes the new offer
    const auto = autoResolve(again.state, DEFAULT_RULES, () => seededRng('x'));
    expect(auto.resolved[0]!.granted).toEqual([again.pending.items[0]!.item]);
  });
  it('choose-pool cannot be rerolled and the coin stays; no coin → refused', () => {
    const s = coins(pooled());
    const r = rerollOffer(s, 'p1', DEFAULT_RULES, seededRng('x'));
    expect(r).toEqual({ ok: false, reason: PENDING_REASONS.nothingToReroll });
    expect(rerollOffer(offered(pooled()).state, 'p1', DEFAULT_RULES, seededRng('x'))).toEqual({ ok: false, reason: PENDING_REASONS.noCoin });
    expect(rerollOffer(s, 'nope', DEFAULT_RULES, seededRng('x'))).toEqual({ ok: false, reason: PENDING_REASONS.unknown });
  });
  it('keepRarity false re-rolls the rarity, true keeps it; a forced rarity always stays', () => {
    const keep: EventRules = { ...DEFAULT_RULES, luckyCoin: { keepRarity: true } };
    const o = offered(coins(pooled(), 50), 'buff', 'rare-seed');
    const rarities = new Set<string>();
    let s = o.state;
    for (let i = 0; i < 12; i++) {
      const r = ok(rerollOffer(s, 'p1', DEFAULT_RULES, seededRng('free', i)));
      rarities.add(r.pending.items[0]!.rarity);
      s = r.state;
    }
    expect(rarities.size).toBeGreaterThan(1);
    s = o.state;
    for (let i = 0; i < 12; i++) {
      const r = ok(rerollOffer(s, 'p1', keep, seededRng('keep', i)));
      expect(r.pending.items[0]!.rarity).toBe(o.pending.items[0]!.rarity);
      s = r.state;
    }
    // a Scavenger extra is forced to its rarity: keepRarity false still keeps it
    const before: TeamState = { ...inA(), armed: [{ item: 'scavenger-bag', since: 't' }], inventory: { 'lucky-coin': 3 } };
    const m = monsterRewardOn(board, before, complete(before), noKeys, seededRng('s'), 'p1', now);
    const extra = m.extras[0]!;
    expect(extra.roll!.rarity).toBe('common');
    for (let i = 0; i < 3; i++) {
      const r = ok(rerollOffer(m.state, extra.id, DEFAULT_RULES, seededRng('f', i)));
      expect(r.pending.items.every((it) => it.rarity === 'common')).toBe(true);
    }
  });
  it('a Greedy offer rerolls all its alternatives', () => {
    const s: TeamState = { ...coins(pooled()), armed: [{ item: 'greedy-hands', since: 't' }] };
    const o = offered(s);
    expect(o.pending.choice).toBe(3);
    const r = ok(rerollOffer(o.state, 'p1', DEFAULT_RULES, seededRng('g')));
    expect(r.pending.mode).toBe('pick-one');
    expect(r.pending.items).toHaveLength(3);
    expect(r.pending.modifiers).toEqual(['greedy-hands']);
    expect(r.state.armed).toEqual([]); // nothing re-armed, nothing re-spent
  });
  it('a coin sealed in a pouch is spent all the same (and un-pouched)', () => {
    const o = offered({ ...coins(pooled()), pouched: { 'lucky-coin': 1 } });
    const r = ok(rerollOffer(o.state, 'p1', DEFAULT_RULES, seededRng('p')));
    expect(r.state.inventory['lucky-coin']).toBe(0);
    expect(r.state.pouched['lucky-coin'] ?? 0).toBe(0);
  });
});

describe('boss placement rewards (boss-reward-01)', () => {
  const atBoss = (): TeamState => ok(move(board, complete(inA()), 'boss1')).state;
  it('places 1–3 force legendary / rare / common from the placement pool; a 4th place gets no offer', () => {
    expect([1, 2, 3, 4].map((p) => placementReward(p, DEFAULT_RULES))).toEqual(['legendary', 'rare', 'common', null]);
    for (const [place, rarity] of [[1, 'legendary'], [2, 'rare'], [3, 'common']] as const) {
      const r = bossRewardOn(atBoss(), 'boss1', place, DEFAULT_RULES, seededRng('b', place), `b${place}`, now);
      expect(r.pending).toMatchObject({ source: 'boss', stage: 'offer', room: 'boss1', place, pool: 'general', mode: 'all' });
      expect(r.pending!.items).toHaveLength(1);
      expect(r.pending!.items[0]!.rarity).toBe(rarity);
      expect(r.pending!.roll).toMatchObject({ rarity, pool: 'general' });
      expect(r.state.pendingRewards).toEqual([r.pending]);
    }
    expect(bossRewardOn(atBoss(), 'boss1', 4, DEFAULT_RULES, seededRng('b4'), 'b4', now)).toEqual({ state: atBoss(), pending: null });
    const two: EventRules = { ...DEFAULT_RULES, bossPlacement: { rewards: ['rare', 'rare'], pool: 'buff' } };
    expect(bossRewardOn(atBoss(), 'boss1', 3, two, seededRng('x'), 'b', now).pending).toBeNull();
    expect(bossRewardOn(atBoss(), 'boss1', 2, two, seededRng('x'), 'b', now).pending).toMatchObject({ pool: 'buff', items: [{ rarity: 'rare' }] });
  });
  it('a Cursed Shrine modifier adds its extra roll with its minimum, may lift the rarity, and is consumed', () => {
    const shrine: TeamState = { ...atBoss(), rewardModifiers: [{ id: 's', target: 'next-boss', extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 1, source: 'cursed-shrine' }, { id: 'm', target: 'next-monster', extraRolls: 0, source: 'blood-altar' }] };
    const r = bossRewardOn(shrine, 'boss1', 3, DEFAULT_RULES, seededRng('sh'), 'b', now);
    expect(r.pending!.items).toHaveLength(2);
    expect(r.pending!.items[0]!.rarity).toBe('legendary'); // bonus 1: the common place is lifted
    expect(['rare', 'legendary']).toContain(r.pending!.items[1]!.rarity);
    expect(r.pending!.modifiers).toEqual(['cursed-shrine']);
    expect(r.state.rewardModifiers.map((m) => m.id)).toEqual(['m']);
    // a Lucky Coin keeps the forced place rarity
    const coins: TeamState = { ...r.state, inventory: { 'lucky-coin': 1 } };
    const re = ok(rerollOffer(coins, 'b', DEFAULT_RULES, seededRng('re')));
    expect(re.pending.items).toHaveLength(2);
    expect(re.pending.items[0]!.rarity).toBe('legendary');
  });
  it('Greedy Hands turn the placement into three legendaries to pick from (the general pool has them)', () => {
    const greedy: TeamState = { ...atBoss(), armed: [{ item: 'greedy-hands', since: 't' }] };
    const r = bossRewardOn(greedy, 'boss1', 1, DEFAULT_RULES, seededRng('g'), 'b', now);
    expect(r.pending!.mode).toBe('pick-one');
    expect(r.pending!.items.length).toBeGreaterThan(1);
    expect(r.pending!.items.every((i) => i.rarity === 'legendary')).toBe(true);
    expect(r.state.armed).toEqual([]);
  });
  it('ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 101].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st']);
  });
});
