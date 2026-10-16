import { describe, expect, it } from 'vitest';
import type { PendingReward } from '@runecrawl/shared';
import { anItem, caBonusLine, hallChosenLine, hallTime, tierPrize, choosePoolText, choosePoolTitle, CHOOSE_POOL_TEXT, grantedLine, historyLine, holdsForBossSequence, offerAsk, offerTitle, rerollLine } from './rewardText';

const p = (over: Partial<PendingReward>): PendingReward => ({ id: 'p', source: 'monster', stage: 'offer', room: 'a', pool: 'buff', items: [{ item: 'shield', rarity: 'rare' }], mode: 'all', modifiers: [], createdAt: '2026-10-02T00:00:00Z', ...over });

describe('reward text (reward-02)', () => {
  it('articles: a Shield, an Oracle Eye, a Vault Rune', () => {
    expect(anItem('shield')).toBe('a Shield');
    expect(anItem('oracle-eye')).toBe('an Oracle Eye');
    expect(anItem('rune:vault')).toBe('a Vault Rune');
  });
  it('the hero names what went into the bag', () => {
    expect(grantedLine(['shield'])).toBe('A Shield! Into the bag.');
    expect(grantedLine(['oracle-eye', 'rune:vault'])).toBe('An Oracle Eye and a Vault Rune! Into the bag.');
    expect(grantedLine([])).toBe('Nothing in there after all.');
  });
  it('the reroll line names what went back', () => {
    expect(rerollLine(['shield'])).toBe("Flip! The Shield goes back. Let's see what comes instead.");
    expect(rerollLine(['shield', 'cloak', 'footprints'])).toBe("Flip! The Shield, Cloak of Invisibility and Footprints go back. Let's see what comes instead.");
    expect(rerollLine([])).toBe('Flip! A fresh roll.');
  });
  it('offer title and ask follow the pool and the mode', () => {
    expect(offerTitle(p({}))).toBe('Shield');
    expect(offerTitle(p({ items: [{ item: 'shield', rarity: 'rare' }, { item: 'cloak', rarity: 'rare' }] }))).toBe('Two rewards');
    expect(offerTitle(p({ mode: 'pick-one', choice: 2, items: [{ item: 'shield', rarity: 'rare' }, { item: 'cloak', rarity: 'rare' }] }))).toBe('Greedy Hands: pick one');
    expect(offerAsk(p({}))).toBe('Your reward. Take it?');
    expect(offerAsk(p({ source: 'ca-hall', pool: 'general', ca: 'wolf-puncher-ii' }))).toBe('Your reward for Wolf Puncher II. Take it?'); // ca-02
    expect(offerAsk(p({ pool: 'sabotage', items: [{ item: 'shield', rarity: 'rare' }, { item: 'cloak', rarity: 'rare' }] }))).toBe('Your reward. Take them?');
    expect(offerAsk(p({ mode: 'pick-one' }))).toBe('Your reward. Pick one.');
    expect(offerAsk(p({ pool: undefined }))).toBe('Your reward. Take it?');
    expect(offerAsk(p({ source: 'pouch', pool: 'sabotage' }))).toBe("Your full Forager's Pouch gave this. Take it?"); // no pool named (owner)
    expect(offerAsk(p({ source: 'scavenger', pool: 'general' }))).toBe('Your Scavenger Bag found this. Take it?');
    expect(offerAsk(p({ source: 'boss', place: 2, pool: 'general' }))).toBe('Your 2nd-place reward for the boss. Take it?');
    expect(offerTitle(p({ source: 'boss', place: 1 }))).toBe('1st place!');
  });
});

describe('holdsForBossSequence (boss-reward-02)', () => {
  const boss = { source: 'boss', room: 'b' };
  it('holds only when the boss room flipped from open to done in this session', () => {
    expect(holdsForBossSequence({ currentRoom: 'b', currentRoomDone: false }, { currentRoom: 'b', currentRoomDone: true }, boss)).toBe(true);
    expect(holdsForBossSequence(null, { currentRoom: 'b', currentRoomDone: true }, boss)).toBe(false); // a reload: the door is already open
    expect(holdsForBossSequence({ currentRoom: 'b', currentRoomDone: true }, { currentRoom: 'b', currentRoomDone: true }, boss)).toBe(false);
    expect(holdsForBossSequence({ currentRoom: 'a', currentRoomDone: false }, { currentRoom: 'a', currentRoomDone: true }, { source: 'monster', room: 'a' })).toBe(false);
  });
});

