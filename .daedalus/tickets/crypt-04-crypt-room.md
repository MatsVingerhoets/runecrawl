---
title: Build the crypt room
status: done
created: 2026-10-11
updated: 2026-10-11
---

The crypt: a dead end behind a bone door; see the task + relic, Leave or Start; after Start there is no way out until the task is done; clearing it grants the labyrinth's relic. Spec: `docs/DUNGEON-SYSTEMS.md` §7 + §7a.

Blocked by: room-types-01-kinds-and-view, room-types-03-special-room-panel, crypt-01, crypt-02.

Acceptance criteria:
- [x] `crypt` room kind; bone door (`key: 'bone-key'`) opens only with the Bone Key, key spent, door open for that team
- [x] panel: task from `crypt.taskPool` + the relic, plain-words warning that Start means no escape; Leave / Start
- [x] after Start: Smoke Bomb, Recall Stone, Random Teleport refused; rival Swap Stone cannot pull out or swap in
- [x] completion grants the relic once per team; feed line; Forager's Pouch / Eye work from then on
- [x] engine + server tests (door, commit, escape refusals, grant); lint + tests pass

**Done 2026-10-11.** Bone door: the Bone Key (`target: 'adjacent-gate'`, still `carried` in the hotbar) opens it through the key step / use-key route (`server/src/game/items/bone-key.ts`), is spent, and marks the crypt opened (`crypts`); a Lockpick Set is refused on it. The crypt's task is picked by the generator from `crypt.taskPool` (dev: 12 Bones / 8 Big bones / 5 Dragon bones; admin-editable, checked by the rules validator). The modal (room-types-03) shows task + relic + the no-escape warning; Start → `POST /api/game/room-action` `start` → `TeamState.cryptRun`, the room counts as not done (no move, no teleport) and Smoke Bomb / Recall Stone / Random Teleport / Swap Stone (either side, and never into a crypt) are refused. The progress router's new `crypt` tracker (enum migration 0011) counts only the crypt's task; the completing unit grants the relic and frees the team; a `crypt` reward_log row gives the feed line + history entry. HUD plaque shows the run's progress. "Leave" = close the modal and walk out (before Start). Start is refused during a Blood Contract. Captures `client/public/art/crypt-04-*.png`.
