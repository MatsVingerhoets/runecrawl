import { describe, expect, it } from 'vitest';
import { caBonusOn, caBonusState } from './caBonus.js';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import { seededRng } from './rng.js';
import type { Board, TeamState } from './types.js';
import { buildTeamView } from './view.js';

const CA = 'corrupted-gauntlet-speed-runner';
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.a = { ...b.rooms.a!, task: { ...b.rooms.a!.task!, activity: 'corrupted-gauntlet' }, caBonus: { caId: CA } };
  return b;
})();
const now = new Date('2026-10-15T12:00:00Z');
const inA = (over: Partial<TeamState> = {}): TeamState => ({ ...initialState(board), currentRoom: 'a', visited: ['start', 'a'], ...over });
const earn = (s: TeamState, caId = CA, seed = 'x') => caBonusOn(board, s, caId, DEFAULT_RULES, seededRng(seed), { id: 'p1', now });

describe('Monster-room CA bonus (ca-04)', () => {
  it('the CA completed in the room offers its tier reward once and marks the room done; the task is untouched', () => {
    const before = inA({ progress: { 'goblin mail': 0 } });
    const r = earn(before);
    expect(r.pending).toMatchObject({ source: 'ca-bonus', ca: CA, room: 'a', stage: 'offer' });
    expect(r.pending!.items).toHaveLength(1);
    expect(r.pending!.items[0]!.rarity).toBe(DEFAULT_RULES.ca.tierRewards.extreme.rarity);
    expect(r.state.ca.roomBonus).toEqual(['a']);
    expect(caBonusState(r.state, 'a')).toBe('done');
    for (const k of ['currentRoomDone', 'progress', 'completed', 'currentRoom'] as const) expect(r.state[k]).toEqual(before[k]);
    expect(earn(r.state).pending).toBeNull(); // once per team
  });

  it('nothing for another CA or in another room (in-room scope); a skipped room (Cloak) keeps it open (owner 2026-10-16)', () => {
    expect(earn(inA(), 'egniol-diet-ii').pending).toBeNull();
    expect(earn(inA({ currentRoom: 'start' })).pending).toBeNull();
    const cloaked = inA({ bypassed: ['a'] });
    expect(caBonusState(cloaked, 'a')).toBe('open');
    expect(earn(cloaked).pending).not.toBeNull();
  });

  it('closes once the room is cleared: a CA after the task pays nothing (owner 2026-10-15)', () => {
    const cleared = inA({ completed: ['a'], currentRoomDone: true });
    expect(caBonusState(cleared, 'a')).toBe('missed');
    expect(earn(cleared).pending).toBeNull();
    expect(buildTeamView(board, cleared, []).rooms.find((r) => r.id === 'a')!.caBonus?.state).toBe('missed');
    // option B: the same kill's CA arriving just after the clearing drop (the caller saw the drop inside the grace)
    expect(caBonusOn(board, cleared, CA, DEFAULT_RULES, seededRng('x'), { id: 'p1', now, justCleared: true }).pending).not.toBeNull();
  });

  it('a later return still earns it while the task is not done (leaving forfeits nothing); each team earns its own', () => {
    const back = inA({ visited: ['start', 'a', 'b'], previousRoom: 'start' });
    expect(earn(back).pending).not.toBeNull();
    const other = inA();
    expect(earn(other).state.ca.roomBonus).toEqual(['a']); // state is per team: one team's bonus is not another's
  });

  it('the team view shows the bonus where the task is visible, with its state', () => {
    const v = buildTeamView(board, inA(), []);
    expect(v.rooms.find((r) => r.id === 'a')!.caBonus).toEqual({ caId: CA, state: 'open', reward: DEFAULT_RULES.ca.tierRewards.extreme });
    const done = buildTeamView(board, earn(inA()).state, []);
    expect(done.rooms.find((r) => r.id === 'a')!.caBonus).toEqual({ caId: CA, state: 'done', reward: DEFAULT_RULES.ca.tierRewards.extreme });
    const hidden: Board = { ...board, rooms: { ...board.rooms, b: { ...board.rooms.b!, task: { ...board.rooms.b!.task!, activity: 'corrupted-gauntlet' }, caBonus: { caId: CA } } } };
    const far = buildTeamView(hidden, initialState(hidden), []); // 'b' is in the next labyrinth: its task, and so its bonus, stay hidden
    expect(far.rooms.find((r) => r.id === 'b')?.caBonus).toBeUndefined();
  });

  it('an accepted screenshot claim pays the room it was sent from, after the team cleared it and walked on; never twice (owner 2026-11-30)', () => {
    const claim = (st: TeamState) => caBonusOn(board, st, CA, DEFAULT_RULES, seededRng('x'), { id: 'p1', now, claim: { room: 'a' } });
    const moved = inA({ currentRoom: 'start', completed: ['a'] });
    expect(earn(moved).pending).toBeNull(); // a Dink after the fact: nothing
    const r = claim(moved);
    expect(r.pending).toMatchObject({ source: 'ca-bonus', ca: CA });
    expect(r.state.ca.roomBonus).toEqual(['a']);
    expect(claim(r.state).pending).toBeNull();
  });
});
