# Room tasks → monsters (board-hd-06, 2026-10-29)

> Owner 2026-10-29: "for the other enemies we should first have a list of all tasks for all rooms that have one so we
> know which monsters we need to make." The skeleton (`enemy_skeleton_01`) is a placeholder and is not remade.
>
> Source: the board that every event plays today, `server/src/game/boards/placeholder.ts`, which says
> "Real content is brainstormed later", plus the default rules in `shared/src/game/rules.ts` (crypt + mimic pools)
> and the CA registry in `shared/src/game/ca.ts`. Admins can replace the crypt / mimic pools per event.
> A Monster Room shows the monster named at the start of its task title (`client/src/game/enemies.ts`). Each
> labyrinth cycles its task list over all its Monster Rooms, so every task below appears in several rooms.

## Monster Rooms

### Labyrinth 1 — The Sunken Tombs (ToA)

| Task | Monster | Sprite today |
|---|---|---|
| Giant rats: 3 Bones | Giant rat | none |
| Giant rats: 2 Raw rat meat | Giant rat | none |
| Cave slimes: 5 Swamp tar | Cave slime | none |
| Hill giants: 2 Big bones | Hill giant | none |
| Zombies: 10 Fishing bait | Zombie | none |
| Moss giants: 3 Big bones | Moss giant | none |
| Skeletons: 5 Bones | Skeleton | placeholder (`enemy_skeleton_01`) |
| Ghouls: 4 Bones | Ghoul | none |
| Fang + Lightbearer, or a Shadow | — (ToA raid drops, no monster) | none |
| Corrupted Gauntlet: 7 Crystal shard | Corrupted Hunllef | none |
| Araxxor: Araxyte venom sac | Araxxor | none |

### Labyrinth 2 — The Mossy Chambers (CoX)

| Task | Monster | Sprite today |
|---|---|---|
| Ankou: Left skull half | Ankou | none |
| Shades: 3 Loar remains | Shade (Loar) | none |
| Vampyre juvinates: Vampyre dust | Vampyre juvinate | none |
| Fire giants: 20 Fire rune | Fire giant | none |
| Fire giants: Rune scimitar | Fire giant | none |
| TzHaar: 500 Tokkul | TzHaar | none |
| 150p Bandos | General Graardor | none |
| Doom of Mokhaiotl: 100 Demon tear | Doom of Mokhaiotl | none |
| Corrupted Gauntlet: 7 Crystal shard | Corrupted Hunllef | none |

### Labyrinth 3 — The Blood Crypts (ToB)

| Task | Monster | Sprite today |
|---|---|---|
| Green dragons: 2 Dragon bones | Green dragon | none |
| King Black Dragon: Kbd heads | King Black Dragon | none |
| Fire giants: Rune scimitar | Fire giant | none |
| TzHaar: 500 Tokkul | TzHaar | none |
| Vampyre juvinates: Vampyre dust | Vampyre juvinate | none |
| Araxxor: Araxyte venom sac | Araxxor | none |
| Doom of Mokhaiotl: 100 Demon tear | Doom of Mokhaiotl | none |

## Other rooms with a task

| Room | Tasks | Monster |
|---|---|---|
| Boss room, ToA | Tombs of Amascut: any unique | Tumeken's Warden — **done** (`boss_warden_02`) |
| Boss room, CoX | Chambers of Xeric: any unique | none yet (CoX boss art, e.g. the Great Olm) |
| Boss room, ToB | Theatre of Blood: any unique | none yet (ToB boss art, e.g. Verzik) |
| Crypt (pool) | Crypt: 12 Bones · 8 Big bones · 5 Dragon bones | no monster named |
| Mimic chest (pool) | Mimic: 2 Bones · 2 Big bones · 1 Dragon bones | the mimic — **done** (`content_mimic_06`) |
| Hall / Challenge Door / monster bonus (CA) | combat achievements | Corrupted Hunllef, Doom of Mokhaiotl, Araxxor, Yama, TzTok-Jad, Sol Heredit |

## Distinct monsters for the Monster Rooms

17 to make (the skeleton excluded): Giant rat, Cave slime, Hill giant, Zombie, Moss giant, Ghoul, Corrupted Hunllef,
Araxxor, Ankou, Shade, Vampyre juvinate, Fire giant, TzHaar, General Graardor, Doom of Mokhaiotl, Green dragon,
King Black Dragon. Shared across labyrinths: Fire giant, TzHaar, Vampyre juvinate, Araxxor, Doom, Corrupted Hunllef.

Code note: `enemies.ts` maps only the 7 ToA kinds (skeleton, rat, zombie, ghoul, slime, hill giant, moss giant); the
other monsters need a title → kind entry when their art is made.
