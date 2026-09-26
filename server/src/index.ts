import { buildApp } from './app.js';
import { mountClient } from './client.js';

const port = Number(process.env.PORT ?? 5173);
const app = await buildApp();
await mountClient(app);
await app.listen({ host: '0.0.0.0', port });

console.log(`RuneCrawl running at ${process.env.DAEDALUS_DEV_URL ?? 'http://localhost:5173'}`);
