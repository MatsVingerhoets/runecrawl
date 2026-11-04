/**
 * The OSRS Wiki's file name for an item's inventory icon: the item's name with spaces as underscores and the first
 * letter upper case ("Vorkath's head" → "Vorkath's_head.png"). Icons are fetched into client/public/art/osrs by
 * scripts/osrs-icons.ts; the client shows `/art/osrs/<file>` and hides a missing one.
 */
/** Items whose wiki icon has another file name (a pet with forms, other capitals), by lower-case name (task-pool-02). */
const ICON_FILE: Record<string, string> = {
  gull: 'Gull (pet)', // 'Gull.png' is a 550 × 236 picture of the bird
  'ikkle hydra': 'Ikkle Hydra (serpentine)', // the inventory icon; '(follower, serpentine)' is a 1014 × 1477 render that froze the board in headless captures
  muphin: 'Muphin (ranged)',
  'pet smoke devil': 'Pet Smoke Devil',
  'pet dagannoth rex': 'Pet Dagannoth Rex',
  'pet dagannoth prime': 'Pet Dagannoth Prime',
  'pet dagannoth supreme': 'Pet Dagannoth Supreme',
  'scythe of vitur (uncharged)': 'Scythe of Vitur (uncharged)',
};

export const osrsIconFile = (item: string): string => {
  const name = (ICON_FILE[item.trim().toLowerCase()] ?? item.trim()).replace(/ /g, '_');
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}.png`;
};
