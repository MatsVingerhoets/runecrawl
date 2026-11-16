import { caById, isSpecialKind, linePets, lineScores, norm, requirementLabel, requirementMet, requirementProgress, type DropTask, type TaskDrop, type TeamView } from '@runecrawl/shared';
import { hallMinutesLeft, hallStage, ROOM_CONTENT } from './specialRoom';

/** One line of the HUD task plaque (hud-01): what to collect and how far the team is. */
export interface TaskLine {
  label: string;
  count: string;
  /** The effective count differs from the room's own (sys-08 modifier). */
  modified: boolean;
  done: boolean;
  /** task-card-drop-checklist (owner 2026-10-21): for a line that needs a few drops, the ones that counted (who got them)
   * and how many are still to go — the plaque ticks a box per drop. Absent for big counts and point tasks. */
  checklist?: { got: TaskDrop[]; left: number };
  /** The line's one item (owner 2026-10-22, look C): the card shows its OSRS icon, and a checklist row names only who got it. */
  item?: string;
  /** multi-room-02: the boss this line belongs to — the card groups a multi-boss room's lines into a section per boss. */
  boss?: string;
  /** multi-room-02: that boss's pets (usually one), any of which fills only this line; `petGot` once a member has one. */
  pets?: string[];
  petGot?: boolean;
}

/** A line gets the drop checklist up to this many drops (owner's example: 4 Zulrah uniques); above it the count says enough,
 * and a line of one drop has nothing to list (owner 2026-10-22, look C). */
export const CHECKLIST_MAX = 6;

/** "Fishing bait 3/10" per requirement of the current room's task; options (A OR B) become separate groups. */
export function taskLines(view: TeamView, task: DropTask, base?: DropTask, progress = view.state.progress, drops = view.taskDrops): TaskLine[][] {
  return task.options.map((group, gi) => {
    const scores = lineScores(group, progress); // task-pool-02: a drop two lines share counts for one
    return group.map((r, ri) => {
      const score = scores[ri]!;
      const was = base?.options[gi]?.[ri]?.count;
      const items = new Set(r.items.map(norm));
      return {
        label: requirementLabel(r),
        count: `${requirementProgress(r, progress, score)}/${r.count}`,
        modified: was !== undefined && was !== r.count,
        done: requirementMet(r, progress, score), // multi-room-02: or its boss's pet
        ...(r.items.length === 1 ? { item: r.items[0]! } : {}),
        ...(r.boss ? { boss: r.boss } : {}),
        ...(linePets(r).length ? { pets: linePets(r), petGot: linePets(r).some((pet) => (progress[norm(pet)] ?? 0) >= 1) } : {}),
        ...(drops && !r.points && r.count > 1 && r.count <= CHECKLIST_MAX ? { checklist: { got: drops.filter((d) => items.has(norm(d.item))), left: Math.max(0, r.count - score) } } : {}),
      };
    });
  });
}

/** "Zombies: 10 Fishing bait" → "Zombies": the plaque's title is the room's name part; the lines carry the counts. */
export const shortTitle = (title: string): string => title.split(':')[0]!.trim() || title;

/** ca-05 (owner 2026-10-16): the room's CA bonus under the task, ticked once done; gone once the room is cleared without it. */
export interface PlaqueBonus {
  label: string;
  /** The full CA for the tooltip: name, boss and task text. */
  hint: string;
  done: boolean;
}

/** owner 2026-10-22: a boss's pet clears its task at once, so the card lists it as the last way to finish (`DropTask.pet`). */
export type Plaque = ({ title: string; lines: TaskLine[][]; /** contract-04: one dim line under the lines (who cast the contract) */ note?: string; /** contract-04 (owner 2026-11-16): the room's own task, still shown but chained and locked while the contract runs */ frozen?: { title: string; lines: TaskLine[][] }; pet?: string; /** task-pool-02: a family task — any of these pets */ pets?: string[] } | { title: string; state: string }) & { bonus?: PlaqueBonus };

const plaqueBonus = (bonus: TeamView['rooms'][number]['caBonus']): PlaqueBonus | undefined => {
  const ca = bonus && caById(bonus.caId);
  if (!bonus || !ca || (bonus.state !== 'open' && bonus.state !== 'done')) return undefined; // owner: cleared without it → the CA reward is gone
  return { label: `Bonus: ${ca.name}`, hint: `${ca.name} at ${ca.boss}: ${ca.task}`, done: bonus.state === 'done' };
};

