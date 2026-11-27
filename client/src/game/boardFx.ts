import type { FeedEntry, TeamView } from '@runecrawl/shared';

/**
 * Board feedback for item effects (sys-15): short one-shot effects the board plays on a team's character. Pure rules
 * here (which feed entries become which effect, and the effect's shape over time), so they are tested without a canvas;
 * PixiBoard.tsx only draws what `blockStep` says.
 */
export interface BoardFx {
  /** Unique per effect: the board plays each id once. */
  id: string;
  /** Effect 1 (sys-15): a protection stopped a hostile item. `block`: a barrier snaps up and fades (Portal Anchor).
   * `break`: the Shield's standing barrier takes the hit and shatters (owner 2026-11-19).
   * `reflect`: the Mirror Charm sent a hostile item back — the floating mirror flashes and is gone (owner 2026-11-20). */
  kind: 'block' | 'break' | 'reflect' | 'gate';
  /** The team whose character shows it. The board draws it only while that character is in sight (never a ghost). */
  teamId: string;
  color: number;
  /** `gate` (sys-15b): the item thrown, the room beyond the barrier, and whether the barrier broke. */
  gate?: { item: string; to: string; open: boolean };
}

/** The protections' own colours: the Shield's blue steel, the Portal Anchor's violet (their item icons). */
export const BLOCK_COLOR: Record<string, number> = { 'blocked:shield': 0x5aa8ff, 'blocked:portal-anchor': 0xb07cff };

/** The Mirror Charm's silver-violet (its item icon). */
export const MIRROR_COLOR = 0xc9b8ff;

/**
 * The effects of the feed entries that are new since `seen` (ids). Unlike the toast, the team's own uses count too: the
 * caster watches their item bounce off. An entry without a team to show it on (`onTeam`) plays nothing. On the first
 * feed of a page load the caller passes every id as seen, so nothing replays on reload.
 */
export function feedFx(feed: readonly FeedEntry[], seen: ReadonlySet<string>): BoardFx[] {
  return feed
    .filter((e) => !seen.has(e.id) && e.kind === 'item' && !!e.onTeam && e.outcome !== undefined && (e.outcome === 'reflected' || BLOCK_COLOR[e.outcome] !== undefined))
    .map((e): BoardFx => ({ id: e.id, kind: e.outcome === 'reflected' ? ('reflect' as const) : e.outcome === 'blocked:shield' ? ('break' as const) : ('block' as const), teamId: e.onTeam!, color: BLOCK_COLOR[e.outcome!] ?? MIRROR_COLOR }))
    .concat(gateFx(feed, seen))
    .reverse(); // the feed is newest first: play in the order things happened
}

/** sys-15b: the own team's rune / Null Shard uses on a barrier (newest first, like the feed). */
function gateFx(feed: readonly FeedEntry[], seen: ReadonlySet<string>): BoardFx[] {
  return feed
    .filter((e) => !seen.has(e.id) && e.kind === 'item' && e.mine && !!e.gate && !!e.byTeam && !!e.item)
    .map((e) => ({ id: e.id, kind: 'gate' as const, teamId: e.byTeam!, color: 0, gate: { item: e.item!, to: e.gate!.to, open: e.gate!.open } }));
}

/** How long a block shows. */
export const BLOCK_MS = 900;

/**
 * The block effect at `t` ms (null once over): a barrier snaps up around the character and fades.
 *  - `flash`: the white hit, strongest at once, gone after 140 ms;
 *  - `dome`: the barrier's own alpha and its size (1 = at rest; it starts a little small and settles);
 *  - `ring`: a ripple on the floor running outward from the feet (0 → 1) while it fades.
 * `still` (reduced motion): no growth and no ripple, only the barrier fading.
 */
export function blockStep(t: number, still = false): { flash: number; dome: { alpha: number; size: number }; ring: { at: number; alpha: number } } | null {
  if (t < 0 || t >= BLOCK_MS) return null;
  const p = t / BLOCK_MS, out = 1 - (1 - p) * (1 - p);
  const hold = p < 0.35 ? 1 : 1 - (p - 0.35) / 0.65;
  return {
    flash: still ? 0 : Math.max(0, 1 - t / 140),
    dome: { alpha: hold, size: still ? 1 : 0.86 + 0.14 * Math.min(1, t / 120) },
    ring: still ? { at: 0, alpha: 0 } : { at: out, alpha: (1 - p) * 0.9 },
  };
}

