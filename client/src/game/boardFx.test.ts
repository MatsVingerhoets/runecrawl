import type { FeedEntry } from '@runecrawl/shared';
import { describe, expect, it } from 'vitest';
import { AURA_BACK, auraAlpha, auraBack, BLOCK_COLOR, BLOCK_MS, BREAK_FRAMES, BREAK_MS, blockStep, breakFrame, MIRROR_COLOR, MIRROR_ORBIT, mirrorOrbit, mirrorUp, PORT, PORT_MS, portStep, REVEAL, REVEAL_MS, revealedNow, revealMotes, revealStep, teleported, feedFx, shieldUp } from './boardFx';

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
  it("a reflection plays on the team whose Mirror Charm sent the item back", () => {
    expect(feedFx([entry('r', { outcome: 'reflected', onTeam: 'blue', mine: true })], new Set())).toEqual([{ id: 'r', kind: 'reflect', teamId: 'blue', color: MIRROR_COLOR }]);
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
  it('breathes between 0.8 and 1, and rests under reduced motion', () => {
    for (let t = 0; t < 5200; t += 130) { expect(auraAlpha(t)).toBeGreaterThanOrEqual(0.8 - 1e-9); expect(auraAlpha(t)).toBeLessThanOrEqual(1 + 1e-9); }
    expect(auraAlpha(700, true)).toBe(0.9);
  });
  it("plays Retro Diffusion's break frame by frame, once, and only fades under reduced motion", () => {
    expect(breakFrame(0)).toEqual({ frame: 0, alpha: 1 });
    const seen = new Set<number>();
    let last = -1;
    for (let t = 0; t < BREAK_MS; t += 10) { const f = breakFrame(t)!.frame; expect(f).toBeGreaterThanOrEqual(last); last = f; seen.add(f); }
    expect(seen.size).toBe(BREAK_FRAMES);
    expect(breakFrame(BREAK_MS - 1)!.frame).toBe(BREAK_FRAMES - 1);
    expect(breakFrame(BREAK_MS)).toBeNull();
    expect(breakFrame(450, true)).toEqual({ frame: 0, alpha: 0.5 });
  });
  it('the Mirror Charm floats only while one is held', () => {
    const fx = (icon: string) => ({ id: icon, type: 'protection', name: icon, icon, description: '', expiresOn: 'trigger' as const });
    expect(mirrorUp({ activeEffects: [fx('shield'), fx('mirror-charm')] })).toBe(true);
    expect(mirrorUp({ activeEffects: [fx('shield')] })).toBe(false);
  });
  it('the mirror circles the character: in front on the near half, behind on the far half, wider around a Shield', () => {
    const q = MIRROR_ORBIT.ms / 4;
    expect(mirrorOrbit(q).front).toBe(true);
    expect(mirrorOrbit(3 * q).front).toBe(false);
    for (let t = 0; t < MIRROR_ORBIT.ms; t += 50) {
      const a = mirrorOrbit(t), b = mirrorOrbit(t + 16);
      expect(Math.abs(a.x)).toBeLessThanOrEqual(MIRROR_ORBIT.rx);
      expect(Math.abs(b.x - a.x)).toBeLessThanOrEqual(1); // never more than a pixel per frame: no jumps
      expect(Math.abs(b.y - a.y)).toBeLessThanOrEqual(1);
    }
    expect(mirrorOrbit(0, false, true).x).toBe(MIRROR_ORBIT.wideRx);
    expect(mirrorOrbit(1234, true)).toEqual({ x: MIRROR_ORBIT.rx, y: 0, front: true });
  });
  it('the standing barrier stays away after a break, then returns', () => {
    expect(auraBack(0)).toBe(0);
    expect(auraBack(AURA_BACK.after)).toBe(0);
    expect(auraBack(AURA_BACK.after + AURA_BACK.over)).toBe(1);
    expect(auraBack(5000)).toBe(1);
  });
  it('a teleport is a room change with no corridor, never a first sighting or a walk', () => {
    expect(teleported('a', 'c', false)).toBe(true);
    expect(teleported('a', 'b', true)).toBe(false);
    expect(teleported('a', 'a', false)).toBe(false);
    expect(teleported(undefined, 'c', false)).toBe(false);
  });
  it('the teleport: the bubble closes around the character, both shrink to a point, and the reverse where it arrives', () => {
    const shrunk = PORT.formMs + PORT.shrinkMs, last = PORT.sizes.length - 1;
    expect(portStep(0)).toEqual({ at: 'from', frame: 0, glow: 0, scale: 1 });
    expect(portStep(PORT.formMs)).toEqual({ at: 'from', frame: 0, glow: 1, scale: 1 });
    expect(portStep(shrunk - 1)).toEqual({ at: 'from', frame: last, glow: 1, scale: PORT.sizes[last]! / PORT.sizes[0] });
    expect(portStep(shrunk)).toEqual({ at: 'to', frame: last, glow: 0, scale: 0 }); // between the spots: nothing drawn
    expect(portStep(shrunk + PORT.gapMs)).toMatchObject({ at: 'to', frame: last, glow: 1 });
    expect(portStep(shrunk + PORT.gapMs + PORT.shrinkMs - 1)).toEqual({ at: 'to', frame: 0, glow: 1, scale: 1 });
    expect(portStep(PORT_MS - 1)).toMatchObject({ at: 'to', frame: 0, scale: 1 });
    expect(portStep(PORT_MS - 1)!.glow).toBeLessThan(0.05);
    expect(portStep(PORT_MS)).toBeNull();
    const scales = Array.from({ length: shrunk }, (_, i) => portStep(i)!.scale);
    expect(scales.every((v, i) => i === 0 || v <= scales[i - 1]!)).toBe(true); // never grows on the way out
  });
  it('a reveal pulse plays for a room an item told the team about, never for a first draw or a walk', () => {
    expect(revealedNow('hidden', 'revealed')).toBe(true);
    expect(revealedNow('hidden', 'scouted')).toBe(true);
    expect(revealedNow('revealed', 'scouted')).toBe(true);
    expect(revealedNow(undefined, 'scouted')).toBe(false); // a reload
    expect(revealedNow('adjacent', 'revealed')).toBe(false); // walked away from it
    expect(revealedNow('hidden', 'adjacent')).toBe(false); // walked next to it
    expect(revealedNow('scouted', 'scouted')).toBe(false);
  });
  it('the ring spreads past the room\'s corners, the room stays lit for a good while, then settles', () => {
    expect(revealStep(0)).toMatchObject({ radius: 0, ring: 0, light: 1 }); // the ring fades in out of the centre
    expect(revealStep(REVEAL.ringMs * 0.3)!.ring).toBe(1);
    const radii = Array.from({ length: REVEAL.ringMs }, (_, i) => revealStep(i)!.radius);
    expect(radii.every((v, i) => i === 0 || v >= radii[i - 1]!)).toBe(true);
    // eased at both ends, yet never a crawl: 2-px steps of the ring are never more than 70 ms apart
    const stepAt = radii.map((v) => Math.floor(v / 2)), changes = stepAt.flatMap((v, i) => (i > 0 && v !== stepAt[i - 1] ? [i] : []));
    expect(Math.max(...changes.map((v, i) => v - (changes[i - 1] ?? 0)))).toBeLessThanOrEqual(70);
    expect(radii[100]! / 100).toBeLessThan(radii[REVEAL.ringMs / 2 + 50]! - radii[REVEAL.ringMs / 2 - 50]!) ; // slower off the centre than in mid-run
    expect(revealStep(REVEAL.ringMs)).toEqual({ radius: REVEAL.reach, ring: 0, wake: 0, light: 1 });
    // the wave's wake drags longest in mid-run and is short at both ends
    expect(revealStep(REVEAL.ringMs / 2)!.wake).toBeGreaterThan(revealStep(20)!.wake * 2);
    expect(revealStep(REVEAL.ringMs / 2)!.wake).toBeGreaterThan(revealStep(REVEAL.ringMs - 20)!.wake * 2);
    expect(revealStep(REVEAL.ringMs / 2)!.wake).toBeLessThan(REVEAL.echoGap); // the wake never reaches the ripple that follows
    expect(REVEAL.reach).toBeGreaterThan(Math.hypot(80, 80)); // the whole 160-px room is inside the ring at the end
    expect(revealStep(REVEAL.ringMs + REVEAL.holdMs - 1)!.light).toBe(1);
    expect(REVEAL.holdMs).toBeGreaterThanOrEqual(4000); // owner 2026-11-25: "visible for a while longer"
    expect(revealStep(REVEAL_MS - 1)!.light).toBeLessThan(0.01);
    expect(revealStep(REVEAL_MS)).toBeNull();
  });
  it('motes rise inside the room while it is lit, move smoothly, and are gone before the light is', () => {
    expect(revealMotes(7, 0)).toEqual([]);
    const mid = revealMotes(7, REVEAL.ringMs + 2000);
    expect(mid.length).toBeGreaterThan(REVEAL.motes / 2);
    for (const m of mid) { expect(Math.abs(m.x)).toBeLessThan(76); expect(Math.abs(m.y)).toBeLessThan(76); expect(m.alpha).toBeGreaterThanOrEqual(0); expect(m.alpha).toBeLessThanOrEqual(1); }
    expect(revealMotes(7, REVEAL.ringMs + 2000)).toEqual(mid); // repeatable
    expect(revealMotes(7, REVEAL_MS - REVEAL.settleMs * 0.45)).toEqual([]);
    // no mote is born or dies at full strength (no popping)
    for (let t = 0; t < REVEAL_MS; t += 16) for (const m of revealMotes(3, t)) if (m.alpha > 0.5) expect(revealMotes(3, t + 16).length).toBeGreaterThan(0);
  });
});

