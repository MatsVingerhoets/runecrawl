import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { hereAction, hudLayout, plaqueFor, taskLines, scoutedPlaque } from './hud';

const task = { title: 'Zombies: 10 Fishing bait', options: [[{ items: ['Fishing bait'], count: 10 }]] } as unknown as TeamView['rooms'][number]['task'] & object;
const view = (over: Partial<TeamView['state']>, room: Partial<TeamView['rooms'][number]> = {}): TeamView =>
  ({
    rooms: [{ id: 'r1', name: 'Zombies', kind: 'task', task, ...room }],
    state: { currentRoom: 'r1', currentRoomDone: false, finished: false, progress: {}, ...over },
  }) as unknown as TeamView;

describe('HUD task plaque (hud-01)', () => {
  it('shows each requirement with its count, capped at the requirement', () => {
    expect(taskLines(view({ progress: { 'fishing bait': 3 } }), task!)).toEqual([[{ label: 'Fishing bait', count: '3/10', modified: false, done: false, item: 'Fishing bait' }]]);
    expect(taskLines(view({ progress: { 'fishing bait': 14 } }), task!)[0]![0]).toMatchObject({ count: '10/10', done: true });
  });
  it('gives a multi-boss line its boss and pet; the pet fills that line only (multi-room-02)', () => {
    const multi = { title: 'Zulrah + Vorkath', options: [[
      { items: ['Magic fang', 'Uncut onyx'], count: 1, boss: 'Zulrah', pet: 'Pet Snakeling' },
      { items: ["Vorkath's head"], count: 2, boss: 'Vorkath', pet: 'Vorki' },
    ]] } as never;
    const [zul, vork] = taskLines(view({ progress: { vorki: 1 } }), multi)[0]!;
    expect(zul).toMatchObject({ boss: 'Zulrah', pets: ['Pet Snakeling'], petGot: false, done: false, count: '0/1' });
    expect(vork).toMatchObject({ boss: 'Vorkath', pets: ['Vorki'], petGot: true, done: true, count: '2/2' });
  });
  it('marks a modified count and names the room state when there is nothing to collect', () => {
    const base = { ...task!, options: [[{ items: ['Fishing bait'], count: 8 }]] };
    expect(taskLines(view({}), task!, base)[0]![0]!.modified).toBe(true);
    expect(plaqueFor(view({ currentRoomDone: true }))).toEqual({ title: 'Zombies', state: 'cleared' });
    expect(plaqueFor(view({}, { task: undefined, chest: { emptied: false } as never }))).toEqual({ title: 'Zombies', state: 'a chest' });
    expect(plaqueFor(view({}, { task: undefined }))).toEqual({ title: 'Zombies', state: 'no task here' }); // owner: the card stays
    expect(plaqueFor(view({}, { task: undefined, kind: 'altar' } as never))).toEqual({ title: 'Blood Altar', state: 'no task here' });
    expect(plaqueFor(view({ finished: true }))).toEqual({ title: 'Zombies', state: 'dungeon cleared' });
  });
  it('names the room\'s CA bonus under the task, ticked when done, gone once the room is cleared without it (ca-05, owner 2026-10-16)', () => {
    const bonus = (state: string, over: Partial<TeamView['state']> = {}) => plaqueFor(view(over, { caBonus: { caId: 'doom-racer', state } as never }))!.bonus;
    expect(bonus('open')).toEqual({ label: 'Bonus: Doom Racer', hint: expect.stringMatching(/^Doom Racer at Doom of Mokhaiotl: /), done: false });
    expect(bonus('done', { currentRoomDone: true })).toMatchObject({ done: true });
    expect(bonus('missed', { currentRoomDone: true })).toBeUndefined();
    expect(plaqueFor(view({}))!.bonus).toBeUndefined();
  });
});

