import { describe, expect, it } from 'vitest';
import { bossFeedEntry, feedEntry, catchUpMoreLine, missedEntries, newRivalEntries, rewardFeedEntry, type FeedSource } from './feed.js';
import { DEFAULT_RULES } from './rules.js';

const red = { id: 'red', name: 'Red' };
const green = { id: 'green', name: 'Green' };
const src = (over: Partial<FeedSource>): FeedSource => ({ id: 'e1', at: '2026-10-02T12:00:00Z', item: 'curse-of-burden', outcome: 'applied', detail: { cursed: 'room' }, byTeam: red, byUser: 'Ben', targetTeam: green, ...over });
const hidden = { hostile: { ...DEFAULT_RULES.hostile, revealAttacker: false } };

describe('feed lines (sys-11)', () => {
  it('names the acting member for the own team, the team (or "A rival team") for the target, nothing for others', () => {
    expect(feedEntry(src({}), 'red', DEFAULT_RULES)).toMatchObject({ text: 'Ben used a Curse of Burden on Green: their task got heavier.', mine: true, byTeam: 'red' });
    expect(feedEntry(src({}), 'green', DEFAULT_RULES)).toMatchObject({ text: 'Red used a Curse of Burden on you: your task got heavier.', mine: false, byTeam: 'red' });
    const hiddenEntry = feedEntry(src({}), 'green', hidden)!;
    expect(hiddenEntry.text).toBe('A rival team used a Curse of Burden on you: your task got heavier.');
    expect(hiddenEntry.byTeam).toBeUndefined();
    expect(feedEntry(src({}), 'blue', DEFAULT_RULES)).toBeNull();
    expect(feedEntry(src({ byUser: null }), 'red', DEFAULT_RULES)!.text).toBe('Your team used a Curse of Burden on Green: their task got heavier.');
  });
  it('words every outcome from both sides: blocked, no-effect, reflected (hit / blocked), theft, swap', () => {
    expect(feedEntry(src({ outcome: 'blocked:shield', detail: {} }), 'red', DEFAULT_RULES)!.text).toBe('Ben used a Curse of Burden on Green: blocked by their Shield.');
    expect(feedEntry(src({ outcome: 'blocked:shield', detail: {} }), 'green', DEFAULT_RULES)!.text).toBe('Red used a Curse of Burden on you: your Shield blocked it.');
    expect(feedEntry(src({ item: 'thiefs-hand', outcome: 'no-effect', detail: {} }), 'green', DEFAULT_RULES)!.text).toBe("Red used a Thief's Hand on you: there was nothing to take.");
    expect(feedEntry(src({ item: 'thiefs-hand', detail: { stole: 'cloak' } }), 'red', DEFAULT_RULES)!.text).toBe("Ben used a Thief's Hand on Green: took their Cloak of Invisibility.");
    expect(feedEntry(src({ item: 'thiefs-hand', detail: { stole: 'cloak' } }), 'green', DEFAULT_RULES)!.text).toBe("Red used a Thief's Hand on you: they took your Cloak of Invisibility.");
    const reflected = src({ item: 'thiefs-hand', outcome: 'reflected', detail: { reflected: 'applied', effect: 'applied', stole: 'shield' } });
    expect(feedEntry(reflected, 'red', DEFAULT_RULES)!.text).toBe("Ben used a Thief's Hand on Green: their Mirror Charm sent it back — they took your Shield.");
    expect(feedEntry(reflected, 'green', DEFAULT_RULES)!.text).toBe("Red used a Thief's Hand on you: your Mirror Charm sent it back — took their Shield.");
    const bounced = src({ outcome: 'reflected', detail: { reflected: 'blocked:shield' } });
    expect(feedEntry(bounced, 'red', DEFAULT_RULES)!.text).toBe('Ben used a Curse of Burden on Green: their Mirror Charm sent it back — your Shield blocked it.');
    expect(feedEntry(bounced, 'green', DEFAULT_RULES)!.text).toBe('Red used a Curse of Burden on you: your Mirror Charm sent it back — their Shield blocked it.');
    expect(feedEntry(src({ item: 'swap-stone', outcome: 'blocked:portal-anchor', detail: {} }), 'green', DEFAULT_RULES)!.text).toBe('Red used a Swap Stone on you: your Portal Anchor blocked it.');
    expect(feedEntry(src({ item: 'swap-stone', detail: { swapped: true } }), 'green', DEFAULT_RULES)!.text).toBe('Red used a Swap Stone on you: you traded places.');
  });
  it('own target-less uses read as plain sentences; the pouch says what it sealed or freed', () => {
    expect(feedEntry(src({ item: 'oracle-eye', targetTeam: null, detail: {} }), 'red', DEFAULT_RULES)!.text).toBe('Ben used an Oracle Eye.');
    expect(feedEntry(src({ item: 'sealed-pouch', targetTeam: null, detail: { sealed: 'shield' } }), 'red', DEFAULT_RULES)!.text).toBe('Ben sealed a Shield.');
    expect(feedEntry(src({ item: 'sealed-pouch', targetTeam: null, detail: { takeOut: 'oracle-eye' } }), 'red', DEFAULT_RULES)!.text).toBe('Ben took an Oracle Eye out of its pouch.');
    expect(feedEntry(src({ item: 'oracle-eye', targetTeam: null, detail: {} }), 'green', DEFAULT_RULES)).toBeNull();
    expect(feedEntry(src({ item: 'null-shard', targetTeam: null, outcome: 'no-effect', detail: { picked: false } }), 'red', DEFAULT_RULES)!.text).toBe('Ben used a Null Shard: the barrier held.');
    expect(feedEntry(src({ item: 'rune:vault', targetTeam: null, detail: { opened: true } }), 'red', DEFAULT_RULES)!.text).toBe('Ben used a Vault Rune: opened a barrier.');
  });
  it('newRivalEntries: unseen entries by other teams only', () => {
    const a = feedEntry(src({ id: 'a' }), 'green', DEFAULT_RULES)!;
    const b = feedEntry(src({ id: 'b', byTeam: green, targetTeam: red }), 'green', DEFAULT_RULES)!;
    const c = feedEntry(src({ id: 'c' }), 'green', DEFAULT_RULES)!;
    expect(newRivalEntries([c, b, a], new Set(['a']))).toEqual([c]);
  });
});

