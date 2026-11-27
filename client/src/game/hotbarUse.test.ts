import type { TeamView } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { directionChoices, pouchedCount, pouchedNote, resultLine, hotbarAction, hotbarItems, itemChoices, splitHotbar, NO_OWN_ITEM_NOTE, NO_RIVAL_HERE_NOTE, NO_RIVAL_NOTE, NO_TARGET_NOTE, parsePosKey, posKey, validTargets } from './hotbarUse';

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
  { from: 'N', to: 'C', door: { key: 'rune:vault', open: false } },
  { from: 'C', to: 'E', door: { key: 'rune:vault', open: true } },
  { from: 'C', to: 'W', door: { key: 'rune:other', open: false } }, // a barrier of another kind
  { from: 'C', to: 'S' },
];

describe('hotbarAction', () => {
  it('offers the barriers next to you that take the rune (either edge direction)', () => {
    expect(hotbarAction(view(doors), 'rune:vault')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'the north barrier' }] });
    const v = view([...doors.slice(0, 2), { from: 'C', to: 'S', door: { key: 'rune:vault', open: false } }]);
    expect(hotbarAction(v, 'rune:vault')).toEqual({ kind: 'doors', doors: [{ to: 'N', label: 'the north barrier' }, { to: 'S', label: 'the south barrier' }] });
  });

  it('explains why when an item cannot be used from here', () => {
    expect(hotbarAction(view(doors.filter((d) => d.door?.key !== 'rune:vault')), 'rune:vault')).toEqual({ kind: 'info', note: 'None of the barriers here take this rune.' });
    expect(hotbarAction(view(doors.slice(1)), 'rune:vault').kind).toBe('info'); // the only vault barrier left is already open
    expect(hotbarAction(view(doors), 'shield')).toEqual({ kind: 'info', note: 'It works on its own while I carry it.' });
    expect(hotbarAction(view(doors), 'footprints')).toEqual({ kind: 'select-target', item: 'footprints', targetKind: 'room', valid: ['C', 'E', 'N', 'S', 'W'] }); // the board picks the room (sys-12)
    expect(hotbarAction(view(doors), 'blood-contract')).toEqual({ kind: 'info', note: NO_RIVAL_NOTE }); // no rival to bind (contract-04)
    expect(hotbarAction(view(doors), 'thiefs-hand')).toEqual({ kind: 'info', note: NO_RIVAL_NOTE }); // alone in the event
    expect(hotbarAction(view(doors), 'sealed-pouch')).toEqual({ kind: 'info', note: NO_OWN_ITEM_NOTE });
    expect(hotbarAction(view(doors), 'mimic-detector')).toEqual({ kind: 'info', note: NO_TARGET_NOTE }); // no chest known
    expect(hotbarAction(view(doors), 'foo')).toEqual({ kind: 'info', note: "I don't know how to use this yet." });
    expect(hotbarAction(view(doors), 'smoke-bomb')).toEqual({ kind: 'use-item', item: 'smoke-bomb' });
  });
});

describe('splitHotbar (sys-14)', () => {
  const items = (n: number): [string, number][] => Array.from({ length: n }, (_, i) => [`item-${String(i).padStart(2, '0')}`, 1]);
  it('everything fits: all in the row, no bag', () => {
    expect(splitHotbar(items(10), 10)).toEqual({ bar: items(10), bag: [] });
    expect(splitHotbar(items(3), 10)).toEqual({ bar: items(3), bag: [] });
  });
  it('12 item types in 10 slots: 9 in the row, the last slot opens the bag with the other 3, order kept', () => {
    const { bar, bag } = splitHotbar(items(12), 10);
    expect(bar).toEqual(items(9));
    expect(bag).toEqual(items(12).slice(9));
    expect([...bar, ...bag]).toEqual(items(12)); // nothing lost, nothing reshuffled
  });
});

describe('hotbarItems', () => {
  it('orders slots by the registry (keys by metal, then rarity, then name; unknown last) and drops used-up items', () => {
    const inv = { zebra: 1, 'mirror-charm': 1, cloak: 1, shield: 1, 'rune:vault': 2, apple: 1, 'lucky-coin': 1, 'rune:bone': 1, footprints: 0 };
    expect(hotbarItems(inv)).toEqual([
      ['rune:vault', 2],
      ['rune:bone', 1],
      ['shield', 1], // common
      ['lucky-coin', 1], // uncommon
      ['cloak', 1], // rare
      ['mirror-charm', 1], // legendary
      ['apple', 1],
      ['zebra', 1],
    ]);
  });
});

