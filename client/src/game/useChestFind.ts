import { itemDef } from '@runecrawl/shared';
import { useCallback, useRef, useState } from 'react';
import { itemIcon } from './itemIcon';
import { SHOWCASE_TIERS } from './itemShowcase';
import type { BurstStyle } from './chestBurst';
import type { ChestBurstEvent } from './PixiBoard';

let nextBurst = 1;

/**
 * anim-01-chest-open: a chest's find, from the board to the modal. `found(room, items)` after a real opening plays the
 * burst on the board (`burst` → PixiBoard); its hand-off (`onBurst`) opens the found-item modal (`shown`) with the big
 * sprite flying in from there. An empty chest opens the modal straight away.
 */
export function useChestFind(style?: BurstStyle) {
  const [burst, setBurst] = useState<ChestBurstEvent | null>(null);
  const [shown, setShown] = useState<{ items: string[]; from: { x: number; y: number; size: number } | null } | null>(null);
  const items = useRef<string[]>([]);
  const found = useCallback((room: string, got: readonly string[]) => {
    items.current = [...got];
    if (!got.length) { setShown({ items: [], from: null }); return; }
    const rarity = itemDef(got[0]!)?.rarity ?? 'common';
    setBurst({ id: nextBurst++, room, icon: itemIcon(got[0]!), palette: SHOWCASE_TIERS[rarity].palette, ...(style ? { style } : {}) });
  }, [style]);
  const onBurst = useCallback((_id: number, from: { x: number; y: number; size: number }) => setShown({ items: items.current, from }), []);
  const close = useCallback(() => setShown(null), []);
  return { burst, onBurst, shown, found, close };
}
