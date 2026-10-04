import { requirementScore, type DropTask, type TeamView } from '@runecrawl/shared';

/** One line of the HUD task plaque (hud-01): what to collect and how far the team is. */
export interface TaskLine {
  label: string;
  count: string;
  /** The effective count differs from the room's own (sys-08 modifier). */
  modified: boolean;
  done: boolean;
}

/** "Fishing bait 3/10" per requirement of the current room's task; options (A OR B) become separate groups. */
export function taskLines(view: TeamView, task: DropTask, base?: DropTask): TaskLine[][] {
  return task.options.map((group, gi) =>
    group.map((r, ri) => {
      const score = requirementScore(r, view.state.progress);
      const was = base?.options[gi]?.[ri]?.count;
      return {
        label: r.items.length === 1 ? r.items[0]! : `${r.items.length} items`,
        count: `${Math.min(score, r.count)}/${r.count}`,
        modified: was !== undefined && was !== r.count,
        done: score >= r.count,
      };
    }),
  );
}

/** "Zombies: 10 Fishing bait" → "Zombies": the plaque's title is the room's name part; the lines carry the counts. */
export const shortTitle = (title: string): string => title.split(':')[0]!.trim() || title;

/** What the plaque says for the current room: the task lines, or the room's state when there is nothing to collect. */
export function plaqueFor(view: TeamView): { title: string; lines: TaskLine[][] } | { title: string; state: string } | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here) return null;
  if (view.state.finished) return { title: here.name, state: 'dungeon cleared' };
  if (here.task) {
    if (view.state.currentRoomDone) return { title: shortTitle(here.task.title), state: 'cleared' };
    return { title: shortTitle(here.task.title), lines: taskLines(view, here.task, here.taskBase) };
  }
  if (here.chest) return { title: here.name, state: here.chest.emptied ? 'chest emptied' : 'a chest' };
  return null;
}

/** What a tap on the team's own room does (hud-02): open the chest, say it is empty, bring back a boss prompt, or nothing. */
export function hereAction(view: TeamView, bossPrompt: 'teleport' | 'continue' | null | undefined): 'chest' | 'chest-empty' | 'prompt' | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here) return null;
  if (here.chest) return here.chest.emptied ? 'chest-empty' : 'chest';
  if (bossPrompt) return 'prompt';
  return null;
}

/**
 * owner 2026-10-04 ("make the squares 92px in height and width and remove a couple to fit it"): every slot is a 92-px
 * square and the row shows as many as fit its width — 13 at a 1280 window, 20 at 1920. 92 is not a whole multiple of the
 * 28-px slot art, so the slot is drawn as a 9-slice (styles.css): the 2-px frame at ×3 (6 px, crisp) and the flat fill
 * stretched. The icon inside stays 48 px, a Retro Diffusion icon at its native 1×. Below ten slots it returns slot 0
 * (the stylesheet's ×2 default) and the base ten.
 */
export const HUD_SLOT = 92;
export const HUD_ICON = 48;
export const HUD_EDGE = 6;
/** The two Retro Diffusion end caps of the stone bar, 12 px each at 2× (styles.css `.hotbar::before / ::after`). */
export const HUD_CAPS = 2 * 24;
/**
 * owner 2026-10-04 ("between each square are 2 walls, this can easily be one"): the RD section has a full pillar on BOTH
 * sides, so each section overlaps the previous one by its right pillar (9 art px = 18 px) — the next section's own left
 * pillar covers it and one wall remains. Layout only, the art stays untouched. Step per slot: 92 − 18 = 74 px.
 */
export const HUD_OVERLAP = 18;
/**
 * owner 2026-10-04 ("the edges feel put on — remove the edge walls of the first and last square"): the end caps cover
 * the first section's left pillar (8 art px = 16 px) and the last section's right pillar (18 px), so the cap is the only
 * wall at each end. Bar width = caps + 92 + (n − 1) × 74 − 16 − 18.
 */
export const HUD_CAP_COVER = 16 + 18;
export function hudLayout(rowWidth: number, minSlots = 10): { slot: number; slots: number } {
  const slots = Math.floor((rowWidth - HUD_CAPS - HUD_OVERLAP + HUD_CAP_COVER) / (HUD_SLOT - HUD_OVERLAP));
  return slots >= minSlots ? { slot: HUD_SLOT, slots } : { slot: 0, slots: minSlots };
}
