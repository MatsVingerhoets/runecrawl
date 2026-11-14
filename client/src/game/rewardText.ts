import { caById, itemName, ordinal, RELIC_TEXT, type PendingReward, type RelicId, type RoomView, type TeamView, type TierReward } from '@runecrawl/shared';
import { direction } from './hotbarUse';
import { BOSS_HD, diesLead, EXIT_DOOR_MS } from './roomKit';

/** "a Shield" / "an Oracle Eye" / "a Vault Rune" — the article the hero and the modal use. */
export const anItem = (item: string): string => {
  const name = itemName(item);
  return `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;
};

const list = (parts: string[]): string => (parts.length <= 1 ? parts[0] ?? 'nothing' : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`);

export const POOL_LABEL: Record<string, string> = { buff: 'Buff pool', sabotage: 'Sabotage pool', general: 'treasure' };

/** The hero's line once a reward is in the bag (reward-02). */
export function grantedLine(items: readonly string[]): string {
  if (items.length === 0) return 'Nothing in there after all.';
  const names = items.map((i) => itemName(i));
  const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
  return `${cap(anItem(items[0]!))}${items.length > 1 ? ` and ${list(names.slice(1).map((n, k) => anItem(items[k + 1]!)))}` : ''}! Into the bag.`;
}

/** The modal's title for an offer: one item's name, or "Two rewards". */
export const offerTitle = (p: PendingReward): string =>
  p.source === 'boss' && p.place ? `${ordinal(p.place)} place!` : p.items.length === 1 ? itemName(p.items[0]!.item) : p.mode === 'pick-one' ? 'Greedy Hands: pick one' : `${['Two', 'Three', 'Four', 'Five'][p.items.length - 2] ?? p.items.length} rewards`;

/** The line under an offer: where it came from, and what pressing the button does; none for a plain reward (owner 2026-10-16). */
export function offerAsk(p: PendingReward): string | null {
  const ca = p.ca ? caById(p.ca) : undefined; // ca-02: name the Combat Achievement that paid it
  const from = ca ? `Your reward for ${ca.name}` : p.source === 'boss' && p.place ? `Your ${ordinal(p.place)}-place reward for the boss` : p.source === 'scavenger' ? 'Your Scavenger Bag found this' : p.source === 'anvil' ? 'The smith forged this for you' : p.source === 'joker' ? 'The joker swapped this for you' : p.source === 'vault' ? "The vault's treasure" : p.source === 'pouch' ? "Your full Forager's Pouch gave this" : null; // no pool named, no "Your reward. Take it?" (owner 2026-10-16)
  if (!from) return null;
  if (p.mode === 'pick-one') return `${from}. Pick one.`;
  return `${from}. ${p.items.length === 1 ? 'Take it?' : 'Take them?'}`;
}

/** The choose-pool step's explanation (the two pools, in the rulebook's words). */
export const CHOOSE_POOL_TEXT = 'The room is cleared. Draw your reward from the Buff pool (things that help you) or the Sabotage pool (things that hinder the others).';

/** The choose-pool step's title and text for an offer: a cleared room, or a full Forager's Pouch (crypt-03). */
export const choosePoolTitle = (p: Pick<PendingReward, 'source'>): string => (p.source === 'pouch' ? 'Pouch full!' : 'Room cleared!');
export const choosePoolText = (p: Pick<PendingReward, 'source'>): string =>
  p.source === 'pouch' ? 'Your Forager\'s Pouch is full. Draw a reward from the Buff pool (things that help you) or the Sabotage pool (things that hinder the others).' : CHOOSE_POOL_TEXT;

/** The hero's line after a Lucky Coin reroll (reward-04): what went back, the modal shows what came. */
export function rerollLine(replaced: readonly string[]): string {
  const names = replaced.map((i) => itemName(i));
  return names.length ? `Flip! The ${list(names)} ${names.length > 1 ? 'go' : 'goes'} back. Let's see what comes instead.` : 'Flip! A fresh roll.';
}

/** How long a boss placement offer waits before its modal opens: the boss death + exit door sequence, plus a breath. */
export const BOSS_REWARD_HOLD_MS = EXIT_DOOR_MS + 400;
/** The same wait for the boss room `roomId` of this board: longer when its boss has a long defeat take (Verzik's bat). */
export function bossRewardHoldMs(view: Pick<TeamView, 'board' | 'rooms'> | null | undefined, roomId: string): number {
  const lab = view?.rooms.find((r) => r.id === roomId)?.labyrinth, theme = view?.board.labyrinths.find((l) => l.id === lab)?.theme;
  return BOSS_REWARD_HOLD_MS + (theme ? diesLead(BOSS_HD[theme]?.dies) : 0);
}

/**
 * Should the reward modal wait (boss-reward-02)? Only when the clear just happened in this session: the previous view had
 * the same boss room still open, so the board is playing the death and the door. A reload mid-offer shows it at once.
 */
