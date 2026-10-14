import { describe, expect, it } from 'vitest';
import { boneDropOn, CRYPT_HOLDS, cryptRelic, grantRelic, pouchRewardOn, RELIC_TEXT, startCrypt } from './crypt.js';
import { reverseUnit, routeProgress, trackerComplete } from './progress.js';
import { swapReason } from './swap.js';
import { choosePool } from './pending.js';
import { seededRng } from './rng.js';
import { activeEffects } from './effects.js';
import { applyDrop, edgeKey, escapeTo, initialState, move, normalizeState, randomTeleport, recallTo, relocate, simpleTask } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { BONE_FRAGMENT, BONE_RUNE } from './items.js';
import { DEFAULT_RULES, validateRules, type EventRules } from './rules.js';
import type { Board, TeamState } from './types.js';

const board = tinyBoard();
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as { reason?: string }).reason); return r as Extract<T, { ok: true }>; };
const rules = (crypt: Partial<EventRules['crypt']> = {}): EventRules => ({ ...DEFAULT_RULES, crypt: { ...DEFAULT_RULES.crypt, fragmentChance: 1, ...crypt } });
const always = () => 0;
/** In room 'a' (L1) with `inventory`, its task one drop from done. */
const inA = (inventory: Record<string, number> = {}, extra: Partial<TeamState> = {}): TeamState => ({ ...ok(move(board, initialState(board), 'a')).state, inventory, ...extra });
const complete = (s: TeamState) => ok(applyDrop(board, s, 'Goblin mail')).state;
const drop = (before: TeamState, r = rules(), rng = always) => boneDropOn(board, before, complete(before), r, rng);

describe('crypt rules (crypt-01)', () => {
  it('dev defaults: a crypt in labyrinths 1 and 2 only, 25 % per Monster Room, three fragments per key', () => {
    expect(DEFAULT_RULES.crypt).toEqual({ relics: ['tomb-seers-eye', 'foragers-pouch'], fragmentChance: 0.25, fragmentsPerKey: 3, pouchSize: 10, pouchMinValue: 100_000, taskPool: DEFAULT_RULES.crypt.taskPool });
    expect(DEFAULT_RULES.crypt.taskPool.map((t) => t.title)).toEqual(['Crypt: 12 Bones', 'Crypt: 8 Big bones', 'Crypt: 5 Dragon bones']);
    expect(cryptRelic(board, 'L1', DEFAULT_RULES)).toBe('tomb-seers-eye');
    expect(cryptRelic(board, 'L2', DEFAULT_RULES)).toBe('foragers-pouch');
    expect(cryptRelic(board, 'L1', rules({ relics: [] }))).toBeNull();
    expect(validateRules({ crypt: { relics: ['tomb-seers-eye', 'tomb-seers-eye'] } }, { partial: true })).toHaveLength(1);
    expect(validateRules({ crypt: { relics: ['nope'], fragmentChance: 2 } }, { partial: true })).toHaveLength(2);
  });
});

describe('Bone Fragments (crypt-01)', () => {
  it('a completed Monster Room of a crypt labyrinth drops a fragment with fragmentChance (seeded)', () => {
    const r = drop(inA());
    expect(r.dropped).toBe(BONE_FRAGMENT);
    expect(r.state.inventory[BONE_FRAGMENT]).toBe(1);
    expect(drop(inA(), rules({ fragmentChance: 0 })).dropped).toBeNull();
    expect(drop(inA(), rules({ fragmentChance: 0.25 }), () => 0.3).dropped).toBeNull();
    expect(drop(inA(), rules({ fragmentChance: 0.25 }), () => 0.2).dropped).toBe(BONE_FRAGMENT);
  });

  it('nothing outside a crypt labyrinth, for arrivals, re-completions or bypassed rooms', () => {
    expect(drop(inA(), rules({ relics: [] })).dropped).toBeNull();
    const before = inA();
    expect(boneDropOn(board, initialState(board), before, rules(), always).dropped).toBeNull();
    expect(boneDropOn(board, { ...before, completed: ['a'] }, { ...before, completed: ['a'], currentRoomDone: true }, rules(), always).dropped).toBeNull();
    expect(boneDropOn(board, before, { ...before, currentRoomDone: true, bypassed: ['a'] }, rules(), always).dropped).toBeNull();
  });

  it('the third fragment forges the Bone Rune at once: one stack, then the key', () => {
    const r = drop(inA({ [BONE_FRAGMENT]: 2, shield: 1 }));
    expect(r.dropped).toBe(BONE_RUNE);
    expect(r.state.inventory).toEqual({ [BONE_RUNE]: 1, shield: 1 });
    expect(drop(inA({ [BONE_FRAGMENT]: 1 }), rules({ fragmentsPerKey: 2 })).dropped).toBe(BONE_RUNE);
  });

  it('cap: none once the team holds the key or opened that crypt', () => {
    expect(drop(inA({ [BONE_RUNE]: 1 })).dropped).toBeNull();
    expect(drop(inA({}, { crypts: ['L1'] })).dropped).toBeNull();
    expect(drop(inA({}, { crypts: ['L2'] })).dropped).toBe(BONE_FRAGMENT); // another labyrinth's crypt does not count
  });

  it('fragments and key vanish when the team enters the next labyrinth, by walking or by relocation', () => {
    const atBoss: TeamState = { ...initialState(board), currentRoom: 'boss1', currentRoomDone: true, inventory: { [BONE_FRAGMENT]: 2, shield: 1 }, completed: ['boss1'] };
    expect(ok(move(board, atBoss, 'entry2')).state.inventory).toEqual({ shield: 1 });
    expect(ok(move(board, { ...atBoss, currentRoom: 'a', inventory: { [BONE_RUNE]: 1 } }, 'boss1')).state.inventory).toEqual({ [BONE_RUNE]: 1 }); // same labyrinth: kept
    expect(ok(relocate(board, { ...atBoss, inventory: { [BONE_RUNE]: 1 } }, 'b')).state.inventory).toEqual({});
  });
});

