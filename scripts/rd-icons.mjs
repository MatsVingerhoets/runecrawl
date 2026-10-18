// Retro Diffusion item icons (skill .claude/skills/sprite-prompt §17–18, owner 2026-10-04): an owner-picked take is the
// icon EXACTLY as generated — 48 × 48, never downscaled, redrawn or recoloured. The only step: the flat background the
// take was generated on (white, sometimes grey) becomes transparent by flood fill from the four corners. The hotbar shows
// a 48-px icon at 1× (48 px), the modal at 3× (144 px). Usage: node scripts/rd-icons.mjs → client/public/art/ui/ + art/gen/
import fs from 'node:fs';
import { PNG } from 'pngjs';

/** icon file → the picked take in art/gen/candidates (art/PROMPTS.md batch 14+). */
const PICKED = {
  ui_item_cloak_01: 'ui_item_cloak_rd-take3.png', // owner 2026-10-04: "take 3 looks the best", 48 px over 64
  // item-icons-02 batch 1 (art/PROMPTS.md batch 16, owner 2026-10-09)
  ui_item_sealed_pouch_01: 'ui_item_sealed_pouch_rd-take1.png',
  ui_item_tracking_rune_01: 'ui_item_tracking_rune_rd-take1.png',
  ui_item_smoke_bomb_01: 'ui_item_smoke_bomb_rd-take5.png', // owner: "yea this works approved"
  // item-icons-02 batch 2 (art/PROMPTS.md batch 16, owner 2026-10-09: "i like the portal anchor alot")
  ui_item_shield_01: 'ui_item_shield_rd-take1.png',
  ui_item_mirror_charm_01: 'ui_item_mirror_charm_rd-take1.png',
  ui_item_portal_anchor_01: 'ui_item_portal_anchor_rd-take1.png',
  // batch 3 (owner 2026-10-09: swap stone "ooh i like the new one")
  ui_item_recall_stone_01: 'ui_item_recall_stone_rd-take1.png',
  ui_item_random_teleport_01: 'ui_item_random_teleport_rd-take1.png',
  ui_item_swap_stone_01: 'ui_item_swap_stone_rd-take3.png',
  // batch 4 (owner 2026-10-09: "yes they all look great!")
  ui_item_dungeon_compass_01: 'ui_item_dungeon_compass_rd-take1.png',
  ui_item_boss_locator_01: 'ui_item_boss_locator_rd-take2.png',
  ui_item_ancient_compass_01: 'ui_item_ancient_compass_rd-take1.png',
  // batch 5 (owner 2026-10-09: footprints "this looks good enough")
  ui_item_clairvoyance_01: 'ui_item_clairvoyance_rd-take1.png',
  ui_item_oracle_eye_01: 'ui_item_oracle_eye_rd-take1.png',
  ui_item_footprints_01: 'ui_item_footprints_rd-take3.png',
  // batch 6 (owner 2026-10-09: "ink take 2 looks good!")
  ui_item_cartographers_ink_01: 'ui_item_cartographers_ink_rd-take2.png',
  ui_item_treasure_map_01: 'ui_item_treasure_map_rd-take1.png',
  // batch 7 (owner 2026-10-09: "i like them alot")
  ui_item_thiefs_hand_01: 'ui_item_thiefs_hand_rd-take1.png',
  ui_item_curse_of_burden_01: 'ui_item_curse_of_burden_rd-take2.png',
  ui_item_blood_contract_01: 'ui_item_blood_contract_rd-take1.png',
  // batch 8 (owner 2026-10-09: "looks good")
  ui_item_lucky_coin_01: 'ui_item_lucky_coin_rd-take1.png',
  ui_item_greedy_hands_01: 'ui_item_greedy_hands_rd-take2.png',
  ui_item_scavenger_bag_01: 'ui_item_scavenger_bag_rd-take1.png',
  // batch 9 (owner 2026-10-09: "yes they look good")
  ui_item_mimic_detector_01: 'ui_item_mimic_detector_rd-take1.png',
  ui_item_mimic_lure_01: 'ui_item_mimic_lure_rd-take1.png',
  ui_item_bait_chest_01: 'ui_item_bait_chest_rd-take1.png',
  // batch 17: rune stones (barrier-05, owner 2026-10-14: "i actually really like that master stone in take one")
  ui_item_rune_shortcut_01: 'ui_item_rune_shortcut_rd-take1.png',
  ui_item_rune_vault_01: 'ui_item_rune_vault_rd-take1.png', // master as reference + seed 6401 (owner: "the other ones look fantastic")
  ui_item_rune_bone_01: 'ui_item_rune_bone_rd-take1.png', // owner: "all runes look good!"
  ui_item_null_shard_01: 'ui_item_null_shard_rd-take2.png', // take 2 (owner: "oh i like the retake")
  // batch 20: crypt icons (crypt-06, owner 2026-10-18)
  ui_item_tomb_seers_eye_01: 'ui_item_tomb_seers_eye_rd-take1.png', // owner: "yea they look good"
  ui_item_foragers_pouch_01: 'ui_item_foragers_pouch_rd-take1.png', // owner: "yea they look good"
  ui_item_bone_shard_01: 'ui_item_bone_shard_rd-take3.png', // the Bone Rune Shard, take 3 on a 32-px canvas (owner: take 2 "look like runes themselves"; take 3: "yea that looks really nice")
  // retired 2026-10-14 (barrier-03/05: keys became runes): the bronze / iron / steel / bone keys and the lockpick set; their
  // takes stay in art/gen/candidates (ui_item_key_*_rd-take*.png, ui_item_lockpick_set_rd-take1.png)
  ui_room_anvil_01: 'ui_room_anvil_rd-take1.png', // room-types-17: the Smith's Anvil's modal icon in place of its title (owner 2026-10-16), take 1 (owner: "the anvil looks sick")
  ui_room_joker_01: 'ui_room_joker_rd-take1.png', // room-types-17: the Joker's Room's modal icon (owner 2026-10-16: "looks good!"), take 1
  ui_room_shrine_01: 'ui_room_shrine_rd-take1.png', // room-types-17: the Cursed Shrine's modal icon (owner 2026-10-16: "that shrine is sexy"), take 1
  ui_room_altar_01: 'ui_room_altar_rd-take1.png', // room-types-17: the Blood Altar's modal icon, take 1 (owner 2026-10-16: "i like it alot")
  ui_room_mimic_01: 'ui_room_mimic_rd-take1.png', // room-types-04: the mimic's modal icon (owner 2026-10-17, option A), take 1
  ui_bar_capL_01: 'ui_bar_capL_rd-take3.png', // hotbar bar ends (batch 15), 12 × 46, generated on dark brown; left take 3 = mirror of the right (owner: top-left corner looked cut)
  ui_bar_capR_01: 'ui_bar_capR_rd-take3.png',
};

