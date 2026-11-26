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
 * sys-15b gate unlock (owner 2026-11-26, "1+2"): the item's icon is thrown from the hero onto the barrier's emblem, a
 * flash where it lands, cracks run out from there; if it worked the barrier shatters into its pieces, which drop and
 * fade; if a Null Shard failed, the cracks stop short, the barrier flares once, the cracks close and the shard's bits
 * drop at the barrier's foot. Drawn in code, in the barrier's own colours (`GATE_TONES`).
 */
export const GATE = { throwMs: 420, arc: 22, hitMs: 110, crackMs: 420, shatterMs: 760, failReach: 0.38, failCrackMs: 240, flareMs: 300, healMs: 280, bitsMs: 640, trail: 5, trailGapMs: 22, fall: 30, drift: 10, bitFall: 18 } as const;
export const GATE_SUCCESS_MS = GATE.throwMs + GATE.crackMs + GATE.shatterMs;
export const GATE_FAIL_MS = GATE.throwMs + GATE.failCrackMs + GATE.flareMs + GATE.healMs;

/** The barriers' own tones (sampled from their art): crack = the emblem's highlight, glow = the sheet's light band. */
export const GATE_TONES: Record<string, { crack: number; glow: number; bit: number }> = {
  vault: { crack: 0xf2d494, glow: 0xcc9238, bit: 0x4e555d },
  crypt: { crack: 0xc4c4ca, glow: 0x7a7c86, bit: 0x4e555d },
};

export interface GateStep {
  /** the thrown icon: 0 → 1 along its arc; null once it has landed */
  fly: number | null;
  /** the hit's flash, 1 → 0 */
  flash: number;
  /** how far the cracks have run: 0 (none) → 1 (to every edge) */
  crack: number;
  /** extra light on the barrier (0 … 1) */
  bright: number;
  /** the shatter, 0 → 1 (success only); null before it */
  shatter: number | null;
  /** the broken shard's bits falling, 0 → 1 (failure only); null when none */
  bits: number | null;
}

/** The gate effect at `t` ms after it started; null once over. */
export function gateStep(t: number, open: boolean): GateStep | null {
  if (t < 0 || t >= (open ? GATE_SUCCESS_MS : GATE_FAIL_MS)) return null;
  const fly = t < GATE.throwMs ? t / GATE.throwMs : null;
  const h = t - GATE.throwMs; // since the hit
  const flash = h < 0 ? 0 : Math.max(0, 1 - h / GATE.hitMs);
  if (open) {
    const crack = h < 0 ? 0 : smooth(h / GATE.crackMs);
    const s = h - GATE.crackMs;
    return { fly, flash, crack, bright: 0.55 * crack, shatter: s < 0 ? null : s / GATE.shatterMs, bits: null };
  }
  const run = h < 0 ? 0 : GATE.failReach * smooth(h / GATE.failCrackMs);
  const f = h - GATE.failCrackMs, heal = f - GATE.flareMs;
  const crack = heal < 0 ? run : run * (1 - smooth(heal / GATE.healMs));
  const bright = f < 0 ? 0.25 * run / GATE.failReach : f < GATE.flareMs ? 0.25 + 0.75 * Math.sin((Math.PI * f) / GATE.flareMs) : 0;
  return { fly, flash, crack, bright: Math.min(1, bright), shatter: null, bits: h < 0 || h >= GATE.bitsMs ? null : h / GATE.bitsMs };
}

/** Where the thrown icon is at `u` (0 → 1) between `from` and `to`: a low arc, a little faster at the start. */
export function gateArc(from: { x: number; y: number }, to: { x: number; y: number }, u: number): { x: number; y: number } {
  const e = 1 - (1 - u) * (1 - u) * 0.35 - 0.65 * (1 - u); // mostly linear, eased out a touch
  const k = Math.max(0, Math.min(1, e));
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k - GATE.arc * 4 * k * (1 - k) };
}

export interface GateShards {
  /** the pieces the barrier breaks into: polygons in the barrier's local px */
  pieces: { x: number; y: number }[][];
  /** the cracks: segments with the run they appear at (0 … 1) — `a` is the end nearer the impact, drawn first */
  cracks: { a: { x: number; y: number }; b: { x: number; y: number }; from: number; to: number }[];
}

