import { caById } from './ca.js';
import { routeAchievement, routeUnit } from './progress.js';
import { linePets, norm } from './engine.js';
import { hallRun } from './hall.js';
import { killBoss, killItem } from './kills.js';
import { effectiveTask } from './modifiers.js';
import { DEFAULT_RULES, type EventRules } from './rules.js';
import type { Board, DropTask, TeamState } from './types.js';

/**
 * Screenshot claims (manual-upload-approval, owner 2026-11-28): when Dink missed something a player claims it with one
 * screenshot showing the day's password. The claim counts for nothing until an admin accepts it (no rewinds); the team
 * simply cannot finish that task before then. One claim is ONE unit: an item drop (with its stack size), one kill, or
 * one Combat Achievement.
 */
export type ClaimKind = 'item' | 'kill' | 'ca';
export const CLAIM_KINDS: readonly ClaimKind[] = ['item', 'kill', 'ca'];

/** What the team may claim right now: what its active task would count (the same router Dink goes through). */
export interface ClaimChoices {
  /** Item names, as the task names them. */
  items: string[];
  /** Boss names of the active task's kill units (`kill:<boss>` without the prefix). */
  kills: string[];
  /** CA ids: the room's open CA bonus, the running Hall trial. */
  cas: string[];
}

/** Every unit a task can count: its items (kill units included) and pets. */
export function taskUnits(task: DropTask): string[] {
  const out: string[] = [...(task.pet ? [task.pet] : []), ...(task.pets ?? [])];
  for (const group of task.options) for (const req of group) out.push(...req.items, ...linePets(req));
  return out;
}

type Rules = Pick<EventRules, 'taskModifiers' | 'crypt' | 'contract'>;

/** The tasks that might take a unit now, widest first; `routeUnit` decides which one really would. */
function candidateTasks(board: Board, state: TeamState, rules: Rules): DropTask[] {
  const room = board.rooms[state.currentRoom];
  const out: DropTask[] = [];
  if (state.encounter && state.encounter.room === state.currentRoom) out.push(state.encounter.task);
  if (state.contract) out.push(state.contract.task);
  if (state.cryptRun) { const t = board.rooms[state.cryptRun.room]?.crypt?.task; if (t) out.push(t); }
  if (room?.task && !state.currentRoomDone) out.push(effectiveTask(room.task, state, room.id, rules));
  return out;
}

export function claimChoices(board: Board, state: TeamState, rules: Rules = DEFAULT_RULES): ClaimChoices {
  const seen = new Set<string>(), items: string[] = [], kills: string[] = [];
  for (const task of candidateTasks(board, state, rules)) {
    for (const unit of taskUnits(task)) {
      const key = norm(unit);
      if (seen.has(key)) continue;
      seen.add(key);
      if (routeUnit(board, state, unit, 1, rules).tracker === null) continue; // nothing would count it now
      const boss = killBoss(unit);
      if (boss) kills.push(boss);
      else items.push(unit);
    }
  }
  const cas: string[] = [];
  const bonus = board.rooms[state.currentRoom]?.caBonus?.caId;
  if (bonus && routeAchievement(board, state, bonus, rules).tracker) cas.push(bonus);
  const run = hallRun(state, state.currentRoom);
  if (run?.state === 'active' && !cas.includes(run.caId)) cas.push(run.caId);
  return { items, kills, cas: cas.filter((id) => !!caById(id)) };
}

/** A claim as the player sends it, checked against the choices; `null` when it is not claimable now. */
export interface Claim { kind: ClaimKind; name: string; quantity: number }
export function checkClaim(choices: ClaimChoices, input: { kind?: unknown; name?: unknown; quantity?: unknown }, maxQuantity = 100_000): Claim | { error: string } {
  const kind = input.kind, name = typeof input.name === 'string' ? input.name.trim() : '';
  if (kind !== 'item' && kind !== 'kill' && kind !== 'ca') return { error: 'bad-kind' };
  const list = kind === 'item' ? choices.items : kind === 'kill' ? choices.kills : choices.cas;
  const match = list.find((x) => norm(x) === norm(name));
  if (!match) return { error: 'not-claimable' };
  const q = kind === 'item' ? Number(input.quantity ?? 1) : 1; // a kill or a CA is always one
  if (!Number.isInteger(q) || q < 1 || q > maxQuantity) return { error: 'bad-quantity' };
  return { kind, name: match, quantity: q };
}

/** The unit a claim feeds the router with: the item, `kill:<boss>`, or `ca:<id>` (CAs route through `routeAchievement`). */
export const claimUnit = (c: Pick<Claim, 'kind' | 'name'>): string => (c.kind === 'kill' ? killItem(c.name) : c.kind === 'ca' ? `ca:${c.name}` : c.name);