describe('validTargets (sys-12)', () => {
  const v = view(doors);
  const withRooms = (patch: Record<string, Partial<TeamView['rooms'][number]>>): TeamView => ({ ...v, rooms: v.rooms.map((r) => ({ ...r, ...patch[r.id] })) });

  it('unrevealed rooms for Clairvoyance (content or exits still unknown) and Ink (no exits intel); visited rooms never', () => {
    const intel = withRooms({ N: { intel: { kind: true, content: true, exits: true } }, E: { intel: { exits: true } } });
    expect(validTargets(intel, 'clairvoyance')).toEqual({ targetKind: 'room', valid: ['E', 'S', 'W'] });
    expect(validTargets(intel, 'cartographers-ink')).toEqual({ targetKind: 'room', valid: ['S', 'W'] });
    expect(validTargets(withRooms({ N: { intel: { kind: true, content: true } } }), 'clairvoyance')!.valid).toContain('N'); // content known another way: its exits are still worth a Clairvoyance
    expect(validTargets(withRooms({ N: { visited: true }, E: { visited: true }, S: { visited: true }, W: { visited: true } }), 'clairvoyance')).toEqual({ targetKind: 'room', valid: [] }); // no grid in this fixture: no mist cells
  });

  it('Clairvoyance and Ink also aim at the cells still under the mist (grid positions without a known room), Footprints does not', () => {
    const grid = { ...v, board: { id: 'b', name: 'b', labyrinths: [{ id: 'l', name: 'l', grid: { cols: 3, rows: 3, mask: ['###', '###', '##.'] } }] } };
    const t = validTargets(grid, 'clairvoyance')!;
    expect(t.valid).toEqual(['E', 'N', 'S', 'W', posKey('l', 0, 0), posKey('l', 2, 0), posKey('l', 0, 2)]); // (2,2) is outside the mask; the five known rooms are not mist
    expect(validTargets(grid, 'cartographers-ink')!.valid).toContain(posKey('l', 2, 0));
    expect(validTargets(grid, 'footprints')!.valid.some((k) => k.startsWith('pos:'))).toBe(false);
    expect(parsePosKey(posKey('sewers', 4, 2))).toEqual({ labyrinth: 'sewers', x: 4, y: 2 });
    expect(parsePosKey('sewers-4-2')).toBeNull();
  });

  it('completed rooms for Bait Chest, rooms without an answer for Footprints', () => {
    const done = withRooms({ C: { completed: true }, E: { visited: true, completed: true }, N: { footprints: { passed: true, completed: false, at: 't' } } });
    expect(validTargets(done, 'bait-chest')).toEqual({ targetKind: 'room', valid: ['C', 'E'] });
    expect(validTargets(done, 'footprints')).toEqual({ targetKind: 'room', valid: ['C', 'E', 'S', 'W'] });
  });

  it('known, unopened chests for the Mimic Detector', () => {
    const chests = withRooms({ N: { chest: { emptied: false } }, S: { chest: { emptied: true } } });
    expect(validTargets(chests, 'mimic-detector')).toEqual({ targetKind: 'known-chest', valid: ['N'] });
  });

  it('the rooms behind the locked doors next to you for the Null Shard — vault barriers only, never an opened one', () => {
    expect(validTargets(v, 'null-shard')).toEqual({ targetKind: 'adjacent-gate', valid: ['N'] });
    expect(validTargets(view(doors.slice(1)), 'null-shard')).toEqual({ targetKind: 'adjacent-gate', valid: [] });
  });

  it('null for items without a board target', () => {
    for (const item of ['smoke-bomb', 'shield', 'oracle-eye', 'swap-stone', 'rune:vault', 'foo']) expect(validTargets(v, item)).toBeNull();
  });
});

