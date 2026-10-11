---
title: Build the crypt room
status: todo
created: 2026-10-11
updated: 2026-10-11
---

The crypt: a dead end behind a bone door; see the task + relic, Leave or Start; after Start there is no way out until the task is done; clearing it grants the labyrinth's relic. Spec: `docs/DUNGEON-SYSTEMS.md` §7 + §7a.

Blocked by: room-types-01-kinds-and-view, room-types-03-special-room-panel, crypt-01, crypt-02.

Acceptance criteria:
- [ ] `crypt` room kind; bone door (`key: 'bone-key'`) opens only with the Bone Key, key spent, door open for that team
- [ ] panel: task from `crypt.taskPool` + the relic, plain-words warning that Start means no escape; Leave / Start
- [ ] after Start: Smoke Bomb, Recall Stone, Random Teleport refused; rival Swap Stone cannot pull out or swap in
- [ ] completion grants the relic once per team; feed line; Forager's Pouch / Eye work from then on
- [ ] engine + server tests (door, commit, escape refusals, grant); lint + tests pass
