/** The slice of a Dink webhook we act on. See https://github.com/pajlads/DinkPlugin/blob/master/docs/json-examples.md */
export interface DinkLoot {
  type: 'LOOT';
  playerName: string;
  source: string | null;
  /** `priceEach`: Dink's GE price per unit (null when it sent none) — the Forager's Pouch threshold reads it (crypt-03). */
  items: { name: string; quantity: number; id: number | null; priceEach: number | null }[];
}

export type DinkParse = { kind: 'loot'; loot: DinkLoot } | { kind: 'other'; type: string } | { kind: 'invalid'; reason: string };

export function parseDinkPayload(raw: unknown): DinkParse {
  if (!raw || typeof raw !== 'object') return { kind: 'invalid', reason: 'payload is not an object' };
  const p = raw as Record<string, unknown>;
  const type = typeof p.type === 'string' ? p.type : '';
  if (!type) return { kind: 'invalid', reason: 'missing type' };
  if (type !== 'LOOT') return { kind: 'other', type };
  const playerName = typeof p.playerName === 'string' ? p.playerName.trim() : '';
  if (!playerName) return { kind: 'invalid', reason: 'missing playerName' };
  const extra = (p.extra ?? {}) as Record<string, unknown>;
  const rawItems = Array.isArray(extra.items) ? extra.items : [];
  const items = rawItems
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      const name = typeof o.name === 'string' ? o.name.trim() : '';
      const quantity = typeof o.quantity === 'number' && o.quantity > 0 ? Math.floor(o.quantity) : 1;
      return { name, quantity, id: typeof o.id === 'number' ? o.id : null, priceEach: typeof o.priceEach === 'number' && o.priceEach >= 0 ? o.priceEach : null };
    })
    .filter((it) => it.name);
  return { kind: 'loot', loot: { type: 'LOOT', playerName, source: typeof extra.source === 'string' ? extra.source : null, items } };
}

/** RSN comparison: Keycloak/Dink casing and space/underscore/dash differences are not the player's fault. */
export const sameRsn = (a: string | null | undefined, b: string | null | undefined): boolean =>
  !!a && !!b && a.trim().toLowerCase().replace(/[\s_-]+/g, ' ') === b.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
