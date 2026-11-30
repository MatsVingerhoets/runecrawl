// keycloakify-login-theme: the theme imports the game's client/src/styles.css, whose url('/…') paths point into
// client/public/ (UI frame art, the Tiny5 font). Vite only ships keycloak-theme/public/, so copy every file that
// stylesheet references there before each build — otherwise the theme JAR links to files it does not contain.
import { readFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const clientPublic = join(root, '..', 'client', 'public');
const css = readFileSync(join(root, '..', 'client', 'src', 'styles.css'), 'utf8');

const paths = new Set([...css.matchAll(/url\(\s*['"]?(\/[^'")?#]+)/g)].map((m) => m[1]));
let missing = 0;
for (const p of paths) {
  const from = join(clientPublic, p);
  if (!existsSync(from)) { console.error(`copy-client-assets: missing ${from}`); missing++; continue; }
  const to = join(root, 'public', p);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}
console.log(`copy-client-assets: ${paths.size - missing} file(s) copied into keycloak-theme/public`);
if (missing) process.exit(1);
