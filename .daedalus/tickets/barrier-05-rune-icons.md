---
title: Rune stone icons from one master stone
status: done
created: 2026-10-14
updated: 2026-10-14
---

Hotbar icons for the Shortcut, Vault and Bone Runes and the Null Shard: one master stone body, each rune carrying its barrier's colour and glyph (§Barriers, item-icon rules). Prompts via the sprite-prompt skill; generation only after the owner OKs the cost. Owner 2026-10-14: "since this is an item i want to use RD for this just like you did with the other items" — the key-family recipe (art/PROMPTS.md batch 17): master stone first, then the others with the picked take as `reference_images` + its seed.

Acceptance criteria:
- [x] master stone: Shortcut Rune take 1 APPROVED (owner: "i actually really like that master stone in take one"), installed as `ui_item_rune_shortcut_01`
- [x] Vault Rune take 1 APPROVED (owner: "the other ones look fantastic"), installed as `ui_item_rune_vault_01`
- [x] Bone Rune take 1 + Null Shard take 2 APPROVED (owner: "oh i like the retake, all runes look good!")
- [x] icons generated (cost stated first; 5 takes, $0.90), judged as a row on the hotbar (`/art/runes-hotbar-row.png`), approved
- [x] `itemIcon` mapping updated; old key icons retired to candidates (installed PNGs deleted, takes kept)
