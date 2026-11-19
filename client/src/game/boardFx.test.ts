import type { FeedEntry } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { AURA_BACK, auraAlpha, auraBack, BLOCK_COLOR, BLOCK_MS, BREAK_HIT_MS, BREAK_MS, blockStep, breakStep, feedFx, shieldUp } from './boardFx';

const entry = (id: string, over: Partial<FeedEntry>): FeedEntry => ({ id, at: '2026-11-19T10:00:00Z', kind: 'item', text: 't', mine: false, ...over });

describe('feedFx (sys-15: which new feed entries play on the board)', () => {
  const feed = [
    entry('c', { outcome: 'blocked:portal-anchor', onTeam: 'blue', mine: true }),
    entry('b', { outcome: 'applied', onTeam: 'blue' }),
    entry('a', { outcome: 'blocked:shield', onTeam: 'me' }),
  ];
  it('a block plays on the protected team, in the order things happened, the own uses included', () => {
    expect(feedFx(feed, new Set())).toEqual([
      { id: 'a', kind: 'break', teamId: 'me', color: BLOCK_COLOR['blocked:shield'] },
      { id: 'c', kind: 'block', teamId: 'blue', color: BLOCK_COLOR['blocked:portal-anchor'] },
    ]);
  });
  it('plays each entry once and nothing on a reload (every id already seen)', () => {
    expect(feedFx(feed, new Set(['a']))).toEqual([{ id: 'c', kind: 'block', teamId: 'blue', color: BLOCK_COLOR['blocked:portal-anchor'] }]);
    expect(feedFx(feed, new Set(['a', 'b', 'c']))).toEqual([]);
  });
  it('an entry that names no team, or is no item use, plays nothing', () => {
    expect(feedFx([entry('x', { outcome: 'blocked:shield' }), entry('y', { kind: 'boss', outcome: 'blocked:shield', onTeam: 'me' })], new Set())).toEqual([]);
  });
});

describe('blockStep (the barrier over time)', () => {
  it('snaps up with a white hit, holds, then fades; the floor ripple runs outward', () => {
    expect(blockStep(0)).toMatchObject({ flash: 1, dome: { alpha: 1, size: 0.86 }, ring: { at: 0 } });
    const mid = blockStep(300)!;
    expect(mid.flash).toBe(0);
    expect(mid.dome).toEqual({ alpha: 1, size: 1 });
    expect(mid.ring.at).toBeGreaterThan(0.5);
    const late = blockStep(800)!;
    expect(late.dome.alpha).toBeLessThan(0.3);
    expect(late.ring.alpha).toBeLessThan(0.15);
    expect(blockStep(BLOCK_MS)).toBeNull();
    expect(blockStep(-1)).toBeNull();
  });
  it('reduced motion: nothing moves, the barrier only fades', () => {
    expect(blockStep(0, true)).toEqual({ flash: 0, dome: { alpha: 1, size: 1 }, ring: { at: 0, alpha: 0 } });
    expect(blockStep(700, true)!.dome.size).toBe(1);
  });
});

describe('the Shield: standing barrier and its break (owner 2026-11-19)', () => {
  it('stands while the team holds a Shield, and only then', () => {
    const fx = (icon: string) => ({ id: icon, type: 'protection', name: icon, icon, description: '', expiresOn: 'trigger' as const });
    expect(shieldUp({ activeEffects: [fx('mirror-charm'), fx('shield')] })).toBe(true);
    expect(shieldUp({ activeEffects: [fx('portal-anchor')] })).toBe(false);
    expect(shieldUp({})).toBe(false);
  });
  it('breathes between 0.55 and 0.95, and rests under reduced motion', () => {
    for (let t = 0; t < 5200; t += 130) { expect(auraAlpha(t)).toBeGreaterThanOrEqual(0.55 - 1e-9); expect(auraAlpha(t)).toBeLessThanOrEqual(0.95 + 1e-9); }
    expect(auraAlpha(700, true)).toBe(0.75);
  });
  it('takes the hit whole, then flies apart, falls and fades', () => {
    expect(breakStep(0)).toEqual({ flash: 1, apart: 0, drop: 0, alpha: 1 });
    expect(breakStep(BREAK_HIT_MS - 1)!.apart).toBe(0);
    const mid = breakStep(450)!, late = breakStep(850)!;
    expect(mid.flash).toBe(0);
    expect(mid.apart).toBeGreaterThan(0.6);
    expect(late.apart).toBeGreaterThan(mid.apart);
    expect(late.drop).toBeGreaterThan(mid.drop);
    expect(late.alpha).toBeLessThan(0.15);
    expect(breakStep(BREAK_MS)).toBeNull();
    expect(breakStep(450, true)).toEqual({ flash: 0, apart: 0, drop: 0, alpha: 0.5 });
  });
  it('the standing barrier stays away after a break, then returns', () => {
    expect(auraBack(0)).toBe(0);
    expect(auraBack(AURA_BACK.after)).toBe(0);
    expect(auraBack(AURA_BACK.after + AURA_BACK.over)).toBe(1);
    expect(auraBack(5000)).toBe(1);
  });
});
