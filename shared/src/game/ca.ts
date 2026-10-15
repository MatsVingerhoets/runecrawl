import type { DungeonTier, EventRules } from './rules.js';

/**
 * Combat Achievements (ca-01, `docs/DUNGEON-SYSTEMS.md` §8): every CA the dungeon can use is one entry in `CA_REGISTRY`,
 * validated by `validateCaRegistry`. Contexts (monster bonus, Hall, Challenge Door, prestige), rewards and detection
 * read these fields; no code anywhere else branches on a CA id.
 */

/** Jagex's own tier. */
export type OfficialTier = 'easy' | 'medium' | 'hard' | 'elite' | 'master' | 'grandmaster';
export const OFFICIAL_TIERS: readonly OfficialTier[] = ['easy', 'medium', 'hard', 'elite', 'master', 'grandmaster'];
export const DUNGEON_TIERS: readonly DungeonTier[] = ['challenging', 'hard', 'extreme', 'prestige'];
/** Where a CA may appear in the dungeon. */
export type CaContext = 'monster-bonus' | 'hall' | 'challenge-door' | 'prestige';
export const CA_CONTEXTS: readonly CaContext[] = ['monster-bonus', 'hall', 'challenge-door', 'prestige'];

/**
 * How a completion is detected (ca-03):
 * - `ca-unlock`: Dink `COMBAT_ACHIEVEMENT` whose task equals `taskName`;
 * - `kill-time`: Dink `KILL_COUNT` for `boss` (as Dink names it) with a time strictly under `underSeconds` (the CA text's "less than");
 * - `manual`: screenshot proof approved by an admin.
 */
export type CaDetection =
  | { mode: 'ca-unlock'; taskName: string }
  | { mode: 'kill-time'; boss: string; underSeconds: number }
  | { mode: 'manual' };

/** An OSRS activity a task or CA belongs to (matches `DropTask.activity`). */
export interface Activity {
  id: string;
  name: string;
}

/** The activities the registry's CAs use; the task pool tickets (sys-09, contract-01) tag their tasks with these ids. */
export const ACTIVITIES: readonly Activity[] = [
  { id: 'corrupted-gauntlet', name: 'Corrupted Gauntlet' },
  { id: 'doom-of-mokhaiotl', name: 'Doom of Mokhaiotl' },
  { id: 'fortis-colosseum', name: 'Fortis Colosseum' },
  { id: 'yama', name: 'Yama' },
  { id: 'araxxor', name: 'Araxxor' },
  { id: 'fight-caves', name: 'TzHaar Fight Cave' },
];

export interface CaDef {
  /** Stable kebab-case id, used in rules and stored completions. */
  id: string;
  /** Exact OSRS name (what Dink sends as the task). */
  name: string;
  /** The task text from the wiki, shown to players. */
  task: string;
  activity: string;
  /** The boss as Dink names it. */
  boss: string;
  officialTier: OfficialTier;
  /** Our own judgement of how hard it is inside the dungeon. */
  dungeonTier: DungeonTier;
  contexts: CaContext[];
  expectedMinutes: number;
  /** A team may count it more than once. True by default: the OSRS repeat-completion setting makes Dink re-send owned CAs (owner Q7, 2026-10-01). */
  repeatable: boolean;
  /** In the event unless the rules disable it. */
  enabled: boolean;
  detection: CaDetection;
  /** What a webhook cannot see (e.g. "without a slayer task"); the owner decides if the detection is accepted anyway. */
  notes?: string;
  /** Not reviewed by the owner yet. */
  ownerReview: boolean;
}

/**
 * The event's CAs, picked by the owner (2026-10-15: kept CG Speed-Runner, Doom Racer, Perfect Doom, dropped every CA not
 * approved, added the six below theirs). Names, Jagex tiers and task texts from the OSRS Wiki `combat_achievement` bucket
 * (https://oldschool.runescape.wiki/api.php?action=bucket, 2026-10-15); Dink's boss names from DinkPlugin
 * `KillCountService` (Corrupted Gauntlet → "Corrupted Hunllef"). Dungeon tiers and minutes are our judgement.
 */
