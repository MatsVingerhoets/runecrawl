import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, initialState, move, validateBoard } from '@runecrawl/shared';
import { PORTAL_FROM_START, PORTAL_GAP } from './grid.js';
import { buildPlaceholder, placeholderBoard } from './placeholder.js';
import { firstTaskNeighbour } from './probe.js';

describe('placeholder board', () => {
  it('passes the soft-lock validator', () => {
    expect(validateBoard(placeholderBoard)).toEqual({ ok: true, problems: [] });
  });

  it('is three rectangles (9×9, 7×10, 12×6) with chests, vault / crypt gates and raid bosses', () => {
    expect(placeholderBoard.labyrinths.map((l) => l.grid)).toEqual([
      { cols: 9, rows: 9 },
      { cols: 7, rows: 10 },
      { cols: 12, rows: 6 },
    ]);
    const rooms = Object.values(placeholderBoard.rooms);
    expect(rooms.filter((r) => r.kind === 'chest').length).toBe(24); // 9 fixed + the generated ones (room-types-02)
    expect(rooms.filter((r) => r.kind === 'boss').map((r) => r.name)).toEqual(['Tombs of Amascut', 'Chambers of Xeric', 'Theatre of Blood']);
    const vaults = rooms.filter((r) => r.kind === 'vault').length;
    // locked doors guard the vaults and crypts only: no shortcut barriers (owner 2026-10-15)
    const gated = placeholderBoard.edges.filter((e) => e.door);
    expect(gated.length).toBe(2 + vaults);
    expect(gated.every((e) => ['vault', 'crypt'].includes(placeholderBoard.rooms[e.to]!.kind) || ['vault', 'crypt'].includes(placeholderBoard.rooms[e.from]!.kind))).toBe(true);
    expect(placeholderBoard.labyrinths.map((l) => l.theme)).toEqual(['toa', 'cox', 'tob']);
    // each labyrinth starts in a different corner (owner, 2026-09-30)
    expect(placeholderBoard.labyrinths.map((l) => [placeholderBoard.rooms[l.entry]!.x, placeholderBoard.rooms[l.entry]!.y])).toEqual([[0, 0], [0, 9], [11, 0]]);
    expect(placeholderBoard.labyrinths.map((l) => placeholderBoard.rooms[l.entry]!.kind)).toEqual(['start', 'start', 'start']);
    expect(rooms.length).toBe(81 + 70 + 72 + 3); // the cells + one boss room each
  });

  it('never puts a special room next to an entrance (owner 2026-11-01), over 20 seeds', () => {
    for (let off = 0; off < 20; off++) {
      const board = off ? buildPlaceholder(DEFAULT_RULES, off * 7919) : placeholderBoard;
      for (const l of board.labyrinths) {
        const e = board.rooms[l.entry]!;
        const beside = Object.values(board.rooms).filter((r) => r.labyrinth === l.id && r.kind !== 'boss' && Math.abs(r.x - e.x) + Math.abs(r.y - e.y) === 1);
        expect(beside.length).toBeGreaterThan(0);
        expect(beside.filter((r) => !['task', 'chest', 'teleport'].includes(r.kind)).map((r) => `${r.id} ${r.kind}`)).toEqual([]);
      }
    }
  });

  it('spreads the ancient portals: each at least PORTAL_GAP rooms walk from the next and PORTAL_FROM_START from the entrance (owner 2026-11-01), over 20 seeds', () => {
    for (let off = 0; off < 20; off++) {
      const board = off ? buildPlaceholder(DEFAULT_RULES, off * 7919) : placeholderBoard;
      const near = (id: string) => board.edges.filter((e) => !e.teleport && (e.from === id || e.to === id)).map((e) => (e.from === id ? e.to : e.from));
      for (const l of board.labyrinths) {
        const portals = Object.values(board.rooms).filter((r) => r.labyrinth === l.id && r.kind === 'ancient-portal').map((r) => r.id);
        for (const p of portals) {
          const d = new Map([[p, 0]]);
          const queue = [p];
          while (queue.length) {
            const at = queue.shift()!;
            for (const n of near(at)) if (!d.has(n) && board.rooms[n]!.labyrinth === l.id) (d.set(n, d.get(at)! + 1), queue.push(n));
          }
          for (const o of portals) if (o !== p) expect(d.get(o)).toBeGreaterThanOrEqual(PORTAL_GAP);
          expect(d.get(l.entry)).toBeGreaterThanOrEqual(PORTAL_FROM_START);
        }
      }
    }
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
