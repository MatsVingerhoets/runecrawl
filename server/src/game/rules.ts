import { resolveEventRules, type EventRules } from '@runecrawl/shared';
import type { schema } from '../db/index.js';

/**
 * The effective rules of an event (sys-01): its stored overrides over the dev defaults. Throws `RulesError` when the
 * stored overrides are invalid (e.g. after a code change renamed a key) — never silently plays with half the rules.
 */
export function rulesFor(event: Pick<typeof schema.events.$inferSelect, 'rules'>): EventRules {
  return resolveEventRules(event.rules); // reward-01: pool weights are checked against the item registry too
}
