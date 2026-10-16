---
title: Add the Hall of Champions challenge choice
status: done
created: 2026-10-01
updated: 2026-10-16
---

**Done 2026-10-16.** `shared/src/game/hall.ts` (`hallTrials`, `chooseHallTrial`, `hallOn`, `hallLeft`, `expireHall`), `server/src/game/rooms/hall.ts` (room action `choose`), `recordCaCompletion` → `hallOn`, `withTeamStates` settles expiry + leaving, a 10-s sweep `expireHallTrials` broadcasts, and the view has `RoomView.hall.run`. Tests: `hall.test.ts` (engine), `rooms/hall.test.ts` (end to end), grid + validator.
- Departure from the brief: there's no `scope` rule. Owner: failure pushes the team back, so the trial runs in the Hall, and **leaving the Hall gives it up** (`abandoned`), the same as the hour running out. The team isn't locked in. `ca.hall.scope` is dropped from stored rules.
- `ca.hall.slots` is a rule, checked as three non-empty tier lists.
- The choose endpoint is the generic room action (`POST /api/game/room-action { room, action: 'choose', args: { slot } }`). A second choice is refused with "your team has chosen its trial here already".
- The dev board's later labyrinths reshuffled (the Hall moved to a dead end); the first labyrinth is unchanged.
- Owner 2026-10-16: blind pick. A Hall offers three difficulties and the CA is drawn at the pick (`HallRun.caId`); `hallTrials` became `hallCanOffer`.
- Halls on the dev board: `catacombs-1-4` (Fight Caves Speed-Chaser / Egniol Diet II / Showboating), `volcano-4-6` (No toppings… / Wolf Puncher II / Showboating).

**Goal:** A very rare Hall of Champions room offers three CA trials of rising tier; each team picks one, the other two close for that team, and completing it pays its reward.

**Description:** Owner brief 2026-10-01: Trial I Challenging (moderate reward), Trial II Hard/Extreme (strong), Trial III Prestige (exceptional); prestigious, optional, never required. `docs/DUNGEON-SYSTEMS.md` §7 (`hall` kind), §8 Contexts (Hall of Champions), §5 `ca.hall`.

**Functional requirements:**
- Room kind `hall`, at most 1 per labyrinth; **placement is built (2026-10-15):** `gridBoard` gives `ca.hall.perBoard` [2, 3] labyrinths a Hall (owner: "at least 2 hall of champions over the 3 boards"), off the keyless route. This ticket fills `hall.challenges`.
- At generation: 3 trials with slot tiers from `rules.ca.hall.slots` (dev `[['hard'], ['extreme'], ['prestige']]`; owner 2026-10-15: no easy slot), drawn from enabled CAs with context `hall`, three distinct activities; not enough candidates → no hall in that labyrinth (logged), never a partial one.
- `Room.hall = { trials: [caId, caId, caId] }`.
- `POST /api/game/hall/:room/choose { slot }`: only while the team is in the hall; one choice per team per hall; the other two are closed for that team permanently; any member may choose, first answer wins (409 afterwards).
- **Owner's design (2026-10-15):** the Hall is the CA trial room. It is **always a dead end**: placement must move from off-route to a dead end, like vault/crypt but without a barrier. The team picks one CA (the tier decides the item). **Success** pays the tier's item; **failure** (the hour ran out) pushes the team back to the room they came from, and the Hall is spent for them.
- Tracking scope `rules.ca.hall.scope` (dev `'anywhere'`): after choosing, the chosen CA counts wherever the team is; only completions after the choice count.
- **Time limit (owner 2026-10-15: "1 hour is a good start"):** `rules.ca.hall.timeLimitMinutes` (dev 60) starts at the choice. A completion after it does not count; when it runs out the choice becomes `expired` and the Hall is spent for that team: no second try (owner 2026-10-15: "it is spent"). The Hall card and the HUD show the time left (server time, no client clock trust); a hero line / feed entry when it expires.
- Completion → `grantCaReward` (`ca-02`) with source `ca-hall`, state `done`; no reward for unchosen trials even if completed.
- The hall has no task: entering and leaving are free; `validateBoard` never needs the hall on a route.

**Technical notes:**
- `RoomKind` + `Room.hall` in `shared/src/game/types.ts`; `TeamState.ca.hall: Record<RoomId, { choice: 0|1|2, state: 'active'|'done'|'expired', at, until }>` (spec §5 shows a single `{ room, choice }`; a record keeps one per labyrinth).
- Placement in `server/src/game/boards/grid.ts` with `room-types-02-generator-distribution`; never a start, teleport or the teleport's only approach.
- Choose endpoint in `server/src/game/routes.ts` through `withTeamStates` (`sys-03`); completion handler in the `sys-10` router via `ca-03`.

**Dependencies:** Blocked by: `ca-01-registry`, `ca-02-tiers-and-rewards`, `ca-03-detection`, `room-types-02-generator-distribution`

Acceptance criteria:
- [x] Over 200 seeds per shape: ≤ 1 hall per labyrinth, rate ≈ chance, each hall has 3 distinct activities with the configured slot tiers
- [x] Choosing slot 2 then slot 1 → 409; the team's view marks slots 0 and 1 closed
- [x] A completion before the choice does not count; after it, counts anywhere (dev scope)
- [x] Completing the chosen trial grants the tier reward once; reload keeps the state
- [x] A completion 61 minutes after the choice (dev 60) counts nothing and the choice reads `expired`; one at 59 minutes pays
- [x] `validateBoard` passes with the hall removed from every route (teleport reachable without it)

**Test scenarios:**
- Given an event that disables every prestige CA with context `hall`, then no hall is generated in any labyrinth.
- Given team A chooses Trial III and team B Trial I in the same hall, then each team's other trials close only for itself (multi-team).
- Given a `ca-unlock` prestige CA a member already owns, then the hint warns before choosing (one-time caveat).
- Given two members choosing different slots at the same moment, then exactly one choice wins.
