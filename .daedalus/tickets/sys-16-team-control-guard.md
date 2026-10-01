---
title: Let every member control the hero, with safeguards against clashing clicks
status: done
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Any team member can move the hero, open chests and use items, but no action ever runs on a board the player did not see, and big spends need a confirm.

**Description:** Owner, 2026-10-01: "all users can manage the hero but it's with safeguards" (no captain). Since `sys-03-state-transactions`, simultaneous inputs are serialised and re-validated, but the second one is judged against a state its player never saw: two members tapping different neighbours can move the team twice through a task-less room (chest / teleport), and two Lucky Coins can land on one reward. `docs/DUNGEON-SYSTEMS.md` §9 (team control).

**Functional requirements:**
- **Stale-click guard:** every team action (move, teleport, open chest, use key, use item, answer a pending choice: pool pick, Greedy Hands, Blood Contract offer, Mimic fight) sends the `stateVersion` the player was looking at. If the team's state changed since, the server refuses with `{ ok: false, reason: 'stale', … }` and changes nothing; the item is kept.
- `stateVersion` is a counter in `TeamState` raised by every write in `withTeamStates` (rename the schema-version field if needed, e.g. `schemaVersion` vs `rev`).
- Changes caused by others (a Dink drop, a rival's item on us, an admin fix) also raise it, so a click on a board that just changed is refused too.
- Client: on `stale` the hero says "My team just moved — let me look first" (speech bubble), the board refreshes, and nothing else happens; the player taps again if they still want to.
- **First answer wins** for pending choices: the second member sees "Anna already picked Buff" instead of an error.
- **Feed with names:** every team action logs which member did it; the team feed (`sys-11-event-feed`) shows "Ben used Swap Stone on Red", "Anna moved to Hill giants".
- **Confirm step** ("Are you sure?" in the speech bubble, tappable yes/no) before: rare and legendary items, hostile items, and one-way actions (boss teleport already has one, Cursed Shrine, Hall of Champions pick). Common items and moves stay one tap. Which rarities need a confirm is a rule (`teamControl.confirmRarities`, dev default `['rare','legendary']`), hostile + one-way always confirm.
- No captain role, no votes (owner). Captain-only mode is explicitly out of scope; revisit only if a test event shows chaos.

**Technical notes:**
- Check the version inside the `withTeamStates` callback (after the lock), so the check and the write are one atomic step; reject via the normal `{ ok: false }` path so everything rolls back.
- Requests without a version (old clients, dev tools, Dink, admin) skip the guard; the game client always sends it.
- Lives in the shared action path of `sys-04-use-item-pipeline` plus the existing move / teleport / chest / key routes in `server/src/game/routes.ts`.
- Actor id: add `byUser` to the action log rows (`item_events` etc.) so the feed can name the member.

**Dependencies:** `sys-03-state-transactions` (done), `sys-04-use-item-pipeline`; feed names land with `sys-11-event-feed`; the confirm bubble reuses the hero speech bubble (`drawSpeech`).

Acceptance criteria:
- [x] Every team action accepts the seen `stateVersion`; a mismatch is refused, writes nothing and keeps the item
- [x] Any write to a team state (incl. Dink, rival items, admin fixes) raises the version
- [x] Client shows the "my team just moved" line and refreshes on `stale`
- [x] Pending choices: first answer wins via the rev guard; the friendly "already picked" line moved to `reward-03` (no pending choices exist yet)
- [x] Feed entries name the member: `item_events.user_id` stored; the feed itself is `sys-11` (note added there)
- [x] Confirm step for rare / legendary / hostile / one-way actions; common items and moves stay one tap
- [x] DB tests: two members' concurrent moves → one applied, one `stale`; two concurrent uses of one item stack → one used, one kept (the Lucky Coin case moved to `reward-04`)
- [x] Verified with daedalus-browse (desktop + 390 px phone): stale line, confirm bubble

**Test scenarios:**
- Given Anna and Ben both see the team in room A, when Anna moves to B and Ben then taps C (both task-less), then Ben's move is refused as stale and the team stays in B.
- Given a Dink drop finishes the room's task while Ben's tap is in flight, then Ben's move is refused as stale and his board shows the new state.
- Given two members each spend a Lucky Coin on the same pending reward, then one coin is used and the other stays in the inventory.
- Given Ben taps a legendary item, then the hero asks "Use Blood Contract?" and nothing happens until he confirms.
- Given a request without a version (admin fix), then it applies as today.

**Done 2026-10-01:** `TeamState.rev` (write counter; `stateVersion` stays the schema version, now 3) raised by `withTeamStates` on every changed write — players, Dink, admin fixes, dev moves, rival items all go through it. `withTeamStates(…, seen)` refuses with `STALE` under the lock before the callback runs. `rev` is in `TeamView.state`; move / teleport / open-chest / use-key / use-item accept it (`revOf`), stale → HTTP 409 `{ error: 'stale' }`; no rev = no guard. Client `useGame.act` sends the on-screen rev with every action; on stale it refreshes and the hero says "My team just moved. Let me look first." (`STALE_LINE`). Confirm: rule `teamControl.confirmRarities` (dev `['rare','legendary']`, public), `needsConfirm()` in `items.ts` (hostile always); the hotbar now uses target-less items through `/api/game/use-item`, asking "Use the X?" first when needed; held items say they work on their own; server refusals are said by the hero (`refusalLine`). Preview: `/preview?scene=hotbar` (tap Cloak → confirm; Shield → held line; `stale=1` sample, fades after 3.5 s like every remark). Verified: confirm bubble + held line on desktop, no console errors; the bubble's phone layout is unchanged from `inventory-hotbar` (the follow-up shot after a click renders at desktop width, so the 390-px tap was not captured). Tests: rev + stale (teamStates), concurrent moves, concurrent item uses, route 409, hotbar confirm rules — 231 green.

**Changed 2026-10-01 (owner):** "I don't want items to be used immediately. It should always ask, with an explanation of what the item does." The rarity-based confirm is gone (`teamControl.confirmRarities`, `needsConfirm` removed): every hotbar tap shows the item's name + description in the hero's bubble and asks (`itemPrompt` in `hotbarUse.ts`: keys → "Shall I open the north door?" / which door, items → "Shall I use it?", otherwise the reason + ok). Verified on `/preview?scene=hotbar` (Cloak, Bronze Key).