describe('drop checklist on the task card (task-card-drop-checklist, owner 2026-10-21)', () => {
  const uniques = { title: 'Zulrah: 4 uniques', options: [[{ items: ['Magic fang', 'Serpentine visage', 'Tanzanite fang', 'Uncut onyx'], count: 4 }]] } as never;
  const drops = [{ item: 'Serpentine visage', quantity: 1, by: 'TheMatss', at: '1' }, { item: 'Magic fang', quantity: 1, by: 'Durial321', at: '2' }, { item: 'Zulrah scales', quantity: 50, by: 'TheMatss', at: '3' }];
  it('a line that needs a few drops lists the ones that counted for it, and how many are left', () => {
    const v = { ...view({ progress: { 'serpentine visage': 1, 'magic fang': 1 } }), taskDrops: drops };
    expect(taskLines(v, uniques)[0]![0]!.checklist).toEqual({ got: drops.slice(0, 2), left: 2 });
  });
  it('a line of several items never repeats the boss: "Any 4 uniques", "Any unique", "Points", or its own label (owner 2026-10-22)', () => {
    const line = (r: object) => taskLines(view({}), { title: 't', options: [[r]] } as never)[0]![0]!;
    expect(line({ items: ['Magic fang', 'Serpentine visage'], count: 4 }).label).toBe('Any 4 uniques');
    expect(line({ items: ['Magic fang', 'Serpentine visage'], count: 1 })).toMatchObject({ label: 'Any unique' });
    expect(line({ items: ['Magic fang', 'Serpentine visage'], count: 1 }).item).toBeUndefined();
    expect(line({ items: ['Bandos hilt', 'Bandos boots'], count: 150, points: { 'Bandos hilt': 150 } }).label).toBe('Points');
    expect(line({ items: ['Bones', 'Big bones'], count: 3, label: 'Any bones' }).label).toBe('Any bones');
  });
  it('a boss task names its pet as the last way to finish (owner 2026-10-22)', () => {
    const vork = { title: "Vorkath: 4 heads or a necklace", options: [[{ items: ["Vorkath's head"], count: 4 }], [{ items: ['Dragonbone necklace'], count: 1 }]], pet: 'Vorki' } as never;
    expect(plaqueFor(view({}, { task: vork }))).toMatchObject({ title: 'Vorkath', pet: 'Vorki' });
    expect(plaqueFor(view({}))).not.toHaveProperty('pet');
  });
  it('a big count or a points task keeps just the count line; no drops on the view, no checklist', () => {
    expect(taskLines({ ...view({}), taskDrops: drops }, task!)[0]![0]!.checklist).toBeUndefined();
    const points = { title: 'p', options: [[{ items: ['Magic fang'], count: 4, points: { 'Magic fang': 2 } }]] } as never;
    expect(taskLines({ ...view({}), taskDrops: drops }, points)[0]![0]!.checklist).toBeUndefined();
    expect(taskLines(view({}), uniques)[0]![0]!.checklist).toBeUndefined();
  });
});

describe('tap on the own room (hud-02)', () => {
  it('opens a chest, reports an emptied one, brings a boss prompt back, else nothing', () => {
    expect(hereAction(view({}, { task: undefined, chest: { emptied: false } as never }), null)).toBe('chest');
    expect(hereAction(view({}, { task: undefined, chest: { emptied: true } as never }), null)).toBe('chest-empty');
    expect(hereAction(view({}, { task: undefined }), 'teleport')).toBe('prompt');
    expect(hereAction(view({}), null)).toBeNull();
    expect(hereAction(view({}, { task: undefined, kind: 'anvil' }), null)).toBe('special'); // room-types-03: reopens the room's modal
  });
});

