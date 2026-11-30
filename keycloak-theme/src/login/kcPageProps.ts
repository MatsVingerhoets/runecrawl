import type { LoginScreenProps } from '../../../client/src/login/LoginScreen';
import type { KcContext } from './KcContext';

/**
 * keycloakify-login-theme: Keycloak's page → the approved RuneCrawl login screen (client/src/login/LoginScreen.tsx).
 * Themed: login, forgot password, new password, error, info (e.g. "You are logged out"), logout confirm, page expired.
 * Anything else (OTP, verify email, …) returns null and falls back to Keycloak's default look.
 */

/** Keycloak's message summaries are HTML-escaped strings: read them as text (DOMParser runs no scripts, loads nothing). */
export const plain = (html: string | undefined | null): string | null => {
  if (!html) return null;
  if (typeof DOMParser === 'undefined') { // no DOM (tests): tags out, the common entities decoded
    const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
    return html.replace(/<[^>]*>/g, '').replace(/&(#\d+|[a-z]+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCharCode(Number(e.slice(1))) : named[e.toLowerCase()] ?? m)).trim() || null;
  }
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() || null;
};

const say = (kc: KcContext) => ({
  error: kc.message?.type === 'error' ? plain(kc.message.summary) : null,
  info: kc.message && kc.message.type !== 'error' ? plain(kc.message.summary) : null,
});

const fieldError = (kc: KcContext, ...fields: string[]): string | null =>
  kc.messagesPerField.existsError(fields[0]!, ...fields.slice(1)) ? plain(kc.messagesPerField.getFirstError(...fields)) : null;

const appUrl = (kc: KcContext): string | undefined => ('client' in kc && kc.client && 'baseUrl' in kc.client ? kc.client.baseUrl : undefined) || undefined;

export function kcPageProps(kc: KcContext): LoginScreenProps | null {
  const { error, info } = say(kc);
  switch (kc.pageId) {
    case 'login.ftl':
      return {
        page: 'login',
        action: kc.url.loginAction,
        error: fieldError(kc, 'username', 'password') ?? error,
        info,
        username: kc.login.username ?? undefined,
        usernameHidden: !!kc.usernameHidden,
        hidden: kc.auth.selectedCredential ? { credentialId: kc.auth.selectedCredential } : {},
        links: { forgot: kc.realm.resetPasswordAllowed ? kc.url.loginResetCredentialsUrl : undefined },
      };
    case 'login-reset-password.ftl':
      return { page: 'forgot', action: kc.url.loginAction, error: fieldError(kc, 'username') ?? error, info, username: kc.auth.attemptedUsername ?? undefined, links: { login: kc.url.loginUrl } };
    case 'login-update-password.ftl':
      return { page: 'update', action: kc.url.loginAction, error: fieldError(kc, 'password', 'password-confirm') ?? error, info };
    case 'error.ftl':
      return { page: 'error', error: plain(kc.message.summary), links: { app: kc.skipLink ? undefined : appUrl(kc) ?? kc.url.loginRestartFlowUrl } };
    case 'logout-confirm.ftl':
      return { page: 'confirm-logout', action: kc.url.logoutConfirmAction, hidden: { session_code: kc.logoutConfirm.code, confirmLogout: 'Log out' }, links: { app: kc.logoutConfirm.skipLink ? undefined : appUrl(kc) } };
    case 'login-page-expired.ftl':
      return { page: 'info', title: 'Page expired', info: 'This page waited too long.', next: { label: 'Start again', href: kc.url.loginRestartFlowUrl } };
    case 'info.ftl': {
      const href = kc.skipLink ? undefined : kc.pageRedirectUri ?? kc.actionUri ?? appUrl(kc);
      const text = plain(kc.message.summary) ?? '';
      // "You are logged out" gets the approved logged-out page
      if (/logged out/i.test(text) && !kc.actionUri) return { page: 'logged-out', links: { app: href ?? kc.url.loginUrl } };
      return { page: 'info', title: plain(kc.messageHeader) ?? undefined, info: text, next: href ? { label: kc.actionUri ? 'Continue' : 'Back to RuneCrawl', href } : null };
    }
    default:
      return null;
  }
}
