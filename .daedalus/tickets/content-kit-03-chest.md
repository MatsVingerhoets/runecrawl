---
title: Content kit 3: chest asset
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-01-visual-spec. One chest that belongs in the tomb: aged wood / dark bronze / sandstone detail / worn bands, muted, dark-brown outline, restrained highlights. Not a high-contrast fantasy RPG chest. No variants (open, damaged) until this one is approved (variants: content-kit-08).

Acceptance criteria:
- [x] One closed chest on the kit palette at the kit pixel density; outline dark brown, highlights restrained — RD Pro take ($0.18) unusable (26-px blob); `content_chest_01` authored by `scripts/content-chest.mjs` (16×12, checker PASS)
- [x] Readable at 1× in the content slot; detail level matches the room tiles; does not overpower the room — 32×24 screen, centred in the slot (registry + test)
- [x] Shown in a chest room on `/preview` next to unrelated rooms and compared with the environment (`/art/content-chest-x6.png`)
- [x] Approved by the owner 2026-09-28 ("love it", after adding worn-gold details); prompt/cost logged in `art/PROMPTS.md` (batch 8)
