import { buildApp } from './app.js';
import { createKeycloakProvider, readKeycloakConfig } from './auth/provider.js';
import { mountClient } from './client.js';
import { initDb } from './db/index.js';

const port = Number(process.env.PORT ?? 5173);
const db = await initDb();
if (!db) console.warn('DATABASE_* not set: running without a database');
const kc = readKeycloakConfig();
if (!kc) console.warn('KEYCLOAK_* not set: login disabled');
const auth = kc && db ? await createKeycloakProvider(kc) : null;
const app = await buildApp({ db, auth });
await mountClient(app);
await app.listen({ host: '0.0.0.0', port });

console.log(`RuneCrawl running at ${process.env.DAEDALUS_DEV_URL ?? 'http://localhost:5173'}`);
