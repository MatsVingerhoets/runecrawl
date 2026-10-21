import { describe, expect, it } from 'vitest';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { setSightings } from './intel.js';
import { visibleTokens } from './tokens.js';
import type { TeamToken } from './view.js';

const board = tinyBoard();
const token = (teamId: string, room: string): TeamToken => ({ teamId, name: teamId, color: '#fff', room, finished: false, roomsVisited: 3 });
const me = initialState(board); // at 'start', sees 'a'
const inSight = { visibility: { rivals: 'in-sight' as const } };
const always = { visibility: { rivals: 'always' as const } };

describe('visibleTokens (sys-07)', () => {
  const tokens = [token('me', 'start'), token('near', 'a'), token('far', 'chest'), token('boss', 'boss1')];

  it("'always' hands every token through as today", () => {
    expect(visibleTokens(board, me, 'me', tokens, always).map((t) => t.room)).toEqual(['start', 'a', 'chest', 'boss1']);
  });

  it("'in-sight' keeps own + fog-adjacent rivals, blanks the rest but keeps their public stats", () => {
    const out = visibleTokens(board, me, 'me', tokens, inSight);
    expect(out.map((t) => [t.teamId, t.room])).toEqual([['me', 'start'], ['near', 'a'], ['far', ''], ['boss', '']]);
    expect(out[2]).toMatchObject({ name: 'far', roomsVisited: 3, finished: false });
    expect(JSON.stringify(out)).not.toContain('chest');
    // admin reveal shows all in both modes
    expect(visibleTokens(board, me, 'me', tokens, inSight, true).map((t) => t.room)).toEqual(['start', 'a', 'chest', 'boss1']);
  });

  it('layout-03: a hidden rival keeps its legend facts (rooms completed, members, finish place) and nothing positional', () => {
    const facts = { roomsCompleted: 7, members: ['Zezima', 'Woox'], finishPlace: 2 };
    const out = visibleTokens(board, me, 'me', [token('me', 'start'), { ...token('far', 'chest'), labyrinth: undefined, ...facts }], inSight);
    expect(out[1]).toMatchObject({ teamId: 'far', room: '', ...facts });
    expect(Object.keys(out[1]!).sort()).toEqual(['color', 'finishPlace', 'finished', 'ghost', 'labyrinth', 'members', 'name', 'room', 'roomsCompleted', 'roomsVisited', 'teamId']);
    expect(JSON.stringify(out[1])).not.toContain('chest');
  });

  it('a sighting stands in as a ghost for a hidden rival, and goes away when the rival is in sight again', () => {
    const seen = setSightings(me, [{ teamId: 'far', room: 'a', at: 't1' }, { teamId: 'boss', room: 'boss1', at: 't1' }]);
    const out = visibleTokens(board, seen, 'me', tokens, inSight);
    expect(out.find((t) => t.teamId === 'far')).toMatchObject({ room: 'a', ghost: { at: 't1' } });
    expect(out.find((t) => t.teamId === 'boss')).toMatchObject({ room: 'boss1', ghost: { at: 't1' } }); // a sighting makes its room known (bare position)
    // 'far' walks into sight: the live token wins, no ghost
    const live = visibleTokens(board, seen, 'me', [token('far', 'a')], inSight);
    expect(live[0]).toMatchObject({ room: 'a' });
    expect(live[0]!.ghost).toBeUndefined();
    // a sighting of a room that is not on the board is ignored
    const bogus = visibleTokens(board, setSightings(me, [{ teamId: 'far', room: 'nowhere', at: 't' }]), 'me', [token('far', 'chest')], inSight);
    expect(bogus[0]).toMatchObject({ room: '' });
  });
});
