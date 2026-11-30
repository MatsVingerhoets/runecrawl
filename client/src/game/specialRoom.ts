import { caById, isSpecialKind, RELIC_TEXT, type HallRun, type RoomView, type SpecialKind, type TeamView } from '@runecrawl/shared';
import { altarText } from './AltarOffer';
import type { TierLook } from './modalFrame';
import { hallTime, tierPrize } from './rewardText';

/**
 * The special room modal's content (room-types-03): one entry per kind, so every room ticket only adds its own actions
 * (anvil `room-types-08`, joker `-09`, shrine `-10`, vault `-11`, altar `-14`, portals `-16`, crypt `crypt-04`).
 * Copy only — rule numbers come from the public rules once an action needs them, never typed in here.
 */
export interface RoomActionDef {
  /** Sent as `action` to `POST /api/game/room-action`. */
  id: string;
  /** The button. */
  label: string;
  args?: Record<string, unknown>;
  /** Why it cannot be pressed right now (the button greys out and the line shows under it). */
  disabled?: string;
  /** The button's colours (ca-07: a Hall difficulty, greyish red → clear red); the Use red otherwise. */
  look?: TierLook;
  /** A small line under the button (ca-07: a Hall trial's tier and prize). */
  note?: string;
  /** room-types-16: the button hands over to the board pick (the Ancient Portal's Travel) instead of the confirm step. */
  aim?: true;
  /** A plain one-line "are you sure" confirm in place of the give/get trade (ca-07 Hall, owner 2026-10-16). */
  sure?: string;
  /** What the confirm step lists before anything is sent. */
  spend: string[];
  gain: string[];
}

export interface RoomContent {
  title: string;
  /** An icon under /art/ui shown in place of the title plaque (owner 2026-10-16: "instead of the titles … an icon"); the title stays its label. */
  icon?: string;
  text: (room: RoomView, view: TeamView) => string;
  actions: (view: TeamView, room: RoomView) => RoomActionDef[];
  /** The line above the buttons when it is not the default question (e.g. "Finish the task to get out."). */
  ask?: (view: TeamView, room: RoomView) => string | null;
  /** The closing button's label when "Leave it" would be wrong (a Bait Chest cannot be left). */
  close?: string;
}

/** The crypt's state for this team (crypt-04): not started, started (held inside), or cleared (holds the relic). */
export function cryptStage(view: TeamView, room: RoomView): 'closed' | 'running' | 'cleared' {
  if (room.crypt?.relic && view.state.relics?.includes(room.crypt.relic)) return 'cleared';
  return view.state.cryptRun?.room === room.id ? 'running' : 'closed';
}

const relicName = (room: RoomView) => (room.crypt?.relic ? RELIC_TEXT[room.crypt.relic].name : 'relic');

/** The crypt (crypt-04, §7a): task + relic first, then Start — which says in plain words that there is no way out. */
const CRYPT: RoomContent = {
  title: 'Crypt',
  text: (room, view) => {
    const task = (room.crypt?.task.title ?? 'its task').replace(/^Crypt:\s*/, ''); // the plaque already says Crypt
    const stage = cryptStage(view, room);
    if (stage === 'cleared') return `You cleared this crypt. The ${relicName(room)} is yours for the rest of the event.`;
    if (stage === 'running') return `The crypt holds you until its task is done: ${task}.`;
    return `The crypt asks for ${task}. Clear it and the ${relicName(room)} is yours for the rest of the event. Once you start, there is no way out until the task is done.`;
  },
  actions: (view, room) =>
    cryptStage(view, room) === 'closed'
      ? [{ id: 'start', label: 'Start', spend: ['your way out until the task is done (no walking out, no Smoke Bomb, Recall Stone, Random Teleport or Swap Stone)'], gain: [`the ${relicName(room)} when the task is done`] }]
      : [],
  ask: (view, room) => {
    const stage = cryptStage(view, room);
    return stage === 'running' ? 'Finish the task to get out.' : stage === 'cleared' ? 'Nothing more to find here.' : null;
  },
};

/** Where this team stands in a Hall (ca-07): no choice yet, its trial running, beaten, or over (time ran out / walked out). */
export function hallStage(room: RoomView, now = Date.now()): 'open' | 'running' | 'done' | 'spent' {
  const run = room.hall?.run;
  if (!run) return 'open';
  if (run.state === 'active') return Date.parse(run.until) > now || run.held?.length ? 'running' : 'spent'; // a waiting screenshot claim keeps it open
  return run.state === 'done' ? 'done' : 'spent';
}
/** Whole minutes left on a running trial, rounded up (server time `until`; the client only counts down). */
export const hallMinutesLeft = (run: HallRun, now = Date.now()): number => Math.max(0, Math.ceil((Date.parse(run.until) - now) / 60_000));
/** The repeat-setting caveat for an unlock-detected CA (ca-03 `CA_UNLOCK_HINT`), short enough for the confirm step. */
const HALL_REPEAT_HINT = 'Own it already? Turn on the OSRS repeat setting for Combat Achievements.';
const TIER_NAME = { hard: 'Hard', extreme: 'Extreme', prestige: 'Prestige' } as const;
const chosenCa = (room: RoomView) => (room.hall?.run ? caById(room.hall.run.caId) : undefined);