const CA_UNLOCK_ONLY = 'Only the CA unlock (or a screenshot) proves it.';
export const CA_REGISTRY: readonly CaDef[] = [
  {
    id: 'corrupted-gauntlet-speed-runner', name: 'Corrupted Gauntlet Speed-Runner', task: 'Complete a Corrupted Gauntlet in less than 6 minutes and 5 seconds.',
    activity: 'corrupted-gauntlet', boss: 'Corrupted Hunllef', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 45, repeatable: true, enabled: true, detection: { mode: 'kill-time', boss: 'Corrupted Hunllef', underSeconds: 365 }, ownerReview: false,
  },
  {
    id: 'doom-racer', name: 'Doom Racer', task: 'Defeat the Doom of Mokhaiotl levels 1-8 in less than 7:15.',
    activity: 'doom-of-mokhaiotl', boss: 'Doom of Mokhaiotl', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 45, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Doom Racer' },
    notes: 'Dink sends no Doom kill time, so only the CA unlock (or a screenshot) proves it.', ownerReview: false,
  },
  {
    id: 'perfect-doom', name: 'Perfect Doom', task: 'Defeat the Doom of Mokhaiotl levels 1-8 without taking any damage from the boss, letting any grubs be absorbed, or stepping in acid blood.',
    activity: 'doom-of-mokhaiotl', boss: 'Doom of Mokhaiotl', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 60, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Perfect Doom' }, notes: CA_UNLOCK_ONLY, ownerReview: false,
  },
  {
    id: 'showboating', name: 'Showboating', task: 'Defeat Sol Heredit after using Fortis Salute to the north, east, south and west of the arena while he is below 10% hitpoints.',
    activity: 'fortis-colosseum', boss: 'Sol Heredit', officialTier: 'master', dungeonTier: 'prestige', contexts: ['prestige', 'hall'],
    expectedMinutes: 60, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Showboating' },
    notes: 'Needs a full Colosseum clear, so prestige rather than its Jagex tier. ' + CA_UNLOCK_ONLY, ownerReview: false,
  },
  {
    id: 'no-toppings-no-drinks-thanks', name: 'No toppings, no drinks, thanks', task: 'Defeat Yama without anybody healing using anything other than plain pizza and without anybody drinking any potions.',
    activity: 'yama', boss: 'Yama', officialTier: 'master', dungeonTier: 'hard', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 20, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'No toppings, no drinks, thanks' }, notes: CA_UNLOCK_ONLY, ownerReview: false,
  },
  {
    id: 'araxxor-speed-runner', name: 'Araxxor Speed-Runner', task: 'Kill Araxxor 6 times in 10:00.',
    activity: 'araxxor', boss: 'Araxxor', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 20, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Araxxor Speed-Runner' },
    notes: 'Six kills in one window: a single kill time cannot show it. ' + CA_UNLOCK_ONLY, ownerReview: false,
  },
  {
    id: 'fight-caves-speed-chaser', name: 'Fight Caves Speed-Chaser', task: 'Complete the Fight Caves in less than 30 minutes.',
    activity: 'fight-caves', boss: 'TzTok-Jad', officialTier: 'master', dungeonTier: 'hard', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 35, repeatable: true, enabled: true, detection: { mode: 'kill-time', boss: 'TzTok-Jad', underSeconds: 30 * 60 }, ownerReview: false,
  },
  {
    id: 'egniol-diet-ii', name: 'Egniol Diet II', task: 'Kill the Corrupted Hunllef without making an egniol potion within the Corrupted Gauntlet.',
    activity: 'corrupted-gauntlet', boss: 'Corrupted Hunllef', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 15, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Egniol Diet II' }, notes: CA_UNLOCK_ONLY, ownerReview: false,
  },
  {
    id: 'wolf-puncher-ii', name: 'Wolf Puncher II', task: 'Kill the Corrupted Hunllef without making more than one attuned weapon.',
    activity: 'corrupted-gauntlet', boss: 'Corrupted Hunllef', officialTier: 'grandmaster', dungeonTier: 'extreme', contexts: ['monster-bonus', 'hall', 'challenge-door'],
    expectedMinutes: 15, repeatable: true, enabled: true, detection: { mode: 'ca-unlock', taskName: 'Wolf Puncher II' }, notes: CA_UNLOCK_ONLY, ownerReview: false,
  },
];

