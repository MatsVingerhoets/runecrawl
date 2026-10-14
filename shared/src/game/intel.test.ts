import { describe, expect, it } from 'vitest';
import { initialState, normalizeState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { addHint, hasIntel, recordFootprints, revealContent, revealExits, revealKind, revealMimic, setSightings } from './intel.js';
import { buildTeamView, knownRooms } from './view.js';
import type { TeamState } from './types.js';

const board = tinyBoard();
const s0 = initialState(board); // at the entrance: fog = start + a

describe('intel helpers (sys-06)', () => {
  it('write one room\'s layers and nothing else; content implies kind', () => {
    const s = revealContent(revealKind(s0, 'chest'), 'b');
    expect(s.intel).toEqual({ chest: { kind: true }, b: { kind: true, content: true } });
    expect(revealExits(s, 'entry2').intel.entry2).toEqual({ exits: true });
    expect(revealMimic(s, 'chest', true).intel.chest).toEqual({ kind: true, mimic: true });
    expect(hasIntel(s, 'b')).toBe(true);
    expect(hasIntel(s, 'start')).toBe(false);
    expect(s0.intel).toEqual({}); // pure
  });

  it('keeps sightings (replaced), footprints (per room) and hints (appended)', () => {
    let s = setSightings(s0, [{ teamId: 't1', room: 'b', at: '2026-10-02T00:00:00Z' }]);
    s = setSightings(s, [{ teamId: 't1', room: 'boss2', at: '2026-10-02T00:01:00Z' }]);
    expect(s.sightings).toEqual([{ teamId: 't1', room: 'boss2', at: '2026-10-02T00:01:00Z' }]);
    s = recordFootprints(s, 'a', { passed: true, completed: false, at: 'x' });
    s = addHint(addHint(s, { item: 'dungeon-compass', from: 'start', text: 'East', direction: 'E', at: 'x' }), { item: 'boss-locator', from: 'start', text: 'The boss lies at…', room: 'boss1', at: 'y' });
    expect(s.footprints.a).toEqual({ passed: true, completed: false, at: 'x' });
    expect(s.hints.map((h) => h.item)).toEqual(['dungeon-compass', 'boss-locator']);
  });

  it('older saves get empty layers from normalizeState', () => {
    const n = normalizeState(board, { currentRoom: 'start' });
    expect(n).toMatchObject({ intel: {}, sightings: [], footprints: {}, hints: [] });
  });
});

describe('the view projects exactly the intel (sys-06)', () => {
  const byId = (s: TeamState, id: string) => buildTeamView(board, s, []).rooms.find((r) => r.id === id);

  it('kind only: kind, position and the flag — no task, no chest, no name', () => {
    const r = byId(revealKind(s0, 'chest'), 'chest');
    expect(r).toEqual({ id: 'chest', labyrinth: 'L1', kind: 'chest', name: '', x: 1, y: 1, visited: false, intel: { kind: true } });
    const t = byId(revealKind(s0, 'b'), 'b');
    expect(t).toMatchObject({ kind: 'task', name: '' });
    expect(t?.task).toBeUndefined();
  });

  it('content: kind + task / chest + name, still never the chest contents or the mimic flag', () => {
    const s = revealContent(revealContent(s0, 'b'), 'chest');
    const b = byId(s, 'b');
    expect(b).toMatchObject({ kind: 'task', name: 'Ossuary', task: board.rooms.b!.task, intel: { kind: true, content: true } });
    expect(byId(s, 'chest')).toMatchObject({ kind: 'chest', name: 'Dusty alcove', chest: { emptied: false } });
    const json = JSON.stringify(buildTeamView(board, s, []));
    expect(json).not.toContain('contents');
    expect(json).not.toContain('rune:shortcut');
    expect(json).not.toContain('mimic');
    // only the Mimic Detector puts the flag in the view
    expect(byId(revealMimic(s, 'chest', true), 'chest')?.intel).toEqual({ kind: true, content: true, mimic: true });
    // the rest of L2 stays unknown
    expect(buildTeamView(board, s, []).rooms.map((r) => r.id).sort()).toEqual(['a', 'b', 'chest', 'start']);
  });

  it('exits only: the room\'s edges, its neighbours as bare positions, nothing inside any of them', () => {
    const s = revealExits(s0, 'entry2');
    const v = buildTeamView(board, s, []);
    expect([...knownRooms(board, s)].sort()).toEqual(['a', 'b', 'boss1', 'boss2', 'entry2', 'start']);
    expect(v.rooms.find((r) => r.id === 'entry2')).toEqual({ id: 'entry2', labyrinth: 'L2', name: '', x: 3, y: 0, visited: false, intel: { exits: true } });
    for (const id of ['boss1', 'b', 'boss2']) {
      const r = v.rooms.find((x) => x.id === id)!;
      expect(r.kind, id).toBeUndefined();
      expect(r.name, id).toBe('');
      expect(r.task, id).toBeUndefined();
      expect(r.intel, id).toBeUndefined();
    }
    const es = v.edges.filter((e) => e.from === 'entry2' || e.to === 'entry2').map((e) => `${e.from}>${e.to}${e.door ? ':door' : ''}`).sort();
    expect(es).toEqual(['boss1>entry2', 'entry2>b', 'entry2>boss2:door']);
    expect(v.edges.find((e) => e.door)?.door).toEqual({ key: 'rune:shortcut', open: false });
    expect(v.edges.some((e) => e.from === 'b' && e.to === 'boss2')).toBe(false); // neither end's exits are known
  });

  it('a visited room with intel is the normal visited room, once; footprints, sightings and hints ride along', () => {
    let s = revealContent(revealExits(s0, 'a'), 'a');
    s = recordFootprints(s, 'a', { passed: true, completed: true, at: 'x' });
    s = addHint(setSightings(s, [{ teamId: 't1', room: 'b', at: 'x' }]), { item: 'dungeon-compass', from: 'start', text: 'East', at: 'x' });
    const v = buildTeamView(board, { ...s, visited: ['start', 'a'], currentRoom: 'a' }, []);
    expect(v.rooms.filter((r) => r.id === 'a')).toHaveLength(1);
    expect(v.rooms.find((r) => r.id === 'a')).toMatchObject({ visited: true, kind: 'task', name: 'Goblin den', task: board.rooms.a!.task, intel: { kind: true, content: true, exits: true }, footprints: { passed: true, completed: true } });
    expect(v.sightings).toEqual([{ teamId: 't1', room: 'b', at: 'x' }]);
    expect(v.hints?.[0]?.text).toBe('East');
  });

  it('property: whatever is revealed about every room, chest contents never leave and the mimic flag only with revealMimic', () => {
    let s = s0;
    for (const id of Object.keys(board.rooms)) s = revealExits(revealContent(s, id), id);
    const v = buildTeamView(board, s, ['chest']);
    expect(v.rooms).toHaveLength(7);
    const json = JSON.stringify(v);
    expect(json).not.toContain('contents');
    expect(json).not.toContain('mimic');
    expect(v.rooms.find((r) => r.id === 'chest')?.chest).toEqual({ emptied: true });
    // admin reveal-all with intel flags present: every room, still no contents
    const all = JSON.stringify(buildTeamView(board, s, [], true));
    expect(all).not.toContain('contents');
    expect(JSON.parse(all).rooms).toHaveLength(7);
  });
});
