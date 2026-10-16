---
title: Show the Hall of Champions
status: done
created: 2026-10-01
updated: 2026-10-16
---

**DONE 2026-10-16: owner approved ("looks good").** The Hall's look on the board moves to `room-types-17-special-room-art` (hall sprite). **Final state:** Hard / Extreme / Prestige buttons shade from greyish red to clear red. The confirm is one line, "Are you sure? There is no going back.". The hero says "The champions set us <CA> at <boss>!" and the plaque shows "<CA>" over "<boss> · N min left". The bullets below are the history. The owner's rules replace the panel and phone items below: no text panels during play, desktop-first, confirms in the modal and never in the bubble.
- **Blind pick (owner 2026-10-16):** the buttons are **Hard / Extreme / Prestige** with their prize; the confirm says "A random <tier> Combat Achievement. You see which once you choose, and there is no changing it." The hero reveals the draw: "The champions set us <CA>! One hour…". The repeat-setting hint shows in the running panel for unlock-detected CAs. This supersedes the trial-name buttons described below.
- **Modal (first take):** the special-room modal with the Hall content (`specialRoom.ts` `HALL`). The intro line is followed by three trial buttons (the CA name, with tier and prize under it; long names drop to the font's 2× grid). The confirm step shows the CA's task, a short repeat-setting hint for unlock-detected CAs, and "You give: the other two trials / You get: <prize> if you do it here within one hour".
- **Running:** after choosing, the modal steps aside and the hero says "<CA> it is. One hour, and we do it here. Let's go!". The task plaque shows "<CA> · N min left", ticking every 5 s; reopening the modal names the trial and the time left.
- **Walking out during the trial:** `HallLeaveModal` asks "Leave the Hall?" (Give it up / Stay, with Stay focused).
- **Expired:** the hero says "Out of time. The Hall is closed to us now." (`useHallExpiredLine`). Done or spent: the plaque reads "trial beaten" / "Hall closed".
- **Fix on the way:** a hero line silenced by a move no longer comes back when the team walks back into that room (`drawSpeech`).
- **Preview:** `/preview?scene=walk&room=catacombs-1-4` plays the Hall locally (no expiry there). The live board still shows only the first labyrinth (`LABYRINTHS_SHOWN`), and both dev Halls are in the catacombs and the volcano.
- **Open:** the Hall's look on the board (point 5, a separate part to approve on its own).

**Goal:** The Hall of Champions feels prestigious: a dedicated panel with three trial cards, a deliberate choose-one confirm, and clear progress and completed states.

**Description:** Owner brief 2026-10-01: the team chooses ONE of three trials and the other two become unavailable; it should feel special and optional. `docs/DUNGEON-SYSTEMS.md` §7 (`hall`), §8 Contexts (Hall of Champions), §10 Sync.

**Functional requirements:**
- Panel opens when the team stands in the hall (special-room panel of `room-types-03`): three cards Trial I / II / III with CA name, OSRS activity, dungeon tier (shared tier colours), reward summary, expected time, detection hint (one-time unlock note for `ca-unlock` CAs).
- Choose → confirm dialog "Only one trial: the other two close for your team"; disabled while the request runs; 409 shows "Your team already chose".
- After choosing: the chosen card shows "In progress — counts anywhere", the others "Closed"; completed shows the reward and a done seal.
- Outside the hall: a compact entry in the team's objectives list keeps the chosen trial visible.
- Board: the hall room uses the Hall art from `room-types-17-special-room-art` (placeholder until the owner approves, per the one-part-at-a-time rule); hall rooms before discovery look like any fogged room.
- Reload safe: state comes from the team view; a completion while away shows on load.

**Technical notes:**
- View: `TeamView` hall data `{ room, trials: [{ caId, name, activity, dungeonTier, reward, expectedMinutes }], choice, state }` from `shared/src/game/view.ts`; only for halls the team has seen.
- New `client/src/game/HallPanel.tsx`, hooked into the panel host of `room-types-03`; data via `client/src/game/useGame.ts`.
- Card frame distinct from normal task panels but shares the tier colour map with `ca-05` / `ca-10`.

**Dependencies:** Blocked by: `ca-06-hall-of-champions-engine`, `room-types-03-special-room-panel`

Acceptance criteria:
- [ ] Three cards render with tier, reward and expected time; choose → confirm → two cards closed
- [ ] A second member's stale choose shows the 409 message, no crash
- [ ] In-progress trial visible outside the hall; completed state after reload
- [ ] An unseen hall does not leak its trials (view test)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone: cards stack vertically), console clean

**Test scenarios:**
- Given the team cancels the confirm dialog, then nothing is chosen and all three stay open.
- Given team B enters a hall where team A already chose, then team B still sees three open trials (multi-team).
- Given the chosen trial is completed while no one has the tab open, then the next load shows the done seal and the pending reward.
- Given a 390 px phone, then each card fits without horizontal scrolling.
- 2026-10-16: the Prestige pool is now Showboating + It's Dark Down Here (Doom delve 16, owner's ask), so the prestige pick is really blind.
- 2026-10-16: owner rejected the confirm text; it is now one centred line in the panel, "Are you sure? There is no going back." (`RoomActionDef.sure`), with no split ask line.
- 2026-10-16: the boss is named with the CA (hero line "… <CA> at <boss>!", plaque "<boss> · N min left"), on the owner's ask.