/** The Shield's colour, for its standing barrier. */
export const SHIELD_COLOR = BLOCK_COLOR['blocked:shield']!;

/** Owner 2026-11-19: while the team holds a Shield, its barrier stands around the character (own team only: the view
 * carries no rival's protections, so the board cannot tell a rival what a team is holding). */
export const shieldUp = (view: Pick<TeamView, 'activeEffects'>): boolean => !!view.activeEffects?.some((e) => e.icon === 'shield');

/** The own team holds a Mirror Charm: the mirror floats around its character (owner 2026-11-20). */
export const mirrorUp = (view: Pick<TeamView, 'activeEffects'>): boolean => !!view.activeEffects?.some((e) => e.icon === 'mirror-charm');

/** One trip of the floating mirror around the character, and its path: a flat ring seen from the front (world units). */
export const MIRROR_ORBIT = { ms: 6000, rx: 22, ry: 5, wideRx: 33, wideRy: 7, bob: 2, bobMs: 2000 } as const;
/**
 * Where the floating mirror is at `now`, relative to the character's middle: it circles on a flat ring, passing in front
 * of the character on the near half (`front`) and behind it on the far half, with a slow rise and fall.
 * `wide`: the Shield's bubble stands too, so the ring runs outside the glass. `still` (reduced motion): it rests at the
 * character's side, in front.
 */
export function mirrorOrbit(now: number, still = false, wide = false): { x: number; y: number; front: boolean } {
  const rx = wide ? MIRROR_ORBIT.wideRx : MIRROR_ORBIT.rx, ry = wide ? MIRROR_ORBIT.wideRy : MIRROR_ORBIT.ry;
  if (still) return { x: rx, y: 0, front: true };
  const a = (now / MIRROR_ORBIT.ms) * Math.PI * 2, bob = Math.sin((now / MIRROR_ORBIT.bobMs) * Math.PI * 2) * MIRROR_ORBIT.bob;
  return { x: Math.round(Math.cos(a) * rx), y: Math.round(Math.sin(a) * ry + bob), front: Math.sin(a) >= 0 };
}

/** The standing barrier breathes slowly (alpha only, nothing moves); still under reduced motion. */
export const AURA_PULSE_MS = 2600;
export const auraAlpha = (now: number, still = false): number => (still ? 0.9 : 0.9 + 0.1 * Math.sin((now / AURA_PULSE_MS) * Math.PI * 2));

/** How long the break shows. */
export const BREAK_MS = 900;
/** After a break the standing barrier stays away this long, then comes back over `over` ms when another Shield is held. */
export const AURA_BACK = { after: 600, over: 300 } as const;

/** Retro Diffusion's break animation: how many frames its sheet holds (4 × 2, 64 px each). */
export const BREAK_FRAMES = 8;
/** Which frame of the break shows at `t` ms (null once over), spread evenly over `BREAK_MS`. `still` (reduced motion): the whole barrier (frame 0) only fades. */
export function breakFrame(t: number, still = false): { frame: number; alpha: number } | null {
  if (t < 0 || t >= BREAK_MS) return null;
  return still ? { frame: 0, alpha: 1 - t / BREAK_MS } : { frame: Math.min(BREAK_FRAMES - 1, Math.floor((t / BREAK_MS) * BREAK_FRAMES)), alpha: 1 };
}

/** The standing barrier's share of its alpha `since` ms after its team's last break (hidden, then back). */
export const auraBack = (since: number): number => Math.max(0, Math.min(1, (since - AURA_BACK.after) / AURA_BACK.over));

/**
 * sys-15b, teleports (Random Teleport, Recall Stone, Swap Stone, a portal): a character the viewer was looking at is
 * now in another room with no corridor between the two — it did not walk there. Never for a first sighting (`prevRoom`
 * unknown): a character coming into view tells nothing about where it came from.
 */
export const teleported = (prevRoom: string | undefined, room: string, corridor: boolean): boolean => !!prevRoom && prevRoom !== room && !corridor;

