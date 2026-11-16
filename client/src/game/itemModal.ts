import { ITEM_REASONS, itemDef, type Rarity, type TeamToken, type TeamView } from '@runecrawl/shared';
import { hotbarAction, NO_FREE_RIVAL_NOTE, NO_OWN_ITEM_NOTE, NO_RIVAL_HERE_NOTE, NO_RIVAL_NOTE, NO_TARGET_NOTE, type DirectionChoice, type ItemChoice, type TargetKind, type TeamChoice } from './hotbarUse';

/**
 * The item-use modal's rules (item-modal-03, art/ITEM-MODAL.md §1 + §5): pure, so they are tested without a DOM. One
 * function says whether Use item is enabled and what it leads to; the server still decides (use-key / use-item
 * validate everything). Every text comes from the registry (`description`, `warning`, `ITEM_REASONS`; item-modal-04) —
 * the hero's speech lines live in hotbarUse.ts.
 */
export type ModalState =
  /** Use item sends `use-item` (no target, or arms it). */
  | { kind: 'use-item'; item: string }
  /** A rune: one barrier opens at once, several ask which (after Use item). */
  | { kind: 'doors'; doors: { to: string; label: string }[] }
  /** Use item closes the modal and the board asks for the place (sys-12). */
  | { kind: 'select-target'; item: string; targetKind: TargetKind; valid: string[] }
  /** The place was picked on the board: this visit confirms it (the component sets this, not `modalState`). */
  | { kind: 'use-target' }
  /** Use item opens the direction step inside the modal (sys-13); the pick is confirmed before the request. */
  | { kind: 'pick-direction'; item: string; directions: DirectionChoice[] }
  /** Use item opens the team step (sys-13): rival names + colours. */
  | { kind: 'pick-team'; item: string; teams: TeamChoice[] }
  /** Use item opens the Blood Contract's task step (contract-04), then the team step. */
  | { kind: 'pick-contract'; item: string; teams: TeamChoice[] }
  /** Use item opens the own-item step (sys-13): what the pouch may seal. */
  | { kind: 'pick-item'; item: string; items: ItemChoice[] }
  /** Use item is disabled; the reason is shown under it and the modal stays open. */
  | { kind: 'disabled'; reason: string };

export const REASON = ITEM_REASONS;

export function modalState(view: TeamView, item: string, rivals: readonly TeamToken[] = []): ModalState {
  const def = itemDef(item);
  if (def?.activation === 'held') return { kind: 'disabled', reason: def.target === 'pending-reward' ? REASON.reroll : REASON.held };
  if (def?.activation === 'carried' && !(def.target === 'adjacent-gate' && hotbarAction(view, item, rivals).kind === 'doors')) return { kind: 'disabled', reason: def.usage ?? REASON.notYet };
  const a = hotbarAction(view, item, rivals);
  if (a.kind === 'info') return { kind: 'disabled', reason: a.note === 'None of the barriers here take this rune.' ? REASON.noDoor : a.note === NO_TARGET_NOTE ? REASON.noTarget : a.note === NO_RIVAL_NOTE ? REASON.noRival : a.note === NO_FREE_RIVAL_NOTE ? NO_FREE_RIVAL_NOTE : a.note === NO_RIVAL_HERE_NOTE ? REASON.noRivalHere : a.note === NO_OWN_ITEM_NOTE ? REASON.noOwnItem : REASON.notYet };
  if (a.kind === 'doors') return { kind: 'doors', doors: a.doors.map((d) => ({ to: d.to, label: d.label[0]!.toUpperCase() + d.label.slice(1) })) };
  return a;
}

/** The small rarity line under the sprite (§2, brass text — never a colour alone). */
export const rarityLabel = (r: Rarity): string => r[0]!.toUpperCase() + r.slice(1);
