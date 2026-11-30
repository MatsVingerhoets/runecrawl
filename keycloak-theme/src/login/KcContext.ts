import type { ExtendKcContext } from 'keycloakify/login';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- no extra theme properties, no extra pages
export type KcContext = ExtendKcContext<{}, {}>;
