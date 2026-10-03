---
title: Show the team's active effects in the HUD panel
status: doing
created: 2026-10-03
updated: 2026-10-03
---

Owner brief 2026-10-03, full spec in `docs/TEAM-ACTIVITY-PANEL.md`: the right / bottom section of the team panel — every persistent, pending or conditional effect on the current team (Shield, Sealed Pouch, Portal Anchor, Mirror Charm, Scavenger Bag, Greedy Hands, Mimic Lure, Cursed Shrine, Blood Contract, Curse of Burden …), each with icon, name, short description, trigger / expiry and progress where meaningful; updates the moment an effect is gained, consumed, blocked, reflected or completed; a fixed "No active effects" empty state (the section never disappears). Blocked by: `team-panel-01-latest-drops`.

Technical notes: one data-driven derivation in shared, `activeEffects(state, rules): ActiveEffect[]` with `{ id, type, name, icon, description, progress?, target?, expiresOn }`, built from existing state only — held protections (`inventory` shield / mirror-charm / portal-anchor, pouched units), `state.armed`, `state.contract` (task + progress), `state.shrine`, task modifiers (`sys-08`), later room-type effects — so new items add a row in a registry table, not a component. Progress bar only where `target` exists. Rendered by the generic `TeamPanel` from part 1; refreshes with the view (WS nudge), no polling. Privacy: derived from the own `TeamView` only.

Acceptance criteria:
- [ ] Every effect listed in the spec that exists in the game shows with icon, name, description and condition; future effects need only a registry entry
- [ ] Blood Contract and other targeted effects show live progress (`18 / 50`); Shield-like effects show none
- [ ] Consumed / completed / blocked effects disappear on the next view; a unit test covers each derivation and a route test the privacy (own view only)
- [ ] Empty state "No active effects" keeps the section's size
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves
