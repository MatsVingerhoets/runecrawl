import type { FeedEntry } from '@runecrawl/shared';

/**
 * Board feedback for item effects (sys-15): short one-shot effects the board plays on a team's character. Pure rules
 * here (which feed entries become which effect, and the effect's shape over time), so they are tested without a canvas;
 * PixiBoard.tsx only draws what `blockStep` says.
 */
export interface BoardFx {
  /** Unique per effect: the board plays each id once. */
  id: string;
  /** Effect 1 (sys-15): a protection (Shield, Portal Anchor) stopped a hostile item. */
  kind: 'block';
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
    .map((e) => ({ id: e.id, kind: 'block' as const, teamId: e.onTeam!, color: BLOCK_COLOR[e.outcome!]! }))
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
