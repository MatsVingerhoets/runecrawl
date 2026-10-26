---
title: Regenerate the ToA boss room parts in HD
status: doing
created: 2026-10-11
updated: 2026-10-26
---

Back wall, corners, path, dais, pillars, braziers; the boss room may be richer than a normal room. Blocked by: board-hd-06-content.

Acceptance criteria:
- [ ] each part approved in the real boss room
- [ ] boss teleport, door and death sequences still play

2026-10-26: started (owner's pick; board-hd-06 has only skeleton / enemies left). Today: floor + side walls are HD; back wall (336 × 48 + 16 × 48 corners), dais 160 × 80, path 48 × 304, pillars 40 × 40 (+ broken), brazier 32 × 32 are the old half-size kit (/art/boss-room-today.png). Door, Warden, brazier flames and sun glow are animated → board-hd-08. Proposed order: back wall → dais → path → pillars → brazier. Back wall: RD Pro max is 256 wide, so one take of the left half (168 × 48, $0.18) mirrored for the right (the old wall is symmetric too). Refs = old back wall (keep its design) + HD `wall_top_01` (style), palette `hd_wall_palette.png`, expansion off. Prompt awaiting the owner's OK.

2026-10-26: back wall take 1 (PROMPTS row 84, $0.18) mirrored into `boss_wall_top_02` (`scripts/boss-wall-hd.mjs`), on the board for the owner's look (/art/boss-wall-take1-room.png, zoom /art/boss-wall-take1-zoom.png). Seen in place: the old flat corners (`boss_corner_tl/tr_01`) now stand out at both ends; the sealed door + sun-glow overlays still carry old-wall pixels but sit behind the Warden (board-hd-08). Awaiting the owner.

2026-10-26: owner: "yea, i need to see it with all together" → wall kept; judged with the full set. Corners: `boss_corner_tl/tr_02` = the HD wall-stone crop of `corner_tl/tr_01`, 48 rows (`scripts/board-hd-walls.mjs`, $0). /art/boss-room-v2.png, /art/boss-corners-hd.png.