/**
 * The Hall of Champions (ca-07, owner 2026-10-16: "pick the difficulty not knowing what task they will get"): three
 * difficulties as buttons with their prize; the CA is drawn on the server when the team confirms, and only then named —
 * in the hero's line, the panel and the plaque.
 */
const HALL: RoomContent = {
  title: 'Hall of Champions',
  text: (room) => {
    const stage = hallStage(room), ca = chosenCa(room);
    if (stage === 'running' && room.hall?.run?.held?.length && Date.parse(room.hall.run.until) <= Date.now()) return `Your screenshot of ${ca?.name} waits for an admin. The trial stays open until it is checked.`;
    if (stage === 'running') return `Your trial: ${ca?.name}. ${ca?.task ?? ''}${ca?.detection.mode === 'ca-unlock' ? ` ${HALL_REPEAT_HINT}` : ''}`;
    if (stage === 'done') return `You beat ${ca?.name}. The Hall has nothing more for your team.`;
    if (stage === 'spent') return 'Your trial here is over. The Hall is closed to your team.';
    return `Pick a difficulty and the champions set you a Combat Achievement of it, unseen until you choose. Complete it here within ${hallTime(room.hall?.minutes ?? 60).toLowerCase()}; leaving the Hall gives it up.`;
  },
  actions: (_view, room) => {
    if (hallStage(room) !== 'open' || !room.hall) return [];
    const { slots, minutes } = room.hall;
    return slots.map(({ tier, reward }, slot) => {
      const prize = tierPrize(reward);
      return {
        id: 'choose', label: TIER_NAME[tier], look: tier, args: { slot }, note: prize,
        sure: 'Are you sure? There is no going back.',
        spend: ['the other two difficulties'],
        gain: [`${prize} if you do it here within ${hallTime(minutes).toLowerCase()}`],
      };
    });
  },
  ask: (_view, room) => {
    const stage = hallStage(room);
    if (stage === 'running' && room.hall?.run) return `${hallMinutesLeft(room.hall.run)} min left. Do it here.`;
    return stage === 'open' ? 'How hard a trial will you take?' : 'Nothing more to find here.';
  },
};

const none = (): RoomActionDef[] => [];

/** The rooms with a modal: the special rooms, a chest once the team found its mimic (room-types-04), a rival's Bait Chest that caught the team (room-types-07). */
export type ModalKind = SpecialKind | 'chest' | 'bait';

/** "Mimic: 2 Bones" → "2 Bones". */
const mimicAsk = (title: string): string => title.replace(/^Mimic:\s*/i, '');

