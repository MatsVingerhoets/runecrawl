---
title: Show the team's active effects in the HUD panel
status: done
created: 2026-10-03
updated: 2026-10-03
---

Owner brief 2026-10-03, full spec in `docs/TEAM-ACTIVITY-PANEL.md`: the right / bottom section of the team panel — every persistent, pending or conditional effect on the current team (Shield, Sealed Pouch, Portal Anchor, Mirror Charm, Scavenger Bag, Greedy Hands, Mimic Lure, Cursed Shrine, Blood Contract, Curse of Burden …), each with icon, name, short description, trigger / expiry and progress where meaningful; updates the moment an effect is gained, consumed, blocked, reflected or completed; a fixed "No active effects" empty state (the section never disappears). Blocked by: `team-panel-01-latest-drops`.

Technical notes: one data-driven derivation in shared, `activeEffects(state, rules): ActiveEffect[]` with `{ id, type, name, icon, description, progress?, target?, expiresOn }`, built from existing state only — held protections (`inventory` shield / mirror-charm / portal-anchor, pouched units), `state.armed`, `state.contract` (task + progress), `state.shrine`, task modifiers (`sys-08`), later room-type effects — so new items add a row in a registry table, not a component. Progress bar only where `target` exists. Rendered by the generic `TeamPanel` from part 1; refreshes with the view (WS nudge), no polling. Privacy: derived from the own `TeamView` only.

Acceptance criteria:
- [x] Every effect listed in the spec that exists in the game shows with icon, name, description and condition; future effects need only a registry entry
- [x] Blood Contract and other targeted effects show live progress (`18 / 50`); Shield-like effects show none
- [x] Consumed / completed / blocked effects disappear on the next view; a unit test covers each derivation and a route test the privacy (own view only)
- [x] Empty state "No active effects" keeps the section's size
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approved 2026-10-03 ("this looks good")

**Built 2026-10-03, owner approved:** `shared/src/game/effects.ts` — `ActiveEffect { id, type, name, icon, description, condition?, progress?, target?, count?, expiresOn }` and `activeEffects(state, board, rules)`: held protections in `rules.hostile.order` (with × count), one Sealed Pouch row naming the pouched units, armed items worded from the rules (Scavenger Bag count / rarity, Greedy Hands options, Mimic Lure), Blood Contract (task title + progress bar from `requirementScore`), Cursed Shrine as one row (its own task / reward modifiers fold into it), other task modifiers ("Requirement +1 in Goblin den.") and reward modifiers ("Better reward from the next boss: +1 roll, at least rare."), an accepted Trial with the room task's progress. Attached as `TeamView.activeEffects` in `buildTeamView` (the view is built from the own state only — privacy by construction; `effects.test.ts` covers each derivation + the view). `TeamPanel.tsx` renders rows generically: 20 px item icon (stand-in until `item-icons-01`), brass name (+ gold ×n), parchment description, a pixel progress bar with "18 / 50" only when `target` exists (red fill for completion-type effects), muted condition line. Captures `/art/team-panel-effects.png` + `-phone` (demo state written into the owner's row and restored; the team still stands in `sewers-0-2` with its real bag). Note: the engine does not yet write shrine / contract / curse / trial state (room-types track) — the rows are ready for when it does.
