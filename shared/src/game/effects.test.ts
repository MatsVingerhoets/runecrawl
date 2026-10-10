import { describe, expect, it } from 'vitest';
import { activeEffects } from './effects.js';
import { normalizeState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import { buildTeamView } from './view.js';
import type { TeamState } from './types.js';

const board = tinyBoard();
const state = (partial: Partial<TeamState>): TeamState => normalizeState(board, { currentRoom: 'a', ...partial });
const names = (s: TeamState) => activeEffects(s, board, DEFAULT_RULES).map((e) => e.name);

describe('active effects (team-panel-02)', () => {
  it('is empty for a fresh team', () => {
    expect(activeEffects(state({}), board, DEFAULT_RULES)).toEqual([]);
  });
  it('lists held protections in the rules order with their count and a trigger condition', () => {
    const list = activeEffects(state({ inventory: { shield: 2, 'portal-anchor': 1, 'smoke-bomb': 1 } }), board, DEFAULT_RULES);
    expect(list.map((e) => e.type)).toEqual(['portal-anchor', 'shield']); // Smoke Bomb is an action item, not an effect
    expect(list[1]).toMatchObject({ name: 'Shield', count: 2, icon: 'shield', expiresOn: 'trigger', condition: 'Spent when it blocks.' });
  });
  it('names the pouched items in one Sealed Pouch row', () => {
    const [p] = activeEffects(state({ pouched: { 'lockpick-set': 1, 'smoke-bomb': 2 } }), board, DEFAULT_RULES);
    expect(p).toMatchObject({ type: 'sealed-pouch', description: 'Protected from theft: Lockpick Set, 2 × Smoke Bomb.' });
  });
  it('describes armed items from the rules', () => {
    const list = activeEffects(state({ armed: [{ item: 'scavenger-bag', since: 't' }, { item: 'greedy-hands', since: 't' }] }), board, DEFAULT_RULES);
    expect(list[0]!.description).toBe(`+${DEFAULT_RULES.scavengerBag.count} ${DEFAULT_RULES.scavengerBag.rarity} item on the next Monster Room completion.`);
    expect(list[1]!.description).toContain(`${DEFAULT_RULES.greedyHands.options} items`);
  });
  it('gives the Blood Contract a progress bar from the task and routed progress', () => {
    const task = { title: 'Bring 50 Bones', options: [[{ items: ['Bones'], count: 50 }]] };
    const [c] = activeEffects(state({ contract: { id: 'c1', task, progress: { bones: 18 }, lockedRoom: 'a', by: 'u' } }), board, DEFAULT_RULES);
    expect(c).toMatchObject({ type: 'blood-contract', description: 'Bring 50 Bones', progress: 18, target: 50, expiresOn: 'completion' });
  });
  it('shows the Cursed Shrine once, folding its own modifiers into that row', () => {
    const s = state({
      shrine: { room: 'a' },
      taskModifiers: [{ id: 't1', target: 'next-boss', delta: 2, source: 'cursed-shrine' }, { id: 't2', target: { room: 'a' }, delta: 1, source: 'curse-of-burden' }],
      rewardModifiers: [{ id: 'r1', target: 'next-boss', extraRolls: 1, source: 'cursed-shrine' }, { id: 'r2', target: 'next-monster', extraRolls: 1, minRarity: 'rare', source: 'blood-altar' }],
    });
    expect(names(s)).toEqual(['Cursed Shrine', 'Curse of Burden', 'Blood Altar']);
    const list = activeEffects(s, board, DEFAULT_RULES);
    expect(list[1]!.description).toBe('Requirement +1 in Goblin den.');
    expect(list[2]!.description).toBe('Better reward from the next Monster Room: +1 roll, at least rare.');
  });
  it('tracks an accepted Trial against the room task', () => {
    const b = tinyBoard();
    b.rooms.a!.trial = { task: { title: 'Three Goblin mail', options: [[{ items: ['Goblin mail'], count: 3 }]] } };
    const [t] = activeEffects(normalizeState(b, { currentRoom: 'a', trial: { room: 'a', progress: { 'goblin mail': 1 } } }), b, DEFAULT_RULES);
    expect(t).toMatchObject({ type: 'trial', description: 'Three Goblin mail', progress: 1, target: 3 });
  });
  it('reaches the team view (own state only)', () => {
    const view = buildTeamView(board, state({ inventory: { shield: 1 } }), []);
    expect(view.activeEffects?.map((e) => e.type)).toEqual(['shield']);
  });
});
