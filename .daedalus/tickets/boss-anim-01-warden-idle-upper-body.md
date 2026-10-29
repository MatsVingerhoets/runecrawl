---
title: Give the Warden's idle a living upper body (shoulders and head)
status: done
created: 2026-10-01
updated: 2026-10-29
---

**Goal:** The final boss's idle reads as a heavy stone breath in the shoulders and head, not as legs that shorten and grow.

**Description:** Owner, 2026-10-01: "currently only its legs are making the idle animation, but the shoulders and head should also move a bit". Why it looks like that: `scripts/warden-kit.mjs` moves the whole upper body (head, torso, arms, fists) down 1 authored px as one rigid block for half the 2-s loop, so the only visible change is the seam at the waist (row 36) — it reads as the legs. Follows `boss-teleport-05-boss-sprite` (idle `boss_warden_01_idle_f01…f12`, 6 fps); the approved sprite `boss_warden_01` (42 × 50 authored) stays the source, never re-generated.

**Functional requirements:**
- Split the upper body into parts with their own motion instead of one block: **shoulders + arms** lift and drop with the breath, the **head** follows a beat later (secondary motion), the **torso** stays the anchor, the **fists** settle last or stay planted; legs stay planted.
- Motion stays tiny and heavy: at most 1 authored px (2 screen px) per part, no wobble or squash; the silhouette stays recognisable at 1× and zoomed out.
- The seams between moving parts never open a gap or a stray pixel (overlap rows like the waist today).
- The eye + core glow pulse keeps its timing; loop stays seamless (frame 12 → 1).
- The same frames drive the silhouette under the veil, and the death collapse (`wardenChunks.json`, dead frame) is unchanged.

**Technical notes:**
- `scripts/warden-kit.mjs`: replace `isLeg` + the single `bob` with part masks (head / shoulders+arms / torso / fists / legs, by authored px regions of the 42 × 50 sprite) and a per-part offset curve with a phase lag; draw back to front so overlaps cover the seams. Frame count / fps may change if the head lag needs more steps (keep it a named constant).
- Regenerate `art/gen/boss_warden_01_idle_f*.png` → `npm run art:build`; `scripts/content-check.mjs` must pass. No credits spent (derived by script).
- Judge it where it lives: `/preview?scene=boss-door` (boss rooms) and the live boss room, at 1× and zoomed in; capture side-by-side old vs new.

**Dependencies:** none (follows `boss-teleport-05-boss-sprite`, done)

Acceptance criteria:
- [ ] Part masks + per-part offsets in `warden-kit.mjs`; frames regenerated, atlas rebuilt, content-check green
- [ ] Shoulders and head visibly move (head lagging the shoulders); legs and feet do not move
- [ ] No gaps or stray pixels at any seam in any frame (checked frame by frame on a zoomed contact sheet)
- [ ] Loop seamless; glow pulse unchanged; veil silhouette and death collapse still correct
- [ ] Verified with daedalus-browse shots (boss room at 1× and zoomed, desktop: 1280 and 1920) and an old-vs-new capture; owner approves

**Test scenarios:**
- Given the boss room at 1×, when the loop plays, then the eye reads as a breathing statue: shoulders rise and fall, the head follows a moment later.
- Given a zoomed-in contact sheet of all frames, then every frame has the same leg pixels as the source sprite.
- Given the boss is beaten, then the collapse starts from the dead frame exactly as before.
- Given the room is under the veil, then the silhouette breathes the same way.

2026-10-29: superseded — the old half-size Warden (`boss_warden_01`, scripts/warden-kit.mjs) is no longer the ToA boss. board-hd-08 replaced it with the HD Warden, whose RD breathing idle (owner's pick, 6 fps) moves the shoulders and head. Nothing left to build here.
