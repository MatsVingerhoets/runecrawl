---
title: Content kit 6: first enemy prototype
status: doing
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-04-placement-rules. Exactly one enemy (skeleton or giant rat — both are ToA board tasks) to fix the enemy style before the library: same density, muted palette, spec outline, gameplay-scale detail, readable silhouette. Not sharper, brighter or more detailed than the room. No other enemies until approved.

Acceptance criteria:
- [x] One enemy prototype generated with the kit palette lock and the room as reference; estimate first (RD Pro ~$0.18) — `enemy_skeleton_01`, `rd_pro__default` 20×24, take 1 kept, $0.18
- [x] Sized by the enemy slot of the placement rules; silhouette readable at 1× — 40×48 screen = the enemy slot's maximum, stands on (80, 96)
- [x] Rendered in a task room on `/preview` beside empty rooms and compared with the environment — task rooms map their title to an enemy (`client/src/game/enemies.ts`, `enemyFor()`), drawn through `contentParts` on the enemy slot
- [ ] Approved by the owner; the recipe (style, size, palette, reference, prompt) recorded in `art/PROMPTS.md` for ticket 7 (recorded, batch 8)
