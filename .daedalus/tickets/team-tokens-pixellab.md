---
title: Add animated team characters made with PixelLab
status: todo
created: 2026-09-27
updated: 2026-09-27
---

One custom character per team (up to 4) with idle + walk cycles, a name banner, and a walk animation when a team moves to a new cell. Owner generates in PixelLab; Claude packs sprite sheets and wires them. Blocked by: board-32px-foundation.

Acceptance criteria:
- [ ] 4 characters at 32px scale with idle + 4-direction walk sheets under `client/public/tokens/`
- [ ] Team → character mapping stored per team (admin picks); fallback token if unset
- [ ] Idle animation on the cell; walk animation between cells on move (other teams too, live via WS)
- [ ] Own team highlighted; multiple teams in one cell spread out without overlap
- [ ] Verified with daedalus-browse shot; tests green
