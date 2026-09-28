---
title: Content kit 1: content-asset visual specification
status: done
created: 2026-09-28
updated: 2026-09-28
---

Epic: Egyptian Tomb Content Asset Integration (owner, 2026-09-28). The current stairs/chest sprites use another palette, harder outlines, brighter highlights and a different pixel density than the approved room kit (`art/ROOM-KIT.md`). Write `art/CONTENT-KIT.md`: the rules every room-content sprite (entrance, chest, key, rewards, enemies, markers) must follow, with the room kit as the strict reference. Nothing is generated in this ticket.

Acceptance criteria:
- [x] `art/CONTENT-KIT.md` exists, names the approved room art as the source of truth and lists explicit comparison checks against it (palette, outline, contrast, pixel size, detail, lighting direction)
- [x] Palette range (sandstone / wood / bronze / dusty beige / dark brown), outline colours and prohibited colours documented; pure black outlines and bright saturated highlights prohibited unless approved
- [x] Pixel density (authored at half size, ×2 like the kit), target object scale, recommended dimensions and the contrast range against the six floor colours defined
- [x] Shading rules, maximum detail level, transparency, anchor/origin convention, naming (`content_*`, `enemy_*`, `reward_*`, `ui_marker_*`) and export format defined
- [x] Every later content-kit ticket references the spec

Done 2026-09-28: `art/CONTENT-KIT.md` (10 sections) + `scripts/content-check.mjs` (rules §8.2–5 as pass/fail; all kit parts pass, stairs/chests/gravestone fail). Cross-linked from `art/ROOM-KIT.md` layer 7 and `art/PROMPTS.md` batch 8.
