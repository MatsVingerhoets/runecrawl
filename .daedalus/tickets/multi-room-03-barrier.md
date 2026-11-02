---
title: Give multi-boss rooms their own barrier emblem
status: done
created: 2026-10-31
updated: 2026-11-02
---

Owner 2026-10-31: "not too different but slightly — the same color but another icon". The purple uncleared barrier (barrier-06) keeps its sheet and colour; only the emblem on the knot changes for a multi-boss room, drawn like the other variants (barrier-02, `art/ROOM-KIT.md` §Barriers).

Acceptance criteria:
- [x] Two or three emblem ideas shown to the owner on the live barrier (preview link, judged at native scale)
- [x] Owner-picked emblem built as a barrier variant, idle loop + dissolve unchanged
- [x] Multi-boss rooms show it on their uncleared corridors in the game (checked at 1280 and 1920×950)

2026-11-02: three ideas as mocks, drawn by the barrier kit itself (`composite`, the board's exact frames: purple sheet, breathing, float; only the mask differs): A two linked rings, B three linked rings, C a triple knot (triquetra). `node scripts/barrier-multi-mocks.mjs` → https://runecrawl-dev.matsv.me/barrier-multi/index.html (a room with its south and east corridors barred, 2× and 1×). Side view (east/west corridors, squashed to 0.36): A stays a readable chain, B and C become a ">" like today's knot does. Not in the atlas yet — an emblem costs 3 layers + 24 dissolve frames per side (~120k px); the unused challenge sheets (~400k, Challenge Doors dropped) can make room.
2026-11-02: owner: "i like c the most" → the triple knot is barrier-kit variant `multi` (ramp PURPLE, `sheet: false`): emblem layers + dissolve only, laid over the purple sheet as a `mark` like the CA swords. Client: `MARK_KINDS` (challenge, multi) + `emblemReady`; the unused crimson challenge sheets left the manifest and art/gen (288 frames) — atlas 3712 / 4096 px. Live check: https://runecrawl-dev.matsv.me/preview?scene=barrier&kinds=shortcut,shortcut&mark=multi. **Left:** pass `mark: 'multi'` on the uncleared barriers into a multi-boss room (PixiBoard, next to `caBonusOpen` → 'challenge') once multi-room-02 gives rooms their bosses; then the 1280 / 1920 check.

- 2026-11-02: back to todo while task-pool-02 runs (one ticket in doing). Multi rooms are on the dev board now; left: the live 1280 / 1920 check of the knot on a real multi-room barrier — the headless browser freezes on the logged-in play screen (at HEAD too), so check it in a real browser or after that is fixed.
- 2026-11-02: owner checked the knot live on the dev board (team placed between Wilderness trio and Jewellery via the admin state fix): "the knot is good" → done.
