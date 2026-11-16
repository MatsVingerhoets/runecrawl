/**
 * The Blood Contract task pool (contract-01, owner brief 2026-10-01): curated kill tasks a caster picks from, never free
 * text. Each is sized at about TWO HOURS for a team of 4 (owner 2026-11-16) — every member killing on their own at the
 * same time.
 *
 * Sizing uses the rates of the owner-approved Monster Room pool (`scripts/task-pool-bosses.mjs`: kills per hour from Wise
 * Old Man's EHB table, and its `REAL` = 1.5, "event players take ~1.5× the EHB time"):
 *   minutes = count × 1.5 ÷ kph ÷ 4 players × 60          (`contractMinutes`)
 *
 * `boss` is the name Dink's `KILL_COUNT` sends (`extra.boss`): the text between "Your" and "kill count is" in the game
 * message; Barrows reports "Barrows" (its chest count) and the Corrupted Gauntlet reports "Corrupted Hunllef" (Dink's
 * KillCountNotifier, read 2026-11-16). Matching ignores casing.
 *
 * Left out on purpose: bosses that need a Slayer task (Cerberus, Hydra, Kraken, Thermonuclear smoke devil, Abyssal
 * Sire), Wilderness bosses (a sabotage must not force PvP risk), team-only bosses, and anything the CA registry marks
 * prestige (spec §8).
 */
export interface ContractTask {
  /** Stable id, stored in offers and contracts. */
  id: string;
  title: string;
  /** One activity per offer: three cards are always three different bosses. */
  activity: string;
  /** The boss as Dink names it. */
  boss: string;
  count: number;
  /** Efficient solo kills per hour (WOM EHB), the sizing input. */
  kph: number;
}

export const CONTRACT_PLAYERS = 4;
export const CONTRACT_REAL = 1.5;
/** How long `count` kills take a team: everyone killing solo, at 1.5× the efficient time. */
export const contractMinutes = (t: Pick<ContractTask, 'count' | 'kph'>): number => Math.round(((t.count * CONTRACT_REAL) / t.kph / CONTRACT_PLAYERS) * 60);

const kill = (id: string, boss: string, count: number, kph: number, name = boss, unit = ''): ContractTask => ({ id, title: unit ? `Open ${count} ${name} ${unit}` : `Kill ${name} ${count} times`, activity: id, boss, count, kph });

export const CONTRACT_POOL: readonly ContractTask[] = [
  kill('zulrah', 'Zulrah', 250, 46),
  kill('vorkath', 'Vorkath', 180, 34),
  kill('graardor', 'General Graardor', 300, 58),
  kill('zilyana', 'Commander Zilyana', 320, 60),
  kill('kreearra', "Kree'arra", 210, 40),
  kill('kril', "K'ril Tsutsaroth", 350, 65),
  kill('kq', 'Kalphite Queen', 290, 55, 'the Kalphite Queen'),
  kill('muspah', 'Phantom Muspah', 160, 30, 'the Phantom Muspah'),
  kill('vardorvis', 'Vardorvis', 210, 39),
  kill('duke', 'Duke Sucellus', 210, 39),
  kill('sarachnis', 'Sarachnis', 590, 110),
  kill('barrows', 'Barrows', 120, 22, 'Barrows', 'chests'),
  { id: 'corrupted-gauntlet', title: 'Complete the Corrupted Gauntlet 38 times', activity: 'corrupted-gauntlet', boss: 'Corrupted Hunllef', count: 38, kph: 7.2 },
];
export const CONTRACT_IDS: readonly string[] = CONTRACT_POOL.map((t) => t.id);
