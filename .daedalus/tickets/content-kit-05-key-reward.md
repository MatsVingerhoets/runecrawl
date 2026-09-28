---
title: Content kit 5: key / small reward asset
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-04-placement-rules. First small interactable: one worn tomb key (or small reward object) — readable at small size, few colours, no bright gold saturation, ancient. Replaces the current `key_*` icons on the board when approved.

Acceptance criteria:
- [x] One key/reward generated or authored on the kit palette at the kit density, using the small-object slot from the placement rules — `content_key_01` authored (`scripts/content-key.mjs`, 10×7 → 20×14), reward lane contact (116, 88)
- [x] Readable at 1×, no excessive highlights, does not read as a UI icon pasted on the floor — 2 glint pixels, worn-gold body, stands on the contact point
- [x] Shown inside a real room on `/preview` and compared with the environment — chest room carries `reward: 'key'` in the fixture (optional `reward` field on the shared room view; the server never sets it until content-kit-10); gallery on `/content-kit`
- [x] Approved by the owner 2026-09-28 ("leave the key, it looks good"); prompt/cost logged (batch 8). Real uses (locked-door marker on corridors, inventory, emptied chest) are wired in content-kit-10; the fixture placement beside a closed chest is for review only