/**
 * sys-15b, the teleport (owner 2026-11-20: "use the OSRS teleport animation"): a see-through pink bubble closes around the
 * character, shrinks to a point with the character inside it, and the same in reverse where it arrives. `sizes` is the
 * bubble's width in each of Retro Diffusion's 8 frames — the character is scaled by the same amount.
 */
export const PORT = { formMs: 160, shrinkMs: 640, gapMs: 100, alpha: 0.62, sizes: [54, 50, 44, 38, 29, 20, 12, 3] } as const;
export const PORT_MS = 2 * (PORT.formMs + PORT.shrinkMs) + PORT.gapMs;
/**
 * The teleport at `t` ms (null once over): `at` is where bubble and character are drawn (the spot it left, then the new
 * one), `frame` the bubble's frame, `glow` how much of the bubble shows (it fades in around the character and off it
 * again), `scale` the character's size (0: not drawn, between the two spots).
 */
export function portStep(t: number): { at: 'from' | 'to'; frame: number; glow: number; scale: number } | null {
  if (t < 0 || t >= PORT_MS) return null;
  const n = PORT.sizes.length, size = (f: number) => PORT.sizes[f]! / PORT.sizes[0];
  const frameAt = (u: number) => Math.min(n - 1, Math.floor((u / PORT.shrinkMs) * n));
  if (t < PORT.formMs) return { at: 'from', frame: 0, glow: t / PORT.formMs, scale: 1 };
  t -= PORT.formMs;
  if (t < PORT.shrinkMs) { const frame = frameAt(t); return { at: 'from', frame, glow: 1, scale: size(frame) }; }
  t -= PORT.shrinkMs;
  if (t < PORT.gapMs) return { at: 'to', frame: n - 1, glow: 0, scale: 0 };
  t -= PORT.gapMs;
  if (t < PORT.shrinkMs) { const frame = n - 1 - frameAt(t); return { at: 'to', frame, glow: 1, scale: size(frame) }; }
  return { at: 'to', frame: 0, glow: 1 - (t - PORT.shrinkMs) / PORT.formMs, scale: 1 };
}

/**
 * sys-15b, the reveal pulse (owner 2026-11-21 picked Retro Diffusion's golden eye): a room an item just told the team
 * about — it came out of the mist as a known room (`revealed` / `scouted`), or a known room out of view got its content
 * shown (`revealed` → `scouted`). Never for a first draw (`prev` unknown: a reload tells nothing new), and never for
 * rooms that change by walking (those turn `adjacent` / `visible` / `discovered`, or drop from `adjacent` to `revealed`).
 */
export const revealedNow = (prev: string | undefined, vis: string): boolean =>
  (vis === 'revealed' && prev === 'hidden') || (vis === 'scouted' && (prev === 'hidden' || prev === 'revealed'));

/**
 * The reveal's shape over time (owner 2026-11-24/25: ring + the dark peeling away + motes, no eye; "visible for a while
 * longer"): a ring of light spreads from the room's centre past its corners (`ringMs`), the room shows in its own lit
 * colours inside the ring and stays lit while motes rise (`holdMs`), then eases back under its veil (`settleMs`).
 * `reach` = the ring's last radius, px (a 160-px room's corner is 113 away).
 */
