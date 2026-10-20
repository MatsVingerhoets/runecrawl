import { describe, expect, it } from 'vitest';
import { HERO_ROSTER, assignHeroes } from './art';

// team-characters-roster: each team gets a character from its id, distinct within the event while there are no more teams than characters
describe('assignHeroes', () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `team-${i}-${(i * 7919).toString(36)}`);

  it('gives 10 teams 10 different characters', () => {
    const got = assignHeroes(ids(10));
    expect(new Set([...got.values()].map((h) => h.id)).size).toBe(10);
  });

  it('keeps the same characters for the same teams (a reload), whatever the order', () => {
    const a = assignHeroes(ids(3));
    const b = assignHeroes([...ids(3)].reverse());
    for (const id of ids(3)) expect(b.get(id)?.id).toBe(a.get(id)?.id);
    expect(new Set([...a.values()].map((h) => h.id)).size).toBe(3);
  });

  it('repeats a character only after all 10 are used (12 teams)', () => {
    const counts = new Map<string, number>();
    for (const h of assignHeroes(ids(12)).values()) counts.set(h.id, (counts.get(h.id) ?? 0) + 1);
    expect(counts.size).toBe(10);
    expect([...counts.values()].filter((n) => n === 2).length).toBe(2);
  });

  it('counts a team once when it appears twice (a ghost sighting)', () => {
    expect(assignHeroes(['a', 'a', 'b']).size).toBe(2);
  });

  it('has 10 characters with sane frame metadata', () => {
    expect(HERO_ROSTER).toHaveLength(10);
    for (const h of HERO_ROSTER) {
      expect(h.head).toBeLessThan(h.feet);
      expect(h.feet).toBeLessThan(64);
      for (const v of h.face) expect(v >= 10 && v <= 54).toBe(true); // the portrait square stays inside the frame
      expect(Number.isInteger(h.cx) && h.cx > 0 && h.cx < 64).toBe(true); // whole px: the sprite stays on the pixel grid
      expect(['left', 'right']).toContain(h.faces);
    }
  });
});
