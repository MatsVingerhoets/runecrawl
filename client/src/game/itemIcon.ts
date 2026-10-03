/**
 * One icon lookup for the hotbar and the item modal (item-modal-05). Every registry item has its own `ui_item_<id>_01`
 * in `/art/ui` (item-icons-01, all 32 drawn 2026-10-03 by `scripts/icon-kit.mjs` + the key family from
 * `scripts/hotbar-kit.mjs`); an id that is not in the map (a future item) shows the stand-in bundle with the "?" tag
 * (`scripts/item-standin.mjs`), so nothing ever renders a broken image. All three hotbar sizes exist for both
 * (`_m` 20 px below 560 px wide, `_s` 16 px on phones — the breakpoints live in Hotbar.tsx / styles.css).
 */
export type IconSize = '' | '_m' | '_s';

/** Item type → icon file under /art/ui (authored by scripts/hotbar-kit.mjs; one entry per drawn icon). */
const ICONS: Record<string, string> = {
  'key:bronze': 'ui_item_key_bronze_01',
  'oracle-eye': 'ui_item_oracle_eye_01',
  'smoke-bomb': 'ui_item_smoke_bomb_01',
  'lockpick-set': 'ui_item_lockpick_set_01',
  'sealed-pouch': 'ui_item_sealed_pouch_01',
  'skeleton-key': 'ui_item_skeleton_key_01',
  'tracking-rune': 'ui_item_tracking_rune_01',
  shield: 'ui_item_shield_01',
  'mirror-charm': 'ui_item_mirror_charm_01',
  'portal-anchor': 'ui_item_portal_anchor_01',
  'recall-stone': 'ui_item_recall_stone_01',
  'random-teleport': 'ui_item_random_teleport_01',
  'swap-stone': 'ui_item_swap_stone_01',
  'boss-locator': 'ui_item_boss_locator_01',
  'dungeon-compass': 'ui_item_dungeon_compass_01',
  'ancient-compass': 'ui_item_ancient_compass_01',
  clairvoyance: 'ui_item_clairvoyance_01',
  'cartographers-ink': 'ui_item_cartographers_ink_01',
  'treasure-map': 'ui_item_treasure_map_01',
  footprints: 'ui_item_footprints_01',
  'thiefs-hand': 'ui_item_thiefs_hand_01',
  'curse-of-burden': 'ui_item_curse_of_burden_01',
  cloak: 'ui_item_cloak_01',
  'lucky-coin': 'ui_item_lucky_coin_01',
  'greedy-hands': 'ui_item_greedy_hands_01',
  'scavenger-bag': 'ui_item_scavenger_bag_01',
  'key:iron': 'ui_item_key_iron_01',
  'key:steel': 'ui_item_key_steel_01',
  'blood-contract': 'ui_item_blood_contract_01',
  'mimic-detector': 'ui_item_mimic_detector_01',
  'mimic-lure': 'ui_item_mimic_lure_01',
  'bait-chest': 'ui_item_bait_chest_01',
};
export const UNKNOWN_ICON = 'ui_item_unknown_01';

/** True when the item has its own icon (the stand-in is used otherwise). */
export const hasOwnIcon = (item: string) => item in ICONS;

/** URL of the item's icon at the given hotbar size (the modal uses the plain 24-px one). */
export const itemIcon = (item: string, size: IconSize = ''): string => `/art/ui/${ICONS[item] ?? UNKNOWN_ICON}${size}.png`;
