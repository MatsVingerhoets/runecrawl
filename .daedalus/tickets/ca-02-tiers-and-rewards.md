---
title: Define CA dungeon tiers and their rewards
status: done
created: 2026-10-01
updated: 2026-10-15
---

**Goal:** Each dungeon tier (hard, extreme, prestige; no easy tier, owner 2026-10-15) maps to a configurable reward that is granted through the normal pending-reward pipeline.

**Description:** Owner brief 2026-10-01: Challenging gives e.g. an extra Common/Uncommon, Hard a guaranteed Rare, Extreme Rare + bonus roll + Legendary chance, Prestige a guaranteed Legendary or something unique (shortcut, info, badge). `docs/DUNGEON-SYSTEMS.md` §8 Tier rewards, §6 Pending reward lifecycle.

**Functional requirements:**
- `rules.ca.tierRewards` dev defaults: hard → 1 roll rarity rare; extreme → 1 rare + 1 bonus roll with `legendaryChance` 0.25; prestige → 1 legendary + 1 bonus roll + badge.
- Typed reward kinds (a list per tier): `{ kind: 'item', pool, rarity? , minRarity?, maxRarity? }`, `{ kind: 'bonus-roll', pool, legendaryChance? }`, `{ kind: 'badge', badgeId }`, `{ kind: 'reveal-info', what: 'teleport' | 'labyrinth-kinds' }`, `{ kind: 'open-shortcut', target: 'nearest-challenge-door' | 'labyrinth-doors' }`.
- `CaDef.rewardOverride` replaces the tier list for that CA (same type, same validation).
- `grantCaReward(state, rules, rng, { caId, source: 'ca-bonus' | 'ca-hall' | 'ca-door' | 'ca-prestige' })`: item kinds become `PendingReward`s (stage `offer`, pool `general`, no Buff/Sabotage choice); badge/reveal/shortcut kinds apply directly and are logged.
- Greedy Hands and Lucky Coin apply to CA item offers like any other item reward (spec §6); a CA reward never auto-resolves before the team can see it, except via the normal leave-room rule.
- Validation: pools exist, rarities in order, `legendaryChance` 0..1, `badgeId` non-empty, `open-shortcut` only on prestige or extreme (so a cheap CA cannot open the map).

**Technical notes:**
- Types next to the registry in `shared/src/game/ca.ts`; defaults in `DEFAULT_RULES.ca.tierRewards` (`shared/src/game/rules.ts`), validated in `validateRules` (`sys-01`).
- Rolls via `roll` / `rollDistinct` in `shared/src/game/rewards.ts` (`reward-01`); offers via the `PendingReward` machinery of `reward-02` (source values added to its union); `reward_log.source` gets the `ca-*` values.
- `reveal-info` writes `TeamState.intel` (`sys-06-team-intel`); `open-shortcut` appends to `TeamState.ca.doors` / `openedDoors`. Badges stored in `TeamState.ca.badges: string[]` (add to `normalizeState` in `shared/src/game/engine.ts`).
- No numbers in `grantCaReward`; everything from `rules`.

**Dependencies:** Blocked by: `ca-01-registry`, `reward-01-generator`, `reward-02-pending-rewards`

Acceptance criteria:
- [ ] `ca-rewards.test.ts`: each tier's dev default produces the documented offers (seeded); 10 000 extreme bonus rolls land at ≈ 25 % legendary (±1.5 pp)
- [ ] `rewardOverride` on one CA wins over its tier; an invalid override fails registry validation
- [ ] CA item rewards appear in `pendingRewards` with a `ca-*` source and survive a reload
- [ ] Badge, reveal-info and open-shortcut kinds change `TeamState` and write a `reward_log` row
- [ ] Changing `rules.ca.tierRewards.hard` in an event override changes the reward without a code change (test)

**Test scenarios:**
- Given a hard CA completed while Greedy Hands is armed, then the offer is 3 distinct rares, pick 1.
- Given an extreme reward whose bonus roll rolls legendary and the pool has no legendary left after `excludeIds`, then the fallback rule of `reward-01` applies, no throw.
- Given a prestige `reveal-info: teleport` on a team that already knows the teleport, then the badge and item are still granted and the reveal is a logged no-op.
- Given two teams completing the same CA, then each gets its own reward (multi-team).

Done 2026-10-15, simplified by the owner: "remove the badge from prestige, hard is 1 uncommon item, extreme 1 rare and prestige 1 legendary". So `TierReward` = `{ items, rarity }` and there are no badge, bonus-roll, reveal-info, open-shortcut or `rewardOverride` kinds; old stored shapes load with those keys dropped. `grantCaReward` in `shared/src/game/pending.ts` (tests `ca-rewards.test.ts`) goes through `buildOffer`, so Greedy Hands and Lucky Coin apply and leaving the room accepts it. The offer carries `ca` and the modal says "Your reward for <CA>". `reward_log` gets the `ca-*` source through the normal accept path once `ca-03` calls it; the admin history filter lists the four sources.