export function holdsForBossSequence(prev: Pick<TeamView['state'], 'currentRoom' | 'currentRoomDone'> | null, next: Pick<TeamView['state'], 'currentRoom' | 'currentRoomDone'>, pending: Pick<PendingReward, 'source' | 'room'>): boolean {
  if (pending.source !== 'boss' || !prev) return false;
  return prev.currentRoom === pending.room && !prev.currentRoomDone && next.currentRoom === pending.room && next.currentRoomDone;
}

/** reward-07: where a logged reward came from, for the history list. */
export const SOURCE_LABEL: Record<string, string> = { monster: 'Monster Room', scavenger: 'Scavenger Bag', boss: 'Boss placement', key: 'Rune drop', chest: 'Chest', pouch: "Forager's Pouch", bone: 'Bone drop', crypt: 'Crypt cleared', 'ca-bonus': 'CA room bonus', 'ca-hall': 'Hall of Champions', 'ca-door': 'Challenge Door', 'ca-prestige': 'Prestige CA', anvil: "Smith's Anvil", joker: "Joker's Room", vault: 'Sealed Vault' };
export const sourceLabel = (source: string): string => SOURCE_LABEL[source] ?? source;

/** One history line: "Shield (rare) — Buff pool, picked by Alice" / "Vault Rune — found" / "Smoke Bomb (common) — Sabotage pool, resolved itself". */
const label = (id: string): string => RELIC_TEXT[id as RelicId]?.name ?? itemName(id);
export function historyLine(row: { source: string; pool: string | null; rarity: string; items: readonly { item: string; rarity: string }[]; auto: boolean; by: string | null; modifiers: readonly string[] }): string {
  const what = row.items.map((i) => (row.source === 'key' || row.source === 'crypt' ? label(i.item) : `${label(i.item)} (${i.rarity})`)).join(' + ');
  const where = row.source === 'key' ? 'found' : row.source === 'monster' && row.pool ? (POOL_LABEL[row.pool] ?? row.pool) : sourceLabel(row.source);
  const who = row.source === 'key' || row.source === 'crypt' ? '' : row.auto ? ', resolved itself' : row.by ? `, taken by ${row.by}` : '';
  const mods = row.modifiers.filter((m) => !(row.source === 'scavenger' && m === 'scavenger-bag')); // the bag's own extra does not list itself
  const tail = mods.length ? ` · ${mods.map((m) => itemName(m)).join(', ')}` : '';
  return `${what} — ${where}${who}${tail}`;
}

/** ca-05: the hero's line on walking into a room whose Combat Achievement bonus is still open; null otherwise. */
export function caBonusLine(bonus: RoomView['caBonus']): string | null {
  const ca = bonus?.state === 'open' ? caById(bonus.caId) : undefined;
  if (!bonus || !ca) return null;
  return `This room holds a Combat Achievement: ${ca.name}. Do it here for ${tierPrize(bonus.reward)}.`;
}

/** What a CA tier pays, in words: "a rare item", "an uncommon item", "2 legendary items". */
export const tierPrize = ({ items, rarity }: TierReward): string => (items === 1 ? `${/^[aeiou]/.test(rarity) ? 'an' : 'a'} ${rarity} item` : `${items} ${rarity} items`);

/** "One hour" / "45 minutes": the Hall's time limit in the hero's words (ca-07). */
export const hallTime = (minutes: number): string => (minutes === 60 ? 'One hour' : minutes % 60 === 0 ? `${minutes / 60} hours` : `${minutes} minutes`);

/** ca-07: the hero's line right after the pick — the first time the team learns which CA the Hall drew. */
export const hallChosenLine = (caId: string, minutes: number): string => {
  const ca = caById(caId);
  return `The champions set us ${ca ? `${ca.name} at ${ca.boss}` : 'a trial'}! ${hallTime(minutes)}, and we do it here. Let's go!`;
};

/** ca-07: the hero's line when the hour ran out and the team was put back outside the Hall. */
export const HALL_EXPIRED_LINE = 'Out of time. The Hall is closed to us now.';

/** room-types-10: the hero's line once the team woke a Cursed Shrine. */
export const shrineWokenLine = (bossDelta: number): string =>
  `The shrine's curse is on us. The next boss wants ${bossDelta === 1 ? 'one' : bossDelta} more, but pays better!`;

/**
 * room-types-14: the hero's line once the team made an offering at a Blood Altar, per effect. A reveal names each
 * revealed room's task by direction (the board itself does not show a scouted room's task).
 */
export function altarLine(effect: string, view?: TeamView, altar?: string): string {
  if (effect === 'better-next-monster-reward') return 'The altar blessed us: our next Monster Room pays better!';
  if (effect === 'next-boss-delta') return 'The altar blessed us: the next boss wants one less!';
  const around = view && altar ? view.rooms.filter((r) => r.id !== altar && r.intel?.content && !r.visited && r.task && view.state.moves.some((m) => m.to === r.id)) : [];
  if (!around.length) return 'The altar showed us what waits in the rooms around it!';
  return `The altar shows us: ${around.map((r) => `${direction(view!, altar!, r.id)}, ${r.task!.title}`).join('; ')}.`;
}
