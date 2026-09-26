import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  platform: 'node',
  target: 'node22',
  // Bundle the shared workspace (TS source); keep real npm deps external.
  noExternal: ['@runecrawl/shared'],
  // Dev-only (Vite middleware); never loaded in production.
  external: ['vite', '@fastify/middie'],
  clean: true,
});
