import { describe, expect, it } from 'vitest';
import { initialState, move, normalizeState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { portalDestinations, portalTravel } from './portals.js';
import type { Board, TeamState } from './types.js';
import { buildTeamView } from './view.js';

/** tinyBoard with 'chest' an Ancient Portal next to 'a', a second one 'p2' next to the start, and 'p3' in L2 next to 'b'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.chest = { ...b.rooms.chest!, kind: 'ancient-portal', chest: undefined };
  b.rooms.p2 = { id: 'p2', labyrinth: 'L1', kind: 'ancient-portal', name: 'Ancient Portal', x: 0, y: 1 };
  b.rooms.p3 = { id: 'p3', labyrinth: 'L2', kind: 'ancient-portal', name: 'Ancient Portal', x: 4, y: 1 };
  b.edges.push({ from: 'start', to: 'p2' }, { from: 'b', to: 'p3' });
  return b;
})();
const walk = (s: TeamState, to: string): TeamState => {
  const r = move(board, { ...s, currentRoomDone: true }, to);
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const fresh = initialState(board);
/** Woke p2 (from the start), then walked to the portal by 'a'. */
const both = walk(walk(walk(walk(fresh, 'p2'), 'start'), 'a'), 'chest');

describe('Ancient Portals (room-types-15)', () => {
  it('walking in wakes a portal for the team; one awake portal goes nowhere', () => {
    const one = walk(walk(fresh, 'a'), 'chest');
    expect(one.portals).toEqual(['chest']);
    expect(portalDestinations(board, one)).toEqual([]);
    expect(portalTravel(board, one, 'p2')).toEqual({ ok: false, reason: 'your team has not woken that portal yet' });
  });

  it('with two awake, the team travels between them and back, landing by the normal arrival rules', () => {
    expect(both.portals).toEqual(['p2', 'chest']);
    expect(portalDestinations(board, both)).toEqual(['p2']);
    const there = portalTravel(board, both, 'p2');
    if (!there.ok) throw new Error(there.reason);
    expect(there.state).toMatchObject({ currentRoom: 'p2', previousRoom: 'chest', currentRoomDone: true });
    const back = portalTravel(board, there.state, 'chest');
    expect(back.ok && back.state.currentRoom).toBe('chest');
  });

  it('refuses: not on a portal, the same portal, a sleeping one, another labyrinth, a room that is no portal, a finished team', () => {
    expect(portalTravel(board, { ...both, currentRoom: 'a' }, 'p2')).toEqual({ ok: false, reason: 'you are not at a portal' });
    expect(portalTravel(board, both, 'chest')).toEqual({ ok: false, reason: 'find another portal first' });
    expect(portalTravel(board, { ...both, portals: [...both.portals, 'p3'] }, 'p3')).toEqual({ ok: false, reason: 'the portals only reach within their labyrinth' });
    expect(portalTravel(board, both, 'boss1')).toEqual({ ok: false, reason: 'there is no portal there' });
    expect(portalTravel(board, { ...both, finished: true }, 'p2').ok).toBe(false);
    expect(portalDestinations(board, { ...both, portals: [...both.portals, 'p3'] })).toEqual(['p2']); // never across labyrinths
  });

  it('activation is per team and survives a reload; portals walked into before they woke count as awake', () => {
    expect(fresh.portals).toEqual([]);
    expect(normalizeState(board, JSON.parse(JSON.stringify(both))).portals).toEqual(['p2', 'chest']);
    const old = { ...both, portals: [] as string[] };
    expect(normalizeState(board, old).portals.sort()).toEqual(['chest', 'p2']);
  });

  it('the view marks each portal awake or asleep and lists where the team can travel from here', () => {
    const v = buildTeamView(board, both, []);
    expect(v.rooms.find((r) => r.id === 'chest')?.ancientPortal).toEqual({ awake: true });
    expect(v.state.portalTargets).toEqual(['p2']);
    const asleep = buildTeamView(board, walk(fresh, 'p2'), [], true);
    expect(asleep.rooms.find((r) => r.id === 'chest')?.ancientPortal).toEqual({ awake: false });
    expect(asleep.state.portalTargets).toEqual([]);
  });
});
