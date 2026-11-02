import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from './ca.js';
import { isMultiBoss, lineScores, taskWants } from './engine.js';
import { DEFAULT_RULES, validateRules } from './rules.js';
import { TASK_POOL } from './taskPool.js';

const all = [...TASK_POOL.monster, ...TASK_POOL.crypt, ...Object.values(TASK_POOL.boss)];

describe('the task pool (task-pool-02)', () => {
  it('is the owner-approved pool: 161 Monster Room tasks, about 60 of them multi-boss, 11 crypt tasks, 3 boss rooms', () => {
    expect(TASK_POOL.monster).toHaveLength(161);
    expect(TASK_POOL.monster.filter(isMultiBoss).length).toBeGreaterThanOrEqual(50);
    expect(TASK_POOL.crypt).toHaveLength(11);
    expect(Object.keys(TASK_POOL.boss).sort()).toEqual(['cox', 'toa', 'tob']);
  });
  it('passes the event-rule task check, every id once, every activity known', () => {
    expect(validateRules({ ...DEFAULT_RULES, crypt: { ...DEFAULT_RULES.crypt, taskPool: all } })).toEqual([]);
    expect(new Set(all.map((t) => t.pool)).size).toBe(all.length);
    for (const t of all) if (t.activity) expect(ACTIVITIES.map((a) => a.id)).toContain(t.activity);
  });
  it('gives every line of a multi-boss room its boss; a pet fills its own line, or (a family task like gwd#1) the whole task', () => {
    for (const t of TASK_POOL.monster.filter(isMultiBoss)) {
      for (const group of t.options) for (const r of group) expect(r.boss, t.pool).toBeTruthy();
      const linePets = t.options.flat().some((r) => r.pet || r.pets);
      expect(linePets && !!(t.pet || t.pets), t.pool).toBe(false);
    }
  });
  it('never lets one drop tick two lines of an option (an item two lines share counts for one)', () => {
    for (const t of all)
      for (const group of t.options)
        for (const item of new Set(group.flatMap((r) => r.items))) {
          const owners = group.filter((r) => r.items.includes(item));
          if (owners.length < 2) continue;
          expect(owners.every((r) => !r.points && !r.distinct && !r.sources), `${t.pool}: ${item}`).toBe(true);
          const scores = lineScores(group, { [item.toLowerCase()]: 1 });
          expect(scores.reduce((a, b) => a + b, 0), `${t.pool}: ${item}`).toBe(1);
        }
  });
  it('names only real items: no simulated placeholders like "Easy unique 12" (Dink reports exact in-game names)', () => {
    for (const t of all) for (const i of t.options.flat().flatMap((r) => r.items)) expect(i, t.pool).not.toMatch(/\b(unique|item|piece|rare) \d+$/i);
  });
  it('counts clue tasks on the tier\'s real collection log (task-pool-03: 16 beginner, 131 easy, 115 medium items)', () => {
    const log = (id: string) => [...TASK_POOL.monster, ...TASK_POOL.crypt].find((t) => t.pool === id)!.options[0]![0]!;
    expect(log('clueb#1')).toMatchObject({ count: 9, distinct: true }); // owner 2026-11-02: 9 (was 10)
    expect(log('clueb#1').items).toHaveLength(16);
    expect(log('clueb#1').items).toContain('Mole slippers');
    expect(log('cluee#1').items).toHaveLength(131);
    expect(log('cluem#2').items).toHaveLength(115);
    expect(log('clueh#1').items).toContain('3rd Age platebody'); // the hard (Rare) table counts too, as in the sim
    expect(log('cluel#c1').items).toContain('Lava dragon mask');
  });
  it('names real pets, never a stand-in like "a Dagannoth Kings pet"', () => {
    for (const t of all) for (const pet of [...(t.pet ? [t.pet] : []), ...(t.pets ?? []), ...t.options.flat().flatMap((r) => [...(r.pet ? [r.pet] : []), ...(r.pets ?? [])])]) expect(pet, t.pool).not.toMatch(/^an? /);
  });
  it('wants its own pets', () => {
    for (const t of all) for (const pet of [...(t.pet ? [t.pet] : []), ...(t.pets ?? []), ...t.options.flat().flatMap((r) => [...(r.pet ? [r.pet] : []), ...(r.pets ?? [])])]) expect(taskWants(t, pet), `${t.pool}: ${pet}`).toBe(true);
  });
});
