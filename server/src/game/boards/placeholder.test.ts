import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, initialState, isMultiBoss, move, TASK_POOL, validateBoard } from '@runecrawl/shared';
import { PORTAL_DEPTH_SPREAD, PORTAL_FROM_START, PORTAL_GAP, PORTAL_ROUTE_SAVING, PORTAL_SPACING } from './grid.js';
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
    expect(rooms.filter((r) => r.kind === 'chest').length).toBe(26); // 9 fixed + the generated ones (room-types-02)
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

  it('links the ancient portals in pairs placed so they never shortcut to the boss (portal-links-01, owner 2026-11-01), over 20 seeds', () => {
    let pairs = 0;
    for (let off = 0; off < 20; off++) {
      const board = off ? buildPlaceholder(DEFAULT_RULES, off * 7919) : placeholderBoard;
      expect(validateBoard(board).problems).toEqual([]);
      const near = (id: string, links: boolean) => [
        ...board.edges.filter((e) => !e.teleport && !e.door && (e.from === id || e.to === id)).map((e) => (e.from === id ? e.to : e.from)),
        ...(links && board.rooms[id]!.portalLink ? [board.rooms[id]!.portalLink!] : []),
      ];
      const walk = (from: string, links = false) => {
        const d = new Map([[from, 0]]);
        const queue = [from];
        while (queue.length) {
          const at = queue.shift()!;
          for (const n of near(at, links)) if (!d.has(n) && board.rooms[n]!.labyrinth === board.rooms[from]!.labyrinth) { d.set(n, d.get(at)! + 1); queue.push(n); }
        }
        return d;
      };
      for (const l of board.labyrinths) {
        const tele = Object.values(board.rooms).find((r) => r.labyrinth === l.id && r.kind === 'teleport')!.id;
        const fromStart = walk(l.entry), fromTele = walk(tele);
        const portals = Object.values(board.rooms).filter((r) => r.labyrinth === l.id && r.kind === 'ancient-portal');
        pairs += portals.length / 2;
        expect(new Set(portals.map((p) => p.portalPair)).size).toBe(portals.length / 2);
        for (const p of portals) {
          const mate = p.portalLink!;
          expect(board.rooms[mate]!.portalPair).toBe(p.portalPair); // one colour per pair (owner 2026-11-02)
          expect(Math.abs(fromStart.get(p.id)! - fromStart.get(mate)!)).toBeLessThanOrEqual(PORTAL_DEPTH_SPREAD);
          expect(walk(p.id).get(mate)).toBeGreaterThanOrEqual(PORTAL_GAP);
          expect(fromStart.get(p.id)).toBeGreaterThanOrEqual(PORTAL_FROM_START);
          expect(fromTele.get(p.id)).toBeGreaterThanOrEqual(PORTAL_FROM_START);
          for (const o of portals) if (o.id !== p.id && o.id !== mate) expect(walk(p.id).get(o.id)).toBeGreaterThanOrEqual(PORTAL_SPACING);
        }
        expect(walk(l.entry, true).get(tele)).toBeGreaterThanOrEqual(fromStart.get(tele)! - PORTAL_ROUTE_SAVING);
      }
    }
    expect(pairs / 60).toBeGreaterThanOrEqual(1.85); // 2 pairs per labyrinth (owner), a rare cramped one keeps 1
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

  it('starts at the entrance next to a Monster Room', () => {
    const s = initialState(placeholderBoard);
    const next = firstTaskNeighbour(placeholderBoard);
    expect(TASK_POOL.monster).toContain(placeholderBoard.rooms[next]!.task);
    expect(move(placeholderBoard, s, next)).toMatchObject({ ok: true });
  });

  it('draws its Monster Rooms from the task pool, every task at most once while the pool lasts; ~50+ multi-boss rooms (task-pool-02)', () => {
    const rooms = Object.values(placeholderBoard.rooms).filter((r) => r.kind === 'task');
    expect(rooms.every((r) => TASK_POOL.monster.includes(r.task!) && r.name === r.task!.title)).toBe(true);
    expect(rooms.length).toBeLessThanOrEqual(TASK_POOL.monster.length); // 155 rooms, 161 tasks: no repeats today
    expect(new Set(rooms.map((r) => r.task)).size).toBe(rooms.length);
    expect(rooms.filter((r) => isMultiBoss(r.task)).length).toBeGreaterThanOrEqual(50);
    expect(Object.values(placeholderBoard.rooms).filter((r) => r.kind === 'boss').map((r) => r.task)).toEqual([TASK_POOL.boss.toa, TASK_POOL.boss.cox, TASK_POOL.boss.tob]);
  });
});