describe('gate unlock v2 (sys-15b)', () => {
  it('plays the own team\'s rune / Null Shard uses on a barrier, never a rival\'s', () => {
    const base = { at: '2026-11-26T10:00:00Z', kind: 'item' as const, text: '', outcome: 'applied', byTeam: 'me' };
    const fx = feedFx([
      { ...base, id: 'a', item: 'rune:vault', mine: true, gate: { to: 'r2', open: true } },
      { ...base, id: 'b', item: 'null-shard', mine: true, outcome: 'no-effect', gate: { to: 'r2', open: false } },
      { ...base, id: 'c', item: 'rune:vault', mine: false, byTeam: 'them', gate: { to: 'r9', open: true } },
    ], new Set());
    expect(fx.map((f) => [f.id, f.kind, f.gate?.open])).toEqual([['b', 'gate', false], ['a', 'gate', true]]);
  });
  it('out, then the glow loop, then the shatter (item pops) or the break (the item is the animation)', async () => {
    const { GATE, GATE_HIT_MS, GATE_MS, gateStep } = await import('./boardFx');
    expect(gateStep(GATE.outMs / 2, true)).toMatchObject({ glow: null, item: 1, frame: null });
    expect(gateStep(GATE.outMs + 1, true)).toMatchObject({ out: null, glow: 0, frame: null });
    expect(gateStep(GATE_HIT_MS + 1, true)).toMatchObject({ glow: null, frame: 0 });
    expect(gateStep(GATE_HIT_MS + GATE.popMs, true)!.item).toBe(0);
    expect(gateStep(GATE_HIT_MS + 1, false)!.item).toBe(0);
    expect(gateStep(GATE_MS - 1, false)!.frame).toBe(GATE.frames - 1);
    expect(gateStep(GATE_MS - 1, false)!.fxAlpha).toBe(1); // the sheets fade themselves
    expect(gateStep(GATE_MS, true)).toBeNull();
  });
  it('the launch: pops out of the hands, dips, flies past the hanging point, settles back onto it', async () => {
    const { GATE, gateItemPose } = await import('./boardFx');
    const from = { x: 0, y: 0 }, bar = { x: 100, y: 0 }, hang = { x: 100 * GATE.hoverAt, y: -GATE.rise };
    expect(gateItemPose(from, bar, 0)).toMatchObject({ x: 0, y: 0, scale: 0 });
    expect(Math.max(...Array.from({ length: GATE.popInMs }, (_, t) => gateItemPose(from, bar, t).scale))).toBeGreaterThan(1); // the pop overshoots in size
    expect(gateItemPose(from, bar, GATE.popInMs - 1).y).toBeGreaterThan(GATE.dip - 1); // anticipation: down first
    const end = gateItemPose(from, bar, GATE.popInMs + GATE.flightMs);
    expect(end.x).toBeGreaterThan(hang.x); // past the hanging point
    const rest = gateItemPose(from, bar, GATE.outMs);
    expect(rest.x).toBeCloseTo(hang.x);
    expect(rest.y).toBeCloseTo(hang.y);
    // slow in and out: the middle of the flight covers more ground per ms than its ends
    const at = (t: number) => gateItemPose(from, bar, GATE.popInMs + t).x;
    expect(at(GATE.flightMs / 2 + 10) - at(GATE.flightMs / 2 - 10)).toBeGreaterThan(3 * (at(20) - at(0)));
  });
  it('a given hanging point (a front-facing barrier south of the hero) is where it settles', async () => {
    const { GATE, gateItemPose } = await import('./boardFx');
    const hover = { x: 0, y: 90 }, rest = gateItemPose({ x: 0, y: 0 }, { x: 0, y: 98 }, GATE.outMs, hover);
    expect(rest.x).toBeCloseTo(0);
    expect(rest.y).toBeCloseTo(90);
  });
});
