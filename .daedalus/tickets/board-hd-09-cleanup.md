---
title: Clean up after the Board HD round
status: done
created: 2026-10-11
updated: 2026-10-29
---

Remove the replaced half-size ToA parts, update ROOM-KIT / CONTENT-KIT pointers, captures at 1920 and 1280. Also the dead key / reward path (owner OK'd dropping the key 2026-10-23: keys became runes, the server never sends `reward`). The half-size ToA removal is blocked by board-hd-07-boss-room and board-hd-08-animated (they still use those parts); the key path is not.

Acceptance criteria:
- [x] the dead key / reward path removed (`RoomView.reward`, `RewardKind`, the reward lane, `content_key_01` art + manifest + script, preview fixtures, tests, docs)
- [x] no unused half-size ToA assets in the atlas
- [x] lint + tests pass; docs point to `art/BOARD-HD.md`

2026-10-26: key / reward path removed (owner's pick). 711 tests, typecheck + lint of the changed files clean; default preview's chest room shows only the chest (/art/board-hd-09-no-key.png). Back to todo: the rest waits for board-hd-07 / board-hd-08 (they still use the half-size ToA parts).

2026-10-29: owner: "continue" → done. Removed from the atlas (38 entries + PNGs): the old half-size Warden `boss_warden_01*` (still, dead, crumble parts, 12 idle frames) with `scripts/warden-kit.mjs` + test and `wardenChunks.json`; the half-size boss kit `boss_wall_top_01`, `boss_corner_t{l,r}_01`, `boss_path_01`, `boss_dais_01`, `boss_pillar{,_broken}_01`, `boss_brazier_01` + `_f1…f3` with `scripts/boss-kit.mjs`; the content stand-ins `content_chest_01`, `content_chest_open_01`, `content_entrance_01` with their scripts (chains now HD-only; tests moved to the HD names). Code: the crumble death (`BOSS_ART`, `DEATH*`, `crumblePlan`, `pieceAt`, chunk motion, puff motes, thud) and the dev `?warden=old` flag are gone. Kept on purpose: `enemy_skeleton_01` and `ui_marker_oneway_01` (still the live art). Docs: BOSS-ROOM / ROOM-KIT / CONTENT-KIT point to `art/BOARD-HD.md`. Checks: typecheck clean, lint clean (only an ignored scratch file in server/.tmp), 707 tests pass; captures at 1920×950 and 1280×800 (play screen + boss room) render as before.