describe('relics (crypt-02)', () => {
  it('a relic is granted once and kept; older saves get an empty list', () => {
    const s = grantRelic(grantRelic(initialState(board), 'tomb-seers-eye'), 'tomb-seers-eye');
    expect(s.relics).toEqual(['tomb-seers-eye']);
    const old = { ...initialState(board) } as Partial<TeamState> & Pick<TeamState, 'currentRoom'>;
    delete old.relics;
    expect(normalizeState(board, old).relics).toEqual([]);
  });
  it('shows each relic as a permanent chip with its name and passive', () => {
    const chips = activeEffects({ ...initialState(board), relics: ['tomb-seers-eye'] }, board, DEFAULT_RULES);
    expect(chips[0]).toEqual({ id: 'relic:tomb-seers-eye', type: 'relic', name: "Tomb-Seer's Eye", icon: 'tomb-seers-eye', description: RELIC_TEXT['tomb-seers-eye'].description, condition: 'Kept for the rest of the event.', expiresOn: 'permanent' });
  });
});

describe("Forager's Pouch payout (crypt-03)", () => {
  const now = new Date('2026-10-11T12:00:00Z');
  let n = 0;
  const ids = () => `p${++n}`;
  const team = (pouch: number, relics: TeamState['relics'] = ['foragers-pouch']): TeamState => ({ ...inA(), relics, pouch });
  it('a full pouch becomes one normal choose-pool offer in the current room and starts over', () => {
    expect(pouchRewardOn(team(9), DEFAULT_RULES, ids, now).pending).toEqual([]);
    const r = pouchRewardOn(team(11), DEFAULT_RULES, ids, now);
    expect(r.pending).toHaveLength(1);
    expect(r.pending[0]).toMatchObject({ source: 'pouch', stage: 'choose-pool', room: 'a', items: [], mode: 'all' });
    expect(r.state.pouch).toBe(1);
    expect(r.state.pendingRewards).toEqual(r.pending);
    expect(pouchRewardOn(team(20), rules({ pouchSize: 5 }), ids, now).pending).toHaveLength(4);
    expect(pouchRewardOn(team(30, []), DEFAULT_RULES, ids, now).pending).toEqual([]); // no relic, no payout
  });
  it('the offer rolls from the pool the team picks, like a Monster Room, without eating next-monster modifiers', () => {
    const base = pouchRewardOn(team(10), DEFAULT_RULES, ids, now).state;
    const withMod: TeamState = { ...base, rewardModifiers: [{ id: 'm', target: 'next-monster', extraRolls: 1, source: 'blood-altar' }] };
    const r = choosePool(withMod, withMod.pendingRewards[0]!.id, 'buff', DEFAULT_RULES, seededRng('pouch'));
    if (!r.ok) throw new Error(r.reason);
    expect(r.pending).toMatchObject({ source: 'pouch', stage: 'offer', pool: 'buff', modifiers: [] });
    expect(r.pending.items).toHaveLength(1);
    expect(r.state.rewardModifiers).toHaveLength(1);
  });
  it('the chip shows the pouch fill', () => {
    const chip = activeEffects(team(7), board, DEFAULT_RULES).find((e) => e.id === 'relic:foragers-pouch');
    expect(chip).toMatchObject({ name: "Forager's Pouch", progress: 7, target: 10, expiresOn: 'permanent', description: 'Drops worth 100k+ that count toward no task fill the pouch; 10 of them give a Monster Room reward.' });
    const cheap = activeEffects(team(1), board, rules({ pouchMinValue: 1_500_000, pouchSize: 5 })).find((e) => e.id === 'relic:foragers-pouch');
    expect(cheap?.description).toBe('Drops worth 1.5m+ that count toward no task fill the pouch; 5 of them give a Monster Room reward.');
  });
});

