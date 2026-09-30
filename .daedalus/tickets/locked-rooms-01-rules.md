---
title: Locked rooms 1: optional locked doors with treasure, shortcut, lookout or mimic behind them
status: doing
created: 2026-09-30
updated: 2026-09-30
---

Owner, 2026-09-30: locked doors + keys are optional, never needed to reach the boss teleport. Door count scales with the board size (≈ one per 10–12 rooms). First version, four kinds of room behind a door:
- **treasure**: a chest with one item (feeds `anim-01` chest opening + `inventory-hotbar`)
- **shortcut**: a quicker route toward the teleport room
- **lookout**: clears the fog over part of the board (or hints at the teleport's direction), on the `fog.ts` rules
- **mimic**: looks like treasure, is a harder fight task with better loot

Later (need items that do something, after the hotbar): skip/reroll tokens, shrines, vaults. Blocked by: boss-teleport-00-spec (engine rules), then built alongside boss-teleport-02-generator.

Acceptance criteria:
- [ ] Rules per kind written into the spec (what the key unlocks, where each kind may be placed, what the server sends)
- [ ] Generator places doors + keys per board size, deterministic per seed; the teleport stays reachable without keys (tests over many seeds)
- [ ] Engine handles the four kinds; team state records what each team unlocked; tests green
- [ ] Each kind visible on the board (content art through the content kit), verified in a real room
