---
title: Add the Cursed Shrine room
status: doing
created: 2026-10-01
updated: 2026-10-16
---

**BUILT 2026-10-16, waiting for the owner's verdict** (owner: "yyea continue").
- `shared/src/game/shrine.ts` (`wakeShrine`, `shrineUsed`); room action `shrine wake` (`server/src/game/rooms/shrine.ts`); `RoomView.shrine` carries the trade from the rules plus `used` / `cursed` / `active`.
- Modal: the trade in numbers from the rules, **Wake the shrine** → "Are you sure? There is no going back." → the modal steps aside and the hero says "The shrine's curse is on us. The next boss wants one more, but pays better!". Once woken it says so; while another shrine's curse is on the team, no wake.
- The next boss: the existing `next-boss` task modifier (+`bossDelta`) and reward modifier (extra roll ≥ `minRarity`, legendary bonus). The boss falling lifts the curse (`bossRewardOn`), and a 4th+ place still gets the shrine's extra roll as a boss offer.
- Loophole closed: leaving the boss unbeaten (Smoke Bomb / Cloak) puts the +1 back on the next boss instead of dropping it, since the better loot still waits.
- Owner 2026-10-16: the "Only your team is touched by it" line removed ("useless"); the modal shows the RD shrine icon (`ui_room_shrine_01`) in place of the title.
- The curse shows as an active effect in the team panel (existing `activeEffects`); no new badge on the board (owner: no new tags in rooms).
- Tests: `shared/src/game/shrine.test.ts`, `server/src/game/rooms/shrine.test.ts`, `client/src/game/JokerSwap.test.ts` (modal text). Desktop only.
- Try it: https://runecrawl-dev.matsv.me/preview?scene=walk&room=sewers-1-6

**Goal:** A team may activate a Cursed Shrine to make its next Boss task harder in exchange for improved loot from that boss.

**Description:** Owner brief 2026-10-01 (activation, per-team state, next-boss modifier, boss-task modification, improved reward logic, UI, testing); optional, only the activating team. `docs/DUNGEON-SYSTEMS.md` §7 shrine row, §5 `shrine`, `taskModifiers`, `rewardModifiers`. It differs from Curse of Burden: self-chosen, always paired with a reward, and aimed at the next boss only.

**Functional requirements:**
- Panel shows risk (next boss task +`rules.shrine.bossDelta`, dev 1) and reward (`rules.shrine.reward`: `extraRolls` 1, `minRarity` 'rare', `legendaryChanceBonus` dev 0.1) before confirm; Leave does nothing.
- Activate: `TeamState.shrine = { room }`, a `taskModifiers` entry `{ target: 'next-boss', delta, source: 'shrine' }` and a `rewardModifiers` entry for the next boss clear.
- One active shrine per team (second activation rejected until the boss is cleared); a used shrine room cannot be reactivated by that team.
- Next boss: the task shown and counted includes the delta (`sys-08`); on clear, the placement reward (`boss-reward-01`) plus the shrine bonus rolls (`extraRolls` from `general`, each ≥ `minRarity`, legendary weight + bonus); then `shrine`, the modifier and the reward modifier are cleared.
- Cleared even when the team gets no placement reward (4th+): the bonus still pays.
- Only the activating team is affected; rivals see nothing.

**Technical notes:**
- `server/src/game/rooms/shrine.ts` behind `POST /api/game/room-action`.
- Task modifiers applied by `sys-08-task-modifiers` (`effectiveTask(room, state, rules)`), used by `applyDrop` and the view.
- Bonus in the boss-clear path of `boss-reward-01-placement-order` reading `rewardModifiers`; `reward_log.modifiers` records `shrine`.
- `rules.shrine`: `bossDelta`, `reward.{extraRolls,minRarity,legendaryChanceBonus}`, all from `sys-01`.

**Dependencies:** Blocked by: `room-types-03-special-room-panel`, `sys-08-task-modifiers`, `boss-reward-01-placement-order`

Acceptance criteria:
- [ ] Activation sets `shrine`, the next-boss task modifier and the reward modifier; second activation rejected
- [ ] Boss task in the view and in `applyDrop` needs the delta more (engine test)
- [ ] Boss clear pays placement + `extraRolls` items ≥ `minRarity`, then clears all shrine state
- [ ] 4th-place clear still pays the shrine bonus
- [ ] Risk/reward panel + active-shrine badge; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given team A activates and team B does not, then only A's boss task is harder.
- Given A also has a Blood Altar −1 on the next boss, then both modifiers apply and the task never drops below 1.
- Given A reloads after activation, then the badge and harder boss preview remain.
- Given A activates in labyrinth 1 and clears boss 1, then labyrinth 2's boss is normal.
