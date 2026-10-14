import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, initialState, move, validateBoard } from '@runecrawl/shared';
import { placeholderBoard } from './placeholder.js';
import { chestCell, firstTaskNeighbour, lockedDoor } from './probe.js';

describe('placeholder board', () => {
  it('passes the soft-lock validator', () => {
    expect(validateBoard(placeholderBoard)).toEqual({ ok: true, problems: [] });
  });

  it('is three rectangles (7×7, 6×8, 10×5) with chests, locked shortcuts and raid bosses', () => {
    expect(placeholderBoard.labyrinths.map((l) => l.grid)).toEqual([
      { cols: 7, rows: 7 },
      { cols: 6, rows: 8 },
      { cols: 10, rows: 5 },
    ]);
    const rooms = Object.values(placeholderBoard.rooms);
    expect(rooms.filter((r) => r.kind === 'chest').length).toBe(18); // 9 fixed + the generated ones (room-types-02)
    expect(rooms.filter((r) => r.kind === 'boss').map((r) => r.name)).toEqual(['Tombs of Amascut', 'Chambers of Xeric', 'Theatre of Blood']);
    const vaults = rooms.filter((r) => r.kind === 'vault').length;
    expect(placeholderBoard.edges.filter((e) => e.door).length).toBe(3 + 2 + vaults); // shortcuts + crypt gates + vault gates
    // every key type behind a door exists in a chest of the same labyrinth
    for (const lab of placeholderBoard.labyrinths) {
      const { key } = lockedDoor(placeholderBoard, lab.id);
      expect(chestCell(placeholderBoard, key, lab.id)).toBeTruthy();
    }
    expect(placeholderBoard.labyrinths.map((l) => l.theme)).toEqual(['toa', 'cox', 'tob']);
    // each labyrinth starts in a different corner (owner, 2026-09-30)
    expect(placeholderBoard.labyrinths.map((l) => [placeholderBoard.rooms[l.entry]!.x, placeholderBoard.rooms[l.entry]!.y])).toEqual([[0, 0], [0, 7], [9, 0]]);
    expect(placeholderBoard.labyrinths.map((l) => placeholderBoard.rooms[l.entry]!.kind)).toEqual(['start', 'start', 'start']);
    expect(rooms.length).toBe(49 + 48 + 50 + 3); // the cells + one boss room each
  });

  it('gets its room kinds from the default rules: crypts in the relic labyrinths only, Monster Rooms the majority (room-types-02)', () => {
    const kinds = (lab: string) => Object.values(placeholderBoard.rooms).filter((r) => r.labyrinth === lab).map((r) => r.kind);
    expect(placeholderBoard.labyrinths.map((l) => kinds(l.id).filter((k) => k === 'crypt').length)).toEqual([1, 1, 0]);
    for (const l of placeholderBoard.labyrinths) {
      const cells = kinds(l.id).filter((k) => k !== 'boss');
      expect(cells.filter((k) => k === 'task').length).toBeGreaterThanOrEqual(Math.ceil(DEFAULT_RULES.rooms.monsterMinShare * cells.length));
    }
    const crypts = Object.values(placeholderBoard.rooms).filter((r) => r.kind === 'crypt');
    for (const c of crypts) expect(placeholderBoard.edges.filter((e) => e.from === c.id || e.to === c.id).map((e) => e.door?.key)).toEqual(['rune:bone']);
  });

  it('starts at the entrance next to the first, easiest task', () => {
    const s = initialState(placeholderBoard);
    const next = firstTaskNeighbour(placeholderBoard);
    expect(placeholderBoard.rooms[next]!.task!.title).toBe('Giant rats: 3 Bones');
    expect(move(placeholderBoard, s, next)).toMatchObject({ ok: true });
  });
});
