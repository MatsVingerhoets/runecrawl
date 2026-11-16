import { CA_REGISTRY } from './ca.js';
import { CONTRACT_POOL, contractMinutes, type ContractTask } from './contractPool.js';
import { killItem } from './kills.js';
import type { EventRules } from './rules.js';
import type { Board, ContractState, DropTask, TeamState } from './types.js';

export * from './contractPool.js';

type Rules = Pick<EventRules, 'contract'>;

export const contractById = (id: string): ContractTask | undefined => CONTRACT_POOL.find((t) => t.id === id);
/** The tasks this event may offer: the pool without the ids its rules switch off. */
export const contractPool = (rules: Rules, pool: readonly ContractTask[] = CONTRACT_POOL): ContractTask[] => pool.filter((t) => !rules.contract.disabled.includes(t.id));
/** The contract task as the engine tracks it: a kill requirement on the boss (sys-09). */
export const contractDropTask = (t: ContractTask): DropTask => ({ title: t.title, activity: t.activity, options: [[{ items: [killItem(t.boss)], count: t.count }]] });

/**
 * Problems with a pool under these rules (empty = fine): duplicate ids, a count below 1, a size outside
 * `contract.targetMinutes`, a prestige activity (spec §8: prestige is never a sabotage), and too few enabled tasks with
 * different activities to fill one offer.
 */
export function validateContractPool(rules: Rules, pool: readonly ContractTask[] = CONTRACT_POOL): string[] {
  const errors: string[] = [];
  const [min, max] = rules.contract.targetMinutes;
  const prestige = new Set(CA_REGISTRY.filter((c) => c.dungeonTier === 'prestige').map((c) => c.activity));
  const ids = new Set<string>();
  for (const t of pool) {
    if (ids.has(t.id)) errors.push(`contract ${t.id}: duplicate id`);
    ids.add(t.id);
    if (!t.boss.trim()) errors.push(`contract ${t.id}: needs the boss as Dink names it`);
    if (!Number.isInteger(t.count) || t.count < 1) errors.push(`contract ${t.id}: count must be a whole number of 1 or more`);
    if (!(t.kph > 0)) errors.push(`contract ${t.id}: kph must be above 0`);
    if (prestige.has(t.activity)) errors.push(`contract ${t.id}: ${t.activity} is a prestige activity`);
  }
  for (const id of rules.contract.disabled) if (!pool.some((t) => t.id === id)) errors.push(`contract.disabled: unknown task ${id}`);
  const enabled = contractPool(rules, pool);
  for (const t of enabled) {
    const minutes = contractMinutes(t);
    if (t.count >= 1 && t.kph > 0 && (minutes < min || minutes > max)) errors.push(`contract ${t.id}: ${minutes} min for a team is outside ${min}–${max}`);
  }
  if (new Set(enabled.map((t) => t.activity)).size < rules.contract.offerSize) errors.push(`contract: needs ${rules.contract.offerSize} enabled tasks with different activities`);
  return errors;
}

/**
 * The cards one Blood Contract shows: `contract.offerSize` enabled tasks, each a different activity, picked by `rng`
 * (seeded on the server: the same seed gives the same offer, so a refresh cannot reroll).
 */
export function drawContractOffer(rules: Rules, rng: () => number, pool: readonly ContractTask[] = CONTRACT_POOL): ContractTask[] {
  const left = [...contractPool(rules, pool)];
  const out: ContractTask[] = [];
  while (out.length < rules.contract.offerSize && left.length) {
    const [pick] = left.splice(Math.floor(rng() * left.length), 1);
    if (pick && !out.some((t) => t.activity === pick.activity)) out.push(pick);
  }
  return out;
}

export const BLOOD_CONTRACT = 'blood-contract';

/** The offer a team may still act on: void once it holds fewer Blood Contracts than when it was rolled (spent, stolen, sacrificed). */
export const liveContractOffer = (state: TeamState): TeamState['contractOffer'] =>
  state.contractOffer && (state.inventory[BLOOD_CONTRACT] ?? 0) >= state.contractOffer.coins && (state.inventory[BLOOD_CONTRACT] ?? 0) > 0 ? state.contractOffer : null;

/**
 * contract-02 step 1: the team's offer of contract tasks. An offer still alive is returned unchanged (the same three on
 * every refresh); otherwise a new one is drawn with `rngFor(n)` — the server seeds it from the event seed, the team and
 * the offer counter `n`. Null when the team holds no Blood Contract.
 */
export function ensureContractOffer(state: TeamState, rules: Rules, rngFor: (n: number) => () => number, now: Date): TeamState | null {
  const coins = state.inventory[BLOOD_CONTRACT] ?? 0;
  if (coins < 1) return null;
  if (liveContractOffer(state)) return state;
  const n = state.contractOffers + 1;
  const tasks = drawContractOffer(rules, rngFor(n)).map((t) => t.id);
  return { ...state, contractOffer: { tasks, rolledAt: now.toISOString(), coins }, contractOffers: n };
}

/** Why this team cannot be bound right now (null = it can). One contract per team; a finished team has nothing to freeze. */
export const contractRefusal = (target: TeamState): string | null => (target.contract ? 'that team is already under a Blood Contract' : target.finished ? 'that team has finished the dungeon' : null);

/**
 * contract-02: binds `victim` to `task`. `lockedRoom` is the room whose task the contract froze — the current one while
 * its task is open, else null (the lock then holds whatever dungeon task comes next, contract-03). Progress is kept.
 */
export function applyContract(board: Board, victim: TeamState, task: ContractTask, id: string, by: string): TeamState {
  const room = board.rooms[victim.currentRoom];
  const lockedRoom = room?.task && !victim.currentRoomDone ? room.id : null;
  const contract: ContractState = { id, taskId: task.id, task: contractDropTask(task), progress: {}, lockedRoom, by };
  return { ...victim, contract };
}
