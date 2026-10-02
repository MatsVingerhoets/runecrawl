import { describe, expect, it } from 'vitest';
import { applyDrop, availableMoves, cloakRoom, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import { buildTeamView } from './view.js';
import type { TeamState } from './types.js';

const board = tinyBoard();
const rules = DEFAULT_RULES;
const ok = (r: { ok: boolean; state?: TeamState; reason?: string }): TeamState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state!;
};
/** In the Goblin den (a task room), task not done. */
const inDen = () => ok(move(board, initialState(board), 'a'));

describe('Cloak of Invisibility (item-02)', () => {
  it('bypasses an incomplete Monster Room: moves unlock, progress is dropped, the room is NOT completed', () => {
    let s = inDen();
    s = ok(applyDrop(board, { ...s, currentRoom: 'entry2', progress: {} }, 'Big bones')); // 1/2 bones somewhere else, to show progress is dropped
    s = { ...s, currentRoom: 'a', currentRoomDone: false };
    const c = ok(cloakRoom(board, s, rules));
    expect(c.bypassed).toEqual(['a']);
    expect(c.currentRoomDone).toBe(true);
    expect(c.progress).toEqual({});
    expect(c.completed).toEqual([]);
    expect(availableMoves(board, c).every((o) => !o.blocked)).toBe(true);
    // a late drop for the sneaked room is ignored: the room no longer tracks
    expect(applyDrop(board, c, 'Goblin mail')).toEqual({ ok: false, reason: 'current room already complete' });
  });

  it('is refused, item kept, where there is nothing to sneak past', () => {
    expect(cloakRoom(board, initialState(board), rules)).toEqual({ ok: false, reason: 'nothing to sneak past here' }); // entrance
    const chest = { ...inDen(), currentRoom: 'chest', currentRoomDone: true };
    expect(cloakRoom(board, chest, rules)).toEqual({ ok: false, reason: 'nothing to sneak past here' });
    const done = ok(applyDrop(board, inDen(), 'Goblin mail'));
    expect(cloakRoom(board, done, rules)).toEqual({ ok: false, reason: 'this room is already done' });
  });

  it('never cloaks the boss unless the rules allow it, and then still grants nothing', () => {
    const boss = { ...inDen(), currentRoom: 'boss1', currentRoomDone: false };
    expect(cloakRoom(board, boss, rules)).toEqual({ ok: false, reason: 'the boss sees through it' });
    const c = ok(cloakRoom(board, boss, { cloak: { allowBoss: true, allowDuringContract: false } }));
    expect(c.bypassed).toEqual(['boss1']);
    expect(c.completed).toEqual([]);
    expect(c.finished).toBe(false);
  });

  it('is refused during a fight (Smoke Bomb instead) and under a Blood Contract (rule-gated)', () => {
    const s = inDen();
    const fight: TeamState = { ...s, encounter: { kind: 'mimic', room: 'a', task: board.rooms.a!.task!, progress: {} } };
    expect(cloakRoom(board, fight, rules)).toEqual({ ok: false, reason: 'you are in a fight: use a Smoke Bomb' });
    const bound: TeamState = { ...s, contract: { id: 'c', task: board.rooms.a!.task!, progress: {}, lockedRoom: 'a', by: 'x' } };
    expect(cloakRoom(board, bound, rules)).toEqual({ ok: false, reason: 'a Blood Contract binds you here' });
    expect(cloakRoom(board, bound, { cloak: { allowBoss: false, allowDuringContract: true } }).ok).toBe(true);
  });

  it('a bypassed room stays passable on re-entry, still without a task or completion', () => {
    const c = ok(cloakRoom(board, inDen(), rules));
    const away = ok(move(board, c, 'chest'));
    const back = ok(move(board, away, 'a'));
    expect(back.currentRoomDone).toBe(true);
    expect(availableMoves(board, back).every((o) => !o.blocked)).toBe(true);
    expect(back.completed).toEqual([]);
  });

  it('the view flags the room as bypassed and nothing else changes', () => {
    const c = ok(cloakRoom(board, inDen(), rules));
    const v = buildTeamView(board, c, []);
    expect(v.rooms.find((r) => r.id === 'a')).toMatchObject({ bypassed: true, visited: true, task: board.rooms.a!.task });
    expect(v.rooms.filter((r) => r.bypassed).map((r) => r.id)).toEqual(['a']);
    expect(buildTeamView(board, inDen(), []).rooms.some((r) => r.bypassed)).toBe(false);
  });
});
