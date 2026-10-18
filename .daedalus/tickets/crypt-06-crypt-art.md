---
title: Draw the crypt, bone door, bone items and relic icons
status: done
created: 2026-10-11
updated: 2026-10-18
---

Art for the crypt system: Bone Fragment, Tomb-Seer's Eye and Forager's Pouch icons (the Bone Key is already in: bone key take 3 from item-icons-02 batch 1, installed 2026-10-11) as Retro Diffusion takes with the cloak's settings (`item-icons-02`); the crypt room and bone door in the room kit. Cost stated and approved before any spend.

Acceptance criteria:
- [x] prompts written (sprite-prompt skill) and cost stated; owner OKs the spend — `art/PROMPTS.md` batch 19 rows 39–41, batch 20
- [x] four icons in `/art/ui` + `itemIcon.ts`; relic chips use them — the Bone Rune (barrier-05) + `ui_item_bone_shard_01` (the fragment, renamed Bone Rune Shard 2026-10-18), `ui_item_tomb_seers_eye_01`, `ui_item_foragers_pouch_01`; `itemIcon.test.ts`
- [x] crypt room + bone door sprites approved in a real room (room kit rules) — 2026-10-18: `content_crypt_02` grey sarcophagus + breathing `ROOM_LIGHT` (owner: "it is perfect"); the bone door is the crypt barrier (barrier-02)
- [x] owner approves each in the game — crypt room live (`/preview?scene=special`), relic chips (`/preview?scene=effects`), shards next to the rune (owner 2026-10-18: "yea that looks really nice")