/** What the plaque says for the current room: the task lines, or the room's state when there is nothing to collect (always a card). */
export function plaqueFor(view: TeamView, now = Date.now()): Plaque | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here) return null;
  if (view.state.finished) return { title: here.name, state: 'dungeon cleared' };
  // contract-04: under a Blood Contract the card shows the contract — the dungeon's own tasks are frozen until it is done
  const contract = view.state.contract;
  if (contract) {
    // owner 2026-11-16: "show the previous task still but have like chains and a lock on it" — the room's task with its kept progress
    const frozen = here.task && !view.state.currentRoomDone ? { title: shortTitle(here.task.title), lines: taskLines(view, here.task, here.taskBase).map((g) => g.map(({ checklist: _drops, ...l }) => l)) } : undefined; // counts only: the drop checklist returns with the task
    const note = [frozen ? '' : 'Dungeon tasks are frozen', contract.by ? `Cast by ${contract.by}` : ''].filter(Boolean).join('\n'); // one fact per line (styles.css `.hud-note`)
    return { title: 'Blood Contract', lines: [[{ label: contract.title, count: `${contract.have}/${contract.need}`, modified: false, done: contract.have >= contract.need }]], ...(note ? { note } : {}), ...(frozen ? { frozen } : {}) };
  }
  // room-types-07: a rival's Bait Chest holds the room's task until the team beats it
  if (here.bait?.task) return { title: 'Bait Chest', lines: taskLines(view, here.bait.task, undefined, here.bait.progress ?? {}) };
  if (here.task) {
    const bonus = plaqueBonus(here.caBonus), extra = bonus ? { bonus } : {};
    if (view.state.currentRoomDone) return { title: shortTitle(here.task.title), state: 'cleared', ...extra };
    return { title: shortTitle(here.task.title), lines: taskLines(view, here.task, here.taskBase), ...(here.task.pet ? { pet: here.task.pet } : {}), ...(here.task.pets?.length ? { pets: here.task.pets } : {}), ...extra };
  }
  // room-types-04: a mimic the team fights shows its task like a room's; found but not fought, it says so
  const mimic = here.chest?.mimic;
  if (mimic?.progress) return { title: 'Mimic', lines: taskLines(view, mimic.task, undefined, mimic.progress) };
  if (mimic) return { title: 'Mimic', state: 'not fought yet' };
  if (here.chest) return { title: here.name, state: here.chest.emptied ? 'chest emptied' : 'a chest' };
  // crypt-04: a started crypt shows its task like a room's; it holds the team until done
  const run = view.state.cryptRun;
  if (here.crypt && run?.room === here.id) return { title: shortTitle(here.crypt.task.title), lines: taskLines(view, here.crypt.task, undefined, run.progress) };
  // ca-07: the Hall's running trial counts down on the plaque
  const trial = here.hall?.run;
  if (here.hall && trial) {
    const ca = caById(trial.caId), title = ca?.name ?? here.name, stage = hallStage(here, now);
    const state = stage === 'running' ? `${hallMinutesLeft(trial, now)} min left` : stage === 'done' ? 'trial beaten' : 'Hall closed';
    return { title, state: ca ? `${ca.boss} · ${state}` : state };
  }
  // owner 2026-10-16: the card never comes and goes — a room with nothing to collect still shows what it is
  const title = here.kind && isSpecialKind(here.kind) ? ROOM_CONTENT[here.kind].title : here.name;
  return { title, state: 'no task here' };
}

/**
 * room-types-14 (owner 2026-10-16, option 1): a room whose task the team has scouted (Blood Altar, Clairvoyance, Oracle
 * Eye) but not entered shows that task on the plaque while hovered — the counts it asks, no progress. Any other room → null
 * (a neighbour's task stays unseen until scouted or entered).
 */
