import { describe, expect, it } from 'vitest';
import { ACTIVITIES, CA_IDS, CA_REGISTRY, caById, caEnabled, caFor, type CaDef, validateCaRegistry } from './ca.js';
import { DEFAULT_RULES, mergeRules, validateRules } from './rules.js';

const cg = caById('corrupted-gauntlet-speed-runner')!;
const broken = (patch: Partial<CaDef>) => validateCaRegistry([{ ...cg, ...patch }]);
const at = 'CA corrupted-gauntlet-speed-runner';

describe('Combat Achievement registry (ca-01)', () => {
  it('the owner\'s set validates (2026-10-15)', () => {
    expect(validateCaRegistry(CA_REGISTRY)).toEqual([]);
    expect(CA_REGISTRY.map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-runner', 'doom-racer', 'perfect-doom', 'showboating', 'no-toppings-no-drinks-thanks', 'araxxor-speed-runner', 'fight-caves-speed-chaser', 'egniol-diet-ii', 'wolf-puncher-ii']);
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
    expect(caFor(DEFAULT_RULES, { context: 'prestige' }).map((d) => d.id)).toEqual(['showboating']);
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
