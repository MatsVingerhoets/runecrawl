---
title: Purple barrier on corridors next to uncleared rooms; shortcuts removed
status: done
created: 2026-10-15
updated: 2026-10-15
---

Owner idea (2026-10-15): the purple barrier, freed when the shortcut lost its value, marks every plain corridor next to a room the team has not cleared. It is passable, not a lock, and dissolves once both rooms are cleared. Each team sees its own state; fog applies; vault and crypt keep their own barriers.

Acceptance criteria:
- [x] `PixiBoard` `clearBarriers`: purple barrier on plain corridors with an uncleared side, dissolve when both are cleared; on in the live game
- [x] barriers drawn above the fog veil (owner: they clipped with the shadows)
- [x] try-out scene `/preview?scene=walk` (real dev board + engine in the browser)
- [x] shortcut doors no longer generated; `rune:shortcut` removed (held ones → Null Shard on load); rune drop = Vault Rune while a vault is shut, else nothing; Null Shard vault only
- [x] lint + 543 tests green; verified by captures (walk preview + live dev board)

Notes: owner approved the preview ("ok this looks good we can continue"). The art id stays `shortcut` (barrier sheets not rebaked).