/** Background tolerance (summed RGB difference from the corner colour), wider for takes with an off-white halo round the
 *  outline: the shard's #f6f7f7 fringe sits 22 from its #fefefe background, just past the default 18. */
const TOL = { ui_item_bone_shard_01: 30 };
/** Takes generated on a smaller canvas so the object comes out smaller (the canvas is RD's size control): placed in the
 *  middle of an icon this size, pixel for pixel — never resampled. The shard is a third of a rune, so it sits smaller in its slot. */
const PAD = { ui_item_bone_shard_01: 48 };
/** Icons with a real hole through them (white background showing inside): the enclosed white is cleared too. */
const HOLES = new Set(); // the keys' ring holes needed this; no installed icon does since the keys were retired (barrier-05)

for (const [name, take] of Object.entries(PICKED)) {
  const png = PNG.sync.read(fs.readFileSync(`art/gen/candidates/${take}`));
  const { width: W, height: H } = png;
  const out = new PNG({ width: W, height: H });
  for (let i = 0; i < W * H; i++) {
    for (let c = 0; c < 3; c++) out.data[i * 4 + c] = png.data[i * (png.data.length / (W * H)) + c];
    out.data[i * 4 + 3] = 255;
  }
  const bg = [out.data[0], out.data[1], out.data[2]];
  const isBg = (i) => Math.abs(out.data[i] - bg[0]) + Math.abs(out.data[i + 1] - bg[1]) + Math.abs(out.data[i + 2] - bg[2]) < (TOL[name] ?? 18);
  const seen = new Uint8Array(W * H), stack = [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]];
  // item icons: start from every edge pixel too — background the object boxes in against the canvas edge (the portal
  // anchor's base touches the bottom edge) is still background
  if (/^(ui_(item|room)|content)_/.test(name)) for (let i = 0; i < W; i++) stack.push([i, 0], [i, H - 1]);
  if (/^(ui_(item|room)|content)_/.test(name)) for (let i = 0; i < H; i++) stack.push([0, i], [W - 1, i]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H || seen[y * W + x]) continue;
    seen[y * W + x] = 1;
    const i = (y * W + x) * 4;
    if (!isBg(i)) continue;
    out.data[i + 3] = 0;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // HOLES only: background enclosed by the object (a key's ring hole), every other white region of ≥ 16 px. Opt-in, because a
  // pure-white highlight enclosed by the object looks the same (the shield's top rim was cut out, owner 2026-10-09)
  for (let s0 = 0; HOLES.has(name) && s0 < W * H; s0++) {
    if (seen[s0] || !isBg(s0 * 4)) continue;
    const region = [], queue = [s0];
    seen[s0] = 1;
    while (queue.length) {
      const j = queue.pop();
      region.push(j);
      const x = j % W, y = (j / W) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx;
        if (seen[n] || !isBg(n * 4)) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }
    if (region.length >= 16) for (const j of region) out.data[j * 4 + 3] = 0;
  }
  let final = out;
  if (PAD[name]) {
    final = new PNG({ width: PAD[name], height: PAD[name] }); // fully transparent
    PNG.bitblt(out, final, 0, 0, W, H, (PAD[name] - W) >> 1, (PAD[name] - H) >> 1);
  }
  const buf = PNG.sync.write(final);
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', name, `${W}×${H}`, 'from', take);
}

/** UI pieces that fill their whole canvas (no background to remove): copied byte for byte (art/PROMPTS.md batch 15). */
const AS_IS = {
  ui_bar_mid_01: 'ui_bar_mid_rd-take3.png', // owner 2026-10-04: "i like A more" — the tileable hotbar section, 46 px at 2× = 92
};
for (const [name, take] of Object.entries(AS_IS)) {
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.copyFileSync(`art/gen/candidates/${take}`, f);
  console.log('copied', name, 'from', take);
}
