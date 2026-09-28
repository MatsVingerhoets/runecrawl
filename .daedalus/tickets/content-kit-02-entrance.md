---
title: Content kit 2: entrance asset
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-01-visual-spec. Replace the floating grey stairs icon in the start room with an architectural entrance (carved doorway, small tomb arch, stairway descending into darkness, recessed or damaged Egyptian doorway) that reads as part of the tomb. One asset, one room, approved before anything else. Estimate cost first; a single RD Pro generation with the kit palette is ~$0.18.

Acceptance criteria:
- [x] One entrance generated/authored on the kit palette at the kit pixel density; no pure black outline, no bright highlights — RD Pro take 1 ($0.18) rejected by the checker; `content_entrance_01` authored by `scripts/content-entrance.mjs` (20×16, checker PASS)
- [x] Fits the content slot / placement rules and reads clearly at 1× without dominating the room — 40×32 screen centred in `CONTENT_SLOT` (`CONTENT` registry in roomKit.ts, tested)
- [x] Shown in the start room on `/preview` (1× and 2×) and compared with the environment; revised if it looks imported — v1 risers read as a grate, softened
- [x] Approved by the owner 2026-09-28 ("that looks good"); `art/PROMPTS.md` logs the prompt, cost and take (batch 8)
