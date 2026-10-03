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