describe('directionChoices (sys-13, Oracle Eye)', () => {
  it('enables a direction when a room position lies that way: by the grid shape, else by a known room', () => {
    const grid = { ...view(doors), board: { id: 'b', name: 'b', labyrinths: [{ id: 'l', name: 'l', grid: { cols: 3, rows: 3, mask: ['###', '##.', '.#.'] } }] } };
    expect(directionChoices(grid)).toEqual([{ dir: 'N', label: 'North', enabled: true }, { dir: 'E', label: 'East', enabled: false }, { dir: 'S', label: 'South', enabled: true }, { dir: 'W', label: 'West', enabled: true }]);
    expect(directionChoices(view(doors)).map((d) => d.enabled)).toEqual([true, true, true, true]); // N E S W are all known rooms
    expect(hotbarAction(grid, 'oracle-eye')).toMatchObject({ kind: 'pick-direction', item: 'oracle-eye' });
    const nowhere = { ...grid, board: { ...grid.board, labyrinths: [{ id: 'l', name: 'l', grid: { cols: 3, rows: 3, mask: ['...', '.#.', '...'] } }] } };
    expect(hotbarAction(nowhere, 'oracle-eye')).toEqual({ kind: 'info', note: NO_TARGET_NOTE });
  });
});

describe('team and own-item pickers (sys-13)', () => {
  const token = (teamId: string, name: string, labyrinth = 'l') => ({ teamId, name, color: '#abc', room: 'secret', labyrinth, finished: false, roomsVisited: 9 });
  it('team-targeted items offer every rival by name and colour (sorted), never a room', () => {
    const a = hotbarAction(view(doors), 'thiefs-hand', [token('t2', 'Zebras'), token('t1', 'Ants')]);
    expect(a).toEqual({ kind: 'pick-team', item: 'thiefs-hand', teams: [{ teamId: 't1', name: 'Ants', color: '#abc' }, { teamId: 't2', name: 'Zebras', color: '#abc' }] });
    expect(JSON.stringify(a)).not.toContain('secret');
    for (const item of ['curse-of-burden', 'swap-stone']) expect(hotbarAction(view(doors), item, [token('t1', 'Ants')]).kind).toBe('pick-team');
  });
  it('the Swap Stone lists rivals in the same labyrinth only; others give the "not here" reason (item-05)', () => {
    const rivals = [token('t1', 'Ants', 'elsewhere'), token('t2', 'Bees'), { ...token('t3', 'Cats'), labyrinth: undefined }]; // Cats: no labyrinth known
    expect(hotbarAction(view(doors), 'swap-stone', rivals)).toEqual({ kind: 'pick-team', item: 'swap-stone', teams: [{ teamId: 't2', name: 'Bees', color: '#abc' }] });
    expect(hotbarAction(view(doors), 'swap-stone', [rivals[0]!])).toEqual({ kind: 'info', note: NO_RIVAL_HERE_NOTE });
    expect(hotbarAction(view(doors), 'swap-stone', [])).toEqual({ kind: 'info', note: NO_RIVAL_NOTE });
    expect(hotbarAction(view(doors), 'thiefs-hand', rivals).kind).toBe('pick-team'); // other team items reach every labyrinth
    expect(resultLine('applied', { swapped: true, from: 'a', to: 'b' })).toBe('Swapped! We stand where they stood, and they where we did.');
  });

  it('the Sealed Pouch offers unpouched units of other items only', () => {
    const v = { ...view(doors), state: { ...view(doors).state, inventory: { 'sealed-pouch': 1, shield: 2, 'rune:vault': 1, cloak: 1 }, pouched: { shield: 1, cloak: 1 } } };
    expect(itemChoices(v, 'sealed-pouch')).toEqual([{ item: 'rune:vault', name: 'Vault Rune', count: 1 }, { item: 'shield', name: 'Shield', count: 1 }]);
    expect(hotbarAction(v, 'sealed-pouch')).toMatchObject({ kind: 'pick-item', item: 'sealed-pouch' });
    expect(itemChoices(v, 'shield')).toEqual([]);
  });
});

