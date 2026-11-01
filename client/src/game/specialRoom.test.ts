import { describe, expect, it } from 'vitest';
import { SPECIAL_KINDS, type RoomView, type TeamView } from '@runecrawl/shared';
import { hotbarAction } from './hotbarUse';
import { plaqueFor } from './hud';
import { modalState } from './itemModal';
import { compassWord, cryptStage, hallMinutesLeft, hallStage, portalTravelAction, ROOM_CONTENT, ROOM_MODAL_START, roomModalStep, specialRoomHere, type RoomActionDef } from './specialRoom';

const view = (kind: string | undefined, current = 'r1'): TeamView =>
  ({ state: { currentRoom: current }, rooms: [{ id: 'r1', labyrinth: 'l', name: 'x', kind }, { id: 'r2', labyrinth: 'l', name: 'y', kind: 'task' }] }) as unknown as TeamView;
const forge: RoomActionDef = { id: 'forge', label: 'Forge', spend: ['Shield', 'Smoke Bomb'], gain: ['a random uncommon item'] };

describe('special room modal (room-types-03)', () => {
  it('opens in every special room and in no other; leaving the room closes it', () => {
    for (const kind of SPECIAL_KINDS.filter((k) => k !== 'vault')) expect(specialRoomHere(view(kind))?.kind).toBe(kind);
    for (const kind of ['vault', 'start', 'task', 'chest', 'teleport', 'boss', undefined]) expect(specialRoomHere(view(kind))).toBeNull();
    expect(specialRoomHere(view('anvil', 'r2'))).toBeNull(); // walked on: the open condition is gone
  });

  it("a rival's Bait Chest that caught the team opens its own modal; it cannot be left (room-types-07)", () => {
    const task = { title: 'Mimic: 2 Bones', options: [[{ items: ['Bones'], count: 2 }]] };
    const caught = { state: { currentRoom: 'r1' }, rooms: [{ id: 'r1', labyrinth: 'l', name: 'x', kind: 'task', bait: { task, progress: {} } }] } as unknown as TeamView;
    const here = specialRoomHere(caught)!;
    expect(here.kind).toBe('bait');
    expect(ROOM_CONTENT.bait.text(here, caught)).toMatch(/Get 2 Bones here to beat it/);
    expect(ROOM_CONTENT.bait.actions(caught, here)).toEqual([]);
    expect(ROOM_CONTENT.bait.close).toBe('Fight it');
    const placed = { state: { currentRoom: 'r1' }, rooms: [{ id: 'r1', labyrinth: 'l', name: 'x', kind: 'task', bait: { mine: true } }] } as unknown as TeamView;
    expect(specialRoomHere(placed)).toBeNull(); // the placer's own trap: nothing to fight
  });

  it('every kind has a title', () => {
    for (const kind of SPECIAL_KINDS) expect(ROOM_CONTENT[kind].title).toBeTruthy();
  });

  it('picking opens the confirm step with what is spent and gained; Back sends nothing', () => {
    const picked = roomModalStep(ROOM_MODAL_START, { type: 'pick', action: forge });
    expect(picked).toEqual({ state: { stage: 'confirm', action: forge, busy: false, reason: null } });
    const back = roomModalStep(picked.state, { type: 'back' });
    expect(back.send).toBeUndefined();
    expect(back.state.stage).toBe('main');
    expect(roomModalStep(ROOM_MODAL_START, { type: 'pick', action: { ...forge, disabled: 'already used' } }).state).toBe(ROOM_MODAL_START);
  });

  it('a double confirm sends once and locks until the answer; a refusal comes back with the reason', () => {
    const picked = roomModalStep(ROOM_MODAL_START, { type: 'pick', action: forge }).state;
    const first = roomModalStep(picked, { type: 'confirm' });
    expect(first.send).toBe(forge);
    expect(first.state.busy).toBe(true);
    const second = roomModalStep(first.state, { type: 'confirm' });
    expect(second.send).toBeUndefined();
    expect(roomModalStep(first.state, { type: 'back' }).state).toBe(first.state); // locked while in flight
    expect(roomModalStep(first.state, { type: 'refused', reason: 'needs 2 items of the same rarity' }).state).toEqual({ ...ROOM_MODAL_START, reason: 'needs 2 items of the same rarity' });
    expect(roomModalStep(first.state, { type: 'done' }).state).toEqual(ROOM_MODAL_START);
  });

  it('confirm without a picked action sends nothing', () => {
    expect(roomModalStep(ROOM_MODAL_START, { type: 'confirm' }).send).toBeUndefined();
  });
});

