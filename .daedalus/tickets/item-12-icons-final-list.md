---
title: Draw icons for the final item list
status: done
created: 2026-10-01
updated: 2026-10-09
---

**Goal:** Every item of the final registry has an approved hotbar icon in three sizes, with its rarity readable at a glance.

**Description:** Owner brief 2026-10-01 fixed the item list (spec `docs/DUNGEON-SYSTEMS.md` §3, 30 rows). This continues `item-icons-01` (prototype `ui_item_key_bronze_01` from `scripts/hotbar-kit.mjs`), whose planned list (dash, skip, steal, 3×3 clairvoyance) is replaced by the registry. Owner rule (memory: board visuals): one part at a time, each approved in a real slot before the next.

**Functional requirements:**
- **Each approved icon is followed by its idle loop** (`item-anim-01-idle-loops`, owner 2026-10-01): draw icons so a small motion works (separable parts: needle, flame, lid, glint).
- **The item name shows under its icon in the hotbar slot** (owner, 2026-10-01: "the item name should appear under the item icon in the toolbar"); readable at all three slot sizes, and long names ("Cloak of Invisibility") must fit.
- One icon per registry id, named `ui_item_<id>_01` with `-`/`:` → `_` (e.g. `ui_item_boss_locator_01`, `ui_item_key_iron_01`), plus `_m` and `_s` sizes exactly like the bronze key (24×24 → 48, `_m` 20×20 → 40, `_s` 16×16 → 32).
- Metal keys finished as one family (bronze, iron, steel and any vault metal) from the existing key shape.
- Rarity readable: agree with the owner on one rarity cue (slot frame tint or a corner gem from `ui_slot_01`) before drawing the set; it must be distinguishable for colour-blind players (shape or brightness, not hue only).
- Order: one icon at a time, owner approves it in a hotbar slot on `/preview?scene=hotbar` and in a room before the next; list kept in this ticket with status per icon.
- Hand-drawn in the kit scripts first; any retro-diffusion generation only after `estimate_inference_cost` is stated, single tests < $0.25, batches only with the owner's OK in chat (CLAUDE.md rule).

**Technical notes:**
- Follow `art/CONTENT-KIT.md` (palette, outline, pixel density; add a `ui_item_` row to its naming table); draw in `scripts/hotbar-kit.mjs` (or a sibling `scripts/item-icons.mjs` with the same `write`/`pad` helpers); every file passes `scripts/content-check.mjs`; `npm run art:build` updates the atlas and `/content-kit` gallery.
- Icon lookup by registry id in `client/src/game/Hotbar.tsx` (`sys-02` exposes `ItemDef.icon` or the naming rule); a missing icon falls back to the current placeholder, never a broken sprite.
- Pouched (item-08) and armed states are overlays on the slot, not separate icons.

**Dependencies:** Blocked by: `item-icons-01`, `sys-02-item-registry`

Acceptance criteria:
- [ ] Rarity cue agreed with the owner on 2 test icons (common + legendary), recorded in DECISIONS.md
- [ ] Each of the 30 registry ids has `_01`, `_m`, `_s` files passing content-check, each approved by the owner (ticked list in this ticket)
- [ ] Cost estimate stated in chat before any generation; no batch without the owner's OK
- [ ] Hotbar shows every icon at all three sizes; verified with daedalus-browse screenshots (desktop + 390 px phone, light/zoom checks per memory)
- [ ] Atlas and `/content-kit` gallery updated

**Test scenarios:**
- Given a 390 px phone, then the `_s` icons render and stay distinguishable in a full hotbar.
- Given a registry id without an icon yet, then the hotbar shows the placeholder and the client logs no error (`daedalus-browse console`).
- Given the owner rejects an icon, then only that icon is redone; approved ones stay.
- Given a common and a legendary item side by side, then the rarity difference reads in a greyscale screenshot.

2026-10-09: closed by the owner as replaced by `item-icons-02-cadence-redesign` (every icon as a Retro Diffusion take). Not carried over: `_m` / `_s` sizes (icons are one 48-px size now), the rarity cue and names under the icons; raise them as new tickets if wanted.