describe('resultLine (item-07)', () => {
  it('names the stolen item, the protection that stopped it, or the reflection; says nothing for effects the board shows', () => {
    expect(resultLine('applied', { stole: 'shield' })).toBe('Got it! Their Shield is ours now.');
    expect(resultLine('applied', { room: 'x' })).toBeNull();
    expect(resultLine('no-effect', { nothingToSteal: true })).toBe('They had nothing I could take.');
    expect(resultLine('no-effect', { picked: false, to: 'N' })).toBe('The shard shattered! The barrier holds.');
    expect(resultLine('applied', { picked: true, to: 'N' })).toBe('Crack! The barrier gave way.');
    expect(resultLine('applied', { opened: true, to: 'N' })).toBeNull(); // the door opening shows on the board
    expect(resultLine('blocked:shield', {})).toBe('Their Shield blocked it.');
    expect(resultLine('blocked:portal-anchor', {})).toBe('Their Portal Anchor held them in place.');
    expect(resultLine('reflected', { reflected: 'applied', effect: 'applied', stole: 'cloak' })).toBe('A Mirror Charm sent it back at us! They took our Cloak of Invisibility.');
    expect(resultLine('reflected', { reflected: 'applied', effect: 'no-effect' })).toBe('A Mirror Charm sent it back at us, but we had nothing they could take.');
    expect(resultLine('reflected', { reflected: 'blocked:shield' })).toBe('A Mirror Charm sent it back at us, but our Shield blocked it.');
    expect(resultLine('armed', {})).toBe('Armed and waiting.'); // reward-05/06: arming is invisible on the board, so the hero says it
    expect(resultLine('applied', { sealed: 'shield' })).toBe('Our Shield is sealed away. No thief can take it.');
    expect(resultLine('applied', { cursed: 'room', delta: 1 })).toBe('Cursed! Their task just got heavier.');
    expect(resultLine('applied', { cursed: 'next-monster', delta: 1 })).toBe('Cursed! Their next task will be heavier.');
    expect(resultLine('reflected', { reflected: 'applied', effect: 'applied', cursed: 'room' })).toBe('A Mirror Charm sent it back at us! Our own task just got heavier.');
    expect(resultLine('applied', { takeOut: 'shield' })).toBe('Our Shield is out of its pouch. A thief could take it again.');
  });
});

describe('pouched units (item-08)', () => {
  const v = { ...view(doors), state: { ...view(doors).state, inventory: { shield: 2, cloak: 1, 'smoke-bomb': 3, footprints: 1 }, pouched: { shield: 1, cloak: 1, 'smoke-bomb': 3, 'rune:vault': 2 } } };
  it('counts sealed units, never above the inventory, and words the note by how many are loose', () => {
    expect(pouchedCount(v, 'shield')).toBe(1);
    expect(pouchedCount(v, 'rune:vault')).toBe(0);
    expect(pouchedNote(v, 'shield')).toBe('1 of 2 sealed in a pouch: a thief can only take the loose ones.');
    expect(pouchedNote(v, 'cloak')).toBe('Sealed in a pouch: no thief can take it.');
    expect(pouchedNote(v, 'smoke-bomb')).toBe('All 3 sealed in pouches: no thief can take them.');
    expect(pouchedNote(v, 'footprints')).toBeNull();
  });
});

describe('resultLine: armed items (reward-05/06)', () => {
  it('names what the armed item waits for', () => {
    expect(resultLine('armed', { armed: 'scavenger-bag' })).toBe('Bag armed. The next Monster Room we clear gives an extra find.');
    expect(resultLine('armed', { armed: 'greedy-hands' })).toBe('Hands armed. Our next reward offers three, and we keep one.');
    expect(resultLine('armed', {})).toBe('Armed and waiting.');
  });
});

describe('resultLine for a Blood Contract (contract-04)', () => {
  it('names the task that binds, a contract that bound no one, and a reflected one', () => {
    expect(resultLine('applied', { task: 'zulrah', title: 'Kill Zulrah 250 times' })).toBe('Signed in blood. They are bound until they finish it: Kill Zulrah 250 times.');
    expect(resultLine('no-effect', { task: 'zulrah' })).toBe('The contract bound no one.');
    expect(resultLine('reflected', { task: 'zulrah', title: 'Kill Zulrah 250 times', effect: 'applied', reflected: 'applied' })).toBe('A Mirror Charm sent it back at us! We are bound until we finish it: Kill Zulrah 250 times.');
    expect(resultLine('reflected', { task: 'zulrah', effect: 'no-effect', reflected: 'applied' })).toBe('A Mirror Charm sent it back at us, but it bound no one.');
  });
});
