import { describe, expect, it } from 'vitest';
import { boneDropOn, cryptRelic, grantRelic, RELIC_TEXT } from './crypt.js';
import { activeEffects } from './effects.js';
import { applyDrop, initialState, move, normalizeState, relocate } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { BONE_FRAGMENT, BONE_KEY } from './items.js';
import { DEFAULT_RULES, validateRules, type EventRules } from './rules.js';
import type { TeamState } from './types.js';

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
    expect(DEFAULT_RULES.crypt).toEqual({ relics: ['tomb-seers-eye', 'foragers-pouch'], fragmentChance: 0.25, fragmentsPerKey: 3 });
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

  it('the third fragment forges the Bone Key at once: one stack, then the key', () => {
    const r = drop(inA({ [BONE_FRAGMENT]: 2, shield: 1 }));
    expect(r.dropped).toBe(BONE_KEY);
    expect(r.state.inventory).toEqual({ [BONE_KEY]: 1, shield: 1 });
    expect(drop(inA({ [BONE_FRAGMENT]: 1 }), rules({ fragmentsPerKey: 2 })).dropped).toBe(BONE_KEY);
  });

  it('cap: none once the team holds the key or opened that crypt', () => {
    expect(drop(inA({ [BONE_KEY]: 1 })).dropped).toBeNull();
    expect(drop(inA({}, { crypts: ['L1'] })).dropped).toBeNull();
    expect(drop(inA({}, { crypts: ['L2'] })).dropped).toBe(BONE_FRAGMENT); // another labyrinth's crypt does not count
  });

  it('fragments and key vanish when the team enters the next labyrinth, by walking or by relocation', () => {
    const atBoss: TeamState = { ...initialState(board), currentRoom: 'boss1', currentRoomDone: true, inventory: { [BONE_FRAGMENT]: 2, shield: 1 }, completed: ['boss1'] };
    expect(ok(move(board, atBoss, 'entry2')).state.inventory).toEqual({ shield: 1 });
    expect(ok(move(board, { ...atBoss, currentRoom: 'a', inventory: { [BONE_KEY]: 1 } }, 'boss1')).state.inventory).toEqual({ [BONE_KEY]: 1 }); // same labyrinth: kept
    expect(ok(relocate(board, { ...atBoss, inventory: { [BONE_KEY]: 1 } }, 'b')).state.inventory).toEqual({});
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
