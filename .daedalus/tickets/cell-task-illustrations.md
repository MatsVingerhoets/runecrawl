---
title: Add per-cell task illustrations
status: todo
created: 2026-09-27
updated: 2026-09-27
---

Each task cell shows the boss/monster of its task so a room reads at a glance. On completion the boss sprite is removed and an OSRS-style gravestone takes its place; the label stays. Source: Retro Diffusion img2img from OSRS Wiki renders (PixelLab if that gives a more consistent style with the tokens). Blocked by: real board content brainstorm, board-tileset-32px.

Acceptance criteria:
- [ ] Source pipeline documented in DECISIONS after the first 3 bosses are generated and compared
- [ ] Illustration referenced by task (`art` field on the task/room), missing art falls back to a generic icon
- [ ] All unique tasks on the real board have boss art; consistent 48×48 native size and palette
- [ ] Completed cells show the gravestone instead of the boss; current/uncompleted cells show the boss
- [ ] Screenshot approved by the owner

2026-09-28: superseded by the content-kit epic — enemy style prototype (content-kit-06), enemy set for the ToA tasks (content-kit-07) and the data-driven content renderer (content-kit-10) cover the boss/monster-per-task-room part; the completed-cell gravestone rule stays here until it is folded into content-kit-10. Owner's call to delete.
