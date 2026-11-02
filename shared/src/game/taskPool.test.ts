import { describe, expect, it } from 'vitest';
import { ACTIVITIES } from './ca.js';
import { isMultiBoss, lineScores, taskWants } from './engine.js';
import { DEFAULT_RULES, validateRules } from './rules.js';
import { TASK_POOL } from './taskPool.js';

const all = [...TASK_POOL.monster, ...TASK_POOL.crypt, ...Object.values(TASK_POOL.boss)];

describe('the task pool (task-pool-02)', () => {
  it('is the owner-approved pool without the clue tasks: 156 Monster Room tasks, about 60 of them multi-boss, 10 crypt tasks, 3 boss rooms', () => {
    expect(TASK_POOL.monster).toHaveLength(156);
    expect(TASK_POOL.monster.filter(isMultiBoss).length).toBeGreaterThanOrEqual(50);
    expect(TASK_POOL.crypt).toHaveLength(10);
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
  it('names real pets, never a stand-in like "a Dagannoth Kings pet"', () => {
    for (const t of all) for (const pet of [...(t.pet ? [t.pet] : []), ...(t.pets ?? []), ...t.options.flat().flatMap((r) => [...(r.pet ? [r.pet] : []), ...(r.pets ?? [])])]) expect(pet, t.pool).not.toMatch(/^an? /);
  });
  it('wants its own pets', () => {
    for (const t of all) for (const pet of [...(t.pet ? [t.pet] : []), ...(t.pets ?? []), ...t.options.flat().flatMap((r) => [...(r.pet ? [r.pet] : []), ...(r.pets ?? [])])]) expect(taskWants(t, pet), `${t.pool}: ${pet}`).toBe(true);
  });
});