export const ROOM_CONTENT: Record<ModalKind, RoomContent> = {
  anvil: {
    title: "Smith's Anvil",
    icon: 'ui_room_anvil_01',
    text: () => 'Lay two items of the same rarity on the anvil and the smith forges one random item of the next rarity. Legendary items, runes, bone items and items in the Sealed Pouch cannot be forged.',
    actions: none, // room-types-08: the picker in the modal (AnvilForge) makes the one action, anvilForgeAction
    ask: (_view, room) => ((room.anvil?.usesLeft ?? 0) > 0 ? null : 'Your team has used this anvil.'),
  },
  joker: {
    title: "Joker's Room",
    icon: 'ui_room_joker_01',
    text: () => 'Hand the joker one item and he hands back a different random item of the same rarity. Runes, bone items and items in the Sealed Pouch stay with you.',
    actions: none, // room-types-09: the picker in the modal (JokerSwap) makes the one action, jokerSwapAction
    ask: (_view, room) => ((room.joker?.usesLeft ?? 0) > 0 ? null : 'Your team has used this room.'),
  },
  shrine: {
    title: 'Cursed Shrine',
    icon: 'ui_room_shrine_01',
    text: (room) => {
      const s = room.shrine;
      if (!s) return 'Wake the shrine and your next boss demands more from you, but its loot is richer.';
      const more = s.reward.extraRolls === 1 ? 'one extra item' : `${s.reward.extraRolls} extra items`;
      const trade = `asks for ${s.bossDelta} more. In return it pays ${more}, at least ${s.reward.minRarity}, with a ${Math.round(s.reward.legendaryChanceBonus * 100)}% better chance of a legendary.`;
      if (s.used) return s.active ? `Your team woke this shrine. Your next boss ${trade}` : 'Your team woke this shrine and its boss has fallen. The curse is spent.';
      return `Wake the shrine and your next boss ${trade}`; // owner 2026-10-16: no "only your team" line
    },
    // room-types-10: one action, the plain confirm (as the Anvil and the Joker)
    actions: (_view, room) => (room.shrine && !room.shrine.used && !room.shrine.cursed ? [{ id: 'wake', label: 'Wake the shrine', sure: 'Are you sure? There is no going back.', spend: [], gain: [] }] : []),
    ask: (_view, room) => (room.shrine?.used ? 'Your team has woken this shrine.' : room.shrine?.cursed ? "Your team already carries a shrine's curse." : null),
  },
  vault: { title: 'Sealed Vault', text: () => 'The vault is open to you. Its treasure is yours, once.', actions: none }, // never opened: specialRoomHere skips the vault
  altar: {
    title: 'Blood Altar',
    icon: 'ui_room_altar_01',
    text: (room) => (room.altar ? altarText(room.altar.offerings) : 'Place an offering on the altar. The rarer the offering, the stronger the blessing.'),
    actions: none, // room-types-14: the picker in the modal (AltarOffer) makes the one action, altarOfferAction
    ask: (_view, room) => ((room.altar?.usesLeft ?? 0) > 0 ? null : 'Your team has used this altar.'),
  },
  'ancient-portal': {
    title: 'Ancient Portal',
    // portal-links-01 (owner 2026-11-01): each portal is linked to one partner, shown as a shadow on the map while you stand here
    text: (_room, view) => {
      const to = view.state.portalTargets?.[0];
      if (!to) return 'The portal is dormant: it leads nowhere.';
      return `This portal is linked to another one ${compassWord(view, view.state.currentRoom, to)} of here — its shadow shows on the map. Step through and back, as often as you like.`;
    },
    // room-types-16 (owner 2026-10-16: option A): Travel hands over to the board, the picked portal comes back here to confirm
    actions: (view) => ((view.state.portalTargets?.length ?? 0) > 0 ? [{ id: 'travel', label: 'Travel', aim: true, spend: [], gain: [] }] : []),
    ask: (view) => ((view.state.portalTargets?.length ?? 0) > 0 ? null : 'This portal leads nowhere.'),
  },
  hall: HALL,
  crypt: CRYPT,
  // room-types-04 (owner 2026-10-17, option A): the hero cries "It's a mimic!", this opens; every team its own mimic
  chest: {
    title: 'Mimic',
    icon: 'ui_room_mimic_01',
    text: (room) => {
      const m = room.chest?.mimic;
      if (!m) return 'Just a chest.';
      const prize = m.items === 1 ? 'one item' : `${m.items} items`;
      // room-types-06 (owner 2026-10-17): the team's own lured mimic — only this team sees it, and it waits for the team
      if (m.lured && !m.progress) return `Your lure made this chest a mimic! Get ${mimicAsk(m.task.title)} here to beat it and it pays ${prize}. Leave it and it waits for you.`;
      if (m.progress) return `Your team is fighting the mimic. Get ${mimicAsk(m.task.title)} here to beat it and it pays ${prize}. Walk out and the fight starts over.`;
      // room-types-05: the Mimic Detector found it, so it can be robbed instead
      const steal = m.steal ? ` Or steal ${m.steal === 1 ? 'one item' : `${m.steal} items`} without the fight: your Mimic Detector showed you how.` : '';
      return `The chest is a mimic! Get ${mimicAsk(m.task.title)} here to beat it and it pays ${prize}.${steal} Leave it and it waits for you.`;
    },
    actions: (_view, room) => {
      const m = room.chest?.mimic;
      if (!m || m.progress) return [];
      const fight: RoomActionDef = { id: 'fight', label: 'Fight', sure: 'Fight the mimic?', spend: [], gain: [] };
      return m.steal ? [fight, { id: 'steal', label: 'Steal', sure: 'Steal from the mimic? It stays behind for good.', spend: [], gain: [] }] : [fight];
    },
    ask: (_view, room) => (room.chest?.mimic?.progress ? 'Finish the fight here.' : null),
  },
  // room-types-07 (owner 2026-10-17): the catch pops up as a modal too, with the hero's line; nothing to choose
  bait: {
    title: 'Bait Chest',
    icon: 'ui_item_bait_chest_01',
    text: (room) => {
      const task = room.bait?.task;
      return `A rival team left a Bait Chest here, and it caught you! Get ${task ? mimicAsk(task.title) : 'its drops'} here to beat it. Only then do your drops count for this room. It pays nothing.`;
    },
    actions: none,
    ask: () => 'Beat it here.',
    close: 'Fight it',
  },
};

