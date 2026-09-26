import { describe, expect, it } from 'vitest';
import { isSameOrigin } from './origin.js';

const me = 'https://runecrawl-dev.matsv.me';

describe('isSameOrigin', () => {
  it('accepts same-origin browsers and non-browser clients', () => {
    expect(isSameOrigin({ 'sec-fetch-site': 'same-origin' }, me)).toBe(true);
    expect(isSameOrigin({ origin: me }, me)).toBe(true);
    expect(isSameOrigin({ referer: `${me}/board` }, me)).toBe(true);
    expect(isSameOrigin({}, me)).toBe(true);
  });
  it('rejects cross-site requests', () => {
    expect(isSameOrigin({ 'sec-fetch-site': 'cross-site' }, me)).toBe(false);
    expect(isSameOrigin({ origin: 'https://evil.example' }, me)).toBe(false);
    expect(isSameOrigin({ referer: 'https://evil.example/x' }, me)).toBe(false);
    expect(isSameOrigin({ referer: 'garbage' }, me)).toBe(false);
  });
});
