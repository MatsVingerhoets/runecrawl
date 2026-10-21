/** "seen 3m ago" style label for a sighting timestamp (sys-07): under a minute → 'just now', then minutes, then hours, then days (a rune sighting can be days old). */
export function agoLabel(at: string, now: number = Date.now()): string {
  const ms = Math.max(0, now - Date.parse(at));
  if (Number.isNaN(ms)) return '';
  const min = Math.floor(ms / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 48) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
