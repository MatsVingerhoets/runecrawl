---
title: Grow the labyrinths 1.5× for smaller rooms
status: done
created: 2026-10-29
updated: 2026-11-02
---

Owner 2026-10-29: rooms shrink to 7–10 player-hours (task-pool-01), so the board grows ≈ 1.5× to keep the event length; same rectangular shapes. Measured on the generator (20 seeds): 9×9 / 7×10 / 12×6 = 226 rooms, 162 Monster Rooms, fog path ≈ 93 Monster Rooms (×1.4 vs today's 66). Specs live in `server/src/game/boards/placeholder.ts`; chests/specials already scale with `n / 49`, but `specialPool.*.max` (1 per kind, portals 3) does not.

Acceptance criteria:
- [x] `placeholder.ts` grids 9×9 / 7×10 / 12×6 (start corners kept), loops scaled with the area (10 / 9 / 7)
- [x] special-room caps raised so bigger labyrinths keep their share of specials (owner 2026-11-01: "2-3 special rooms will do alot" → specials [6, 7], max 2 per kind, portals 4 and ≥ 8 rooms apart)
- [x] board tests updated and green (188/188, `--maxWorkers=1`)
- [x] board view checked live (owner, in the walk/reveal preview; my headless captures of the revealed board still stall)
- [x] owner OK on the board

2026-11-01: built. Seeds 1109 / 2210 / 3311 (offset 8 of 12 scanned): every entrance forks (2 open exits — the scouting and sys-16 tests rely on it) and the board has 162 Monster Rooms (pool: 161 tasks). Measured over 20 seeds with `npx tsx scripts/board-measure.ts`: 223 cells, ≈163 Monster Rooms, 27 chests, ≈8 portals, path entrance → teleport ≈49 Monster Rooms (today 38). `buildPlaceholder(rules, seedOffset)` for the scans.
Special caps (owner to choose): kept at 1 per kind / portals 3 → the share of specials drops (5 + ~3 portals per labyrinth on 70–81 cells). Raising to 2 per kind / portals 4 gives about +1 of each kind over the board, fewer portals (5.6) and ~161 Monster Rooms.
Live capture blocked: the headless browser stalls on the logged-in board — the OLD layout too (stash test), so not this change; /preview still captures. Needs a workspace restart (memory: browse-no-reload-in-eval).
2026-11-01: owner (looking at the revealed preview): no special rooms next to the entrances → `besideStart` in grid.ts; test over 20 seeds; board still 162 Monster Rooms. Owner can look at https://runecrawl-dev.matsv.me/preview?scene=walk&reveal=1 (new `&reveal=1`; headless capture of the revealed board stalls).
2026-11-01: owner: 2–3 more specials per labyrinth and portals further apart (were 2 rooms apart) → done; seeds 1293 / 2394 / 3495 (160 Monster Rooms). `chestCell` (probe.ts) skips mimics. Client asset tests (barrier ×3, itemIcon, roomKit) fail on HEAD too — not this ticket.
2026-11-01: owner: no portal next to or within 3 rooms of the entrance → `PORTAL_FROM_START` = 4 (dev board: portals at 4–36 rooms in).
2026-11-02: owner: "i really like the bigger board" (after looking at the revealed preview). Done.
