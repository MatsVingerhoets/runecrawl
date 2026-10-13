---
title: Prove reuse with a second gate kind, then clean up
status: todo
created: 2026-10-13
updated: 2026-10-13
---

Blocked by: doorway-04-gate-kinds. A second kind (owner's pick: boss gate, wooden door or rubble) authored only as mouth-sized sprites proves other rooms can reuse the doorway with a different gate. Then remove the gate iteration leftovers.

Acceptance criteria:
- [ ] second kind renders in the preview scene on all four sides, closed + open, with no roomKit changes
- [ ] `scripts/gate-arch-hd.mjs`, the v8–v10 captures under `client/public/art/board-hd-04-gates-*` and the stale ROOM-KIT gate history are removed or archived
- [ ] FEATURES.md / DECISIONS.md / PROGRESS.md reflect the doorway + gate-kind system; board-hd-04 closed as superseded
