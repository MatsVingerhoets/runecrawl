---
title: Add a bone key that opens a special room
status: todo
created: 2026-10-09
updated: 2026-10-09
---

Owner 2026-10-09: a new bone key is needed to enter some type of special room. Which room it opens, how a team gets the key and whether it is used up are not decided yet — discuss with the owner first, then record the answers in `docs/DUNGEON-SYSTEMS.md` and DECISIONS.md. Replaces the Skeleton Key's place in the item list (`item-14-remove-skeleton-key`).

Blocked by: the owner's choice of room (discussion pending).

Acceptance criteria:
- [ ] the room type, how the key is found and whether it is consumed are agreed with the owner and written into `docs/DUNGEON-SYSTEMS.md` + DECISIONS.md
- [ ] the bone key is in the item registry (`shared/src/game/items.ts`) with name, rarity, pool and description
- [ ] it opens that room's door and nothing else; server tests cover open / wrong door / no key
- [ ] the item modal and hotbar show it; icon as a Retro Diffusion take with the cloak's settings (`item-icons-02`), cost stated first
- [ ] lint + tests pass; owner checks it on the dev server
