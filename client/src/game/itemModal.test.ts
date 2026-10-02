import { itemDef, type TeamView } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { itemWarning, modalState, rarityLabel, REASON } from './itemModal';

// C(1,1) current; N behind a bronze door, E behind an opened bronze door, W behind an iron door, S open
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

describe('modalState (item-modal-03: Use item enabled or disabled + reason)', () => {
  it('enables Use item for target-less and arm items', () => {
    expect(modalState(view(doors), 'smoke-bomb')).toEqual({ kind: 'use-item', item: 'smoke-bomb' });
    expect(modalState(view(doors), 'cloak')).toEqual({ kind: 'use-item', item: 'cloak' });
    expect(modalState(view(doors), 'greedy-hands')).toEqual({ kind: 'use-item', item: 'greedy-hands' });
  });

  it('disables held items with the carry reason, the Lucky Coin with the reroll reason', () => {
    for (const held of ['shield', 'mirror-charm', 'portal-anchor']) expect(modalState(view(doors), held)).toEqual({ kind: 'disabled', reason: REASON.held });
    expect(modalState(view(doors), 'lucky-coin')).toEqual({ kind: 'disabled', reason: REASON.reroll });
  });

  it('disables items whose pickers or effects are not built yet, and unknown ids', () => {
    expect(modalState(view(doors), 'footprints')).toEqual({ kind: 'disabled', reason: REASON.notYet });
    expect(modalState(view(doors), 'blood-contract')).toEqual({ kind: 'disabled', reason: REASON.notYet });
    expect(modalState(view(doors), 'foo')).toEqual({ kind: 'disabled', reason: REASON.notYet });
  });

  it('keys: the fitting locked doors next to you (capitalised for buttons), else the no-door reason', () => {
    expect(modalState(view(doors), 'key:bronze')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'The north door' }] });
    const two = view([...doors.slice(0, 2), { from: 'C', to: 'S', door: { key: 'key:bronze', open: false } }]);
    expect(modalState(two, 'key:bronze')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'The north door' }, { to: 'S', label: 'The south door' }] });
    expect(modalState(view(doors), 'key:steel')).toEqual({ kind: 'disabled', reason: REASON.noDoor });
    expect(modalState(view(doors.slice(1)), 'key:bronze')).toEqual({ kind: 'disabled', reason: REASON.noDoor }); // only an opened bronze door left
  });
});

describe('itemWarning + rarityLabel', () => {
  it('warns for hostile items and team movers only', () => {
    expect(itemWarning(itemDef('thiefs-hand'))).toMatch(/^Hostile: used on a rival team/);
    expect(itemWarning(itemDef('bait-chest'))).toBe('Hostile: leaves a trap for the next rival team.');
    expect(itemWarning(itemDef('swap-stone'))).toMatch(/^Hostile/); // hostile wins over relocates
    expect(itemWarning(itemDef('random-teleport'))).toBeNull(); // moves only your own team
    expect(itemWarning(itemDef('cloak'))).toBeNull();
    expect(itemWarning(undefined)).toBeNull();
  });

  it('capitalises the rarity', () => {
    expect(rarityLabel('legendary')).toBe('Legendary');
  });
});
