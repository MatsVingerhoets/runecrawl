---
title: Add the Mimic Lure
status: todo
created: 2026-10-01
updated: 2026-10-01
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
- [ ] Engine test: armed lure + normal chest → encounter, lure removed from `armed`
- [ ] Engine test: armed lure + natural mimic → lure stays armed
- [ ] Win gives `fightItems + extraRolls` items, all ≥ `minRarity`
- [ ] Armed lure badge on the hotbar + lure panel text; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given an armed lure, when team A opens a normal chest, then A sees a mimic; team B entering later sees a normal unopened chest.
- Given A leaves the lured mimic, when A opens another chest, then it is normal (lure gone).
- Given Greedy Hands is also armed, then the lure reward follows the Greedy rule for the offer (`reward-02`), both consumed.
- Given a reload during the lured fight, then the encounter and improved reward preview persist.
