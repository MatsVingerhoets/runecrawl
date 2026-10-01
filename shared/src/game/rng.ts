/**
 * Seeded randomness (spec §9): every roll happens on the server from `events.seed` + the action id, so a use can be
 * replayed exactly in tests and logs. The client never rolls.
 */

/** 32-bit FNV-1a over the parts, joined with a separator so ('ab', 'c') and ('a', 'bc') differ. */
function hash(parts: readonly (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const ch of parts.join('\u0000')) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A deterministic generator of numbers in [0, 1) (mulberry32) for the given seed parts. */
export function seededRng(...parts: (string | number)[]): () => number {
  let a = hash(parts);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