describe('historyLine (reward-07)', () => {
  it('names the item, rarity, pool and who answered', () => {
    expect(historyLine({ source: 'monster', pool: 'buff', rarity: 'rare', items: [{ item: 'shield', rarity: 'rare' }], auto: false, by: 'Alice', modifiers: [] })).toBe('Shield (rare) — Buff pool, taken by Alice');
    expect(historyLine({ source: 'monster', pool: 'sabotage', rarity: 'common', items: [{ item: 'smoke-bomb', rarity: 'common' }], auto: true, by: null, modifiers: ['greedy-hands'] })).toBe('Smoke Bomb (common) — Sabotage pool, resolved itself · Greedy Hands');
    expect(historyLine({ source: 'key', pool: null, rarity: 'common', items: [{ item: 'rune:vault', rarity: 'common' }], auto: false, by: null, modifiers: [] })).toBe('Vault Rune — found');
    expect(historyLine({ source: 'boss', pool: null, rarity: 'legendary', items: [{ item: 'ancient-compass', rarity: 'legendary' }], auto: false, by: 'Bob', modifiers: [] })).toBe('Ancient Compass (legendary) — Boss placement, taken by Bob');
    expect(historyLine({ source: 'scavenger', pool: 'general', rarity: 'common', items: [{ item: 'shield', rarity: 'common' }], auto: false, by: 'Bob', modifiers: ['scavenger-bag'] })).toBe('Shield (common) — Scavenger Bag, taken by Bob');
    expect(historyLine({ source: 'boss', pool: 'general', rarity: 'legendary', items: [{ item: 'boss-locator', rarity: 'legendary' }], auto: false, by: 'Bob', modifiers: [] })).toBe('Boss Locator (legendary) — Boss placement, taken by Bob');
  });
});

describe("Forager's Pouch offers (crypt-03)", () => {
  it('the pool step and the offer say the pouch was full', () => {
    expect(choosePoolTitle({ source: 'pouch' })).toBe('Pouch full!');
    expect(choosePoolText({ source: 'pouch' })).toContain("Forager's Pouch is full");
    expect(choosePoolTitle({ source: 'monster' })).toBe('Room cleared!');
    expect(choosePoolText({ source: 'monster' })).toBe(CHOOSE_POOL_TEXT);
    const offer = { id: 'p', source: 'pouch', stage: 'offer', room: 'a', pool: 'buff', items: [{ item: 'shield', rarity: 'common' }], mode: 'all', modifiers: [], createdAt: '' } as PendingReward;
    expect(offerAsk(offer)).toBe("Your full Forager's Pouch gave this. Take it?");
  });
});

describe('caBonusLine (ca-05)', () => {
  it('names the open CA and what it pays', () => {
    expect(caBonusLine({ caId: 'doom-racer', state: 'open', reward: { items: 1, rarity: 'rare' } })).toBe('This room holds a Combat Achievement: Doom Racer. Do it here for a rare item.');
    expect(caBonusLine({ caId: 'doom-racer', state: 'open', reward: { items: 1, rarity: 'uncommon' } })).toMatch(/for an uncommon item\.$/);
    expect(caBonusLine({ caId: 'doom-racer', state: 'open', reward: { items: 2, rarity: 'legendary' } })).toMatch(/for 2 legendary items\.$/);
  });
  it('stays quiet once done or missed, or without a bonus', () => {
    expect(caBonusLine({ caId: 'doom-racer', state: 'done', reward: { items: 1, rarity: 'rare' } })).toBeNull();
    expect(caBonusLine({ caId: 'doom-racer', state: 'missed', reward: { items: 1, rarity: 'rare' } })).toBeNull();
    expect(caBonusLine(undefined)).toBeNull();
  });
});

describe('Hall lines (ca-07)', () => {
  it('names the chosen trial and the time', () => {
    expect(hallChosenLine('doom-racer', 60)).toBe("The champions set us Doom Racer at Doom of Mokhaiotl! One hour, and we do it here. Let's go!");
    expect(hallTime(45)).toBe('45 minutes');
    expect(hallTime(120)).toBe('2 hours');
    expect(tierPrize({ items: 1, rarity: 'legendary' })).toBe('a legendary item');
  });
});
