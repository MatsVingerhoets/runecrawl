import { describe, expect, it } from 'vitest';
import { ACTIVITIES, CA_IDS, CA_REGISTRY, caById, caEnabled, caFor, type CaDef, validateCaRegistry } from './ca.js';
import { DEFAULT_RULES, mergeRules, validateRules } from './rules.js';

const zulrah = CA_REGISTRY[0]!;
const broken = (patch: Partial<CaDef>) => validateCaRegistry([{ ...zulrah, ...patch }]);

describe('Combat Achievement registry (ca-01)', () => {
  it('the starter set validates and waits for the owner', () => {
    expect(validateCaRegistry(CA_REGISTRY)).toEqual([]);
    expect(CA_REGISTRY).toHaveLength(9);
    expect(CA_REGISTRY.filter((d) => !d.ownerReview).map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-runner', 'doom-racer', 'perfect-doom']); // owner 2026-10-15
    expect(new Set(CA_REGISTRY.map((d) => d.activity))).toEqual(new Set(ACTIVITIES.map((a) => a.id)));
  });

  it('keeps the wiki thresholds (OSRS Wiki combat_achievement bucket, 2026-10-15)', () => {
    const under = (id: string) => { const d = caById(id)!.detection; return d.mode === 'kill-time' ? d.underSeconds : null; };
    expect(under('zulrah-speed-trialist')).toBe(80); // 1:20
    expect(under('vorkath-speed-chaser')).toBe(75); // 1:15
    expect(under('corrupted-gauntlet-speed-chaser')).toBe(425); // 7:05
    expect(under('corrupted-gauntlet-speed-runner')).toBe(365); // 6:05
    expect(under('vorkath-speed-runner')).toBe(54);
    expect(CA_REGISTRY.some((d) => d.activity === 'inferno')).toBe(false); // owner 2026-10-15: no Inferno CAs
    expect(caById('perfect-zulrah')!.detection).toEqual({ mode: 'ca-unlock', taskName: 'Perfect Zulrah' });
    expect(caById('its-dark-down-here')!.detection).toEqual({ mode: 'ca-unlock', taskName: "It's Dark Down Here" });
  });

  it('rejects broken entries with a clear message', () => {
    expect(validateCaRegistry([zulrah, zulrah])).toContain('CA zulrah-speed-trialist: duplicate id');
    expect(broken({ activity: 'zulrahh' })).toContain('CA zulrah-speed-trialist: unknown activity "zulrahh"');
    expect(broken({ dungeonTier: 'prestige', contexts: ['prestige', 'monster-bonus'] })).toContain('CA zulrah-speed-trialist: a prestige CA must never be a monster-room bonus');
    expect(broken({ contexts: ['prestige'] })).toContain('CA zulrah-speed-trialist: the prestige context needs dungeonTier "prestige"');
    expect(broken({ detection: { mode: 'kill-time', boss: 'Zulrah', underSeconds: 0 } })).toContain('CA zulrah-speed-trialist: kill-time needs underSeconds > 0');
    expect(broken({ detection: { mode: 'ca-unlock', taskName: ' ' } })).toContain('CA zulrah-speed-trialist: ca-unlock needs a taskName');
    expect(broken({ id: 'Zulrah Speed' })).toContain('CA Zulrah Speed: id must be kebab-case');
    expect(broken({ contexts: [] })).toContain('CA zulrah-speed-trialist: needs at least one context');
  });

  it('caFor: the monster-room bonus for the Corrupted Gauntlet is the Speed-Chaser and Speed-Runner, never a prestige CA', () => {
    expect(caFor(DEFAULT_RULES, { context: 'monster-bonus', activity: 'corrupted-gauntlet' }).map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-chaser', 'corrupted-gauntlet-speed-runner']);
    expect(caFor(DEFAULT_RULES, { context: 'monster-bonus' }).some((d) => d.dungeonTier === 'prestige')).toBe(false);
    expect(caFor(DEFAULT_RULES, { context: 'prestige' }).map((d) => d.id)).toEqual(['its-dark-down-here']);
    expect(caFor(DEFAULT_RULES, { context: 'hall', tier: 'extreme' }).map((d) => d.id)).toEqual(['corrupted-gauntlet-speed-runner', 'vorkath-speed-runner', 'doom-racer', 'perfect-doom']);
  });

  it('per event: ca.disabled removes a CA, disabling all leaves every context empty, and unknown ids are rejected', () => {
    const noVork = mergeRules(DEFAULT_RULES, { ca: { disabled: ['vorkath-speed-runner'] } });
    expect(caFor(noVork, { context: 'challenge-door' }).map((d) => d.id)).not.toContain('vorkath-speed-runner');
    expect(caFor(DEFAULT_RULES, { context: 'challenge-door' }).map((d) => d.id)).toContain('vorkath-speed-runner'); // the other event keeps it
    const none = mergeRules(DEFAULT_RULES, { ca: { disabled: [...CA_IDS] } });
    for (const context of ['monster-bonus', 'hall', 'challenge-door', 'prestige'] as const) expect(caFor(none, { context })).toEqual([]);
    expect(validateRules({ ca: { disabled: ['vorkath-speed-runer'] } }, { partial: true })[0]).toMatch(/^ca\.disabled must be a list of /);
    expect(validateRules({ ca: { enabled: ['its-dark-down-here'] } }, { partial: true })).toEqual([]);
    expect(validateRules(noVork)).toEqual([]);
  });

  it('a registry-disabled CA comes back through ca.enabled; ca.disabled wins over both', () => {
    const off = { ...zulrah, enabled: false };
    expect(caEnabled(DEFAULT_RULES, off)).toBe(false);
    expect(caEnabled(mergeRules(DEFAULT_RULES, { ca: { enabled: [zulrah.id] } }), off)).toBe(true);
    expect(caEnabled(mergeRules(DEFAULT_RULES, { ca: { enabled: [zulrah.id], disabled: [zulrah.id] } }), off)).toBe(false);
  });

  it('crypt / task pools only accept known activities', () => {
    const task = (activity: string) => ({ crypt: { taskPool: [{ title: 'x', activity, options: [[{ items: ['Bones'], count: 1 }]] }] } });
    expect(validateRules(task('zulrah'), { partial: true })).toEqual([]);
    expect(validateRules(task('zulrahh'), { partial: true })).toHaveLength(1);
  });
});
