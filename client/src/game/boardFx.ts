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
  kind: 'block' | 'break' | 'reflect';
  /** The team whose character shows it. The board draws it only while that character is in sight (never a ghost). */
  teamId: string;
  color: number;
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
    .map((e) => ({ id: e.id, kind: e.outcome === 'reflected' ? ('reflect' as const) : e.outcome === 'blocked:shield' ? ('break' as const) : ('block' as const), teamId: e.onTeam!, color: BLOCK_COLOR[e.outcome!] ?? MIRROR_COLOR }))
    .reverse(); // the feed is newest first: play in the order things happened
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

/** The eye's timing: it opens, looks, closes. RD drew it closing (frame 0 open … last frame a thin line). */
export const REVEAL = { openMs: 480, holdMs: 2000, closeMs: 520, frames: 8, fadeMs: 320, px: 64, lightInMs: 350, lightOutMs: 450, light: 1, eyeUp: 76, ghostUp: 10, ghostAlpha: 0.7, ghostTint: 0xffffff } as const;
export const REVEAL_MS = REVEAL.openMs + REVEAL.holdMs + REVEAL.closeMs;
/** The reveal pulse at `t` ms: which of the eye's frames shows and how solid (the shut eye fades in and off), and how
 * strongly the sunbeams light the room (owner 2026-11-22: "rays like sunshine on the rooms"); null once over. */
export function revealStep(t: number): { frame: number; alpha: number; light: number } | null {
  if (t < 0 || t >= REVEAL_MS) return null;
  const n = REVEAL.frames, at = (u: number, ms: number) => Math.min(n - 1, Math.floor((u / ms) * n));
  const alpha = Math.min(1, t / REVEAL.fadeMs, (REVEAL_MS - t) / REVEAL.fadeMs);
  const light = REVEAL.light * Math.min(1, t / REVEAL.lightInMs, (REVEAL_MS - t) / REVEAL.lightOutMs);
  if (t < REVEAL.openMs) return { frame: n - 1 - at(t, REVEAL.openMs), alpha, light };
  if (t < REVEAL.openMs + REVEAL.holdMs) return { frame: 0, alpha, light };
  return { frame: at(t - REVEAL.openMs - REVEAL.holdMs, REVEAL.closeMs), alpha, light };
}
