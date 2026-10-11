---
title: Add a bone key that opens a special room
status: done
created: 2026-10-09
updated: 2026-10-11
---

Owner 2026-10-09: a new bone key is needed to enter some type of special room. Which room it opens, how a team gets the key and whether it is used up are not decided yet — discuss with the owner first, then record the answers in `docs/DUNGEON-SYSTEMS.md` and DECISIONS.md. Replaces the Skeleton Key's place in the item list (`item-14-remove-skeleton-key`).

Brainstorm so far (owner, 2026-10-10), not yet written into the spec:
- Room: a **crypt**, one per labyrinth, a new special room on a dead end behind a bone door that only the bone key opens. Inside is an optional, harder task (exact fight still open; not Barrows, too easy) and a reward shown up front. The team may walk back out before starting; once started there is no escape (Smoke Bomb, Recall Stone, teleports and a rival's Swap Stone are blocked, and the start screen must SAY so). Per team: every team can clear it.
- Key: assembled from **3 bone fragments** that drop from that labyrinth's monster rooms (~1 in 4); key and fragments only work in the labyrinth they were found in (no carry-over); used up on opening; cannot be stolen.
- Reward: a **relic** only obtainable there, one per labyrinth. A PASSIVE that is permanent (carries over), noticeably strong but not broken, generic fantasy RPG (no OSRS references). Agreed so far: Sunken Tombs = **Tomb-Seer's Eye** (rooms next to you show what they hold); Mossy Chambers = **Forager's Pouch** (every drop the team logs fills it, even off-task; full → a reward roll; odds TBD, careful with rarity). Blood Crypts = **Blood Oath** liked (any Monster Room can be sworn: more to do, a better payoff), but the payoff must NOT be higher-rarity items (few items exist); options offered: two-choice reward, smaller boss task, ward until the next room, reveal around.
- Rejected relic ideas: OSRS-named items (Twisted Bow, Xeric's Talisman, raid weapons), % tweaks (task −10 %, +1 chest roll), backtracking helpers (familiar, talisman), immunities.

UPDATE (owner, 2026-10-10): crypts only in the FIRST TWO labyrinths — Sunken Tombs → Tomb-Seer's Eye **v2** (rooms TWO steps away show their KIND, not the task; v1 was redundant: rooms next to a visited one already show kind + task), Mossy Chambers → Forager's Pouch. The Blood Crypts get NO crypt (Blood Oath and all third-relic ideas dropped). Relics are standalone own-team passives that expand a rule, never touching items or rivals.

Answered 2026-10-10: pouch = 10 off-task drops → one roll from the normal Monster Room drop table, then it starts over. Cap: a team holds at most 3 fragments OR 1 key; once it has the key (or has opened the crypt) no more fragments drop for it in that labyrinth. Fragments stack in the hotbar and auto-forge into the Bone Key at 3. No fragments in labyrinths without a crypt.
Crypt task agreed: an admin-editable list in the event settings, ~2–3× a Monster Room. Fragments / key vanish on entering the next labyrinth (follows from 'only usable in its labyrinth').

**2026-10-11: the agreement is done and specced; the build moved to `crypt-01`…`crypt-06`** (the remaining criteria below live there).

Acceptance criteria:
- [x] the room type, how the key is found and whether it is consumed are agreed with the owner and written into `docs/DUNGEON-SYSTEMS.md` §7a + DECISIONS.md (2026-10-10)
- [ ] the bone key is in the item registry (`shared/src/game/items.ts`) with name, rarity, pool and description
- [ ] it opens that room's door and nothing else; server tests cover open / wrong door / no key
- [ ] the item modal and hotbar show it; icon as a Retro Diffusion take with the cloak's settings (`item-icons-02`), cost stated first
- [ ] lint + tests pass; owner checks it on the dev server