export const REVEAL = { ringMs: 1100, holdMs: 4200, settleMs: 1300, reach: 118, wall: 80, ringGlide: 0.45, ringFadeIn: 0.12, wakeMs: 140, echoGap: 24, motes: 22, moteLifeMs: [1300, 2300], moteRise: [16, 40], moteSway: 5, moteArea: 62 } as const;
export const REVEAL_MS = REVEAL.ringMs + REVEAL.holdMs + REVEAL.settleMs;
const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
/** The reveal at `t` ms: the ring's radius and strength, and how lit the room inside it is (1 = its real colours). */
export function revealStep(t: number): { radius: number; ring: number; wake: number; light: number } | null {
  if (t < 0 || t >= REVEAL_MS) return null;
  const u = Math.min(1, t / REVEAL.ringMs);
  // eased both ways (owner 2026-11-25: "we need to add some easing"): it swells out of the centre, runs, and eases off —
  // but never to a crawl (`ringGlide` of the pace is kept at both ends), or its last pixel steps come too far apart
  const radius = REVEAL.reach * (REVEAL.ringGlide * u + (1 - REVEAL.ringGlide) * smooth(u));
  // the ring fades in as it leaves the centre and out once it has passed the walls (only the corners are left to cross)
  const ring = u >= 1 ? 0 : Math.min(1, u / REVEAL.ringFadeIn, radius <= REVEAL.wall ? 1 : 1 - (radius - REVEAL.wall) / (REVEAL.reach - REVEAL.wall));
  // a wave, not a line (owner 2026-11-25: "drag … more a circular wave than a ring"): the crest drags a fading wake as
  // long as the distance it covered in the last `wakeMs` — long in mid-run, short as it sets off and eases off
  const wake = u >= 1 ? 0 : (REVEAL.reach * (REVEAL.ringGlide + (1 - REVEAL.ringGlide) * 6 * u * (1 - u)) / REVEAL.ringMs) * REVEAL.wakeMs;
  const light = 1 - smooth((t - REVEAL.ringMs - REVEAL.holdMs) / REVEAL.settleMs);
  return { radius, ring, wake, light };
}
/** A cheap repeatable 0–1 from two integers (the motes must not jump between frames or redraws). */
const hash = (a: number, b: number): number => {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 0x100000000;
};
/**
 * The motes of light in a revealed room at `t` ms, px from the room's centre: each of `REVEAL.motes` slots keeps
 * sending up one small spark after another — born inside the ring, rising on a slight sway, fading in and burning out —
 * until the room settles (no spark is born that could not finish before the light is gone).
 */
export function revealMotes(seed: number, t: number): { x: number; y: number; alpha: number }[] {
  const out: { x: number; y: number; alpha: number }[] = [];
  const end = REVEAL.ringMs + REVEAL.holdMs + REVEAL.settleMs * 0.5;
  for (let i = 0; i < REVEAL.motes; i++) {
    const life = REVEAL.moteLifeMs[0] + hash(seed + i, 1) * (REVEAL.moteLifeMs[1] - REVEAL.moteLifeMs[0]);
    const first = REVEAL.ringMs * 0.5 + hash(seed + i, 2) * life; // staggered, so they never rise in a row
    const n = Math.floor((t - first) / life);
    if (t < first || first + (n + 1) * life > end) continue;
    const age = (t - first - n * life) / life, k = seed + i * 31 + n * 977;
    const x0 = (hash(k, 3) * 2 - 1) * REVEAL.moteArea, y0 = (hash(k, 4) * 2 - 1) * REVEAL.moteArea + 10;
    const rise = REVEAL.moteRise[0] + hash(k, 5) * (REVEAL.moteRise[1] - REVEAL.moteRise[0]);
    const sway = Math.sin(age * Math.PI * (0.8 + hash(k, 6) * 0.8) + hash(k, 7) * 6.28) * REVEAL.moteSway;
    out.push({ x: x0 + sway, y: y0 - rise * age, alpha: Math.min(1, age / 0.2, (1 - age) / 0.35) });
  }
  return out;
}

/**
 * sys-15b gate unlock v2 (owner 2026-11-26: v1's code-drawn cracks "looks really cheap"): the item rises off the hero and
 * floats out to hang in the air before the barrier, glowing (Retro Diffusion's glow loop); then on success the glow stops,
 * the item is gone and the barrier plays RD's shatter; on a failed Null Shard the shard plays RD's break in the air.
 */
export const GATE = { outMs: 820, popInMs: 170, flightMs: 440, rise: 4, arc: 18, dip: 4, overshoot: 0.1, bob: 2, bobMs: 1400, trail: 3, trailGapMs: 28, sparkMs: 360, hoverAt: 0.55, glowMs: 1600, glowFps: 10, fxFps: 12, frames: 16, fadeFrom: 16, popMs: 120 } as const;
/** The glow sheet's frame for loop step i: the sheets loop cleanly (`scripts/gate-anim.mjs`; 16 frames since the owner's "slow them down", 2026-11-27). */
export const GATE_GLOW_SEQ = (i: number): number => i % GATE.frames;
/** When the glow ends and the shatter / break starts. */
export const GATE_HIT_MS = GATE.outMs + GATE.glowMs;
export const GATE_MS = GATE_HIT_MS + Math.ceil((GATE.frames * 1000) / GATE.fxFps);

