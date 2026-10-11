import type { Board, DropTask, RoomId, TeamState } from './types.js';
import type { EventRules } from './rules.js';
import { itemName } from './items.js';
import { requirementScore } from './engine.js';
import { RELIC_TEXT, relicDescription } from './crypt.js';

/**
 * One row of the team panel's Active Effects (team-panel-02, docs/TEAM-ACTIVITY-PANEL.md §2): everything the generic
 * component needs — no per-effect rendering anywhere. `icon` is an item id (the client resolves the sprite) or a
 * named mark for effects that are not items.
 */
export interface ActiveEffect {
  id: string;
  type: string;
  name: string;
  icon: string;
  description: string;
  /** When it triggers or ends — "Spent when it blocks." */
  condition?: string;
  /** Only effects with a measurable goal carry progress / target (Blood Contract, Trial, Forager's Pouch). */
  progress?: number;
  target?: number;
  /** How many of a held protection the team has (stacked Shields). */
  count?: number;
  /** `permanent`: a relic (crypt-02), kept for the rest of the event. */
  expiresOn: 'trigger' | 'completion' | 'manual' | 'permanent';
}

type Rules = Pick<EventRules, 'hostile' | 'scavengerBag' | 'greedyHands' | 'crypt'>;

const PROTECTION_TEXT: Record<string, { description: string; condition: string }> = {
  shield: { description: 'Blocks the next hostile item aimed at the team.', condition: 'Spent when it blocks.' },
  'mirror-charm': { description: 'Reflects the next hostile item back at its caster.', condition: 'Spent when it reflects.' },
  'portal-anchor': { description: 'Blocks the next forced teleport or Swap Stone.', condition: 'Spent when it blocks.' },
};

const ARMED_TEXT = (item: string, rules: Rules): { description: string; condition: string } => {
  switch (item) {
    case 'scavenger-bag':
      return { description: `+${rules.scavengerBag.count} ${rules.scavengerBag.rarity} item on the next Monster Room completion.`, condition: 'Triggers on the next cleared Monster Room.' };
    case 'greedy-hands':
      return { description: `The next reward offers ${rules.greedyHands.options} items; keep one.`, condition: 'Triggers on the next reward offer.' };
    case 'mimic-lure':
      return { description: 'The next normal chest becomes a Mimic. Better reward on winning the fight.', condition: 'Triggers at the next chest.' };
    default:
      return { description: 'Armed and waiting.', condition: 'Triggers on its event.' };
  }
};

const taskGoal = (task: DropTask, progress: Record<string, number>): { progress: number; target: number } => {
  // the first option group is the goal shown; alternatives (A OR B) would need a per-option bar — none exist yet
  const group = task.options[0] ?? [];
  return { progress: group.reduce((n, r) => n + Math.min(requirementScore(r, progress), r.count), 0), target: group.reduce((n, r) => n + r.count, 0) };
};

const targetName = (board: Board, target: { room: RoomId } | 'next-monster' | 'next-boss'): string =>
  target === 'next-monster' ? 'the next Monster Room' : target === 'next-boss' ? 'the next boss' : (board.rooms[target.room]?.name ?? target.room);

const sourceName = (source: string): string => (source === 'cursed-shrine' ? 'Cursed Shrine' : source === 'blood-altar' ? 'Blood Altar' : itemName(source));

/**
 * The team's persistent, pending and conditional effects, derived from its state alone (never another team's):
 * relics, held protections, pouched units, armed items, the Blood Contract, task and reward modifiers, the Cursed Shrine, an
 * accepted Trial. A new effect is a new branch here — the panel renders whatever comes out.
 */
export function activeEffects(state: TeamState, board: Board, rules: Rules): ActiveEffect[] {
  const out: ActiveEffect[] = [];
  for (const r of state.relics) {
    // the pouch shows its fill as progress (7 / 10, crypt-03)
    const fill = r === 'foragers-pouch' ? { progress: state.pouch, target: rules.crypt.pouchSize } : {};
    out.push({ id: `relic:${r}`, type: 'relic', name: RELIC_TEXT[r]?.name ?? r, icon: r, description: RELIC_TEXT[r] ? relicDescription(r, rules) : 'A relic from a crypt.', condition: 'Kept for the rest of the event.', ...fill, expiresOn: 'permanent' });
  }
  for (const p of rules.hostile.order) {
    const n = state.inventory[p] ?? 0;
    if (n > 0) out.push({ id: `held:${p}`, type: p, name: itemName(p), icon: p, ...PROTECTION_TEXT[p]!, count: n, expiresOn: 'trigger' });
  }
  const pouched = Object.entries(state.pouched).filter(([, n]) => n > 0);
  if (pouched.length) {
    out.push({
      id: 'pouched',
      type: 'sealed-pouch',
      name: 'Sealed Pouch',
      icon: 'sealed-pouch',
      description: `Protected from theft: ${pouched.map(([item, n]) => (n > 1 ? `${n} × ${itemName(item)}` : itemName(item))).join(', ')}.`,
      condition: 'Spent when a thief tries.',
      expiresOn: 'trigger',
    });
  }
  for (const a of state.armed) out.push({ id: `armed:${a.item}`, type: a.item, name: itemName(a.item), icon: a.item, ...ARMED_TEXT(a.item, rules), expiresOn: 'trigger' });
  if (state.contract) {
    const goal = taskGoal(state.contract.task, state.contract.progress);
    out.push({ id: `contract:${state.contract.id}`, type: 'blood-contract', name: 'Blood Contract', icon: 'blood-contract', description: state.contract.task.title, condition: 'Dungeon tasks are locked until it is done.', ...goal, expiresOn: 'completion' });
  }
  if (state.shrine) {
    out.push({ id: 'shrine', type: 'cursed-shrine', name: 'Cursed Shrine', icon: 'cursed-shrine', description: 'The next boss asks for more. Its reward is better.', condition: 'Consumed when the boss falls.', expiresOn: 'trigger' });
  }
  for (const m of state.taskModifiers) {
    if (m.source === 'cursed-shrine' && state.shrine) continue; // the shrine's own row says it
    out.push({ id: `task-mod:${m.id}`, type: m.source, name: sourceName(m.source), icon: m.source, description: `Requirement ${m.delta > 0 ? '+' : ''}${m.delta} in ${targetName(board, m.target)}.`, condition: typeof m.target === 'string' ? 'Applies when that room is entered.' : 'Ends when the team leaves the room.', expiresOn: 'trigger' });
  }
  for (const m of state.rewardModifiers) {
    if (m.source === 'cursed-shrine' && state.shrine) continue;
    const bits = [m.extraRolls ? `+${m.extraRolls} roll${m.extraRolls > 1 ? 's' : ''}` : null, m.minRarity ? `at least ${m.minRarity}` : null, m.legendaryChanceBonus ? `+${Math.round(m.legendaryChanceBonus * 100)}% legendary` : null].filter(Boolean);
    out.push({ id: `reward-mod:${m.id}`, type: m.source, name: sourceName(m.source), icon: m.source, description: `Better reward from ${targetName(board, m.target)}${bits.length ? `: ${bits.join(', ')}` : ''}.`, condition: 'Consumed by that reward.', expiresOn: 'trigger' });
  }
  if (state.trial) {
    const room = board.rooms[state.trial.room];
    const task = room?.trial?.task;
    out.push({ id: `trial:${state.trial.room}`, type: 'trial', name: 'Trial Chamber', icon: 'trial', description: task?.title ?? room?.name ?? 'A trial is under way.', ...(task ? taskGoal(task, state.trial.progress) : {}), expiresOn: 'completion' });
  }
  return out;
}
