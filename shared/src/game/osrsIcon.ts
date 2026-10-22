/**
 * The OSRS Wiki's file name for an item's inventory icon: the item's name with spaces as underscores and the first
 * letter upper case ("Vorkath's head" → "Vorkath's_head.png"). Icons are fetched into client/public/art/osrs by
 * scripts/osrs-icons.ts; the client shows `/art/osrs/<file>` and hides a missing one.
 */
export const osrsIconFile = (item: string): string => {
  const name = item.trim().replace(/ /g, '_');
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}.png`;
};
