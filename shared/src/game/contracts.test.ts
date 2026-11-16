import { describe, expect, it } from 'vitest';
import { taskComplete, taskWants } from './engine.js';
import { CONTRACT_POOL, contractById, contractDropTask, contractMinutes, contractPool, drawContractOffer, validateContractPool, type ContractTask } from './contracts.js';
import { DEFAULT_RULES, validateRules } from './rules.js';
import { resolveEventRules } from './rewards.js';
import { seededRng } from './rng.js';

const rules = DEFAULT_RULES;
const withContract = (c: Partial<typeof rules.contract>) => ({ ...rules, contract: { ...rules.contract, ...c } });

describe('Blood Contract pool (contract-01)', () => {
  it('the built-in pool is valid under the default rules', () => expect(validateContractPool(rules)).toEqual([]));
  it('every task is about two hours for a team of 4 (owner 2026-11-16)', () => {
    for (const t of CONTRACT_POOL) {
      expect(contractMinutes(t), t.id).toBeGreaterThanOrEqual(105);
      expect(contractMinutes(t), t.id).toBeLessThanOrEqual(135);
    }
  });
  it('sizes a task from its count, the kill rate, 1.5× real time and 4 players', () => {
    expect(contractMinutes({ count: 250, kph: 46 })).toBe(122); // 250 × 1.5 ÷ 46 ÷ 4 h
    expect(contractMinutes({ count: 50, kph: 46 })).toBe(24); // the old "Kill 50 Zulrah" is far too small now
  });
  it('each task is a kill requirement on its boss as Dink names it', () => {
    const zulrah = contractDropTask(contractById('zulrah')!);
    expect(zulrah.options).toEqual([[{ items: ['kill:Zulrah'], count: 250 }]]);
    expect(taskWants(zulrah, 'kill:zulrah')).toBe(true);
    expect(taskComplete(zulrah, { 'kill:zulrah': 249 })).toBe(false);
    expect(taskComplete(zulrah, { 'kill:zulrah': 250 })).toBe(true);
    expect(contractDropTask(contractById('barrows')!).options[0]![0]!.items).toEqual(['kill:Barrows']);
    expect(contractDropTask(contractById('corrupted-gauntlet')!).options[0]![0]!.items).toEqual(['kill:Corrupted Hunllef']);
  });
  it('titles say what to do', () => {
    expect(contractById('zulrah')!.title).toBe('Kill Zulrah 250 times');
    expect(contractById('kq')!.title).toBe('Kill the Kalphite Queen 290 times');
    expect(contractById('barrows')!.title).toBe('Open 120 Barrows chests');
  });
  it('rejects duplicates, bad counts, sizes outside the band and prestige activities', () => {
    const base: ContractTask = { id: 'x', title: 'Kill X 100 times', activity: 'x', boss: 'X', count: 100, kph: 20 };
    const errs = (pool: ContractTask[]) => validateContractPool(withContract({ offerSize: 1 }), pool);
    expect(errs([base, { ...base, activity: 'y' }])).toContain('contract x: duplicate id');
    expect(errs([{ ...base, count: 0 }])).toContain('contract x: count must be a whole number of 1 or more');
    expect(errs([{ ...base, count: 10 }])[0]).toMatch(/contract x: \d+ min for a team is outside 90–150/);
    expect(errs([{ ...base, activity: 'fortis-colosseum' }])).toContain('contract x: fortis-colosseum is a prestige activity');
    expect(errs([{ ...base, boss: ' ' }])).toContain('contract x: needs the boss as Dink names it');
    expect(errs([{ ...base, count: 112 }])).toEqual([]); // 112 × 1.5 ÷ 20 ÷ 4 h = 126 min
  });
  it('needs enough different activities to fill one offer', () => {
    const one: ContractTask = { id: 'x', title: 't', activity: 'x', boss: 'X', count: 112, kph: 20 };
    expect(validateContractPool(rules, [one, { ...one, id: 'x2' }, { ...one, id: 'x3' }])).toContain('contract: needs 3 enabled tasks with different activities');
  });
});

describe('per-event control (rules.contract)', () => {
  it('disabled tasks leave the pool and are never drawn', () => {
    const r = withContract({ disabled: ['zulrah', 'vorkath'] });
    expect(contractPool(r).map((t) => t.id)).not.toContain('zulrah');
    for (let seed = 0; seed < 200; seed++) expect(drawContractOffer(r, seededRng('s', seed)).map((t) => t.id)).not.toEqual(expect.arrayContaining(['zulrah']));
  });
  it('an event override merges and validates through the rules loader', () => {
    expect(resolveEventRules({ contract: { disabled: ['zulrah'] } }).contract).toMatchObject({ disabled: ['zulrah'], offerSize: 3, targetMinutes: [90, 150] });
    expect(validateRules({ contract: { disabled: ['nope'] } }, { partial: true }).join()).toMatch(/contract\.disabled/);
    expect(validateRules(withContract({ targetMinutes: [30, 60] })).join()).toMatch(/contract\.targetMinutes \[30, 60\] leaves out zulrah \(122 min\)/);
    expect(validateRules(withContract({ disabled: CONTRACT_POOL.slice(2).map((t) => t.id) })).join()).toMatch(/fewer than contract\.offerSize \(3\)/);
    expect(validateRules(rules)).toEqual([]);
  });
});

describe('drawing an offer', () => {
  it('three different tasks with three different activities', () => {
    for (let seed = 0; seed < 300; seed++) {
      const offer = drawContractOffer(rules, seededRng('event', 'team', seed));
      expect(offer).toHaveLength(3);
      expect(new Set(offer.map((t) => t.activity)).size).toBe(3);
    }
  });
  it('the same seed gives the same offer; another seed another one', () => {
    const ids = (seed: number) => drawContractOffer(rules, seededRng('event', 'team', seed)).map((t) => t.id);
    expect(ids(7)).toEqual(ids(7));
    expect(new Set(Array.from({ length: 40 }, (_, k) => ids(k).join())).size).toBeGreaterThan(20);
  });
  it('every task of the pool comes up over many seeds', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed++) for (const t of drawContractOffer(rules, seededRng('x', seed))) seen.add(t.id);
    expect(seen.size).toBe(CONTRACT_POOL.length);
  });
  it('offerSize is honoured', () => expect(drawContractOffer(withContract({ offerSize: 5 }), seededRng('a'))).toHaveLength(5));
});
