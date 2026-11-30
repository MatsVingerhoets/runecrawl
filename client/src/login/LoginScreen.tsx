import { useId, type FormEvent, type ReactNode } from 'react';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from '../game/ModalFrame';

/**
 * keycloakify-login-theme (owner 2026-11-30): the RuneCrawl login, forgot-password and new-password pages, plus the
 * error and logged-out pages, in the approved modal frame over the dungeon. Pure: the Keycloak theme renders the same
 * component with Keycloak's form URLs and messages; the dev preview (`/preview?scene=login&page=…`) with samples.
 * Field names are Keycloak's own (`username`, `password`, `password-new`, `password-confirm`).
 */
export type LoginPage = 'login' | 'forgot' | 'update' | 'error' | 'logged-out';

export interface LoginScreenProps {
  page: LoginPage;
  /** Where the form posts (Keycloak's action URL); absent in the preview. */
  action?: string;
  /** Keycloak's message for the page: an error under the fields, or the error page's text. */
  error?: string | null;
  /** A plain note above the fields (e.g. "We sent you an email"). */
  info?: string | null;
  /** The username the player typed last time (Keycloak fills it back in after a failed try). */
  username?: string;
  /** Links: forgot password, back to login, back to the game. */
  links?: { forgot?: string; login?: string; app?: string };
  /** Preview only: what a submit would send. */
  onSubmit?: (fields: Record<string, string>) => void;
}

const TITLE: Record<LoginPage, string> = { login: 'RuneCrawl', forgot: 'Forgot password', update: 'New password', error: 'Something went wrong', 'logged-out': 'Logged out' };

function Field({ label, name, type = 'text', autoComplete, defaultValue, autoFocus }: { label: string; name: string; type?: string; autoComplete: string; defaultValue?: string; autoFocus?: boolean }) {
  const id = useId();
  return (
    <div className="login-field">
      <label className="claim-head" htmlFor={id}>{label}</label>
      <input id={id} className="claim-inset login-input" name={name} type={type} autoComplete={autoComplete} defaultValue={defaultValue} autoFocus={autoFocus} required spellCheck={false} autoCapitalize="off" />
    </div>
  );
}

export function LoginScreen({ page, action, error, info, username, links = {}, onSubmit }: LoginScreenProps) {
  const titleId = useId();
  const submit = (e: FormEvent<HTMLFormElement>) => {
    if (!onSubmit) return; // a real form: the browser posts it to Keycloak
    e.preventDefault();
    onSubmit(Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])));
  };
  const form = (fields: ReactNode, button: string, foot?: ReactNode) => (
    <form className="login-form" method="post" action={action} onSubmit={submit} noValidate={!!onSubmit}>
      {info && <p className="login-info">{info}</p>}
      {fields}
      {error && <p className="claim-error login-error" role="alert">{error}</p>}
      <ModalDivider />
      <ModalButton look="use" type="submit">{button}</ModalButton>
      {foot && <p className="login-foot">{foot}</p>}
    </form>
  );

  return (
    <main className="login-scene">
      <div role="dialog" aria-labelledby={titleId} className="modal-dialog modal-room modal-login">
        <ModalFrame>
          <ModalPlaque><span id={titleId}>{TITLE[page]}</span></ModalPlaque>
          {page === 'login' && (
            <>
              <ModalPanel><span className="login-text">The dungeon waits. Log in to join your team.</span></ModalPanel>
              {form(
                <>
                  <Field label="Username" name="username" autoComplete="username" defaultValue={username} autoFocus={!username} />
                  <Field label="Password" name="password" type="password" autoComplete="current-password" autoFocus={!!username} />
                </>,
                'Log in',
                links.forgot && <a href={links.forgot}>Forgot password?</a>,
              )}
            </>
          )}
          {page === 'forgot' && (
            <>
              <ModalPanel><span className="login-text">Enter your username or email. We send you a link to choose a new password.</span></ModalPanel>
              {form(<Field label="Username or email" name="username" autoComplete="username" defaultValue={username} autoFocus />, 'Send link', links.login && <a href={links.login}>Back to log in</a>)}
            </>
          )}
          {page === 'update' && (
            <>
              <ModalPanel><span className="login-text">Choose a new password for your account.</span></ModalPanel>
              {form(
                <>
                  <Field label="New password" name="password-new" type="password" autoComplete="new-password" autoFocus />
                  <Field label="Repeat it" name="password-confirm" type="password" autoComplete="new-password" />
                </>,
                'Save password',
              )}
            </>
          )}
          {(page === 'error' || page === 'logged-out') && (
            <>
              <ModalPanel><span className="login-text">{page === 'error' ? error ?? 'The login did not work. Try again from the start.' : info ?? 'You left the dungeon. See you next time.'}</span></ModalPanel>
              <ModalDivider />
              <a className="login-back" href={links.app ?? links.login ?? '/'}>{page === 'error' ? 'Back to RuneCrawl' : 'Log in again'}</a>
            </>
          )}
        </ModalFrame>
      </div>
    </main>
  );
}
