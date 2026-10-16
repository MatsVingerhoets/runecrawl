import { describe, expect, it } from 'vitest';
import { caById } from './ca.js';
import { initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { chooseHallTrial, expireHall, hallLeft, hallOn, hallTrials } from './hall.js';
import { DEFAULT_RULES } from './rules.js';
import { seededRng } from './rng.js';
import type { Board, TeamState } from './types.js';
import { validateBoard } from './validate.js';

const TRIALS = ['fight-caves-speed-chaser', 'doom-racer', 'showboating'];
/** tinyBoard plus a Hall of Champions `h`, a dead end off room 'a'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.h = { id: 'h', labyrinth: 'L1', kind: 'hall', name: 'Hall of Champions', x: 1, y: 2, hall: { challenges: TRIALS } };
  b.edges.push({ from: 'a', to: 'h' });
  return b;
})();
const t0 = new Date('2026-10-16T12:00:00Z');
const later = (min: number) => new Date(t0.getTime() + min * 60_000);
/** The team walked start → a (task done) → h. */
const inHall = (): TeamState => {
  let s: TeamState = { ...initialState(board), currentRoom: 'a', visited: ['start', 'a'], currentRoomDone: true, completed: ['a'], previousRoom: 'start' };
  const r = move(board, s, 'h');
  if (!r.ok) throw new Error(r.reason);
  s = r.state;
  return s;
};
const choose = (s: TeamState, slot: unknown, now = t0) => chooseHallTrial(board, s, slot, DEFAULT_RULES, now);
const chosen = (slot = 1): TeamState => {
  const r = choose(inHall(), slot);
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const pay = (s: TeamState, caId: string, now: Date) => hallOn(board, s, caId, DEFAULT_RULES, seededRng('hall'), { id: 'p1', now });

describe('Hall of Champions (ca-06)', () => {
  it('the fixture is a valid board', () => expect(validateBoard(board)).toEqual({ ok: true, problems: [] }));

  it('trials: one per slot tier, three activities; none when a slot has no candidate', () => {
    for (let i = 0; i < 50; i++) {
      const t = hallTrials(DEFAULT_RULES, seededRng(`t${i}`))!;
      expect(t.map((id) => caById(id)!.dungeonTier)).toEqual(['hard', 'extreme', 'prestige']);
      expect(new Set(t.map((id) => caById(id)!.activity)).size).toBe(3);
    }
    expect(hallTrials({ ca: { ...DEFAULT_RULES.ca, disabled: ['showboating'] } }, seededRng('x'))).toBeNull();
  });

  it('choosing: only in the Hall, once, a slot 0–2; the time limit starts at the choice', () => {
    expect(chooseHallTrial(board, { ...inHall(), currentRoom: 'a' }, 0, DEFAULT_RULES, t0)).toEqual({ ok: false, reason: 'there is no Hall here' });
    expect(choose(inHall(), 3)).toMatchObject({ ok: false, reason: 'pick trial 1, 2 or 3' });
    expect(choose(inHall(), '1')).toMatchObject({ ok: false });
    const s = chosen(2);
    expect(s.ca.halls.h).toEqual({ choice: 2, state: 'active', at: t0.toISOString(), until: later(60).toISOString(), from: 'a' });
    expect(choose(s, 0)).toEqual({ ok: false, reason: 'your team has chosen its trial here already' });
  });

  it('the chosen CA inside the hour pays its tier item once; an unchosen trial or a late one pays nothing', () => {
    const s = chosen(1); // doom-racer, extreme
    expect(pay(s, 'fight-caves-speed-chaser', later(5)).pending).toBeNull(); // another trial of this Hall
    expect(pay(s, 'doom-racer', later(61)).pending).toBeNull(); // after the hour
    const r = pay(s, 'doom-racer', later(59));
    expect(r.pending).toMatchObject({ source: 'ca-hall', ca: 'doom-racer', room: 'h' });
    expect(r.pending!.items[0]!.rarity).toBe(DEFAULT_RULES.ca.tierRewards.extreme.rarity);
    expect(r.state.ca.halls.h!.state).toBe('done');
    expect(pay(r.state, 'doom-racer', later(60)).pending).toBeNull(); // once
    expect(pay(inHall(), 'doom-racer', later(1)).pending).toBeNull(); // nothing before a choice
  });

  it('the hour runs out: the team is put back where it came from and the Hall is spent', () => {
    const s = chosen(0);
    expect(expireHall(board, s, later(60))).toBe(s); // not yet
    const out = expireHall(board, s, later(61));
    expect(out.currentRoom).toBe('a');
    expect(out.ca.halls.h!.state).toBe('expired');
    expect(choose({ ...out, currentRoom: 'h' }, 1).ok).toBe(false); // no second try
  });

  it('leaving the Hall during the trial gives it up; leaving after it is done changes nothing', () => {
    const s = chosen(0);
    const left = move(board, s, 'a');
    if (!left.ok) throw new Error(left.reason);
    expect(hallLeft(s, left.state).ca.halls.h!.state).toBe('abandoned');
    const done = pay(s, 'fight-caves-speed-chaser', later(10)).state;
    const away = move(board, done, 'a');
    if (!away.ok) throw new Error(away.reason);
    expect(hallLeft(done, away.state).ca.halls.h!.state).toBe('done');
  });

  it('each team has its own trial', () => {
    const a = chosen(2), b = inHall();
    expect(choose(b, 0).ok).toBe(true);
    expect(a.ca.halls.h!.choice).toBe(2);
  });
});
