---
title: Add the Mimic Lure
status: done
created: 2026-10-01
updated: 2026-10-17
---

**Goal:** An armed Mimic Lure turns the team's next normal chest opening into a mimic encounter with an improved reward.

**Description:** Owner brief 2026-10-01: Mimic Lure makes the team's next normal chest a Mimic; defeated → improved reward. `docs/DUNGEON-SYSTEMS.md` §3 #23 (arm). It differs from a natural mimic (`room-types-04`): only the lure's team sees the mimic, the chest stays normal for other teams if the lure team leaves, and the reward is better.

**Functional requirements:**
- Use from the hotbar → moves into `TeamState.armed` (`{ item: 'mimic-lure', since }`), cannot be stolen.
- Trigger: the team's next `open-chest` on a non-mimic, not-emptied chest → encounter `{ kind: 'mimic', source: 'lure' }` instead of the normal contents; lure consumed on conversion.
- Not triggered by an already-mimic chest (natural mimic resolves normally, lure stays armed) or by an emptied chest.
- Reward on win: `rules.mimicLure.reward` (dev: `fightItems` 2, `minRarity` 'uncommon', `extraRolls` 1) as a pending reward; the chest's normal contents are not given in addition (configurable `includeContents` dev false).
- Leave: encounter dropped, lure stays consumed, chest stays available.
- Only one lure armed at a time (reason otherwise).

**Technical notes:**
- `shared/src/game/engine.ts` `openChest`: check `armed` before the normal path; reuse `startEncounter` from `room-types-04`.
- Handler `server/src/game/items/mimic-lure.ts` (arm only, via `sys-04`); conversion in `openChestForTeam` inside `withTeamStates`, reservation as in `room-types-04`.
- Reward via `roll(pool, rules, rng, { minRarity })` (`reward-01`) and `pendingRewards` (`reward-02`); `reward_log.modifiers` records `mimic-lure`.

**Dependencies:** Blocked by: `room-types-04-mimic-chests`, `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Engine test: armed lure + normal chest → the team's own mimic (modal, then Fight, as natural mimics), lure removed from `armed`
- [x] Engine test: armed lure + natural mimic → lure stays armed
- [x] Win pays like a normal mimic (`mimic.fightItems`, any rarity — owner 2026-10-17; the `mimicLure` reward rules removed)
- [x] Armed lure in the effects card; lure modal text + hero line; verified with screenshots at 1280 (desktop only)

**Test scenarios:**
- Given an armed lure, when team A opens a normal chest, then A sees a mimic; team B entering later sees a normal unopened chest.
- Given A leaves the lured mimic, when A opens another chest, then it is normal (lure gone).
- Given Greedy Hands is also armed, then the lure reward follows the Greedy rule for the offer (`reward-02`), both consumed.
- Given a reload during the lured fight, then the encounter and improved reward preview persist.

2026-10-17: BUILT with the owner's rule ("B but only for the team that used the lure"): opening a normal chest with an armed lure makes it **this team's mimic** (`intel.lured`), the lure spent; walking away keeps it as the team's mimic to come back to (not "chest stays available" as above); other teams see and loot a normal chest. Reveal → modal → Fight like a natural mimic (owner's 3 A), win = the normal mimic reward (owner: 3 items "way too over powered"; source `mimic-lure`, modifier logged); no Steal on a lured mimic. A lured chest has no own `mimicTask`: picked from `mimic.taskPool` by the room id. Handler: one lure armed at a time. Preview `&lure=1`. Waiting for the owner.

2026-10-17: owner: "its good now" → DONE.