export function scoutedPlaque(view: TeamView, room: string | null): Plaque | null {
  const r = room ? view.rooms.find((x) => x.id === room) : undefined;
  if (!r || r.visited || !r.intel?.content || !r.task || r.id === view.state.currentRoom) return null;
  const lines = r.task.options.map((group, gi) =>
    group.map((q, qi) => {
      const was = r.taskBase?.options[gi]?.[qi]?.count;
      return { label: requirementLabel(q), count: String(q.count), modified: was !== undefined && was !== q.count, done: false, ...(q.items.length === 1 ? { item: q.items[0]! } : {}) };
    }),
  );
  const bonus = plaqueBonus(r.caBonus);
  return { title: shortTitle(r.task.title), lines, ...(r.task.pet ? { pet: r.task.pet } : {}), ...(bonus ? { bonus } : {}) };
}

/** What a tap on the team's own room does (hud-02): open the chest, say it is empty, bring back a boss prompt, or nothing. */
export function hereAction(view: TeamView, bossPrompt: 'teleport' | 'continue' | null | undefined): 'chest' | 'chest-empty' | 'prompt' | 'special' | null {
  const here = view.rooms.find((r) => r.id === view.state.currentRoom);
  if (!here) return null;
  if (here.chest?.mimic || here.bait?.task) return 'special'; // room-types-04 / 07: a found mimic or a rival's bait reopens its modal
  if (here.chest) return here.chest.emptied ? 'chest-empty' : 'chest';
  if (bossPrompt) return 'prompt';
  if (here.kind && isSpecialKind(here.kind)) return 'special'; // room-types-03: reopens the room's modal
  return null;
}

/**
 * owner 2026-10-04 ("make the squares 92px in height and width and remove a couple to fit it"): every slot is a 92-px
 * square and the row shows as many as fit its width — 13 at a 1280 window, 20 at 1920. 92 is not a whole multiple of the
 * 28-px slot art, so the slot is drawn as a 9-slice (styles.css): the 2-px frame at ×3 (6 px, crisp) and the flat fill
 * stretched. The icon inside stays 48 px, a Retro Diffusion icon at its native 1×. Below ten slots it returns slot 0
 * (the stylesheet's ×2 default) and the base ten.
 */
/**
 * owner 2026-10-04 ("i really like A but the squares still need to be bigger … in the real app everything looks a bit
 * small"): the bar's Retro Diffusion pieces are shown at a whole BAR_SCALE (was 2) — every art pixel exactly k × k, so the
 * art stays crisp and untouched. Keep in step with `--bar-k` in styles.css. Icons stay 48 px (a 48-px RD icon at 1×).
 */
export const BAR_SCALE = 3;
/** The tileable section is 46 × 46 art px: one slot. */
export const HUD_SLOT = 46 * BAR_SCALE;
export const HUD_ICON = 48;
/** Hotbar icons in the 3× wells (owner 2026-10-09, after the cloak trial): 72 px = 1.5× the 48-px sprite; fits the 87×84 well. */
export const HOTBAR_ICON = 72;
export const HUD_EDGE = 6;
/** The two Retro Diffusion end caps of the stone bar, 12 art px wide each (styles.css `.hotbar::before / ::after`). */
export const HUD_CAPS = 2 * 12 * BAR_SCALE;
/**
 * owner 2026-10-04 ("between each square are 2 walls, this can easily be one"): the RD section has a full pillar on BOTH
 * sides, so each section overlaps the previous one by its right pillar (9 art px) — the next section's own left pillar
 * covers it and one wall remains. Layout only, the art stays untouched.
 */
export const HUD_OVERLAP = 9 * BAR_SCALE;
/**
 * owner 2026-10-04 ("the edges feel put on — remove the edge walls of the first and last square"): the end caps cover
 * the first section's left pillar (8 art px) and the last section's right pillar (9 art px), so the cap is the only wall
 * at each end. Bar width = caps + slot + (n − 1) × (slot − overlap) − cover.
 */
export const HUD_CAP_COVER = (8 + 9) * BAR_SCALE;
export function hudLayout(rowWidth: number, minSlots = 10): { slot: number; slots: number } {
  const slots = Math.floor((rowWidth - HUD_CAPS - HUD_OVERLAP + HUD_CAP_COVER) / (HUD_SLOT - HUD_OVERLAP));
  return slots >= minSlots ? { slot: HUD_SLOT, slots } : { slot: 0, slots: minSlots };
}
