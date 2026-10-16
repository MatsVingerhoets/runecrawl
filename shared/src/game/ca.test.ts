import { describe, expect, it } from 'vitest';
import { ACTIVITIES, CA_IDS, CA_REGISTRY, caById, caEnabled, caFor, casCompletedBy, type CaDef, isoDurationSeconds, validateCaRegistry } from './ca.js';
import { DEFAULT_RULES, mergeRules, validateRules } from './rules.js';

const cg = caById('corrupted-gauntlet-speed-runner')!;
const broken = (patch: Partial<CaDef>) => validateCaRegistry([{ ...cg, ...patch }]);
const at = 'CA corrupted-gauntlet-speed-runner';

describe('Combat Achievement registry (ca-01)', () => {
  it('the owner\'s set validates (2026-10-15)', () => {
    expect(validateCaRegistry(CA_REGISTRY)).toEqual([]);
    expect(CA_REGISTRY.map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-runner', 'doom-racer', 'perfect-doom', 'showboating', 'its-dark-down-here', 'no-toppings-no-drinks-thanks', 'araxxor-speed-runner', 'fight-caves-speed-chaser', 'egniol-diet-ii', 'wolf-puncher-ii']);
    expect(CA_REGISTRY.every((d) => !d.ownerReview)).toBe(true);
    expect(new Set(CA_REGISTRY.map((d) => d.activity))).toEqual(new Set(ACTIVITIES.map((a) => a.id)));
  });

  it('keeps the wiki thresholds (OSRS Wiki combat_achievement bucket, 2026-10-15)', () => {
    const under = (id: string) => { const d = caById(id)!.detection; return d.mode === 'kill-time' ? d.underSeconds : null; };
    expect(under('corrupted-gauntlet-speed-runner')).toBe(365); // 6:05
    expect(under('fight-caves-speed-chaser')).toBe(1800); // 30 min
    expect(caById('araxxor-speed-runner')!.detection).toEqual({ mode: 'ca-unlock', taskName: 'Araxxor Speed-Runner' }); // 6 kills in 10:00, no single kill time
    expect(caById('showboating')!.detection).toEqual({ mode: 'ca-unlock', taskName: 'Showboating' });
  });

  it('rejects broken entries with a clear message', () => {
    expect(validateCaRegistry([cg, cg])).toContain(`${at}: duplicate id`);
    expect(broken({ activity: 'zulrahh' })).toContain(`${at}: unknown activity "zulrahh"`);
    expect(broken({ dungeonTier: 'prestige', contexts: ['prestige', 'monster-bonus'] })).toContain(`${at}: a prestige CA must never be a monster-room bonus`);
    expect(broken({ contexts: ['prestige'] })).toContain(`${at}: the prestige context needs dungeonTier "prestige"`);
    expect(broken({ detection: { mode: 'kill-time', boss: 'Corrupted Hunllef', underSeconds: 0 } })).toContain(`${at}: kill-time needs underSeconds > 0`);
    expect(broken({ detection: { mode: 'ca-unlock', taskName: ' ' } })).toContain(`${at}: ca-unlock needs a taskName`);
    expect(broken({ id: 'CG Speed' })).toContain('CA CG Speed: id must be kebab-case');
    expect(broken({ contexts: [] })).toContain(`${at}: needs at least one context`);
  });

  it('caFor: context, activity and tier narrow the list; prestige CAs are never a monster-room bonus', () => {
    expect(caFor(DEFAULT_RULES, { context: 'monster-bonus', activity: 'corrupted-gauntlet' }).map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-runner', 'egniol-diet-ii', 'wolf-puncher-ii']);
    expect(caFor(DEFAULT_RULES, { context: 'monster-bonus' }).some((d) => d.dungeonTier === 'prestige')).toBe(false);
    expect(caFor(DEFAULT_RULES, { context: 'prestige' }).map((d) => d.id)).toEqual(['showboating', 'its-dark-down-here']);
    expect(caFor(DEFAULT_RULES, { context: 'hall', tier: 'hard' }).map((d) => d.id)).toEqual(['no-toppings-no-drinks-thanks', 'fight-caves-speed-chaser']);
  });

  it('per event: ca.disabled removes a CA, disabling all leaves every context empty, and unknown ids are rejected', () => {
    const noVork = mergeRules(DEFAULT_RULES, { ca: { disabled: ['perfect-doom'] } });
    expect(caFor(noVork, { context: 'challenge-door' }).map((d) => d.id)).not.toContain('perfect-doom');
    expect(caFor(DEFAULT_RULES, { context: 'challenge-door' }).map((d) => d.id)).toContain('perfect-doom'); // the other event keeps it
    const none = mergeRules(DEFAULT_RULES, { ca: { disabled: [...CA_IDS] } });
    for (const context of ['monster-bonus', 'hall', 'challenge-door', 'prestige'] as const) expect(caFor(none, { context })).toEqual([]);
    expect(validateRules({ ca: { disabled: ['perfect-dooom'] } }, { partial: true })[0]).toMatch(/^ca\.disabled must be a list of /);
    expect(validateRules({ ca: { enabled: ['showboating'] } }, { partial: true })).toEqual([]);
    expect(validateRules(noVork)).toEqual([]);
  });

  it('a registry-disabled CA comes back through ca.enabled; ca.disabled wins over both', () => {
    const off = { ...cg, enabled: false };
    expect(caEnabled(DEFAULT_RULES, off)).toBe(false);
    expect(caEnabled(mergeRules(DEFAULT_RULES, { ca: { enabled: [cg.id] } }), off)).toBe(true);
    expect(caEnabled(mergeRules(DEFAULT_RULES, { ca: { enabled: [cg.id], disabled: [cg.id] } }), off)).toBe(false);
  });

  it('crypt / task pools only accept known activities', () => {
    const task = (activity: string) => ({ crypt: { taskPool: [{ title: 'x', activity, options: [[{ items: ['Bones'], count: 1 }]] }] } });
    expect(validateRules(task('yama'), { partial: true })).toEqual([]);
    expect(validateRules(task('zulrahh'), { partial: true })).toHaveLength(1);
  });
});

describe('CA detection (ca-03)', () => {
  it('reads ISO-8601 durations as Dink sends them', () => {
    expect(isoDurationSeconds('PT46M34S')).toBe(2794);
    expect(isoDurationSeconds('PT6M5.4S')).toBeCloseTo(365.4);
    expect(isoDurationSeconds('PT1H2M')).toBe(3720);
    expect(isoDurationSeconds('P1DT2H')).toBe(93600);
    expect(isoDurationSeconds('PT59S')).toBe(59);
    for (const bad of ['', 'PT', 'P1DT', '46:34', 'P1Y', 'PT-5S', 12, null, undefined]) expect(isoDurationSeconds(bad)).toBeNull();
  });

  it('a CA unlock matches by task name, case and spaces aside', () => {
    expect(casCompletedBy(DEFAULT_RULES, { kind: 'ca-unlock', task: 'doom racer' }).map((d) => d.id)).toEqual(['doom-racer']);
    expect(casCompletedBy(DEFAULT_RULES, { kind: 'ca-unlock', task: '  Perfect   Doom ' }).map((d) => d.id)).toEqual(['perfect-doom']);
    expect(casCompletedBy(DEFAULT_RULES, { kind: 'ca-unlock', task: 'Peach Conjurer' })).toEqual([]);
    expect(casCompletedBy(DEFAULT_RULES, { kind: 'ca-unlock', task: 'Corrupted Gauntlet Speed-Runner' })).toEqual([]); // a kill-time CA: the time decides, not the unlock
  });

  it('a kill matches by boss with a time strictly under the limit; no time, no match', () => {
    const kill = (boss: string, seconds: number | null) => casCompletedBy(DEFAULT_RULES, { kind: 'kill', boss, seconds }).map((d) => d.id);
    expect(kill('Corrupted Hunllef', 364.8)).toEqual(['corrupted-gauntlet-speed-runner']);
    expect(kill('corrupted hunllef', 365)).toEqual([]);
    expect(kill('Corrupted Hunllef', null)).toEqual([]);
    expect(kill('TzTok-Jad', 29 * 60 + 59)).toEqual(['fight-caves-speed-chaser']);
    expect(kill('TzTok-Jad', 30 * 60)).toEqual([]);
    expect(kill('Doom of Mokhaiotl', 10)).toEqual([]);
  });

  it('only CAs enabled for the event count', () => {
    const off = mergeRules(DEFAULT_RULES, { ca: { disabled: ['doom-racer'] } });
    expect(casCompletedBy(off, { kind: 'ca-unlock', task: 'Doom Racer' })).toEqual([]);
  });
});
