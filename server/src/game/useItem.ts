import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { consumeUnit, ensureContractOffer, hostileKind, itemDef, itemName, lockedDoorTo, unsealUnit, resolveHostile, seededRng, type ItemDef, type ItemTarget, type TeamView } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import { handlerFor, ITEM_HANDLERS, type ItemHandlers, type ItemOutcome, type ItemTargetInput, type ItemUse } from './items/index.js';
import { loadState, seenRev, viewForTeam, withTeamStates, type GameContext, type TeamStatesTx } from './service.js';

export type UseItemOutcome =
  | { ok: true; view: TeamView; outcome: ItemOutcome; detail: Record<string, unknown>; /** Teams whose state changed (they get the nudge). */ teams: string[] }
  | { ok: false; reason: string };

const DIRECTIONS = ['N', 'E', 'S', 'W'] as const;
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Checks the target's shape against the registry's `target` and keeps only the fields that kind uses. */
export function parseTarget(kind: ItemTarget, raw: unknown): { ok: true; target: ItemTargetInput } | { ok: false; reason: string } {
  const t = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const need = (field: keyof ItemTargetInput, what: string) =>
    str(t[field]) ? { ok: true as const, target: { [field]: t[field] } as ItemTargetInput } : { ok: false as const, reason: `pick ${what}` };
  switch (kind) {
    case 'none':
    case 'current-room':
      return { ok: true, target: {} };
    case 'room': {
      if (str(t.room)) return { ok: true, target: { room: t.room } };
      const c = t.cell as { labyrinth?: unknown; x?: unknown; y?: unknown } | undefined;
      if (c && str(c.labyrinth) && Number.isInteger(c.x) && Number.isInteger(c.y)) return { ok: true, target: { cell: { labyrinth: c.labyrinth, x: c.x as number, y: c.y as number } } };
      return { ok: false, reason: 'pick a room' };
    }
    case 'known-chest':
      return need('room', 'a chest');
    case 'adjacent-gate':
      return need('to', 'a door');
    case 'team':
      return need('team', 'a team');
    case 'direction':
      return DIRECTIONS.includes(t.direction as never) ? { ok: true, target: { direction: t.direction as ItemTargetInput['direction'] } } : { ok: false, reason: 'pick a direction' };
    case 'own-item':
      return need('item', 'one of your items');
    case 'pending-reward':
      return need('reward', 'a reward');
    case 'team+task':
      return str(t.team) && str(t.task) ? { ok: true, target: { team: t.team, task: t.task } } : { ok: false, reason: 'pick a team and a task' };
  }
}

/** Spending one unit (unpouched first) lives in the shared registry so the theft handler uses the same rule. */
export const consume = consumeUnit;

/**
 * Uses one item for the caller's team (sys-04, `docs/DUNGEON-SYSTEMS.md` §3): registry lookup → target shape →
 * (inside one transaction, user + target team locked) ownership + the handler's `validate` → consume 1 unit → arm it or
 * run the handler's `apply` → one `item_events` row. Every rejection before the consume keeps the item and writes
 * nothing. The route nudges the teams in `teams`.
 */