/** The Blood Altar's one action (room-types-14): the item destroyed, with the plain confirm. */
export const altarOfferAction = (item: string): RoomActionDef => ({ id: 'offer', label: 'Offer', args: { item }, sure: 'Are you sure? There is no going back.', spend: [], gain: [] });

/** Where `to` lies from `from`, in eight directions (a far portal is rarely straight north). */
export function compassWord(view: TeamView, from: string, to: string): string {
  const a = view.rooms.find((r) => r.id === from), b = view.rooms.find((r) => r.id === to);
  if (!a || !b) return 'that way';
  const dx = b.x - a.x, dy = b.y - a.y;
  const ns = dy < 0 ? 'north' : 'south', ew = dx > 0 ? 'east' : 'west';
  if (dx === 0 || Math.abs(dy) > 2 * Math.abs(dx)) return ns;
  if (dy === 0 || Math.abs(dx) > 2 * Math.abs(dy)) return ew;
  return `${ns}-${ew}`;
}

/** The Ancient Portal's confirm (room-types-16): names the picked portal; sent to `POST /api/game/portal-travel`. */
export const portalTravelAction = (view: TeamView, to: string): RoomActionDef => ({ id: 'travel', label: 'Travel', args: { to }, sure: `Step through to the portal to the ${compassWord(view, view.state.currentRoom, to)}?`, spend: [], gain: [] });

/** The Joker's Room's one action (room-types-09): the item handed over, with the plain confirm (owner 2026-10-16). */
export const jokerSwapAction = (item: string): RoomActionDef => ({ id: 'swap', label: 'Swap', args: { item }, sure: 'Are you sure? There is no going back.', spend: [], gain: [] });

/** The Smith's Anvil's one action (room-types-08): the two items laid on it, with the plain confirm (owner 2026-10-16). */
export const anvilForgeAction = (items: readonly string[]): RoomActionDef => ({ id: 'forge', label: 'Forge', args: { items: [...items] }, sure: 'Are you sure? There is no going back.', spend: [], gain: [] });

/**
 * The special room the team stands in, or null: the modal's open condition (restores after a reload from the view alone).
 * A Sealed Vault has no modal: its treasure pops up on walking in and there is nothing else to do (room-types-11).
 */
export function specialRoomHere(view: TeamView): (RoomView & { kind: ModalKind }) | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (here?.bait?.task) return { ...here, kind: 'bait' } as unknown as RoomView & { kind: 'bait' }; // room-types-07: a rival's Bait Chest caught the team here (its own modal, the room stays a Monster Room)
  if (here?.kind === 'chest') return here.chest?.mimic ? (here as RoomView & { kind: 'chest' }) : null; // room-types-04: a mimic the team found
  return here?.kind && isSpecialKind(here.kind) && here.kind !== 'vault' ? (here as RoomView & { kind: SpecialKind }) : null;
}

/** The modal's own state: which step, the picked action, one request in flight, the last refusal. */
export interface RoomModalState {
  stage: 'main' | 'confirm';
  action: RoomActionDef | null;
  busy: boolean;
  reason: string | null;
}

export type RoomModalEvent =
  | { type: 'pick'; action: RoomActionDef }
  | { type: 'back' }
  | { type: 'confirm' }
  | { type: 'done' }
  | { type: 'refused'; reason: string };

export const ROOM_MODAL_START: RoomModalState = { stage: 'main', action: null, busy: false, reason: null };

/**
 * One step of the modal (pure, so the rules are tested without a DOM): picking an action only opens the confirm step,
 * Back sends nothing, Confirm sends exactly once (`send` is set) and locks every button until the server answers; a
 * refusal comes back to the room with the server's reason.
 */
export function roomModalStep(s: RoomModalState, e: RoomModalEvent): { state: RoomModalState; send?: RoomActionDef } {
  if (s.busy && e.type !== 'done' && e.type !== 'refused') return { state: s };
  switch (e.type) {
    case 'pick':
      return e.action.disabled ? { state: s } : { state: { ...s, stage: 'confirm', action: e.action, reason: null } };
    case 'back':
      return { state: { ...s, stage: 'main', action: null } };
    case 'confirm':
      return s.stage === 'confirm' && s.action ? { state: { ...s, busy: true }, send: s.action } : { state: s };
    case 'done':
      return { state: ROOM_MODAL_START };
    case 'refused':
      return { state: { ...ROOM_MODAL_START, reason: e.reason } };
  }
}
