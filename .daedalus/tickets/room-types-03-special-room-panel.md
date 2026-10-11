---
title: Add the special room interaction panel
status: done
created: 2026-10-01
updated: 2026-10-11
---

**Goal:** One shared React panel shows every special room's rule, actions and preview, with a confirm step, so each room ticket only supplies its content.

**Description:** Owner brief 2026-10-01: Anvil, Joker, Shrine, Vault, Trial, Altar and Ancient Portal rooms all ask the team to choose something (`docs/DUNGEON-SYSTEMS.md` §7). One component keeps them consistent and safe to use on a phone; it never invents its own rules text — the copy comes from the room's definition and `rules`.

**Functional requirements:**
- Opens when the team's `currentRoom` is a special kind (or a chest with an active encounter offer); closes when the team leaves the room.
- Layout: title, rule text, action buttons, cost / reward preview (items to sacrifice, reward category, risk), confirm step showing exactly what will be spent and gained.
- Uses `sys-13-pickers` for item / option selection; disabled actions show the server's reason (e.g. "already used", "needs 2 items of the same rarity").
- One action in flight: buttons lock until the server answers; a rejection shows the reason and keeps the panel open.
- Restores after reload from `TeamView` (room kind, `specialUses`, pending offers), never from local state.
- Can be minimised to see the board; reopens from the room marker.

**Technical notes:**
- New `client/src/game/SpecialRoomPanel.tsx`, mounted next to `Hotbar.tsx` / `BossPrompts.tsx` from the game page that uses `useGame.ts`.
- Content per kind as a small registry `Record<RoomKind, PanelContent>` (`title`, `ruleText(rules)`, `actions(view)`); each room ticket adds its entry.
- Server actions go through `POST /api/game/room-action` `{ room, action, args }` (added here as a thin router in `server/src/game/routes.ts` dispatching to per-kind handlers in `server/src/game/rooms/<kind>.ts`, inside `withTeamStates`).
- Rule numbers in the text come from the public rules subset (`sys-01`), never typed into the copy.

**Dependencies:** Blocked by: `room-types-01-kinds-and-view`, `sys-13-pickers`

Acceptance criteria:
- [x] Panel opens in a special room and closes on leaving (test on the panel's open condition)
- [x] Confirm step shows spend + gain; cancel sends nothing (component test)
- [x] Double click sends one request; rejected action shows the reason (component test)
- [x] Reload in a special room reopens the panel in the same state
- [x] Verified with screenshots at 1920×950 (desktop only, owner rule: no phone work), console clean

**Test scenarios:**
- Given a team in an anvil room, when the page reloads, then the panel reopens showing remaining uses.
- Given two members of one team on two devices, when one confirms, then the other's panel updates after the WS nudge and cannot double-spend.
- Given a team moves out while the confirm step is open, then the panel closes and nothing is sent.
- Given a 390 px phone, then all buttons are reachable without horizontal scroll.

**Done 2026-10-11 as a MODAL** (owner confirmed 2026-10-11: the approved ModalFrame, never a panel during play): `client/src/game/SpecialRoomModal.tsx` + pure `specialRoom.ts` (`ROOM_CONTENT` per kind, `specialRoomHere` open condition, `roomModalStep` reducer: confirm step, one request in flight, refusal reason in the modal). "Leave it" hides it; a tap on the own room reopens it (`hereAction` → `'special'`); every new visit opens it again; reload restores it from the view. Server: `POST /api/game/room-action` → `server/src/game/rooms/index.ts` `ROOM_ACTIONS[kind][action]` (validate / apply inside `withTeamStates`, "still in that room" checked under the lock). No kind has actions yet — each room ticket adds its entry on both sides. Component tests are reducer tests (the client has no DOM test setup). Captures: `client/public/art/room-types-03-*.png`.
