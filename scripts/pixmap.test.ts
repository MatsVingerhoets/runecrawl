import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// STANDARDS §Sprite authoring, rule 3: every text-map sprite passes its mechanical checks (size, palette, `same:` regions).
describe('text pixel maps', () => {
  it('every art/maps/*.pix builds clean', () => {
    const out = execFileSync('node', ['scripts/pixmap.mjs', 'check'], { cwd: process.cwd(), encoding: 'utf8' });
    expect(out).toMatch(/✓/);
  });
});
