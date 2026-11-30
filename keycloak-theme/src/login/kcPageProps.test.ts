import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createGetKcContextMock } from 'keycloakify/login/KcContext/getKcContextMock';
import { LoginScreen } from '../../../client/src/login/LoginScreen';
import { kcPageProps, plain } from './kcPageProps';

// keycloakify-login-theme: Keycloak's pages (keycloakify's own mocks of them) → the RuneCrawl login screen, with the
// form fields and URLs Keycloak expects back.
const { getKcContextMock } = createGetKcContextMock({ kcContextExtension: {}, kcContextExtensionPerPage: {} });
const html = (props: NonNullable<ReturnType<typeof kcPageProps>>) => renderToStaticMarkup(createElement(LoginScreen, props));

describe('Keycloak pages → RuneCrawl login screen', () => {
  it('login posts username + password to the login action; a wrong password shows under the fields', () => {
    const kc = getKcContextMock({ pageId: 'login.ftl', overrides: { login: { username: 'zezima' }, message: { type: 'error', summary: 'Invalid username or password.' } } });
    const p = kcPageProps(kc)!;
    expect(p).toMatchObject({ page: 'login', action: kc.url.loginAction, username: 'zezima', error: 'Invalid username or password.' });
    const out = html(p);
    expect(out).toContain(`action="${kc.url.loginAction.replace(/&/g, '&amp;')}"`);
    expect(out).toContain('name="username"');
    expect(out).toContain('name="password"');
    expect(out).toContain('value="zezima"');
  });

  it('forgot password, new password: Keycloak\'s field names', () => {
    expect(html(kcPageProps(getKcContextMock({ pageId: 'login-reset-password.ftl' }))!)).toContain('name="username"');
    const up = html(kcPageProps(getKcContextMock({ pageId: 'login-update-password.ftl' }))!);
    expect(up).toContain('name="password-new"');
    expect(up).toContain('name="password-confirm"');
  });

  it('logout confirm sends the session code back; error and info pages keep their text', () => {
    const lc = getKcContextMock({ pageId: 'logout-confirm.ftl', overrides: { logoutConfirm: { code: 'abc' } } });
    const out = html(kcPageProps(lc)!);
    expect(out).toContain('name="session_code" value="abc"');
    expect(out).toContain('name="confirmLogout"');
    expect(kcPageProps(getKcContextMock({ pageId: 'error.ftl', overrides: { message: { type: 'error', summary: 'Action expired.' } } }))).toMatchObject({ page: 'error', error: 'Action expired.' });
    expect(kcPageProps(getKcContextMock({ pageId: 'info.ftl', overrides: { message: { type: 'info', summary: 'You are logged out' }, actionUri: undefined } }))).toMatchObject({ page: 'logged-out' });
  });

  it('pages it does not theme fall back to Keycloak; message HTML is read as text', () => {
    expect(kcPageProps(getKcContextMock({ pageId: 'login-otp.ftl' }))).toBeNull();
    expect(plain('It&#39;s <b>gone</b>')).toBe("It's gone");
  });
});