describe('HUD row layout (hud-05)', () => {
  it('keeps the bar at ×3 (138-px sections) and shows as many slots as fit beside the end caps', () => {
    expect(hudLayout(1229)).toEqual({ slot: 138, slots: 10 }); // 1280-px window: caps 2 × 36 over the outer pillars, 111-px step
    expect(hudLayout(1846)).toEqual({ slot: 138, slots: 16 }); // 1920-px window
  });
  it('falls back to the stylesheet default and ten slots when ten sections do not fit', () => {
    expect(hudLayout(1100)).toEqual({ slot: 0, slots: 10 });
    expect(hudLayout(390)).toEqual({ slot: 0, slots: 10 });
  });
});

describe('scoutedPlaque (room-types-14, owner option 1)', () => {
  const task = { title: 'Ghouls: 4 Bones', options: [[{ items: ['Bones'], count: 4 }]] };
  const v = (r: object) => ({ state: { currentRoom: 'a', progress: {} }, rooms: [{ id: 'a', x: 0, y: 0 }, { id: 'e', x: 1, y: 0, visited: false, task, ...r }] }) as never;
  it('a scouted, unentered room shows its task counts while hovered; anything else shows nothing', () => {
    expect(scoutedPlaque(v({ intel: { content: true } }), 'e')).toEqual({ title: 'Ghouls', lines: [[{ label: 'Bones', count: '4', modified: false, done: false, item: 'Bones' }]] });
    expect(scoutedPlaque(v({}), 'e')).toBeNull(); // a neighbour nobody scouted
    expect(scoutedPlaque(v({ intel: { content: true }, visited: true }), 'e')).toBeNull();
    expect(scoutedPlaque(v({ intel: { content: true } }), null)).toBeNull();
    expect(scoutedPlaque(v({ intel: { content: true } }), 'a')).toBeNull();
  });
});

describe('plaqueFor under a Blood Contract (contract-04)', () => {
  it('shows the contract, who cast it, and the room task still there as the frozen part', () => {
    const p = plaqueFor(view({ progress: { 'fishing bait': 3 }, contract: { title: 'Kill Zulrah 85 times', have: 31, need: 85, lockedRoom: 'r1', by: 'Team Blue' } })) as Extract<ReturnType<typeof plaqueFor>, { lines: unknown }>;
    expect(p).toMatchObject({ title: 'Blood Contract', lines: [[{ label: 'Kill Zulrah 85 times', count: '31/85', done: false }]], note: 'Cast by Team Blue' });
    expect(p.frozen).toEqual({ title: 'Zombies', lines: taskLines(view({ progress: { 'fishing bait': 3 } }), task).map((g) => g.map(({ checklist: _c, ...l }) => l)) }); // its kept progress, counts only
  });
  it('without a room task to freeze it says the dungeon tasks are frozen; no contract → the room task as usual', () => {
    const bare = plaqueFor(view({ contract: { title: 'Kill Zulrah 85 times', have: 0, need: 85, lockedRoom: null } }, { task: undefined })) as { note?: string; frozen?: unknown };
    expect(bare.note).toBe('Dungeon tasks are frozen');
    expect(bare.frozen).toBeUndefined();
    expect(plaqueFor(view({ contract: null }))).toMatchObject({ title: 'Zombies' });
  });
});

describe('chainColumns (contract-04: the chains across the frozen task)', () => {
  it('runs from corner to corner in whole pixels, one tile column per x', async () => {
    const { chainColumns } = await import('./Hud');
    const down = chainColumns(150, 50, true), up = chainColumns(150, 50, false);
    expect(down).toHaveLength(150);
    expect(down[0]).toEqual({ x: 0, sx: 0, y: 0 });
    expect(down[149]).toEqual({ x: 149, sx: 149 % 12, y: 43 }); // 50 − the chain's 7 px
    expect(up[0]!.y).toBe(43);
    expect(up[149]!.y).toBe(0);
    for (let i = 1; i < 150; i++) expect(Math.abs(down[i]!.y - down[i - 1]!.y)).toBeLessThanOrEqual(1); // never a gap in the chain
    expect(down.every((c) => Number.isInteger(c.y))).toBe(true);
  });
});
