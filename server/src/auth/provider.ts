import * as oidc from 'openid-client';
import { decodeJwtPayload, rolesFromClaims } from './roles.js';

export interface LoginStart {
  url: string;
  state: string;
  nonce: string;
  verifier: string;
}

export interface LoginTransaction {
  state: string;
  nonce: string;
  verifier: string;
  redirectUri: string;
}

export interface Identity {
  sub: string;
  username: string;
  displayName: string | null;
  roles: string[];
  idToken: string | null;
  keycloakSessionId: string | null;
}

/** The part of OIDC we depend on; swapped for a fake in tests. */
export interface AuthProvider {
  startLogin(redirectUri: string): Promise<LoginStart>;
  completeLogin(callbackUrl: URL, txn: LoginTransaction): Promise<Identity>;
  endSessionUrl(idToken: string | null, postLogoutRedirectUri: string): string | null;
}

export interface KeycloakConfig {
  url: string;
  realm: string;
  clientId: string;
  clientSecret: string;
}

export function readKeycloakConfig(env: NodeJS.ProcessEnv = process.env): KeycloakConfig | null {
  const { KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET } = env;
  if (!KEYCLOAK_URL || !KEYCLOAK_REALM || !KEYCLOAK_CLIENT_ID || !KEYCLOAK_CLIENT_SECRET) return null;
  return { url: KEYCLOAK_URL.replace(/\/$/, ''), realm: KEYCLOAK_REALM, clientId: KEYCLOAK_CLIENT_ID, clientSecret: KEYCLOAK_CLIENT_SECRET };
}

/** Confidential client, authorization code flow with PKCE (BFF pattern, RFC 10017). */
export async function createKeycloakProvider(cfg: KeycloakConfig): Promise<AuthProvider> {
  const issuer = new URL(`${cfg.url}/realms/${cfg.realm}`);
  const config = await oidc.discovery(issuer, cfg.clientId, cfg.clientSecret);

  return {
    async startLogin(redirectUri) {
      const verifier = oidc.randomPKCECodeVerifier();
      const code_challenge = await oidc.calculatePKCECodeChallenge(verifier);
      const state = oidc.randomState();
      const nonce = oidc.randomNonce();
      const url = oidc.buildAuthorizationUrl(config, {
        redirect_uri: redirectUri,
        scope: 'openid profile email',
        code_challenge,
        code_challenge_method: 'S256',
        state,
        nonce,
      });
      return { url: url.href, state, nonce, verifier };
    },

    async completeLogin(callbackUrl, txn) {
      const tokens = await oidc.authorizationCodeGrant(config, callbackUrl, {
        pkceCodeVerifier: txn.verifier,
        expectedState: txn.state,
        expectedNonce: txn.nonce,
        idTokenExpected: true,
      });
      const id = tokens.claims()!;
      const access = decodeJwtPayload(tokens.access_token);
      return {
        sub: id.sub,
        username: (id.preferred_username as string | undefined) ?? id.sub,
        displayName: (id.name as string | undefined) ?? null,
        roles: rolesFromClaims(access, cfg.clientId),
        idToken: tokens.id_token ?? null,
        keycloakSessionId: (id.sid as string | undefined) ?? null,
      };
    },

    endSessionUrl(idToken, postLogoutRedirectUri) {
      const params: Record<string, string> = { post_logout_redirect_uri: postLogoutRedirectUri, client_id: cfg.clientId };
      if (idToken) params.id_token_hint = idToken;
      return oidc.buildEndSessionUrl(config, params).href;
    },
  };
}
