import { describe, expect, it } from 'vitest';
import { initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { itemDef } from './items.js';
import { chestLooted, detectMimic, fightMimic, mimicRewardOn, openChestFor, stealFromMimic } from './mimic.js';
import { routeProgress } from './progress.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';
import { buildTeamView } from './view.js';

const task = { title: 'Mimic: 2 Bones', options: [[{ items: ['Bones'], count: 2 }]] };
/** tinyBoard: 'chest' a normal chest with two items' worth; 'mimic' a mimic chest next to 'a'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.chest = { ...b.rooms.chest!, chest: { contents: ['shield', 'cloak'] } };
  b.rooms.mimic = { id: 'mimic', labyrinth: 'L1', kind: 'chest', name: 'Chest', x: 0, y: 1, chest: { contents: ['shield'], mimic: true, mimicTask: task } };
  b.edges.push({ from: 'start', to: 'mimic' });
  return b;
})();
const at = (room: string): TeamState => ({ ...initialState(board), currentRoom: room, currentRoomDone: true, visited: ['start', room] });
const open = (s: TeamState, seed = 'c') => {
  const r = openChestFor(board, s, DEFAULT_RULES, seededRng(seed));
  if (!r.ok) throw new Error(r.reason);
  return r;
};

describe('chests: every team its own (owner 2026-10-17)', () => {
  it("a chest gives the team its own roll — as many general items as the chest holds — once", () => {
    const r = open(at('chest'));
    expect(r.mimic).toBe(false);
    expect(r.items).toHaveLength(2);
    for (const it of r.items) expect(itemDef(it)).toBeTruthy();
    expect(Object.values(r.state.inventory).reduce((a, b) => a + b, 0)).toBe(2);
    expect(chestLooted(r.state, 'chest')).toBe(true);
    expect(openChestFor(board, r.state, DEFAULT_RULES, seededRng('x'))).toEqual({ ok: false, reason: 'your team has emptied this chest' });
    expect(buildTeamView(board, r.state, []).rooms.find((x) => x.id === 'chest')?.chest).toEqual({ emptied: true });
  });

  it('another team opens the same chest after: it gets its own items, the chest is still full for it', () => {
    const red = open(at('chest'), 'red'), blue = open(at('chest'), 'blue');
    expect(blue.items).toHaveLength(2);
    expect(buildTeamView(board, at('chest'), []).rooms.find((x) => x.id === 'chest')?.chest).toEqual({ emptied: false });
    expect(red.ok && blue.ok).toBe(true);
  });
});

describe('mimics (room-types-04)', () => {
  it('opening a mimic reveals it and gives nothing; only this team sees it, with its fight and prize', () => {
    const r = open(at('mimic'));
    expect(r).toMatchObject({ mimic: true, items: [] });
    expect(r.state.inventory).toEqual({});
    expect(chestLooted(r.state, 'mimic')).toBe(false);
    expect(buildTeamView(board, r.state, []).rooms.find((x) => x.id === 'mimic')?.chest).toEqual({ emptied: false, mimic: { task, items: 2 } });
    expect(buildTeamView(board, at('mimic'), []).rooms.find((x) => x.id === 'mimic')?.chest).toEqual({ emptied: false }); // another team: a chest
  });

  it('Fight starts the encounter; drops count for it, the win pops up fightItems general items and empties the chest for the team', () => {
    expect(fightMimic(board, at('mimic'), DEFAULT_RULES)).toEqual({ ok: false, reason: 'there is no mimic here' }); // not found yet
    const f = fightMimic(board, open(at('mimic')).state, DEFAULT_RULES);
    if (!f.ok) throw new Error(f.reason);
    expect(f.state.encounter).toEqual({ kind: 'mimic', room: 'mimic', task, progress: {} });
    const one = routeProgress(board, f.state, [{ item: 'Bones', quantity: 1 }]).state;
    expect(mimicRewardOn(f.state, one, DEFAULT_RULES, seededRng('m'), { id: 'p', now: new Date() }).pending).toBeNull();
    expect(buildTeamView(board, one, []).rooms.find((x) => x.id === 'mimic')?.chest?.mimic?.progress).toEqual({ bones: 1 });
    const two = routeProgress(board, one, [{ item: 'Bones', quantity: 1 }]).state;
    const won = mimicRewardOn(one, two, DEFAULT_RULES, seededRng('m'), { id: 'p', now: new Date('2026-10-17T10:00:00Z') });
    expect(won.state.encounter).toBeNull();
    expect(chestLooted(won.state, 'mimic')).toBe(true);
    expect(won.pending).toMatchObject({ id: 'p', source: 'mimic', stage: 'offer', room: 'mimic', pool: 'general', mode: 'all' });
    expect(won.pending!.items).toHaveLength(2);
    expect(won.state.pendingRewards).toEqual([won.pending]);
    expect(fightMimic(board, won.state, DEFAULT_RULES)).toEqual({ ok: false, reason: 'your team has beaten this mimic' });
  });

  it('walking out drops the fight and its progress; the mimic waits for another try', () => {
    const f = fightMimic(board, open(at('mimic')).state, DEFAULT_RULES);
    if (!f.ok) throw new Error(f.reason);
    const hit = routeProgress(board, f.state, [{ item: 'Bones', quantity: 1 }]).state;
    const out = move(board, hit, 'start');
    if (!out.ok) throw new Error(out.reason);
    expect(out.state.encounter).toBeNull();
    const back = move(board, out.state, 'mimic');
    if (!back.ok) throw new Error(back.reason);
    const again = fightMimic(board, back.state, DEFAULT_RULES);
    expect(again.ok && again.state.encounter?.progress).toEqual({});
  });
});

describe('Mimic Detector (room-types-05)', () => {
  const known = new Set(['chest', 'mimic']);
  const now = { id: 's', now: new Date('2026-10-17T10:00:00Z') };

  it("answers mimic or not for a known chest, as this team's intel; unknown, emptied or answered chests are refused", () => {
    const yes = detectMimic(board, at('start'), 'mimic', known);
    expect(yes).toMatchObject({ ok: true, mimic: true });
    const no = detectMimic(board, at('start'), 'chest', known);
    expect(no).toMatchObject({ ok: true, mimic: false });
    expect(detectMimic(board, at('start'), 'mimic', new Set())).toEqual({ ok: false, reason: 'pick a chest you know' });
    expect(detectMimic(board, at('start'), 'a', known)).toEqual({ ok: false, reason: 'pick a chest you know' });
    expect(detectMimic(board, yes.ok ? yes.state : at('start'), 'mimic', known)).toEqual({ ok: false, reason: 'you know that chest already' });
    expect(detectMimic(board, open(at('mimic')).state, 'mimic', known)).toEqual({ ok: false, reason: 'you know that chest already' });
    expect(detectMimic(board, open(at('chest')).state, 'chest', known)).toEqual({ ok: false, reason: 'your team has emptied that chest' });
    // a detected normal chest still opens as normal
    expect(open({ ...(no.ok ? no.state : at('chest')), currentRoom: 'chest' }).items).toHaveLength(2);
  });

  it('walking into a detected mimic shows Steal next to Fight; Steal pops up stealItems and empties the chest; without the Detector, no Steal', () => {
    const d = detectMimic(board, at('start'), 'mimic', known);
    if (!d.ok) throw new Error(d.reason);
    const inside = { ...d.state, currentRoom: 'mimic' };
    expect(buildTeamView(board, inside, []).rooms.find((x) => x.id === 'mimic')?.chest).toEqual({ emptied: false, mimic: { task, items: 2, steal: 1 } });
    const s = stealFromMimic(board, inside, DEFAULT_RULES, seededRng('s'), now);
    if (!s.ok) throw new Error(s.reason);
    expect(s.pending).toMatchObject({ source: 'mimic-steal', stage: 'offer', room: 'mimic' });
    expect(s.pending!.items).toHaveLength(1);
    expect(chestLooted(s.state, 'mimic')).toBe(true);
    expect(stealFromMimic(board, open(at('mimic')).state, DEFAULT_RULES, seededRng('s'), now)).toEqual({ ok: false, reason: 'only a Mimic Detector shows you how to steal from it' });
    const fighting = fightMimic(board, inside, DEFAULT_RULES);
    expect(fighting.ok && stealFromMimic(board, fighting.state, DEFAULT_RULES, seededRng('s'), now)).toEqual({ ok: false, reason: 'you are fighting it' });
  });
});
