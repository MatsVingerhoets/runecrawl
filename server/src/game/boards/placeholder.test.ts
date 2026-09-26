import { describe, expect, it } from 'vitest';
import { initialState, move, validateBoard } from '@runecrawl/shared';
import { placeholderBoard } from './placeholder.js';

describe('placeholder board', () => {
  it('passes the soft-lock validator', () => {
    expect(validateBoard(placeholderBoard)).toEqual({ ok: true, problems: [] });
  });

  it('has three labyrinths with dead-end chests and locked shortcuts', () => {
    expect(placeholderBoard.labyrinths).toHaveLength(3);
    expect(Object.values(placeholderBoard.rooms).filter((r) => r.kind === 'chest').length).toBeGreaterThanOrEqual(3);
    expect(placeholderBoard.edges.filter((e) => e.door).length).toBeGreaterThanOrEqual(2);
  });

  it('starts at the manhole and can step into the rat tunnels', () => {
    const s = initialState(placeholderBoard);
    expect(s.currentRoom).toBe('s0');
    expect(move(placeholderBoard, s, 's1')).toMatchObject({ ok: true });
  });
});
