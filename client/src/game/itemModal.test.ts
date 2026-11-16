import type { TeamView } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { NO_FREE_RIVAL_NOTE } from './hotbarUse';
import { contractTime } from './ItemModal';
import { modalState, rarityLabel, REASON } from './itemModal';

// C(1,1) current; N behind a bronze door, E behind an opened bronze door, W behind an iron door, S open
const room = (id: string, x: number, y: number) => ({ id, labyrinth: 'l', kind: 'task' as const, name: id, x, y, visited: id === 'C' });
const view = (edges: TeamView['edges']): TeamView => ({
  board: { id: 'b', name: 'b', labyrinths: [] },
  rooms: [room('C', 1, 1), room('N', 1, 0), room('E', 2, 1), room('W', 0, 1), room('S', 1, 2)],
  edges,
  state: { currentRoom: 'C', currentRoomDone: true, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
});
const doors: TeamView['edges'] = [
  { from: 'N', to: 'C', door: { key: 'rune:vault', open: false } },
  { from: 'C', to: 'E', door: { key: 'rune:vault', open: true } },
  { from: 'C', to: 'W', door: { key: 'rune:other', open: false } }, // a barrier of another kind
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

  it('crypt-01: progression items are never used from the hotbar; the modal says what they do instead', () => {
    expect(modalState(view(doors), 'bone-fragment')).toEqual({ kind: 'disabled', reason: 'Three Bone Rune Shards forge into the Bone Rune on their own.' });
    expect(modalState(view(doors), 'rune:bone')).toEqual({ kind: 'disabled', reason: 'It opens the crypt barrier when you get there.' });
  });

  it('items used on a place hand the board the rooms that qualify; none → the no-target reason (sys-12)', () => {
    expect(modalState(view(doors), 'footprints')).toEqual({ kind: 'select-target', item: 'footprints', targetKind: 'room', valid: ['C', 'E', 'N', 'S', 'W'] });
    expect(modalState(view(doors), 'null-shard')).toEqual({ kind: 'select-target', item: 'null-shard', targetKind: 'adjacent-gate', valid: ['N'] }); // vault barriers only
    expect(modalState(view(doors), 'mimic-detector')).toEqual({ kind: 'disabled', reason: REASON.noTarget });
    expect(modalState(view(doors), 'oracle-eye')).toMatchObject({ kind: 'pick-direction', item: 'oracle-eye' }); // the direction step (sys-13)
    expect(modalState(view(doors), 'thiefs-hand')).toEqual({ kind: 'disabled', reason: REASON.noRival });
    expect(modalState(view(doors), 'thiefs-hand', [{ teamId: 't', name: 'Green', color: '#0f0', room: '', finished: false, roomsVisited: 1 }])).toEqual({ kind: 'pick-team', item: 'thiefs-hand', teams: [{ teamId: 't', name: 'Green', color: '#0f0' }] });
    expect(modalState(view(doors), 'sealed-pouch')).toEqual({ kind: 'disabled', reason: REASON.noOwnItem });
  });

  it('Blood Contract (contract-04): the task step when a rival can be bound; bound and finished rivals are listed but blocked', () => {
    const t = (teamId: string, name: string, over: object = {}) => ({ teamId, name, color: '#0f0', room: '', finished: false, roomsVisited: 1, ...over });
    expect(modalState(view(doors), 'blood-contract')).toEqual({ kind: 'disabled', reason: REASON.noRival });
    expect(modalState(view(doors), 'blood-contract', [t('a', 'Green'), t('b', 'Blue', { contracted: true }), t('c', 'Red', { finished: true })])).toEqual({
      kind: 'pick-contract', item: 'blood-contract',
      teams: [{ teamId: 'b', name: 'Blue', color: '#0f0', blocked: 'already under a contract' }, { teamId: 'a', name: 'Green', color: '#0f0' }, { teamId: 'c', name: 'Red', color: '#0f0', blocked: 'finished the dungeon' }],
    });
    expect(modalState(view(doors), 'blood-contract', [t('b', 'Blue', { contracted: true })])).toEqual({ kind: 'disabled', reason: NO_FREE_RIVAL_NOTE });
  });

  it('disables unknown ids', () => {
    expect(modalState(view(doors), 'foo')).toEqual({ kind: 'disabled', reason: REASON.notYet });
  });

  it('runes: the fitting barriers next to you (capitalised for buttons), else the no-barrier reason', () => {
    expect(modalState(view(doors), 'rune:vault')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'The north barrier' }] });
    const two = view([...doors.slice(0, 2), { from: 'C', to: 'S', door: { key: 'rune:vault', open: false } }]);
    expect(modalState(two, 'rune:vault')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'The north barrier' }, { to: 'S', label: 'The south barrier' }] });
    expect(modalState(view(doors.filter((d) => d.door?.key !== 'rune:vault')), 'rune:vault')).toEqual({ kind: 'disabled', reason: REASON.noDoor });
    expect(modalState(view(doors.slice(1)), 'rune:vault')).toEqual({ kind: 'disabled', reason: REASON.noDoor }); // only an opened vault barrier and a crypt barrier left
  });
});

describe('rarityLabel', () => {
  it('capitalises the rarity', () => {
    expect(rarityLabel('legendary')).toBe('Legendary');
  });
});

describe('contractTime (contract-04)', () => {
  it('words a task size in hours and 5-minute steps', () => {
    expect(contractTime(120)).toBe('about 2 hours');
    expect(contractTime(122)).toBe('about 2 hours');
    expect(contractTime(119)).toBe('about 2 hours');
    expect(contractTime(60)).toBe('about 1 hour');
    expect(contractTime(104)).toBe('about 1 h 45 min');
    expect(contractTime(40)).toBe('about 40 min');
  });
});
