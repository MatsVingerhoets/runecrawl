---
title: Write the shared boss-unique task pool for the Monster Rooms
status: doing
created: 2026-10-29
updated: 2026-10-29
---

Owner 2026-10-29: every Monster Room gets its task from ONE shared pool (not per raid theme: OSRS has too few bosses for that), twice as many tasks as Monster Rooms (today 34 / 34 / 35 = 103 → ≈ 206). Every task is an OSRS boss (or something similar with uniques) and asks for uniques ("a Zulrah room = x Zulrah uniques"), plus other forms to keep it interesting. All tasks within ≈ 10 % of each other in difficulty. Each task links to its monster's sprite, so the room shows the monster once the event draws the tasks. I draft the first list from the owner's constraints; we refine it together. List lives in `art/TASK-POOL.md` until agreed, then in code.

Acceptance criteria:
- [ ] owner's constraints captured (target length, account baseline, allowed / excluded content, team counting)
- [ ] difficulty method agreed (expected time from OSRS Wiki drop rates × kill rates, every task within ±10 %)
- [ ] first draft list (exact OSRS Wiki item names, a `monster` per task) reviewed with the owner, then the full ≈ 206
- [ ] pool in the event rules with a seeded draw at event start (no repeats), tasks carry `monster`, rooms show its sprite (tests)

2026-10-29: owner: either/or options stay within ONE boss ("4 Vorkath heads or 1 Dragonbone necklace" — an example). Event length ~4–6 weeks (PROJECT.md updated). Measured on today's board: the fewest Monster Rooms on the way to each teleport are 12 / 18 / 13 = 43 (perfect knowledge); under fog teams will clear more, ≈ 55–70. Proposed target: ≈ 3 player-hours expected per room (≈ 1 hour with a team of 3 grinding the same boss), ±10 % — awaiting the owner's OK.

2026-10-29: owner: players do ~4–10 h a day each, the team works on one room together, the event ends when the FIRST team finishes (one winner, most teams won't). Re-sized for the fastest team finishing in ~4–5 weeks: ≈ 27 player-h/day × ~31 days ≈ 840 player-hours, minus raids / crypts / detours ≈ 700 for ~55 Monster Rooms → proposed target ≈ 12 player-hours per room (≈ 4 h with all three on it), ±10 %. Awaiting the owner's OK.
