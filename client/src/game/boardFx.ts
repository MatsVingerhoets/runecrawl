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
   * `break`: the Shield's standing barrier takes the hit and shatters (owner 2026-11-19). */
  kind: 'block' | 'break';
  /** The team whose character shows it. The board draws it only while that character is in sight (never a ghost). */
  teamId: string;
  color: number;
}

/** The protections' own colours: the Shield's blue steel, the Portal Anchor's violet (their item icons). */
export const BLOCK_COLOR: Record<string, number> = { 'blocked:shield': 0x5aa8ff, 'blocked:portal-anchor': 0xb07cff };

/**
 * The effects of the feed entries that are new since `seen` (ids). Unlike the toast, the team's own uses count too: the
 * caster watches their item bounce off. An entry without a team to show it on (`onTeam`) plays nothing. On the first
 * feed of a page load the caller passes every id as seen, so nothing replays on reload.
 */
export function feedFx(feed: readonly FeedEntry[], seen: ReadonlySet<string>): BoardFx[] {
  return feed
    .filter((e) => !seen.has(e.id) && e.kind === 'item' && !!e.onTeam && e.outcome !== undefined && BLOCK_COLOR[e.outcome] !== undefined)
    .map((e) => ({ id: e.id, kind: e.outcome === 'blocked:shield' ? ('break' as const) : ('block' as const), teamId: e.onTeam!, color: BLOCK_COLOR[e.outcome!]! }))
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

/** The standing barrier breathes slowly (alpha only, nothing moves); still under reduced motion. */
export const AURA_PULSE_MS = 2600;
export const auraAlpha = (now: number, still = false): number => (still ? 0.75 : 0.75 + 0.2 * Math.sin((now / AURA_PULSE_MS) * Math.PI * 2));

/** How long the break shows, and how long the first hit holds the barrier whole before it flies apart. */
export const BREAK_MS = 900;
export const BREAK_HIT_MS = 120;
/** After a break the standing barrier stays away this long, then comes back over `over` ms when another Shield is held. */
export const AURA_BACK = { after: 600, over: 300 } as const;

/**
 * The Shield breaking at `t` ms (null once over): a white hit on the whole barrier, then its rim flies apart in shards.
 *  - `flash`: the white hit; `apart`: how far the shards have flown (0 → 1, fast then slowing);
 *  - `drop`: how far they have fallen (0 → 1, slow then faster); `alpha`: the shards fading.
 * `still` (reduced motion): the barrier only fades where it stood.
 */
export function breakStep(t: number, still = false): { flash: number; apart: number; drop: number; alpha: number } | null {
  if (t < 0 || t >= BREAK_MS) return null;
  if (still) return { flash: 0, apart: 0, drop: 0, alpha: 1 - t / BREAK_MS };
  const q = Math.max(0, (t - BREAK_HIT_MS) / (BREAK_MS - BREAK_HIT_MS));
  return { flash: Math.max(0, 1 - t / BREAK_HIT_MS), apart: 1 - (1 - q) * (1 - q), drop: q * q, alpha: 1 - q * q };
}

/** The standing barrier's share of its alpha `since` ms after its team's last break (hidden, then back). */
export const auraBack = (since: number): number => Math.max(0, Math.min(1, (since - AURA_BACK.after) / AURA_BACK.over));
