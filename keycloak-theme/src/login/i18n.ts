import { i18nBuilder } from 'keycloakify/login';

/** Keycloak's own message set: only the fallback pages (not themed) use it; the themed pages say things in plain English. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `ofTypeI18n` only carries the type (keycloakify's pattern)
const { useI18n, ofTypeI18n } = i18nBuilder.build();
type I18n = typeof ofTypeI18n;
export { useI18n, type I18n };
