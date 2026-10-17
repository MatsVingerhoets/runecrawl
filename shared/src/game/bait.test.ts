import { describe, expect, it } from 'vitest';
import { baitDoneOn, baitPlaceReason, placeBait, springBait, type BaitTrap } from './bait.js';
import { escapeTo, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { routeProgress } from './progress.js';
import { DEFAULT_RULES } from './rules.js';
import type { TeamState } from './types.js';
import { buildTeamView } from './view.js';

const board = tinyBoard();
const fresh = initialState(board);
const red: TeamState = { ...fresh, completed: ['a'], visited: ['start', 'a'] }; // red cleared the Goblin den
const traps: BaitTrap[] = [{ room: 'a', team: 'red' }];
/** Blue walks from the start into 'a'. */
const walkIn = (s: TeamState = fresh) => {
  const r = move(board, { ...s, currentRoomDone: true }, 'a');
  if (!r.ok) throw new Error(r.reason);
  return { before: s, after: r.state };
};

describe('Bait Chest (room-types-07, owner: catches every rival team that walks in)', () => {
  it('goes only into a Monster Room the team completed, one per room', () => {
    expect(baitPlaceReason(board, red, 'a', new Set())).toBeNull();
    expect(baitPlaceReason(board, red, 'b', new Set())).toBe('pick a Monster Room your team completed');
    expect(baitPlaceReason(board, { ...red, completed: ['a', 'boss1'] }, 'boss1', new Set())).toBe('pick a Monster Room');
    expect(baitPlaceReason(board, red, 'chest', new Set())).toBe('pick a Monster Room');
    expect(baitPlaceReason(board, { ...red, bypassed: ['a'] }, 'a', new Set())).toBe('pick a Monster Room your team completed');
    expect(baitPlaceReason(board, red, 'a', new Set(['a']))).toBe('that room already holds a Bait Chest');
    expect(placeBait(red, 'a').traps).toEqual(['a']);
    expect(buildTeamView(board, placeBait(red, 'a'), []).rooms.find((r) => r.id === 'a')?.bait).toEqual({ mine: true });
  });

  it('catches a rival walking in: its drops go to the bait first, the room counts once it is beaten; it pays nothing', () => {
    const { before, after } = walkIn();
    const s = springBait(board, 'blue', before, after, traps, DEFAULT_RULES);
    expect(s?.outcome).toBe('applied');
    expect(s!.state.encounter).toMatchObject({ kind: 'bait', room: 'a', progress: {} });
    const task = s!.state.encounter!.task;
    expect(buildTeamView(board, s!.state, []).rooms.find((r) => r.id === 'a')?.bait).toEqual({ known: true, task, progress: {} }); // the mimic shows while it fights there too
    const room = routeProgress(board, s!.state, [{ item: 'Goblin mail', quantity: 1 }]);
    expect(room.state.currentRoomDone).toBe(false); // the room's own drop does not count yet
    const hit = routeProgress(board, s!.state, task.options[0]!.map((q) => ({ item: q.items[0]!, quantity: q.count }))).state;
    const done = baitDoneOn(s!.state, hit);
    expect(done.encounter).toBeNull();
    expect(done.baited).toEqual(['a']);
    expect(done.pendingRewards).toEqual([]);
    expect(Object.values(done.inventory).reduce((a, b) => a + b, 0)).toBe(0);
    expect(routeProgress(board, done, [{ item: 'Goblin mail', quantity: 1 }]).state.currentRoomDone).toBe(true);
  });

  it('every rival team is caught, each fights it once; never the placer or a team that did the room', () => {
    expect(springBait(board, 'green', walkIn().before, walkIn().after, traps, DEFAULT_RULES)?.outcome).toBe('applied'); // a second rival too
    expect(springBait(board, 'red', walkIn().before, walkIn().after, traps, DEFAULT_RULES)).toBeNull();
    const did = walkIn({ ...fresh, completed: ['a'] });
    expect(springBait(board, 'blue', did.before, did.after, traps, DEFAULT_RULES)).toBeNull();
    const beat = walkIn({ ...fresh, baited: ['a'] });
    expect(springBait(board, 'blue', beat.before, beat.after, traps, DEFAULT_RULES)).toBeNull();
  });

  it('a Smoke Bomb out drops the fight; coming back, it catches the team again until it is beaten', () => {
    const { before, after } = walkIn();
    const caught = springBait(board, 'blue', before, after, traps, DEFAULT_RULES)!.state;
    const out = escapeTo(board, caught);
    if (!out.ok) throw new Error(out.reason);
    expect(out.state.encounter).toBeNull();
    const back = walkIn(out.state);
    expect(springBait(board, 'blue', back.before, back.after, traps, DEFAULT_RULES)?.outcome).toBe('applied');
    // owner 2026-10-17: the team that got away sees the mimic in the room until it beats it
    expect(buildTeamView(board, out.state, []).rooms.find((r) => r.id === 'a')?.bait).toEqual({ known: true });
    expect(buildTeamView(board, { ...out.state, baited: ['a'] }, []).rooms.find((r) => r.id === 'a')?.bait).toBeUndefined();
  });

  it('a Shield blocks it (spent) and the bait is done for that team; a Mirror Charm does nothing', () => {
    const { before, after } = walkIn({ ...fresh, inventory: { shield: 1, 'mirror-charm': 1 } });
    const s = springBait(board, 'blue', before, after, traps, DEFAULT_RULES);
    expect(s?.outcome).toBe('blocked:shield');
    expect(s!.state.inventory).toEqual({ shield: 0, 'mirror-charm': 1 });
    expect(s!.state.encounter).toBeNull();
    expect(s!.state.baited).toEqual(['a']);
    const mirror = walkIn({ ...fresh, inventory: { 'mirror-charm': 1 } });
    expect(springBait(board, 'blue', mirror.before, mirror.after, traps, DEFAULT_RULES)?.outcome).toBe('applied');
  });
});
