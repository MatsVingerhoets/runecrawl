---
title: Replace metal keys with rune stones and the Lockpick Set with the Null Shard
status: done
created: 2026-10-14
updated: 2026-10-14
---

Owner 2026-10-14: no locks, so no keys. The metal tiers go: one Shortcut Rune for every shortcut edge, a Vault Rune for the vault, a Bone Rune forged from Bone Fragments (same rules as the Bone Key), and the Lockpick Set becomes the Null Shard (same chance-to-open, shortcut + vault only). Update `docs/DUNGEON-SYSTEMS.md` first. Vault Rune source (owner): some key drops become a Vault Rune instead of a Shortcut Rune while that labyrinth's vault is unopened.

Acceptance criteria:
- [x] item registry: `rune:shortcut`, `rune:vault`, `rune:bone`, `null-shard`; `key:*`, `bone-key`, `lockpick-set` retired, held or sealed ones converted on load (metal key → Shortcut Rune, bone key → Bone Rune, lockpick → Null Shard)
- [x] generator: one door kind per gate (`Edge.door.key` = the rune id), no metals; validator + soft-lock rules unchanged in meaning
- [x] drops / chests / forging / feed lines / scout text / item modal use the new names
- [x] DUNGEON-SYSTEMS, FEATURES updated; all tests green (524)

Done 2026-10-14. `rune:shortcut`, `rune:vault`, `rune:bone`, `null-shard` in the registry; old ids converted on load (`RETIRED_ITEMS`, held and sealed). Generator: `GridSpec.shortcuts` (count), vault barrier `rune:vault`, crypt barrier `rune:bone`. Rune drop: `rewards.keyDropChance` (name kept), a Vault Rune with `rewards.vaultRuneChance` (0.3) while the labyrinth's vault is shut for the team. Rules: `lockpick` → `nullShard` (stored overrides renamed on resolve, as are pool weights for `lockpick-set`). Hotbar and modal use the old key icons as stand-ins until barrier-05. Player text says "barrier" now; the board still draws doors until barrier-04.