describe('the crypt in the modal (crypt-04)', () => {
  const task = { title: 'Crypt: 8 Big bones', options: [[{ items: ['Big bones'], count: 8 }]] };
  const room = { id: 'c', labyrinth: 'l', name: 'Crypt', kind: 'crypt', crypt: { task, relic: 'tomb-seers-eye' } } as unknown as RoomView;
  const at = (state: Record<string, unknown>): TeamView =>
    ({ state: { currentRoom: 'c', currentRoomDone: true, progress: {}, inventory: {}, relics: [], cryptRun: null, ...state }, rooms: [room], edges: [] }) as unknown as TeamView;
  const closed = at({});
  const running = at({ cryptRun: { room: 'c', progress: { 'big bones': 3 } }, currentRoomDone: false });
  const cleared = at({ relics: ['tomb-seers-eye'] });

  it('before Start: task, relic and the plain-words warning; Start confirms what it costs', () => {
    expect(cryptStage(closed, room)).toBe('closed');
    const text = ROOM_CONTENT.crypt.text(room, closed);
    expect(text).toBe("The crypt asks for 8 Big bones. Clear it and the Tomb-Seer's Eye is yours for the rest of the event. Once you start, there is no way out until the task is done.");
    const [start] = ROOM_CONTENT.crypt.actions(closed, room);
    expect(start).toMatchObject({ id: 'start', label: 'Start', gain: ["the Tomb-Seer's Eye when the task is done"] });
    expect(start!.spend[0]).toMatch(/no Smoke Bomb, Recall Stone, Random Teleport or Swap Stone/);
  });

  it('running: no actions, it says the crypt holds you; cleared: nothing more to do', () => {
    expect(cryptStage(running, room)).toBe('running');
    expect(ROOM_CONTENT.crypt.actions(running, room)).toEqual([]);
    expect(ROOM_CONTENT.crypt.ask!(running, room)).toBe('Finish the task to get out.');
    expect(cryptStage(cleared, room)).toBe('cleared');
    expect(ROOM_CONTENT.crypt.actions(cleared, room)).toEqual([]);
    expect(ROOM_CONTENT.crypt.text(room, cleared)).toBe("You cleared this crypt. The Tomb-Seer's Eye is yours for the rest of the event.");
  });

  it('the HUD plaque shows a running crypt task with its own progress', () => {
    expect(plaqueFor(running)).toEqual({ title: 'Crypt', lines: [[{ label: 'Big bones', count: '3/8', modified: false, done: false, item: 'Big bones' }]] });
    expect(plaqueFor(closed)).toEqual({ title: 'Crypt', state: 'no task here' }); // owner 2026-10-16: the card stays
  });

  it('the Bone Rune: its barrier step next to the crypt barrier, its usage line elsewhere; a Null Shard never aims at a crypt barrier', () => {
    const door = { from: 'a', to: 'c', door: { key: 'rune:bone', open: false } };
    const outside = (inventory: Record<string, number>) => ({ ...at({ currentRoom: 'a', inventory }), rooms: [{ id: 'a', labyrinth: 'l', name: 'x', kind: 'task', x: 0, y: 0 }, { ...room, x: 1, y: 0 }], edges: [door] }) as unknown as TeamView;
    expect(hotbarAction(outside({ 'rune:bone': 1 }), 'rune:bone')).toEqual({ kind: 'doors', doors: [{ to: 'c', label: 'the east barrier' }] });
    expect(modalState(outside({ 'rune:bone': 1 }), 'rune:bone')).toEqual({ kind: 'doors', doors: [{ to: 'c', label: 'The east barrier' }] });
    expect(modalState(closed, 'rune:bone')).toEqual({ kind: 'disabled', reason: 'It opens the crypt barrier when you get there.' });
    expect(hotbarAction(outside({ 'null-shard': 1 }), 'null-shard')).toMatchObject({ kind: 'info' });
  });
});