export async function useItem(
  db: Db,
  ctx: GameContext,
  input: { userId: string | null; item: unknown; target?: unknown; /** The rev the player saw (sys-16). */ rev?: number },
  handlers: ItemHandlers = ITEM_HANDLERS,
): Promise<UseItemOutcome> {
  const item = str(input.item) ? input.item : '';
  const def: ItemDef | undefined = itemDef(item);
  if (!def) return { ok: false, reason: 'unknown item' };
  if (def.activation === 'held') return { ok: false, reason: 'this works on its own while you carry it' };
  if (def.activation === 'carried' && def.target !== 'adjacent-gate') return { ok: false, reason: 'this is not used from the hotbar' }; // the Bone Key opens its door (crypt-04)
  const handler = handlerFor(handlers, item);
  if (!handler || (def.activation !== 'arm' && !handler.apply)) return { ok: false, reason: 'not usable yet' };
  const parsed = parseTarget(def.target, input.target);
  if (!parsed.ok) return parsed;
  const { target } = parsed;

  if (target.team !== undefined) {
    if (target.team === ctx.team.id) return { ok: false, reason: 'pick another team' };
    if (!UUID.test(target.team)) return { ok: false, reason: 'no such team in this event' }; // a malformed id would be a Postgres error (500), not a refusal
    const other = await db.query.teams.findFirst({ where: and(eq(schema.teams.id, target.team), eq(schema.teams.eventId, ctx.event.id)) });
    if (!other) return { ok: false, reason: 'no such team in this event' };
  }

  const id = randomUUID();
  const now = new Date();
  const use: ItemUse = { ctx, userId: input.userId, item, def, target, rng: seededRng(ctx.event.seed, id), now };
  const me = ctx.team.id;
  const locked = target.team ? [me, target.team] : [me];

  const r = await withTeamStates(db, ctx.board, locked, async (s) => {
    const touched = new Set<string>();
    const states: TeamStatesTx = { tx: s.tx, get: s.get, set: (teamId, state) => (touched.add(teamId), s.set(teamId, state)) };
    const check = async () => (handler.validate ? await handler.validate(use, states) : null);

    if (handler.validateFirst) {
      const reason = await check();
      if (reason) return { ok: false, reason };
    }
    if ((states.get(me).inventory[item] ?? 0) < 1) return { ok: false, reason: handler.missing?.(item) ?? 'you do not have this item' };
    if (!handler.validateFirst) {
      const reason = await check();
      if (reason) return { ok: false, reason };
    }

    let consumed = consume(states.get(me), item);
    let result: { outcome: ItemOutcome; detail?: Record<string, unknown> };
    if (def.activation === 'arm') {
      // armed items leave the inventory (cannot be stolen) and wait for their trigger
      consumed = { ...consumed, armed: [...consumed.armed, { item, since: now.toISOString() }] };
      states.set(me, consumed);
      result = { outcome: 'armed', detail: { armed: item } };
    } else {
      states.set(me, consumed);
      const kind = hostileKind(def);
      if (kind && target.team) {
        // sys-05: the target's (and after a reflection the user's) protections decide where it lands
        const other = target.team;
        const res = resolveHostile(kind, states.get(other).inventory, states.get(me).inventory, ctx.rules);
        for (const p of res.spent) {
          const team = p.team === 'target' ? other : me;
          states.set(team, consume(states.get(team), p.item));
        }
        const spent = res.spent.map((p) => ({ team: p.team === 'target' ? other : me, item: p.item }));
        if (res.lands) {
          const victim = res.lands === 'target' ? other : me;
          const applied = await handler.apply!({ ...use, hostile: { victim, beneficiary: victim === me ? other : me } }, states);
          result = { outcome: res.outcome === 'reflected' ? 'reflected' : applied.outcome, detail: { ...applied.detail, spent, ...(res.reflected ? { reflected: res.reflected, effect: applied.outcome } : {}) } };
        } else {
          result = { outcome: res.outcome, detail: { spent, ...(res.reflected ? { reflected: res.reflected } : {}) } };
        }
      } else {
        result = await handler.apply!(use, states);
      }
    }

    const detail = result.detail ?? {};
    await s.tx.insert(schema.itemEvents).values({
      id,
      eventId: ctx.event.id,
      teamId: me,
      userId: input.userId,
      item,
      target: target as Record<string, unknown>,
      targetTeamId: target.team ?? null,
      outcome: result.outcome,
      detail,
      createdAt: now,
    });
    return { ok: true, value: { outcome: result.outcome, detail, teams: [...touched].sort() } };
  }, seenRev(ctx, input.rev), ctx); // reward-02: a relocation (own or the victim's) settles open reward offers
  if (!r.ok) return r;
  const view = await viewForTeam(db, ctx);
  return { ok: true, view, outcome: r.value.outcome, detail: r.value.detail, teams: r.value.teams };
}

/**
 * `POST /api/game/use-key` (kept for the hotbar and the text board): the door names the key, the use goes through the
 * pipeline above. The key read here is re-checked under the lock, so a team that moved meanwhile cannot open the wrong door.
 */
export async function useKeyForTeam(db: Db, ctx: GameContext, to: string, userId: string | null, rev?: number): Promise<UseItemOutcome> {
  const door = lockedDoorTo(ctx.board, await loadState(db, ctx), to);
  if (!door.ok) return door;
  return useItem(db, ctx, { userId, item: door.key, target: { to }, rev });
}

/**
 * `POST /api/game/take-out` (item-08): one sealed unit of `item` is loose again and its pouch is discarded (never
 * returned). Logged as a `sealed-pouch` row with `detail.takeOut`, so the item log tells where every pouch went.
 */
export async function takeOut(db: Db, ctx: GameContext, item: unknown, userId: string | null, rev?: number): Promise<UseItemOutcome> {
  const id = str(item) ? item : '';
  const me = ctx.team.id;
  const now = new Date();
  const r = await withTeamStates(db, ctx.board, [me], async (s) => {
    const next = unsealUnit(s.get(me), id);
    if (!next) return { ok: false, reason: `no ${itemName(id)} is sealed in a pouch` };
    s.set(me, next);
    const detail = { takeOut: id };
    await s.tx.insert(schema.itemEvents).values({ id: randomUUID(), eventId: ctx.event.id, teamId: me, userId, item: 'sealed-pouch', target: { item: id }, targetTeamId: null, outcome: 'applied', detail, createdAt: now });
    return { ok: true, value: detail };
  }, seenRev(ctx, rev));
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), outcome: 'applied', detail: r.value, teams: [me] };
}

/**
 * `POST /api/game/contract-offer` (contract-02 step 1): the three tasks the team's Blood Contract offers. Rolled once —
 * seeded by the event, the team and the team's offer counter — and saved, so asking again (a refresh, a teammate)
 * returns the same three until a coin is spent. Nothing is consumed.
 */
export async function contractOffer(db: Db, ctx: GameContext): Promise<{ ok: true; view: TeamView; rolled: boolean } | { ok: false; reason: string }> {
  const me = ctx.team.id;
  const r = await withTeamStates(db, ctx.board, [me], async (s) => {
    const before = s.get(me);
    const next = ensureContractOffer(before, ctx.rules, (n) => seededRng(ctx.event.seed, 'contract-offer', me, n), new Date());
    if (!next) return { ok: false, reason: 'you do not have a Blood Contract' };
    if (next !== before) s.set(me, next);
    return { ok: true, value: next !== before };
  });
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), rolled: r.value };
}
