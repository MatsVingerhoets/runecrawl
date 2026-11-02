---
title: Give multi-boss rooms their own barrier emblem
status: doing
created: 2026-10-31
updated: 2026-11-02
---

Owner 2026-10-31: "not too different but slightly — the same color but another icon". The purple uncleared barrier (barrier-06) keeps its sheet and colour; only the emblem on the knot changes for a multi-boss room, drawn like the other variants (barrier-02, `art/ROOM-KIT.md` §Barriers).

Acceptance criteria:
- [ ] Two or three emblem ideas shown to the owner on the live barrier (preview link, judged at native scale)
- [ ] Owner-picked emblem built as a barrier variant, idle loop + dissolve unchanged
- [ ] Multi-boss rooms show it on their uncleared corridors in the game (checked at 1280 and 1920×950)

2026-11-02: three ideas as mocks, drawn by the barrier kit itself (`composite`, the board's exact frames: purple sheet, breathing, float; only the mask differs): A two linked rings, B three linked rings, C a triple knot (triquetra). `node scripts/barrier-multi-mocks.mjs` → https://runecrawl-dev.matsv.me/barrier-multi/index.html (a room with its south and east corridors barred, 2× and 1×). Side view (east/west corridors, squashed to 0.36): A stays a readable chain, B and C become a ">" like today's knot does. Not in the atlas yet — an emblem costs 3 layers + 24 dissolve frames per side (~120k px); the unused challenge sheets (~400k, Challenge Doors dropped) can make room.
