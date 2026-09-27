---
title: Add animated team characters made with PixelLab
status: todo
created: 2026-09-27
updated: 2026-09-27
---

A roster of ~10 characters inspired by OSRS NPCs (Wise Old Man, Bob the Cat, Hans, …) with idle + walk cycles; the admin assigns one per team. Name banner per team; walk animation when a team moves to a new cell. Owner generates in PixelLab from Claude's prompts + wiki reference images; Claude packs sprite sheets and wires them. Blocked by: board-32px-foundation.

Acceptance criteria:
- [ ] ~10 roster characters at 32px scale with idle + 4-direction walk sheets under `client/public/tokens/` + a roster manifest (id, name, sheet)
- [ ] Team → character stored on the team (admin picks from the roster in the admin panel); fallback token if unset
- [ ] Idle animation on the cell; walk animation between cells on move (other teams too, live via WS)
- [ ] Own team highlighted; multiple teams in one cell spread out without overlap
- [ ] Verified with daedalus-browse shot; tests green