describe('Hall of Champions modal (ca-07)', () => {
  const t0 = Date.now(); // the modal text reads the real clock: the run must be live now
  const hall = (run?: object): RoomView => ({
    id: 'r1', labyrinth: 'l', name: 'Hall of Champions', kind: 'hall',
    hall: { slots: [{ tier: 'hard', reward: { items: 1, rarity: 'uncommon' } }, { tier: 'extreme', reward: { items: 1, rarity: 'rare' } }, { tier: 'prestige', reward: { items: 1, rarity: 'legendary' } }], minutes: 60, ...(run ? { run } : {}) },
  }) as unknown as RoomView;
  const running = { choice: 1, caId: 'doom-racer', state: 'active', at: new Date(t0).toISOString(), until: new Date(t0 + 3_600_000).toISOString(), from: 'r2' };
  const v = (room: RoomView) => ({ state: { currentRoom: 'r1' }, rooms: [room] }) as unknown as TeamView;

  it('three difficulties to pick, never the task (owner: pick the difficulty not knowing the task)', () => {
    const actions = ROOM_CONTENT.hall.actions(v(hall()), hall());
    expect(actions.map((a) => [a.label, a.note, a.args])).toEqual([
      ['Hard', 'an uncommon item', { slot: 0 }],
      ['Extreme', 'a rare item', { slot: 1 }],
      ['Prestige', 'a legendary item', { slot: 2 }],
    ]);
    expect(actions[1]!.sure).toBe('Are you sure? There is no going back.'); // owner: a plain confirm, no trade text
    expect([actions[1]!.spend, actions[1]!.gain]).toEqual([['the other two difficulties'], ['a rare item if you do it here within one hour']]);
    expect(ROOM_CONTENT.hall.text(hall(), v(hall()))).toMatch(/unseen until you choose\. Complete it here within one hour/);
  });

  it('once drawn, the trial is named with its task and counts down; done and spent close the Hall', () => {
    const room = hall(running);
    expect(hallStage(room, t0 + 60_000)).toBe('running');
    expect(hallMinutesLeft(running as never, t0 + 60_000)).toBe(59);
    expect(ROOM_CONTENT.hall.actions(v(room), room)).toEqual([]);
    expect(ROOM_CONTENT.hall.text(room, v(room))).toMatch(/^Your trial: Doom Racer\. Defeat .* Own it already\?/);
    expect(plaqueFor(v(room), t0 + 30 * 60_000)).toEqual({ title: 'Doom Racer', state: 'Doom of Mokhaiotl · 30 min left' });
    expect(hallStage(room, t0 + 3_600_001)).toBe('spent');
    expect(hallStage(hall({ ...running, state: 'done' }))).toBe('done');
    expect(hallStage(hall({ ...running, state: 'abandoned' }))).toBe('spent');
    expect(plaqueFor(v(hall({ ...running, state: 'expired' })))).toEqual({ title: 'Doom Racer', state: 'Doom of Mokhaiotl · Hall closed' });
  });
});

