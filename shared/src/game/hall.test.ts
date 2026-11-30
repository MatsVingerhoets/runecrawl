import { describe, expect, it } from 'vitest';
import { caById } from './ca.js';
import { initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { chooseHallTrial, expireHall, hallCanOffer, hallLeft, hallOn, hallRun, holdHall, releaseHall } from './hall.js';
import { DEFAULT_RULES } from './rules.js';
import { seededRng } from './rng.js';
import type { Board, TeamState } from './types.js';
import { validateBoard } from './validate.js';

/** tinyBoard plus a Hall of Champions `h`, a dead end off room 'a'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.h = { id: 'h', labyrinth: 'L1', kind: 'hall', name: 'Hall of Champions', x: 1, y: 2, hall: { slots: ['hard', 'extreme', 'prestige'] } };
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
const choose = (s: TeamState, slot: unknown, now = t0, seed = 'draw') => chooseHallTrial(board, s, slot, DEFAULT_RULES, now, seededRng(seed));
const chosen = (slot = 1, seed = 'draw'): TeamState => {
  const r = choose(inHall(), slot, t0, seed);
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const pay = (s: TeamState, caId: string, now: Date) => hallOn(board, s, caId, DEFAULT_RULES, seededRng('hall'), { id: 'p1', now });

describe('Hall of Champions (ca-06)', () => {
  it('the fixture is a valid board', () => expect(validateBoard(board)).toEqual({ ok: true, problems: [] }));

  it('a Hall is offered only when every difficulty has a CA to draw', () => {
    expect(hallCanOffer(DEFAULT_RULES)).toBe(true);
    expect(hallCanOffer({ ca: { ...DEFAULT_RULES.ca, disabled: ['showboating', 'its-dark-down-here'] } })).toBe(false); // every prestige Hall CA off
  });

  it('the CA is drawn at the choice, from the picked difficulty only (owner: pick the difficulty, not the task)', () => {
    const drawn = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const s = chosen(1, `d${i}`), id = s.ca.halls.h!.caId;
      expect(caById(id)!.dungeonTier).toBe('extreme');
      drawn.add(id);
    }
    expect(drawn.size).toBeGreaterThan(1); // more than one extreme Hall CA comes up
    expect(caById(chosen(0).ca.halls.h!.caId)!.dungeonTier).toBe('hard');
    const prestige = new Set(Array.from({ length: 30 }, (_, i) => chosen(2, `p${i}`).ca.halls.h!.caId));
    expect([...prestige].sort()).toEqual(['its-dark-down-here', 'showboating']); // owner 2026-10-16: Doom delve 16 joins Showboating
  });

  it('choosing: only in the Hall, once, a slot 0–2; the time limit starts at the choice', () => {
    expect(chooseHallTrial(board, { ...inHall(), currentRoom: 'a' }, 0, DEFAULT_RULES, t0, seededRng('x'))).toEqual({ ok: false, reason: 'there is no Hall here' });
    expect(choose(inHall(), 3)).toMatchObject({ ok: false, reason: 'pick trial 1, 2 or 3' });
    expect(choose(inHall(), '1')).toMatchObject({ ok: false });
    const s = chosen(2);
    expect(s.ca.halls.h).toEqual({ choice: 2, caId: s.ca.halls.h!.caId, state: 'active', at: t0.toISOString(), until: later(60).toISOString(), from: 'a' });
    expect(caById(s.ca.halls.h!.caId)!.dungeonTier).toBe('prestige');
    expect(choose(s, 0)).toEqual({ ok: false, reason: 'your team has chosen its trial here already' });
  });

  it('the drawn CA inside the hour pays its tier item once; another CA or a late one pays nothing', () => {
    const s = chosen(1), ca = s.ca.halls.h!.caId; // an extreme CA
    const other = ca === 'doom-racer' ? 'perfect-doom' : 'doom-racer';
    expect(pay(s, other, later(5)).pending).toBeNull();
    expect(pay(s, ca, later(61)).pending).toBeNull(); // after the hour
    const r = pay(s, ca, later(59));
    expect(r.pending).toMatchObject({ source: 'ca-hall', ca, room: 'h' });
    expect(r.pending!.items[0]!.rarity).toBe(DEFAULT_RULES.ca.tierRewards.extreme.rarity);
    expect(r.state.ca.halls.h!.state).toBe('done');
    expect(pay(r.state, ca, later(60)).pending).toBeNull(); // once
    expect(pay(inHall(), ca, later(1)).pending).toBeNull(); // nothing before a choice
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
    const done = pay(s, s.ca.halls.h!.caId, later(10)).state;
    const away = move(board, done, 'a');
    if (!away.ok) throw new Error(away.reason);
    expect(hallLeft(done, away.state).ca.halls.h!.state).toBe('done');
  });

  it('each team has its own trial', () => {
    const a = chosen(2), b = inHall();
    expect(choose(b, 0).ok).toBe(true);
    expect(a.ca.halls.h!.choice).toBe(2);
  });

  it('a screenshot claim of the trial holds it open past its time; accepted it pays at the claim\'s time, rejected the trial ends (owner 2026-11-30)', () => {
    const s = chosen();
    const caId = hallRun(s, 'h')!.caId;
    const held = holdHall(s, 'h', 'c1');
    expect(hallRun(held, 'h')!.held).toEqual(['c1']);
    expect(expireHall(board, held, later(500))).toBe(held); // still in the Hall, still active
    // accepted: judged at the claim's time (inside the time)
    const paid = hallOn(board, held, caId, DEFAULT_RULES, seededRng('hall'), { id: 'p1', now: later(5), claim: { room: 'h' } });
    expect(paid.pending).toMatchObject({ source: 'ca-hall', ca: caId });
    expect(hallRun(releaseHall(board, paid.state, 'h', 'c1', later(500)), 'h')).toMatchObject({ state: 'done' });
    // rejected after the time: let go, it ends and the team goes back
    const gone = releaseHall(board, held, 'h', 'c1', later(500));
    expect(hallRun(gone, 'h')).toMatchObject({ state: 'expired' });
    expect(hallRun(gone, 'h')!.held).toBeUndefined();
    expect(gone.currentRoom).toBe('a');
    // a claim sent inside the time still pays after the team walked out; a Dink then does not
    const left = hallLeft(held, { ...held, currentRoom: 'a' });
    expect(pay(left, caId, later(5)).pending).toBeNull();
    expect(hallOn(board, left, caId, DEFAULT_RULES, seededRng('hall'), { id: 'p1', now: later(5), claim: { room: 'h' } }).pending).not.toBeNull();
  });
});
