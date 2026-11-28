import { describe, expect, it } from 'vitest';
import { initialState, move, simpleTask } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { checkClaim, claimChoices, claimUnit } from './claims.js';
import type { TeamState } from './types.js';

const board = tinyBoard();
const inA = (): TeamState => {
  const r = move(board, initialState(board), 'a');
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};

describe('screenshot claims (manual-upload-approval)', () => {
  it('offers what the active task would count, nothing else', () => {
    expect(claimChoices(board, inA())).toEqual({ items: ['Goblin mail'], kills: [], cas: [] });
    expect(claimChoices(board, { ...inA(), currentRoomDone: true }).items).toEqual([]); // a cleared room takes nothing
  });

  it('a Blood Contract or a fight in the room decides what can be claimed, like the router', () => {
    const s = inA();
    const bound: TeamState = { ...s, contract: { id: 'c1', task: simpleTask('Contract', 'kill:Zulrah', 5), progress: {}, lockedRoom: s.currentRoom, by: 'rival' } };
    expect(claimChoices(board, bound)).toEqual({ items: [], kills: ['Zulrah'], cas: [] }); // the room task is frozen
    const fight: TeamState = { ...s, encounter: { kind: 'mimic', room: s.currentRoom, task: simpleTask('Mimic', 'Bones', 2), progress: {} } };
    expect(claimChoices(board, fight).items).toEqual(['Bones']);
  });

  it('checks a claim against the choices: kind, name (any case), quantity; a kill or a CA is always one', () => {
    const choices = { items: ['Goblin mail'], kills: ['Zulrah'], cas: [] };
    expect(checkClaim(choices, { kind: 'item', name: ' goblin MAIL ', quantity: 2 })).toEqual({ kind: 'item', name: 'Goblin mail', quantity: 2 });
    expect(checkClaim(choices, { kind: 'kill', name: 'zulrah', quantity: 9 })).toEqual({ kind: 'kill', name: 'Zulrah', quantity: 1 });
    expect(checkClaim(choices, { kind: 'item', name: 'Bones' })).toEqual({ error: 'not-claimable' });
    expect(checkClaim(choices, { kind: 'item', name: 'Goblin mail', quantity: 0 })).toEqual({ error: 'bad-quantity' });
    expect(checkClaim(choices, { kind: 'item', name: 'Goblin mail', quantity: 1.5 })).toEqual({ error: 'bad-quantity' });
    expect(checkClaim(choices, { kind: 'pet', name: 'x' })).toEqual({ error: 'bad-kind' });
    expect(claimUnit({ kind: 'kill', name: 'Zulrah' })).toBe('kill:Zulrah');
    expect(claimUnit({ kind: 'item', name: 'Goblin mail' })).toBe('Goblin mail');
  });
});
