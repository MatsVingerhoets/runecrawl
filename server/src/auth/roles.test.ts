import { describe, expect, it } from 'vitest';
import { decodeJwtPayload, isAdmin, isPlayer, rolesFromClaims } from './roles.js';

const jwt = (payload: object) =>
  `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.sig`;

describe('roles', () => {
  it('reads client roles for our client only', () => {
    const claims = { resource_access: { runecrawl: { roles: ['user'] }, account: { roles: ['manage-account'] } } };
    expect(rolesFromClaims(claims, 'runecrawl')).toEqual(['user']);
    expect(rolesFromClaims(claims, 'other')).toEqual([]);
    expect(rolesFromClaims({}, 'runecrawl')).toEqual([]);
  });

  it('decodes a token payload', () => {
    expect(decodeJwtPayload(jwt({ sub: 'abc' }))).toEqual({ sub: 'abc' });
    expect(() => decodeJwtPayload('nope')).toThrow();
  });

  it('maps roles to player/admin', () => {
    expect(isPlayer(['user'])).toBe(true);
    expect(isAdmin(['user'])).toBe(false);
    expect(isAdmin(['user', 'admin'])).toBe(true);
    expect(isPlayer([])).toBe(false);
  });
});
