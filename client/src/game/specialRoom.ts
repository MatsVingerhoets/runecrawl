import { isSpecialKind, type RoomView, type SpecialKind, type TeamView } from '@runecrawl/shared';

/**
 * The special room modal's content (room-types-03): one entry per kind, so every room ticket only adds its own actions
 * (anvil `room-types-08`, joker `-09`, shrine `-10`, vault `-11`, trial `-13`, altar `-14`, portals `-16`, crypt `crypt-04`).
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
  /** What the confirm step lists before anything is sent. */
  spend: string[];
  gain: string[];
}

export interface RoomContent {
  title: string;
  text: (room: RoomView) => string;
  actions: (view: TeamView, room: RoomView) => RoomActionDef[];
}

const none = (): RoomActionDef[] => [];

export const ROOM_CONTENT: Record<SpecialKind, RoomContent> = {
  anvil: { title: "Smith's Anvil", text: () => 'Lay two items of the same rarity on the anvil and the smith forges one random item of the next rarity. Legendary items, keys and bone items cannot be forged.', actions: none },
  joker: { title: "Joker's Room", text: () => 'Hand the joker one item and he hands back a different random item of the same rarity.', actions: none },
  shrine: { title: 'Cursed Shrine', text: () => 'Wake the shrine and your next boss demands more from you, but its loot is richer. Only your team is touched by it.', actions: none },
  vault: { title: 'Sealed Vault', text: () => 'The vault is open to you. Its treasure is yours, once.', actions: none },
  trial: { title: 'Trial Chamber', text: (room) => `${room.trial ? `${room.trial.task.title}. ` : ''}Take the trial and finish it while you stay in this chamber for its reward. You may leave at any time and keep your progress.`, actions: none },
  altar: { title: 'Blood Altar', text: () => 'Place an offering on the altar. The rarer the offering, the stronger the blessing.', actions: none },
  'ancient-portal': { title: 'Ancient Portal', text: () => 'Step into the portal to wake it for your team. With two awake, you can travel between them.', actions: none },
  hall: { title: 'Hall of Champions', text: () => "The champions' challenges wait here. Pick one, and the others close for your team.", actions: none },
  crypt: { title: 'Crypt', text: () => 'A crypt sealed with bone. Its relic belongs to the team that finishes the task inside.', actions: none },
};

/** The special room the team stands in, or null: the modal's open condition (restores after a reload from the view alone). */
export function specialRoomHere(view: TeamView): (RoomView & { kind: SpecialKind }) | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  return here?.kind && isSpecialKind(here.kind) ? (here as RoomView & { kind: SpecialKind }) : null;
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
