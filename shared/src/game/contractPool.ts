/**
 * The Blood Contract task pool (contract-01, owner brief 2026-10-01): curated kill tasks a caster picks from, never free
 * text. Each is sized at about 90 MINUTES for a team of 4 (owner 2026-11-16, second pass) — every member killing on
 * their own at the same time.
 *
 * Sizing (owner 2026-11-16: "you are overestimating how many kills a team can do per hour … bosses have downtime … it is
 * around 20 kills per hour at zilyana, maybe even less … dont pick the best kills per hour"):
 *   `kph`  = the rate the OSRS Wiki's money making guide for that boss LISTS (its ordinary figure, never the "up to …
 *            with maxed stats and gear" one; read 2026-11-16),
 *   pace   = 0.7 of that for event players: respawn timers, banking, deaths, ordinary gear. Anchor: the wiki lists 27
 *            for Commander Zilyana, the owner says about 20 or less → 27 × 0.7 = 19.
 *   minutes = count ÷ (kph × 0.7) ÷ 4 players × 60          (`contractMinutes`)
 * The first pool used Wise Old Man's EHB rates (Zilyana 60 an hour): far too fast, so 320 kills was really ~4 hours.
 *
 * `boss` is the name Dink's LOOT message gives as its source (`extra.source`), the name kills are counted under
 * (`killName` in kills.ts; owner 2026-11-19). Seen in real messages: "Corrupted Gauntlet". The
 * eleven plain bosses are their NPC names, not yet seen live. Matching ignores casing.
 *
 * Barrows was in the pool until 2026-11-19 and was removed by the owner: the chest can be looted after one brother (the
 * wiki: one kill is enough, each further brother only adds a loot roll) and Dink does not say how many died, so chests
 * could be rushed. Barrows stays in the room tasks, which ask for its item pieces.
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
  /** The boss as Dink's LOOT message names it (`extra.source`). */
  boss: string;
  count: number;
  /** Solo kills per hour as the OSRS Wiki money making guide lists them (not its maxed figure), the sizing input. */
  kph: number;
}

export const CONTRACT_PLAYERS = 4;
/** Event players reach this share of the wiki's listed rate (downtime, banking, ordinary gear). */
export const CONTRACT_PACE = 0.7;
/** How long `count` kills take a team: everyone killing solo at the event pace. */
export const contractMinutes = (t: Pick<ContractTask, 'count' | 'kph'>): number => Math.round((t.count / (t.kph * CONTRACT_PACE) / CONTRACT_PLAYERS) * 60);

const kill = (id: string, boss: string, count: number, kph: number, name = boss, unit = ''): ContractTask => ({ id, title: unit ? `Open ${count} ${name} ${unit}` : `Kill ${name} ${count} times`, activity: id, boss, count, kph });

export const CONTRACT_POOL: readonly ContractTask[] = [
  kill('zulrah', 'Zulrah', 85, 20),
  kill('vorkath', 'Vorkath', 125, 30),
  kill('graardor', 'General Graardor', 115, 27),
  kill('zilyana', 'Commander Zilyana', 115, 27),
  kill('kreearra', "Kree'arra", 115, 27),
  kill('kril', "K'ril Tsutsaroth", 110, 26),
  kill('kq', 'Kalphite Queen', 90, 22, 'the Kalphite Queen'),
  kill('muspah', 'Phantom Muspah', 105, 25, 'the Phantom Muspah'),
  kill('vardorvis', 'Vardorvis', 135, 32),
  kill('duke', 'Duke Sucellus', 145, 34),
  kill('sarachnis', 'Sarachnis', 125, 30),
  { id: 'corrupted-gauntlet', title: 'Complete 25 Corrupted Gauntlets', activity: 'corrupted-gauntlet', boss: 'Corrupted Gauntlet', count: 25, kph: 6 },
];
export const CONTRACT_IDS: readonly string[] = CONTRACT_POOL.map((t) => t.id);
