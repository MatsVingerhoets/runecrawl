import { itemDef, type ItemDef, type Rarity, type TeamView } from '@runecrawl/shared';
import { hotbarAction } from './hotbarUse';

/**
 * The item-use modal's rules (item-modal-03, art/ITEM-MODAL.md §1 + §5): pure, so they are tested without a DOM. One
 * function says whether Use item is enabled and what it leads to; the server still decides (use-key / use-item
 * validate everything). Texts are in the modal's voice (the hero's speech lines live in hotbarUse.ts).
 */
export type ModalState =
  /** Use item sends `use-item` (no target, or arms it). */
  | { kind: 'use-item'; item: string }
  /** A key: one door opens at once, several ask which (after Use item). */
  | { kind: 'doors'; doors: { to: string; label: string }[] }
  /** Use item is disabled; the reason is shown under it and the modal stays open. */
  | { kind: 'disabled'; reason: string };

export const REASON = {
  held: 'It works on its own while you carry it.',
  reroll: "It is spent from a reward's Reroll button.",
  noDoor: 'None of the doors here take this key.',
  notYet: 'This item cannot be used yet.',
} as const;

export function modalState(view: TeamView, item: string): ModalState {
  const def = itemDef(item);
  if (def?.activation === 'held') return { kind: 'disabled', reason: def.target === 'pending-reward' ? REASON.reroll : REASON.held };
  const a = hotbarAction(view, item);
  if (a.kind === 'info') return { kind: 'disabled', reason: a.note === 'None of the doors here take this key.' ? REASON.noDoor : REASON.notYet };
  if (a.kind === 'doors') return { kind: 'doors', doors: a.doors.map((d) => ({ to: d.to, label: d.label[0]!.toUpperCase() + d.label.slice(1) })) };
  return a;
}

/** The warning line under the description (§2): hostile items and ones that move teams; null for the rest. */
export function itemWarning(def: ItemDef | undefined): string | null {
  if (!def) return null;
  if (def.hostile === 'team') return "Hostile: used on a rival team. Their Shield blocks it, a Mirror Charm sends it back.";
  if (def.hostile === 'trap') return 'Hostile: leaves a trap for the next rival team.';
  if (def.relocates) return 'Moves teams. A Portal Anchor blocks it.';
  return null;
}

/** The small rarity line under the sprite (§2, brass text — never a colour alone). */
export const rarityLabel = (r: Rarity): string => r[0]!.toUpperCase() + r.slice(1);
