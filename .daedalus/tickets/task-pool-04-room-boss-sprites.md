---
title: Show each Monster Room's boss
status: doing
created: 2026-11-02
updated: 2026-11-03
---

Split from task-pool-02: the rooms now hold the pool's boss tasks (Zulrah, GWD generals, multi-boss rooms …), but the board's enemy sprites still only know the old placeholder monsters (`client/src/game/enemies.ts` reads the title). A sprite per boss (~60, plus how a multi-boss room shows two or three) is art work: spec and owner OK first, one sprite at a time.

Acceptance criteria:
- [ ] owner-approved look for a boss in a room, and for a multi-boss room
- [ ] the room's enemy comes from the task's `pool` id (its boss / family), not the title
- [ ] sprites for the bosses, added one at a time with the owner
