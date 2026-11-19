---
title: Add the admin contract lift button and a Dink debug log
status: done
created: 2026-11-17
updated: 2026-11-17
---

Owner 2026-11-17: "admin lift is needed. and for debugging purposes put all data dink sends from a boss into the admin panel for now". The lift endpoint existed (contract-03) without a button; Dink's boss names for kill tasks were never checked against live messages.

Acceptance criteria:
- [x] Admin page: a team under a Blood Contract shows its task and count with a "Lift contract" button (confirm first); route test covers 403 for players, the lift, 409 on a second try, the `contract.clear` admin log
- [x] Every Dink call of a known token is stored as received with the server's answer (`dink_log`, migration 0013, newest 300 kept) — counted, ignored and refused alike; unknown tokens are not logged
- [x] Admin page: "Dink messages (debug)" table — when, player, type, boss / source exactly as sent, the answer, the whole message behind "data"
- [x] Full suite, typecheck and lint of the changed files pass
- [ ] Looked at in the browser — NOT done: the admin page needs the owner's login, the headless browser has none

Notes: `server/src/dink/log.ts` (`logDink`, `dinkSummary`, `recentDink`), hook in `server/src/dink/routes.ts`, `overview().dink`, `client/src/admin/AdminPage.tsx`. The log is a debug aid "for now": remove the table + section when the boss names are confirmed.

2026-11-19: owner used it ("both are in … leave it now and remove later"). "Corrupted Hunllef" confirmed as the kill-count name; Barrows sent only LOOT (no KILL_COUNT) — still open. Test leftovers in the table fixed (migration 0014, cascade).
