import { itemDef, offerable, type EventRules, type ItemType, type RoomView, type TeamView } from '@runecrawl/shared';
import { loosePickable } from './AnvilForge';
import { OneSlot } from './JokerSwap';

type Offerings = EventRules['altar']['offerings'];
type Offering = Offerings[keyof Offerings];

/** What an offering does, in one sentence ending on its question mark (room-types-14). */
export function blessing(o: Offering): string {
  switch (o.effect) {
    case 'reveal-neighbour-tasks':
      return o.radius === 1 ? 'see the task of every room next to the altar' : `see the task of every room up to ${o.radius} rooms from the altar`;
    case 'better-next-monster-reward':
      return `your next Monster Room pays ${o.extraRolls === 1 ? 'one extra item' : `${o.extraRolls} extra items`}, at least ${o.minRarity}`;
    case 'next-boss-delta':
      return `your next boss asks for ${-o.delta} less`;
  }
}

/** The altar's table for the modal panel: one line per rarity the altar takes. */
export function altarText(offerings: Offerings): string {
  const rows = (Object.entries(offerings) as [string, Offering][]).map(([rarity, o]) => `${rarity[0]!.toUpperCase()}${rarity.slice(1)}: ${blessing(o)}.`);
  return `Destroy one item on the altar. Its rarity decides the blessing. ${rows.join(' ')}`;
}

/** The team's items the altar takes: no runes, bone items, legendaries or units in the Sealed Pouch. */
export const offerableItems = (view: TeamView, room: RoomView, picked: readonly ItemType[]) => loosePickable(view, picked, (id) => offerable(id, { altar: { usesPerTeam: 1, offerings: room.altar!.offerings } }));

/** The question above the Offer button. */
export function altarAsk(view: TeamView, room: RoomView, picked: readonly ItemType[]): string {
  const o = picked[0] ? (room.altar!.offerings as Partial<Record<string, Offering>>)[itemDef(picked[0])!.rarity] : undefined;
  if (o) return `Destroy it ${o.effect === 'reveal-neighbour-tasks' ? 'to' : 'so'} ${blessing(o)}?`;
  return offerableItems(view, room, []).length ? 'Pick one item to offer.' : 'You have no item the altar takes.';
}

interface AltarOfferProps {
  view: TeamView;
  room: RoomView;
  picked: ItemType[];
  onPicked: (picked: ItemType[]) => void;
  onOffer: () => void;
  reason: string | null;
}

/** The Blood Altar in the room modal (room-types-14): the Joker's one slot, the item's blessing named before the confirm. */
export function AltarOffer({ view, room, picked, onPicked, onOffer, reason }: AltarOfferProps) {
  return <OneSlot items={offerableItems(view, room, picked)} picked={picked} onPicked={onPicked} onGo={onOffer} label="Offer" ask={altarAsk(view, room, picked)} reason={reason} verb={(n) => `Offer ${n} on the altar`} />;
}
