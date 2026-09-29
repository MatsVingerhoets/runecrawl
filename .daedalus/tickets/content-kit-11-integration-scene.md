---
title: Content kit 11: full integration comparison scene
status: done
created: 2026-09-28
updated: 2026-09-29
---

Blocked by: content-kit-07-enemy-set, content-kit-08-content-variants. A test layout of adjacent rooms at gameplay scale: empty, entrance, chest, enemy, reward/key, more weathered — rendered together via `scripts/room-kit-sheet.ts` and the preview fixture. The judgement: does everything look like one game?

Acceptance criteria:
- [x] Contact sheet + `/preview` scene with the six room types side by side at 1× (and 2×) — `/preview?scene=content` (`contentSceneView` in previewFixture.ts), captures `/art/content-scene-x1.png`, `-x2.png`, `-x1-alcove.png`
- [x] Checked against the spec: density, palette, outline hardness, contrast, label weight; every failing asset revised before the epic closes — checklist in spec §11, nothing failed
- [x] Owner approves the scene 2026-09-29 ("the row looks good"); the sheet is committed under `client/public/art/`
