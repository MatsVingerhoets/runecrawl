---
title: Let the team choose a reward pool and take the item
status: todo
created: 2026-10-01
updated: 2026-10-16
---

> **2026-10-16 (owner): no pool choice any more.** The server draws the pool 70 % Buff / 30 % Sabotage (`rewards.buffChance`), so the pop-up opens on the item with only Take it. The pool step below is legacy (old saved entries only).

**Goal:** After a Monster Room the team sees a panel to pick Buff or Sabotage, then the rolled item card with Take (and Reroll / pick-1-of-3 when available).

**Description:** Owner brief 2026-10-01: the team chooses A Buff Pool or B Sabotage Pool after completing a Monster Room. `docs/DUNGEON-SYSTEMS.md` §6 lifecycle, §10 sync. The same panel renders every `offer` (chest, boss, vault, trial, CA, anvil, joker), so later sources only add a title.

**Functional requirements:**
- `choose-pool` stage: two cards, Buff and Sabotage, each showing its rarity odds from the public rules (e.g. "Common 55 % · Uncommon 28 % …").
- `offer` stage: item card(s) with icon, name, rarity colour/label and description from the registry; button Take.
- Reroll button when the team holds a Lucky Coin (`reward-04`), showing the coin count; pick-1-of-3 layout when the offer has 3 options (`reward-05`).
- Any team member may answer; the first answer wins, others see the panel close via the WS refresh, a 409 shows "a teammate already chose".
- Restores after reload from `TeamView.pendingRewards`; several pending rewards queue one after the other.
- Movement stays possible; the panel says "leaving takes the Buff pool automatically" (text from `rules.rewards.autoPool`).
- On Take, the anim-01 card hook (`You have found <item>!`) plays; the item then sits in the hotbar.

**Technical notes:**
- New `client/src/game/RewardPanel.tsx`, mounted in `client/src/App.tsx` next to `BossPrompts.tsx`; calls the `reward-02` endpoints through `client/src/game/useGame.ts`.
- Rarity colours/odds from `publicRules` (`sys-01`) and `ITEMS` (`sys-02`); icons from the item-icon atlas (`item-icons-01`), fallback short name like `Hotbar.tsx`.
- Expose an `onItemGained(items)` callback that `anim-01-chest-open` and `inventory-hotbar` consume; no animation logic in the panel.
- Parchment palette and the Jersey 10 dialogue font (`SPEECH_FONTS` in `client/src/game/art.ts`); owner approves the look one part at a time.

**Team control (sys-16, owner 2026-10-01):** the pool pick sends the `rev` the player saw (`act` does this already); first answer wins. The second member's pick comes back `stale` — show a friendly "Anna already picked Buff" line (read the winning pick from the refreshed `pendingRewards`) instead of the generic stale line. Test: two members pick different pools at once → one applied, the other gets the friendly line.

**Dependencies:** Blocked by: `reward-02-pending-rewards`, `sys-14-inventory-bag`

Acceptance criteria:
- [ ] Choose-pool cards show the configured odds (changing an override changes the numbers)
- [ ] Offer card shows icon, name, rarity and description; Take lands the item in the hotbar
- [ ] Reroll and pick-1-of-3 render only when applicable
- [ ] Reload mid-choice restores the same stage and item
- [ ] Two browsers on the same team: the second sees the panel close without an error dialog
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves

**Test scenarios:**
- Given a pending `choose-pool`, when the page loads, then the panel opens with both pools and their odds.
- Given member A chooses Buff while member B still sees the choice, when B clicks Sabotage, then B gets "a teammate already chose" and the offer A rolled.
- Given two pending rewards (monster + scavenger extra), then they show one after the other, never both at once.
- Given the WS drops and reconnects, then the panel re-fetches and shows the current stage.
- Given a 390 px phone, then cards stack vertically and buttons stay ≥ 44 px tap targets.