/**
 * The barrier's break pattern over its local box `{x, y, w, h}`: a jittered grid (`cols` × `rows` pieces); the cracks
 * are the inner edges of the pieces plus short runs from the impact to the nearest grid points, so the pieces that fall
 * are exactly the ones the cracks drew. Seeded, so a redraw keeps the same pattern.
 */
export function gateShards(box: { x: number; y: number; w: number; h: number }, impact: { x: number; y: number }, seed: number, cols = 2, rows = 3): GateShards {
  const v: { x: number; y: number }[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: { x: number; y: number }[] = [];
    for (let i = 0; i <= cols; i++) {
      const inner = i > 0 && i < cols && j > 0 && j < rows, edgeX = i > 0 && i < cols, edgeY = j > 0 && j < rows;
      const jx = inner || (edgeX && (j === 0 || j === rows)) ? (hash(seed + i * 7 + j * 13, 11) - 0.5) * 0.7 : 0;
      const jy = inner || (edgeY && (i === 0 || i === cols)) ? (hash(seed + i * 5 + j * 17, 12) - 0.5) * 0.7 : 0;
      row.push({ x: Math.round(box.x + ((i + jx) / cols) * box.w), y: Math.round(box.y + ((j + jy) / rows) * box.h) });
    }
    v.push(row);
  }
  const pieces: { x: number; y: number }[][] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pieces.push([v[j]![i]!, v[j]![i + 1]!, v[j + 1]![i + 1]!, v[j + 1]![i]!]);
  const d = (p: { x: number; y: number }) => Math.hypot(p.x - impact.x, p.y - impact.y);
  const far = Math.max(...v.flat().map(d)) || 1;
  const seg = (p: { x: number; y: number }, q: { x: number; y: number }) => { const [a, b] = d(p) <= d(q) ? [p, q] : [q, p]; return { a, b, from: d(a) / far, to: Math.max(d(b) / far, d(a) / far + 0.05) }; };
  const cracks: GateShards['cracks'] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    if (i < cols && j > 0 && j < rows) cracks.push(seg(v[j]![i]!, v[j]![i + 1]!)); // inner horizontal edges
    if (j < rows && i > 0 && i < cols) cracks.push(seg(v[j]![i]!, v[j + 1]![i]!)); // inner vertical edges
  }
  // from the impact to the two nearest points where the inner cracks start, so every crack grows out of the hit (never
  // to the box's own corners: that drew a star over the barrier)
  const corner = (p: { x: number; y: number }) => (p.x === v[0]![0]!.x || p.x === v[0]![cols]!.x) && (p.y === v[0]![0]!.y || p.y === v[rows]![0]!.y);
  const joints = [...new Set(cracks.flatMap((c) => [c.a, c.b]))].filter((p) => !corner(p)).sort((p, q) => d(p) - d(q)).slice(0, 2);
  const hit = { x: Math.round(impact.x), y: Math.round(impact.y) };
  for (const j of joints) for (const c of cracks) if (c.a === j || c.b === j) { const late = d(j) / far; if (c.from < late) { c.from = late; c.to = Math.max(c.to, late + 0.05); } } // the inner crack runs on from where the hit's crack reaches it
  for (const j of joints) cracks.push({ a: hit, b: j, from: 0, to: Math.max(0.05, d(j) / far) });
  return { pieces, cracks };
}

export const centroid = (p: readonly { x: number; y: number }[]): { x: number; y: number } => ({ x: p.reduce((s, q) => s + q.x, 0) / p.length, y: p.reduce((s, q) => s + q.y, 0) / p.length });

/** A piece's offset and alpha at shatter `s` (0 → 1): it drifts away from the impact a little, drops and fades. */
export function gatePiece(piece: readonly { x: number; y: number }[], impact: { x: number; y: number }, s: number, seed: number): { dx: number; dy: number; alpha: number } {
  const c = centroid(piece), side = Math.sign(c.x - impact.x) || (hash(seed, 21) < 0.5 ? -1 : 1);
  const drift = GATE.drift * (0.5 + hash(seed, 22)), fall = GATE.fall * (0.75 + 0.5 * hash(seed, 23)), lift = 3 + 3 * hash(seed, 24);
  return { dx: Math.round(side * drift * s), dy: Math.round(-lift * 4 * s * (1 - s) * 0.5 + fall * s * s), alpha: 1 - smooth((s - 0.35) / 0.65) };
}
