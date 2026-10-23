/**
 * anim-01-chest-open (owner 2026-09-29: "the lid opens → the item comes up out of the chest … it moves to the centre of the
 * screen and grows big"): the board half of a chest opening, the timing of RD's golden rays.
 *
 * Owner 2026-10-23: drawn sparks, beams and flashes "do not fit the style of the chest", so RD animated the approved chest
 * itself (art/PROMPTS.md batch 19 rows 52–53, "take 3 is definatly the best one"): `content_chest_rays_f00…f07`. The board
 * plays frames 1…7 over the chest, then shows the open chest (the last frame's body); the item isn't in the animation (it
 * varies), so the found-item card grows out of the chest's mouth once the rays have faded.
 */
export const LID_FRAMES = 8;
export const LID_FRAME_MS = 110;
/** From the tap until the last frame is up (frame 0 = the closed chest is never replayed). */
export const LID_MS = (LID_FRAMES - 1) * LID_FRAME_MS;
/** When the card takes over (ms from the tap): the rays' last frame has shown for a moment. */
export const HANDOFF_MS = LID_MS + 150;

/** The frame at `t` ms from the tap: 1…7, LID_FRAME_MS each, then 7; 0 (closed) before the tap. */
export const lidFrame = (t: number): number => (t < 0 ? 0 : Math.min(LID_FRAMES - 1, 1 + Math.floor(t / LID_FRAME_MS)));

/** Does the burst still draw the chest (the frames), rather than the board's open chest? */
export const stillOpening = (t: number): boolean => t < LID_MS;
