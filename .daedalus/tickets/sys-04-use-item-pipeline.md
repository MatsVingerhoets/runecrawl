---
title: Add a generic use-item action
status: doing
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** One server action uses any item: it validates the target from the registry, runs the item's handler, consumes the item only when everything passed, logs it and nudges every affected team.

**Description:** Owner brief 2026-10-01 adds 30 items; each one as its own route would repeat the same checks. `docs/DUNGEON-SYSTEMS.md` §3 (validate before consuming, handlers per id), §9 (transactions) and §10 (nudges) define the pipeline.

**Functional requirements:**
- `POST /api/game/use-item` with `{ item, target }`; `target` shape follows the item's registry `target` (room id, team id, direction, own item id, pending reward id, gate `to`, or none).
- Order: item in inventory → target shape valid for `ItemDef.target` → handler `validate` → consume 1 unit → handler `apply` → log → nudge. Any failure before consume returns `{ ok: false, reason }` and keeps the item.
- Exception (spec §3): Thief's Hand on a target with nothing stealable is consumed and logged as `no-effect` (no inventory leak).
- `arm` items move from `inventory` to `armed`; `held` items cannot be "used" (reason: "this works on its own while you carry it").
- Using a pouched unit un-pouches it first (§5 `pouched`).
- `item_events` row per use: event, user team, user, item, target (jsonb), outcome, created_at.
- WS nudge to the user's team and every team the handler touched.
- `use-key` keeps working as a thin wrapper over `use-item` with item `key:<metal>`.

**Technical notes:**
- `server/src/game/routes.ts`: new route next to `/api/game/use-key`; the key route calls the same service.
- New `server/src/game/items/index.ts` (handler map `Record<id, ItemHandler>`, `{ validate(ctx, states, target), apply(...) }`) and `server/src/game/items/<id>.ts`; unknown/unimplemented ids reject with "not usable yet". First handlers: `key` (moves `useKey` from `engine.ts`).
- Runs inside `withTeamStates` (`sys-03`); team ids to lock come from the target before the transaction.
- `item_events` table in `server/src/db/schema.ts` + migration; outcome enum `applied | blocked:shield | blocked:portal-anchor | reflected | no-effect | rejected` (rejected uses are not logged unless useful for admin).
- RNG seeded per action (`event.seed`, item_events id) per §9; handlers receive `rng` and `rules`.
- Nudge via `LiveHub` in `server/src/ws.ts`.

**Dependencies:** Blocked by: `sys-02-item-registry`, `sys-03-state-transactions`

Acceptance criteria:
- [ ] `routes.test.ts`: use-item with an item you do not own → 400, inventory unchanged
- [ ] `routes.test.ts`: a handler that rejects in `validate` keeps the item; a successful use consumes exactly 1 and writes one `item_events` row
- [ ] `use-key` still passes its existing tests through the new pipeline
- [ ] Arming an `arm` item moves it to `armed` (not stealable); using a `held` item is rejected with a reason
- [ ] A use that touches another team sends a WS nudge to both teams (test with two hub subscribers)

**Test scenarios:**
- Given a team with 1 key and two players tapping it at once, when both requests arrive, then one opens the gate and the other gets "you do not have this item".
- Given a target team id from another event, then the use is rejected before consume.
- Given Thief's Hand on a team with an empty (or fully pouched/legendary) inventory, then the hand is consumed and the outcome is `no-effect`.
- Given a pouched Smoke Bomb, when it is used, then `pouched['smoke-bomb']` drops by 1 and the item works normally.
- Given a reconnect after the use, then the re-fetched view shows the new inventory.
