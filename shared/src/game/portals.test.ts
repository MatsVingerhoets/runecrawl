import { describe, expect, it } from 'vitest';
import { initialState, move, normalizeState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { portalDestinations, portalTravel } from './portals.js';
import type { Board, TeamState } from './types.js';
import { buildTeamView } from './view.js';

/** tinyBoard with 'chest' an Ancient Portal next to 'a' linked to 'p4' out of sight, an unlinked 'p2' next to the start, and 'p3' in L2. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.chest = { ...b.rooms.chest!, kind: 'ancient-portal', chest: undefined, portalLink: 'p4', portalPair: 1 };
  b.rooms.p4 = { id: 'p4', labyrinth: 'L1', kind: 'ancient-portal', name: 'Ancient Portal', x: 6, y: 6, portalLink: 'chest', portalPair: 1 };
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
/** Walked to the portal by 'a' — its partner p4 never visited. */
const atChest = walk(walk(fresh, 'a'), 'chest');

describe('Ancient Portals (room-types-15, linked pairs: portal-links-01)', () => {
  it('walking in wakes a portal (its glow); it leads to its partner at once, visited or not', () => {
    expect(atChest.portals).toEqual(['chest']);
    expect(portalDestinations(board, atChest)).toEqual(['p4']);
    const there = portalTravel(board, atChest, 'p4');
    if (!there.ok) throw new Error(there.reason);
    expect(there.state).toMatchObject({ currentRoom: 'p4', previousRoom: 'chest', currentRoomDone: true });
    const back = portalTravel(board, there.state, 'chest');
    expect(back.ok && back.state.currentRoom).toBe('chest');
  });

  it('refuses: not on a portal, itself, a portal that is not its partner, a room that is no portal, a finished team; an unlinked portal goes nowhere', () => {
    expect(portalTravel(board, { ...atChest, currentRoom: 'a' }, 'p4')).toEqual({ ok: false, reason: 'you are not at a portal' });
    expect(portalTravel(board, atChest, 'p2')).toEqual({ ok: false, reason: 'this portal leads elsewhere' });
    expect(portalTravel(board, atChest, 'chest')).toEqual({ ok: false, reason: 'this portal leads elsewhere' });
    expect(portalTravel(board, atChest, 'p3')).toEqual({ ok: false, reason: 'this portal leads elsewhere' });
    expect(portalTravel(board, atChest, 'boss1')).toEqual({ ok: false, reason: 'there is no portal there' });
    expect(portalTravel(board, { ...atChest, finished: true }, 'p4').ok).toBe(false);
    expect(portalDestinations(board, { ...atChest, currentRoom: 'p3' })).toEqual([]);
  });

  it('activation is per team and survives a reload; portals walked into before they woke count as awake', () => {
    expect(fresh.portals).toEqual([]);
    expect(normalizeState(board, JSON.parse(JSON.stringify(atChest))).portals).toEqual(['chest']);
    const old = { ...atChest, portals: [] as string[] };
    expect(normalizeState(board, old).portals).toEqual(['chest']);
  });

  it('the view: on a portal its partner shows as a shadowy preview (kind only), gone once the team steps off', () => {
    const v = buildTeamView(board, atChest, []);
    expect(v.rooms.find((r) => r.id === 'chest')?.ancientPortal).toEqual({ awake: true });
    expect(v.state.portalTargets).toEqual(['p4']);
    expect(v.rooms.find((r) => r.id === 'p4')).toMatchObject({ portalGlimpse: true, kind: 'ancient-portal', portalPair: 1, intel: { kind: true }, name: '', visited: false }); // the shadow shows its pair's colour
    const off = buildTeamView(board, walk(atChest, 'a'), []);
    expect(off.state.portalTargets).toEqual([]);
    expect(off.rooms.find((r) => r.id === 'p4')).toBeUndefined();
    expect(buildTeamView(board, atChest, [], true).rooms.find((r) => r.id === 'p4')?.portalGlimpse).toBeUndefined(); // the admin reveal shows it plainly
  });
});
