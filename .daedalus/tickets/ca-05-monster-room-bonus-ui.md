---
title: Show optional CA objectives on Monster Rooms
status: done
created: 2026-10-01
updated: 2026-10-16
---

**DONE 2026-10-16 (owner: "ok lets continue" after the last fix).** Final: swords on the barrier into an open bonus room, the hero line, the plaque line "Bonus: <CA>" with a check box; the bonus closes only when the room is cleared without it. History below. **Built 2026-10-15, reworked on the owner's call.** The owner approved a board mark plus a hero line, with no task panel. The owner's standing rules (no text panels during play, desktop-first) replace the panel and 390-px items below.
- Board: the purple uncleared barrier on a corridor into a room with an open bonus carries the crimson crossed swords from the old Challenge Door art, instead of its purple knot (`makeBarrier(..., mark)`).
- The bonus room you stand in leaves its own exits plain, so they don't read as bonuses beyond. Done, forfeited or cleared bonus rooms show no swords.
- A first take put an 11×11 swords badge in the room (`ui_marker_ca_01`). The owner rejected it ("adjust the icon on the barrier instead of adding a random tag to the room"), and it was removed.
- `RoomView.caBonus` carries `{ caId, state, reward }`; the reward is the event's `ca.tierRewards[dungeonTier]`.
- Hero line `caBonusLine()` (`rewardText.ts`, tests), said once on walking in via `useCaBonusLine` (App + the walk preview), never on a page load: "This room holds a Combat Achievement: <name>. Do it here for a rare item."
- Owner 2026-10-15: the CA must be done during the task. Once the room is cleared the bonus is `missed` (engine + view), so there's nothing left to mark. Grace (owner option B): `ca.clearGraceSeconds` 30 s after the clearing drop, for the same kill's Dink arriving second.
- Not built: the one-time-unlock hint and the screenshot claim. Both belong to `manual-upload-approval`.
- Try it: `/preview?scene=walk&room=sewers-1-3` (the barrier east), then clear the room and walk east into `sewers-1-4`.

**Goal:** Players see a Monster Room's optional CA bonus before entering (when the task is known) and while doing it, clearly marked as optional, with its tier, reward and state.

**Description:** Owner brief 2026-10-01: the optional objective must be visible before or while doing the room and must never look like a requirement. `docs/DUNGEON-SYSTEMS.md` §8 Contexts (Monster-room bonus), §10 Sync.

**Functional requirements:**
- Board: a small CA badge on the room in the dungeon tier colour, shown only when the team knows the room's task (fog / intel rules of `buildTeamView`); none on unknown rooms.
- Task panel: an extra line under the drop task: CA name, dungeon tier, reward summary (from the effective `rules.ca.tierRewards` / `rewardOverride`), the word "Optional", expected time.
- States: available, completed (check + reward claimed), forfeited (struck through, "room bypassed"); the normal task line never changes because of the CA.
- One-time-unlock hint on `ca-unlock` CAs (text from `ca-03`): "Already have this CA? A speed kill or screenshot proof still counts."
- Screenshot-claim button where the CA allows `manual` (routes to the `manual-upload-approval` flow).
- Reload safe: everything comes from the team view; a completion while the tab is closed shows on the next load.

**Technical notes:**
- View data: `TeamView` rooms carry `caBonus: { caId, name, dungeonTier, reward, state }` (`shared/src/game/view.ts`), public CA fields from `shared/src/game/ca.ts`.
- Badge drawn in `client/src/game/PixiBoard.tsx` via the content renderer (follow the content kit; badge art one part at a time per the owner's rule, placeholder icon allowed until approved); text fallback in `client/src/game/TextBoard.tsx`.
- Tier colours as one shared map (also used by `ca-07` and `ca-10`), not per component.

**Dependencies:** Blocked by: `ca-04-monster-room-bonus-engine`

Acceptance criteria:
- [ ] A known bonus room shows the tier badge on the board; an unknown room does not leak it (view test)
- [ ] Task panel shows name, tier, reward, "Optional" and the one-time hint; completed and forfeited states render
- [ ] Reload after a completion shows the completed state
- [ ] Badge does not overlap the hero or name plate at default zoom and zoomed out
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone), console clean

**Test scenarios:**
- Given a bonus room behind fog, when the team uses Clairvoyance on it, then the badge appears with its task.
- Given a completed bonus, when another team looks at the same room, then they still see it as available for themselves (multi-team).
- Given a forfeited bonus (Cloak), then the panel says forfeited and offers no claim button.
- Given a 390 px phone, then the CA line wraps without pushing the task off screen.
- 2026-10-16 (owner): the task plaque names the bonus, "Bonus: <CA>", with a pixel check box: empty while open, ticked when done, gone once the room is cleared without it (owner: no 'missed' look); the hover gives the boss and the task (`plaqueFor().bonus`, `CheckBox` in `Hud.tsx`).
- 2026-10-16 (owner): skipping the room (Cloak, Smoke Bomb) does NOT close the bonus; `forfeited` removed. Only clearing the room without the CA closes it (`missed`).