describe('Ancient Portal modal (room-types-16)', () => {
  const portal = (x: number, y: number, id: string): RoomView => ({ id, labyrinth: 'l', name: 'Ancient Portal', kind: 'ancient-portal', x, y, ancientPortal: { awake: true } }) as unknown as RoomView;
  const at = (targets: string[]): TeamView => ({ state: { currentRoom: 'p1', portalTargets: targets }, rooms: [portal(2, 6, 'p1'), portal(1, 1, 'p2'), portal(6, 2, 'p3')] }) as unknown as TeamView;

  it('a portal without a partner offers nothing; a linked one names where its partner lies and hands Travel to the board (portal-links-01)', () => {
    const alone = at([]);
    expect(ROOM_CONTENT['ancient-portal'].actions(alone, alone.rooms[0]!)).toEqual([]);
    expect(ROOM_CONTENT['ancient-portal'].ask!(alone, alone.rooms[0]!)).toBe('This portal leads nowhere.');
    const linked = at(['p2']);
    expect(ROOM_CONTENT['ancient-portal'].actions(linked, linked.rooms[0]!)).toEqual([{ id: 'travel', label: 'Travel', aim: true, spend: [], gain: [] }]);
    expect(ROOM_CONTENT['ancient-portal'].text(linked.rooms[0]!, linked)).toBe('This portal is linked to another one north of here — its shadow shows on the map. Step through and back, as often as you like.');
  });

  it('the confirm names the picked portal by its compass direction', () => {
    const v = at(['p2', 'p3']);
    expect(portalTravelAction(v, 'p2')).toMatchObject({ id: 'travel', args: { to: 'p2' }, sure: 'Step through to the portal to the north?' });
    expect(compassWord(v, 'p1', 'p3')).toBe('north-east');
    expect(compassWord(v, 'p2', 'p1')).toBe('south');
  });
});

describe('the mimic in the modal (room-types-04)', () => {
  const task = { title: 'Mimic: 2 Bones', options: [[{ items: ['Bones'], count: 2 }]] };
  const room = (progress?: Record<string, number>) => ({ id: 'm', labyrinth: 'l', name: 'Chest', kind: 'chest', chest: { emptied: false, mimic: { task, items: 2, ...(progress ? { progress } : {}) } } }) as unknown as RoomView;
  const v = (r: RoomView) => ({ state: { currentRoom: 'm', progress: {} }, rooms: [r] }) as unknown as TeamView;

  it('a found mimic opens the modal: its task, its prize, Fight; a plain chest has no modal', () => {
    expect(specialRoomHere(v(room()))?.kind).toBe('chest');
    expect(specialRoomHere(v({ ...room(), chest: { emptied: false } } as RoomView))).toBeNull();
    expect(ROOM_CONTENT.chest.text(room(), v(room()))).toBe('The chest is a mimic! Get 2 Bones here to beat it and it pays 2 items. Leave it and it waits for you.');
    expect(ROOM_CONTENT.chest.actions(v(room()), room()).map((a) => a.id)).toEqual(['fight']);
  });

  it('while fighting: no Fight, the task card shows its progress', () => {
    const fighting = room({ bones: 1 });
    expect(ROOM_CONTENT.chest.actions(v(fighting), fighting)).toEqual([]);
    expect(plaqueFor(v(fighting))).toEqual({ title: 'Mimic', lines: [[{ label: 'Bones', count: '1/2', modified: false, done: false, item: 'Bones' }]] });
    expect(plaqueFor(v(room()))).toEqual({ title: 'Mimic', state: 'not fought yet' });
  });
});

describe('a detected mimic (room-types-05)', () => {
  const task = { title: 'Mimic: 2 Bones', options: [[{ items: ['Bones'], count: 2 }]] };
  const room = { id: 'm', labyrinth: 'l', name: 'Chest', kind: 'chest', chest: { emptied: false, mimic: { task, items: 2, steal: 1 } } } as unknown as RoomView;
  const v = { state: { currentRoom: 'm', progress: {} }, rooms: [room] } as unknown as TeamView;
  it('offers Steal next to Fight and says why', () => {
    expect(ROOM_CONTENT.chest.actions(v, room).map((a) => a.id)).toEqual(['fight', 'steal']);
    expect(ROOM_CONTENT.chest.text(room, v)).toBe('The chest is a mimic! Get 2 Bones here to beat it and it pays 2 items. Or steal one item without the fight: your Mimic Detector showed you how. Leave it and it waits for you.');
  });
});
