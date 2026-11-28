---
title: Locked rooms 1: optional locked doors with treasure, shortcut, lookout or mimic behind them
status: done
created: 2026-09-30
updated: 2026-11-28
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

Parked 2026-10-01 (owner: hotbar first). Questions put to the owner, unanswered (my pick in brackets): 1 key source — A race chests (today) / B every team finds its own key in the key rooms [B] / C keys from finishing certain tasks; 2 one key opens any door in its labyrinth vs coloured keys per door [any]; 3 treasure behind a door: race vs every team loots its own copy [each team]; 4 lookout reveals A rooms within 2 steps / B the teleport room + its neighbours [B] / C an arrow only; 5 mimic: may a team walk back out without beating it [yes], task = the labyrinth's hardest, loot 2 items. Proposed layout: treasure / lookout / mimic = dead ends whose only way in is the door; shortcut = the locked wall that saves the most steps toward the teleport; ≈ 1 door per 11 rooms → 4 per labyrinth, one of each kind.

2026-10-01 — Overlap with the dungeon systems plan (`docs/DUNGEON-SYSTEMS.md`): **treasure** behind a door ≈ Sealed Vault (`room-types-11-sealed-vault`), **mimic** ≈ mimic chests (`room-types-04-mimic-chests`). Shortcut + lookout stay here unless the owner says otherwise (spec §12 Q8).

2026-10-01 owner: keep **shortcut + lookout** here; treasure → Sealed Vault, mimic → mimic chests. Questions 1–5 above still open for those two kinds.

2026-11-28 — CLOSED by the owner, overtaken: treasure → Sealed Vault (`room-types-11`), mimic → mimic chests (`room-types-04/05/06`), shortcut dropped with the shortcut barriers and the Shortcut Rune (2026-10-15), keys became runes (2026-10-14, so the key questions are moot). The lookout room was never built; the scouting items (Clairvoyance, Oracle Eye, Cartographer's Ink, compasses) cover it. Criteria above dropped, not met.
