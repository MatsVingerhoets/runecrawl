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
 * hud-05 (owner 2026-10-03: "make the board and the hotbar bigger; the hotbar must fit the width of the board so it lines
 * up, and the two cards under it as well — this way we can use the bigger icons"): the HUD row (plaque + hotbar + side
 * markers) spans the board's width, and the slots take the biggest INTEGER scale of the 28-px slot art that leaves room
 * for the plaque and the markers (~300 px). Integer scales only — a pixel-art slot at ×2.4 has uneven pixels. Returns 0
 * when the default ×2 (56 px) is the most that fits, so the CSS media queries keep ruling narrow screens.
 */
export const HUD_SLOT_ART = 28;
export const HUD_ICON_ART = 24;
/**
 * owner 2026-10-04 ("you made the toolbar way too big, scale it back and add more slots"): the slots stay at ×3 (84 px)
 * and the row gets as many slots as fit its width instead of growing them — 14 at a 1280 window, 21 at 1920. The icon
 * inside is 48 px (`hudIcon`): a Retro Diffusion icon at its native 1×, never 1.5×. Below ten ×3 slots it returns
 * scale 0 (the stylesheet's ×2 default) and the base ten.
 */
export const HUD_SCALE = 3;
/** The icon for a slot scale: the biggest even multiple of the 24-px art that fits, so 48-px RD icons stay whole. */
export const hudIcon = (scale: number): number => HUD_ICON_ART * (scale - (scale % 2));
export function hudLayout(rowWidth: number, minSlots = 10): { scale: number; slots: number } {
  const slots = Math.floor(rowWidth / (HUD_SCALE * HUD_SLOT_ART));
  return slots >= minSlots ? { scale: HUD_SCALE, slots } : { scale: 0, slots: minSlots };
}
