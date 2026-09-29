---
title: Content kit 8: room-content variation assets
status: done
created: 2026-09-28
updated: 2026-09-29
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-02-entrance, content-kit-03-chest, content-kit-05-key-reward. Restrained variants derived from approved bases only: chest open (needed by gameplay), chest damaged, entrance damaged, alternate key/reward, small urn, small stone container. One at a time, no blind batches, no props that the game does not need.

Acceptance criteria:
- [x] Every variant derived from its approved base (tile_variation or authored edit), same palette, scale and density — `content_chest_open_01` from the chest script (closed chest pixel-identical to the approved one)
- [x] Chest open variant replaces `chest_open` in the emptied-chest state (`chestOpen` role prefers it; tested)
- [x] Variants shown beside their bases in a room scene (`/art/content-chest-x6.png`, gallery) and approved by the owner 2026-09-29
- [x] Only variants with a gameplay use are added; each is registered by name in the manifest — open chest done; damaged chest / damaged entrance / urn / stone container only on the owner's request (no gameplay use yet)
