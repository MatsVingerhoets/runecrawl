import { DEFAULT_RULES, type Board, type EventRules } from '@runecrawl/shared';
import { buildPlaceholder, placeholderBoard, PLACEHOLDER_ID } from './placeholder.js';

const builders: Record<string, (rules: EventRules) => Board> = { [PLACEHOLDER_ID]: buildPlaceholder };

/** The rules that shape a board (room-types-02): changing any of them regenerates the room kinds. */
export const boardShape = (rules: EventRules): string =>
  JSON.stringify({ rooms: rules.rooms, hall: rules.ca.hall, bonus: [rules.ca.monsterBonusChance, rules.ca.monsterBonusMaxPerLabyrinth, rules.ca.enabled, rules.ca.disabled], crypt: { relics: rules.crypt.relics, tasks: rules.crypt.taskPool }, mimics: rules.mimic.taskPool, general: rules.rewards.pools.general });

const cache = new Map<string, Board>([[`${PLACEHOLDER_ID}|${boardShape(DEFAULT_RULES)}`, placeholderBoard]]);

/** The board of an event: deterministic per board id + board-shaping rules, cached. */
export function getBoard(id: string, rules: EventRules = DEFAULT_RULES): Board {
  const build = builders[id];
  if (!build) throw new Error(`unknown board ${id}`);
  const k = `${id}|${boardShape(rules)}`;
  let board = cache.get(k);
  if (!board) {
    board = build(rules);
    cache.set(k, board);
  }
  return board;
}
