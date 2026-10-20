---
title: Clean up after the layout move
status: todo
created: 2026-10-20
updated: 2026-10-20
---

After `layout-01`: remove what the new screen no longer uses. Blocked by: `layout-01-play-screen-shell`.

Acceptance criteria:
- [ ] The latest-drops UI (`TeamPanel` drops section, its CSS and dev params) removed; owner asked whether the server's `recentDrops` / `rules.dropFeed` goes too or stays for admins
- [ ] Phone-only CSS (`max-width: 559px` rules) and the 36-px phone slot art path removed (desktop only, owner 2026-10-20)
- [ ] The old `.board-row` legend-inside-PixiBoard path kept only where previews need it, or removed
- [ ] Typecheck, lint and the full suite pass; play screen unchanged at 1280 and 1920
