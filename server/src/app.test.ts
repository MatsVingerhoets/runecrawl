import { describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import type { DbHandle } from './db/index.js';

const fakeDb = (ok: boolean): DbHandle =>
  ({ ping: async () => ok, close: async () => {}, db: {} }) as unknown as DbHandle;

describe('GET /api/health', () => {
  it('reports ok without a database configured', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok', name: 'RuneCrawl', db: 'not-configured', auth: false });
    await app.close();
  });

  it('reports the database when it answers', async () => {
    const app = await buildApp({ db: fakeDb(true) });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.json()).toMatchObject({ status: 'ok', db: 'ok' });
    await app.close();
  });

  it('returns 503 when the database is unreachable', async () => {
    const app = await buildApp({ db: fakeDb(false) });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toMatchObject({ status: 'degraded', db: 'unavailable' });
    await app.close();
  });
});
