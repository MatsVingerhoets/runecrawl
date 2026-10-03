---
title: Item icons: one pixel-art icon per inventory item
status: todo
created: 2026-09-29
updated: 2026-10-03
---

Owner, 2026-09-29: the hotbar and the chest animation both need a sprite per item. Through `art/CONTENT-KIT.md` as `ui_item_<name>_01` (e.g. `ui_item_key_bronze_01`): one prototype first (the bronze key, derived from `content_key_01`) judged in a hotbar slot and in a room, then the set. Items today: bronze / iron / steel keys; planned: shield, dash, skip, clairvoyance, steal.

Acceptance criteria:
- [ ] Icon size and slot fit agreed with the owner on the prototype (same pixel density as the kit)
- [ ] Keys done as a family (one shape, metal tones per key); every icon passes `scripts/content-check.mjs`
- [ ] Icons for planned items made when those items land (list kept in this ticket); cost estimated before any generation
- [ ] Atlas + `/content-kit` gallery updated; owner approves

2026-10-01 prototype: `ui_item_key_bronze_01` 16×16 (32 on screen), the room key redrawn bigger in the same worn-gold tones, by `scripts/hotbar-kit.mjs`; passes content-check. Judged in a hotbar slot on `/preview?scene=hotbar`; awaiting the owner.

2026-10-03: the owner asked for a reusable sprite-creation skill before this track — `.claude/skills/sprites/SKILL.md` (spec line → route → OSRS Wiki reference via `scripts/sprite-ref.mjs` for bosses / monsters → `scripts/sprite-snap.mjs` + `content-check` → real-UI captures → one-at-a-time approval → `art/PROMPTS.md` row). Items today: 29 registry ids (`shared/src/game/items.ts`) + the key family; icons are 24 / 20 / 16 px authored. Open with the owner: route per icon (hybrid suggested: authored for geometric, generated for organic; RD Pro icon ≈ $0.18, balance ≈ $8.77).