describe('boss clear lines (boss-reward-02)', () => {
  const clear = { id: 'c1', at: '2026-10-03T10:00:00Z', team: red, bossName: 'Tombs of Amascut', place: 1, rarity: 'legendary' as const };
  it('names the team, the boss, the place and the rarity — never the item; "Your team" for the clearing team', () => {
    expect(bossFeedEntry(clear, 'red')).toEqual({ id: 'c1', at: clear.at, kind: 'boss', text: 'Your team cleared Tombs of Amascut: 1st, Legendary reward.', byTeam: 'red', mine: true });
    expect(bossFeedEntry(clear, 'green')).toMatchObject({ text: 'Red cleared Tombs of Amascut: 1st, Legendary reward.', mine: false });
    expect(bossFeedEntry({ ...clear, place: 4, rarity: null }, 'green').text).toBe('Red cleared Tombs of Amascut: 4th.');
    expect(newRivalEntries([bossFeedEntry(clear, 'green')], new Set())).toHaveLength(1); // a rival's clear toasts
  });
});

describe('rewardFeedEntry: bone drops (crypt-01)', () => {
  const src = (item: string) => ({ id: 'r', at: '2026-10-11T12:00:00Z', source: 'bone', pool: null, items: [{ item, rarity: 'common' as const }], auto: false });
  it('names a fragment drop, and the forge when the last one made the key', () => {
    expect(rewardFeedEntry(src('bone-fragment')).text).toBe('A Bone Rune Shard dropped with the loot.');
    expect(rewardFeedEntry(src('rune:bone')).text).toBe('A Bone Rune Shard dropped with the loot: your shards forged the Bone Rune.');
  });
});

describe("rewardFeedEntry: Forager's Pouch (crypt-03)", () => {
  const src = (auto: boolean) => ({ id: 'r', at: '2026-10-11T12:00:00Z', source: 'pouch', pool: 'buff', items: [{ item: 'shield', rarity: 'common' as const }], auto, byUser: 'Mats' });
  it('names the full pouch, who took what and from which pool', () => {
    expect(rewardFeedEntry(src(false)).text).toBe("The Forager's Pouch was full: Mats took a Shield from the Buff pool.");
    expect(rewardFeedEntry(src(true)).text).toBe("Your team left before choosing: the full Forager's Pouch gave a Shield from the Buff pool.");
  });
});

describe('catch-up for a returning player (feed-catch-up)', () => {
  const e = (id: string, at: string, mine = false) => ({ id, at, kind: 'item' as const, text: id, mine });
  const feed = [e('f', '2026-11-19T10:06:00.000Z'), e('own', '2026-11-19T10:05:30.000Z', true), e('d', '2026-11-19T10:04:00.000Z'), e('c', '2026-11-19T10:03:00.000Z'), e('b', '2026-11-19T10:02:00.000Z'), e('a', '2026-11-19T10:01:00.000Z')];
  it('tells the rivals doings since the last look, oldest first, never the own team or what was already seen', () => {
    expect(missedEntries(feed, '2026-11-19T10:02:00.000Z').tell.map((x) => x.id)).toEqual(['c', 'd', 'f']);
    expect(missedEntries(feed, '2026-11-19T10:06:00.000Z')).toEqual({ tell: [], more: 0 });
  });
  it('a player who never looked has missed nothing', () => {
    expect(missedEntries(feed, null)).toEqual({ tell: [], more: 0 });
  });
  it('keeps the newest ones and counts the rest', () => {
    const r = missedEntries(feed, '2026-11-19T10:00:00.000Z', 3);
    expect(r.tell.map((x) => x.id)).toEqual(['c', 'd', 'f']);
    expect(r.more).toBe(2);
    expect(catchUpMoreLine(2)).toBe('...and 2 more things happened before that.');
    expect(catchUpMoreLine(1)).toBe('...and 1 more thing happened before that.');
  });
  it('leaves event-wide news out: a rival boss clear is not told', () => {
    const clear = { id: 'boss', at: '2026-11-19T10:07:00.000Z', kind: 'boss' as const, text: 'Red cleared the Warden: 1st.', mine: false };
    expect(missedEntries([clear, ...feed], '2026-11-19T10:05:00.000Z').tell.map((x) => x.id)).toEqual(['f']);
  });
});