describe('the crypt room (crypt-04)', () => {
  // tinyBoard + a crypt off room 'a' behind its bone door
  const crypted: Board = (() => {
    const b = tinyBoard();
    b.rooms.crypt = { id: 'crypt', labyrinth: 'L1', kind: 'crypt', name: 'Crypt', x: 0, y: 1, crypt: { task: simpleTask('Crypt: 2 Big bones', 'Big bones', 2) } };
    b.edges.push({ from: 'a', to: 'crypt', door: { key: BONE_RUNE } });
    return b;
  })();
  const inCrypt = (extra: Partial<TeamState> = {}): TeamState => ({ ...ok(relocate(crypted, complete(inA()), 'crypt')).state, openedDoors: [edgeKey('a', 'crypt')], ...extra }); // came in through the bone door
  const started = (extra: Partial<TeamState> = {}) => ok(startCrypt(crypted, inCrypt(extra), DEFAULT_RULES)).state;

  it('Start commits the team: the room is no longer done, so no move leads out', () => {
    expect(inCrypt().currentRoomDone).toBe(true); // before Start the team may walk back out
    const s = started();
    expect(s.cryptRun).toEqual({ room: 'crypt', progress: {} });
    expect(s.currentRoomDone).toBe(false);
    expect(move(crypted, s, 'a')).toEqual({ ok: false, reason: 'task-incomplete' });
  });

  it('Start is refused outside a crypt, twice, once cleared, during a Blood Contract, and in a labyrinth without a relic', () => {
    expect(startCrypt(crypted, complete(inA()), DEFAULT_RULES)).toEqual({ ok: false, reason: 'there is no crypt here' });
    expect(startCrypt(crypted, started(), DEFAULT_RULES)).toEqual({ ok: false, reason: 'the crypt has started already' });
    expect(startCrypt(crypted, inCrypt({ relics: ['tomb-seers-eye'] }), DEFAULT_RULES)).toEqual({ ok: false, reason: 'you have cleared this crypt already' });
    expect(startCrypt(crypted, inCrypt({ contract: { task: simpleTask('x', 'Bones'), progress: {} } as never }), DEFAULT_RULES)).toEqual({ ok: false, reason: 'finish your Blood Contract first' });
    expect(startCrypt(crypted, inCrypt(), rules({ relics: [] }))).toEqual({ ok: false, reason: 'this crypt holds no relic' });
  });

  it('only the crypt task counts; the unit that completes it grants the relic and frees the team', () => {
    const one = routeProgress(crypted, started(), [{ item: 'Bones', quantity: 5 }, { item: 'Big bones', quantity: 1 }]);
    expect(one.units.map((u) => u.tracker)).toEqual([null, 'crypt']);
    expect(one.ignored[0]!.reason).toBe('Bones is not needed for the crypt');
    expect(one.state.cryptRun!.progress).toEqual({ 'big bones': 1 });
    expect(one.state.relics).toEqual([]);
    const done = routeProgress(crypted, one.state, [{ item: 'Big bones', quantity: 1 }]);
    expect(done.counted.map((u) => u.tracker)).toEqual(['crypt']);
    expect(trackerComplete(crypted, done.state, 'crypt')).toBe(true);
    expect(done.state).toMatchObject({ cryptRun: null, currentRoomDone: true, relics: ['tomb-seers-eye'] });
    expect(move(crypted, done.state, 'a')).toMatchObject({ ok: true });
    expect(startCrypt(crypted, done.state, DEFAULT_RULES)).toEqual({ ok: false, reason: 'you have cleared this crypt already' });
  });

  it('Smoke Bomb, Recall Stone, Random Teleport and Swap Stone (either side, or into a crypt) are refused', () => {
    const s = started();
    expect(escapeTo(crypted, s)).toEqual({ ok: false, reason: CRYPT_HOLDS });
    expect(recallTo(crypted, s)).toEqual({ ok: false, reason: CRYPT_HOLDS });
    expect(randomTeleport(crypted, s, DEFAULT_RULES, always)).toEqual({ ok: false, reason: CRYPT_HOLDS });
    const rival = complete(inA());
    expect(swapReason(crypted, s, rival)).toBe('a crypt holds your team here');
    expect(swapReason(crypted, rival, s)).toBe('a crypt holds that team where it is');
    expect(swapReason(crypted, rival, inCrypt())).toBe('nobody is swapped into a crypt'); // not started: still no swap in or out
  });

  it('an admin undo gives units back to an open run; a finished crypt keeps its relic', () => {
    const one = routeProgress(crypted, started(), [{ item: 'Big bones', quantity: 1 }]).state;
    expect(reverseUnit(one, 'crypt', 'Big bones', 1, 'crypt').cryptRun!.progress).toEqual({});
    const done = routeProgress(crypted, one, [{ item: 'Big bones', quantity: 1 }]).state;
    expect(reverseUnit(done, 'crypt', 'Big bones', 1, 'crypt').relics).toEqual(['tomb-seers-eye']);
  });
});