export interface GateStep {
  /** the item on its way out: 0 → 1; null once it hangs in the air (or is gone) */
  out: number | null;
  /** the glow loop's frame while it hangs there; null outside the glow */
  glow: number | null;
  /** the item (still or glowing) is shown, at this alpha (it pops away as the barrier shatters) */
  item: number;
  /** the shatter (success) or the break (failure) frame; null before the hit */
  frame: number | null;
  /** that animation's alpha: the failed shard's bits fade over the last frames, the shatter fades its debris */
  fxAlpha: number;
}

/** The gate effect at `t` ms after it started; null once over. */
export function gateStep(t: number, open: boolean): GateStep | null {
  if (t < 0 || t >= GATE_MS) return null;
  const out = t < GATE.outMs ? t / GATE.outMs : null;
  const glowing = t >= GATE.outMs && t < GATE_HIT_MS;
  const glow = glowing ? GATE_GLOW_SEQ(Math.floor(((t - GATE.outMs) * GATE.glowFps) / 1000)) : null;
  const h = t - GATE_HIT_MS;
  const frame = h < 0 ? null : Math.min(GATE.frames - 1, Math.floor((h * GATE.fxFps) / 1000));
  // success: the item pops away as the shatter starts; failure: the break animation IS the item from the hit on
  const item = h < 0 ? 1 : open ? Math.max(0, 1 - h / GATE.popMs) : 0;
  const fade = frame === null ? 1 : 1 - Math.max(0, ((h * GATE.fxFps) / 1000 - GATE.fadeFrom) / (GATE.frames - GATE.fadeFrom));
  return { out, glow, item, frame, fxAlpha: Math.max(0, Math.min(1, fade)) };
}

const easeInOut = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOutBack = (x: number, k = 1.70158) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2));

/**
 * Where the item is `t` ms into the effect, and its size (1 = the icon's own) — the launch the owner asked to be
 * "more dramatic" (2026-11-26), built on the animation principles:
 *  - anticipation (`popInMs`): it pops out of the hero's hands with a little overshoot in size and dips down `dip` px;
 *  - the throw (`flightMs`): slow in, fast through the middle, slow out (cubic), on a high `arc`, to a point `overshoot`
 *    past where it will hang;
 *  - follow-through (the rest of `outMs`): it settles back from the overshoot with a soft back-ease;
 *  - then it hangs, bobbing `bob` px on a slow sine while it glows.
 */
export function gateItemPose(from: { x: number; y: number }, barrier: { x: number; y: number }, t: number, hover?: { x: number; y: number }): { x: number; y: number; scale: number } {
  // `hover`: where it hangs instead of part-way to the barrier (a front-facing barrier south of the hero: part-way is on the hero's body)
  const to = hover ?? { x: from.x + (barrier.x - from.x) * GATE.hoverAt, y: from.y + (barrier.y - from.y) * GATE.hoverAt - GATE.rise };
  const over = { x: to.x + (to.x - from.x) * GATE.overshoot, y: to.y - 3 };
  const low = { x: from.x, y: from.y + GATE.dip };
  if (t < GATE.popInMs) {
    const u = t / GATE.popInMs;
    return { x: from.x, y: from.y + GATE.dip * easeInOut(u), scale: easeOutBack(u, 2.2) };
  }
  const f = t - GATE.popInMs;
  if (f < GATE.flightMs) {
    const k = easeInOut(f / GATE.flightMs);
    return { x: low.x + (over.x - low.x) * k, y: low.y + (over.y - low.y) * k - GATE.arc * Math.sin(Math.PI * k), scale: 1 };
  }
  const g = t - GATE.popInMs - GATE.flightMs, settle = GATE.outMs - GATE.popInMs - GATE.flightMs;
  if (g < settle) {
    const k = easeOutBack(g / settle, 1.2);
    return { x: over.x + (to.x - over.x) * k, y: over.y + (to.y - over.y) * k, scale: 1 };
  }
  const h = t - GATE.outMs;
  return { x: to.x, y: to.y - GATE.bob * Math.sin((2 * Math.PI * h) / GATE.bobMs), scale: 1 };
}