export const CA_IDS: readonly string[] = CA_REGISTRY.map((d) => d.id);

/** Every problem with a registry, as readable messages; empty = valid. Run in tests and at server start. */
export function validateCaRegistry(defs: readonly CaDef[], activities: readonly Activity[] = ACTIVITIES): string[] {
  const errors: string[] = [];
  const known = new Set(activities.map((a) => a.id));
  const seen = new Set<string>();
  for (const d of defs) {
    const at = `CA ${d.id || '(no id)'}`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id)) errors.push(`${at}: id must be kebab-case`);
    if (seen.has(d.id)) errors.push(`${at}: duplicate id`);
    seen.add(d.id);
    if (!d.name.trim()) errors.push(`${at}: name is empty`);
    if (!known.has(d.activity)) errors.push(`${at}: unknown activity "${d.activity}"`);
    if (!OFFICIAL_TIERS.includes(d.officialTier)) errors.push(`${at}: unknown official tier "${d.officialTier}"`);
    if (!DUNGEON_TIERS.includes(d.dungeonTier)) errors.push(`${at}: unknown dungeon tier "${d.dungeonTier}"`);
    if (d.contexts.length === 0) errors.push(`${at}: needs at least one context`);
    for (const c of d.contexts) if (!CA_CONTEXTS.includes(c)) errors.push(`${at}: unknown context "${c}"`);
    if (d.dungeonTier === 'prestige' && d.contexts.includes('monster-bonus')) errors.push(`${at}: a prestige CA must never be a monster-room bonus`);
    if (d.contexts.includes('prestige') && d.dungeonTier !== 'prestige') errors.push(`${at}: the prestige context needs dungeonTier "prestige"`);
    if (!(d.expectedMinutes > 0)) errors.push(`${at}: expectedMinutes must be > 0`);
    const det = d.detection;
    if (det.mode === 'kill-time' && !(det.underSeconds > 0)) errors.push(`${at}: kill-time needs underSeconds > 0`);
    if (det.mode === 'kill-time' && !det.boss.trim()) errors.push(`${at}: kill-time needs the boss as Dink names it`);
    if (det.mode === 'ca-unlock' && !det.taskName.trim()) errors.push(`${at}: ca-unlock needs a taskName`);
  }
  return errors;
}

export const caById = (id: string): CaDef | undefined => CA_REGISTRY.find((d) => d.id === id);

/** Whether a CA is in this event: the registry's flag, switched on by `ca.enabled` and off by `ca.disabled`. */
export function caEnabled(rules: Pick<EventRules, 'ca'>, def: CaDef): boolean {
  if (rules.ca.disabled.includes(def.id)) return false;
  return def.enabled || rules.ca.enabled.includes(def.id);
}

/** The CAs this event may use in a context, optionally narrowed to an activity and a dungeon tier. */
export function caFor(rules: Pick<EventRules, 'ca'>, q: { context: CaContext; activity?: string; tier?: DungeonTier }): CaDef[] {
  return CA_REGISTRY.filter((d) =>
    caEnabled(rules, d) && d.contexts.includes(q.context) && (q.activity === undefined || d.activity === q.activity) && (q.tier === undefined || d.dungeonTier === q.tier));
}

/** Shown wherever a `ca-unlock` CA is offered: Dink only re-sends an owned CA with the OSRS repeat setting on. */
export const CA_UNLOCK_HINT = 'Already have this CA? Turn on "Combat Achievement Tasks – Repeat completion" in the OSRS settings, or use screenshot proof.';
