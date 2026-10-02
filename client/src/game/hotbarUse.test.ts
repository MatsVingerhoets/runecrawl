import type { TeamView } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { hotbarAction, hotbarItems } from './hotbarUse';

// C(1,1) current; N(1,0) behind a bronze-key door, E(2,1) behind a bronze-key door already opened, W(0,1) behind an
// iron-key door, S(1,2) open passage
const room = (id: string, x: number, y: number) => ({ id, labyrinth: 'l', kind: 'task' as const, name: id, x, y, visited: id === 'C' });
const view = (edges: TeamView['edges']): TeamView => ({
  board: { id: 'b', name: 'b', labyrinths: [] },
  rooms: [room('C', 1, 1), room('N', 1, 0), room('E', 2, 1), room('W', 0, 1), room('S', 1, 2)],
  edges,
  state: { currentRoom: 'C', currentRoomDone: true, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
});
const doors: TeamView['edges'] = [
  { from: 'N', to: 'C', door: { key: 'key:bronze', open: false } },
  { from: 'C', to: 'E', door: { key: 'key:bronze', open: true } },
  { from: 'C', to: 'W', door: { key: 'key:iron', open: false } },
  { from: 'C', to: 'S' },
];

describe('hotbarAction', () => {
  it('offers the locked doors next to you that take the key (either edge direction)', () => {
    expect(hotbarAction(view(doors), 'key:bronze')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'the north door' }] });
    expect(hotbarAction(view(doors), 'key:iron')).toEqual({ kind: 'doors', doors: [{ to: 'W', label: 'the west door' }] });
    const v = view([...doors.slice(0, 2), { from: 'C', to: 'S', door: { key: 'key:bronze', open: false } }]);
    expect(hotbarAction(v, 'key:bronze')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'the north door' }, { to: 'S', label: 'the south door' }] });
  });

  it('explains why when an item cannot be used from here', () => {
    expect(hotbarAction(view(doors), 'key:steel')).toEqual({ kind: 'info', note: 'None of the doors here take this key.' });
    expect(hotbarAction(view(doors.slice(1)), 'key:bronze').kind).toBe('info'); // the only bronze door left is already open
    expect(hotbarAction(view(doors), 'shield')).toEqual({ kind: 'info', note: 'It works on its own while I carry it.' });
    expect(hotbarAction(view(doors), 'footprints')).toEqual({ kind: 'info', note: "I don't know how to use this yet." }); // needs a room picker
    expect(hotbarAction(view(doors), 'foo')).toEqual({ kind: 'info', note: "I don't know how to use this yet." });
    expect(hotbarAction(view(doors), 'smoke-bomb')).toEqual({ kind: 'use-item', item: 'smoke-bomb' });
  });
});

describe('hotbarItems', () => {
  it('orders slots by the registry (keys by metal, then rarity, then name; unknown last) and drops used-up items', () => {
    const inv = { zebra: 1, 'mirror-charm': 1, cloak: 1, shield: 1, 'key:steel': 2, apple: 1, 'lucky-coin': 1, 'key:bronze': 1, footprints: 0 };
    expect(hotbarItems(inv)).toEqual([
      ['key:bronze', 1],
      ['key:steel', 2],
      ['shield', 1], // common
      ['lucky-coin', 1], // uncommon
      ['cloak', 1], // rare
      ['mirror-charm', 1], // legendary
      ['apple', 1],
      ['zebra', 1],
    ]);
  });
});
