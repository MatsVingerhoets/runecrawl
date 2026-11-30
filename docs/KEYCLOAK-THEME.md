# RuneCrawl login theme — install on the Keycloak server

The RuneCrawl login pages (login, forgot password, new password, error, logged out, log-out confirm, page expired) as
a Keycloak **login theme** named `runecrawl`. It is set on the `runecrawl` client only, so other apps in the friends
realm keep Keycloak's own look. Built for Keycloak 26 (the owner's server runs 26.3.3).

Source: `keycloak-theme/` (Keycloakify), reusing the game's own login screen `client/src/login/LoginScreen.tsx`.
Preview the look without Keycloak: https://runecrawl-dev.matsv.me/preview?scene=login (`&page=forgot`, `update`,
`error`, `logged-out`, `confirm-logout`, `info`).

## 1. Get the JAR

GitHub Actions builds it on every push (job **keycloak-theme** in `.github/workflows/ci.yml`; the workspace has no Java).

1. GitHub → the repository → **Actions** → the latest run on `main`.
2. Under **Artifacts**, download **runecrawl-login-theme** (a zip).
3. Unzip it: inside is `runecrawl-login-theme.jar`.

## 2. Put it in the Keycloak container

Keycloak loads theme JARs from `/opt/keycloak/providers`. Mount a folder from the host there, so the JAR survives
container updates.

docker compose:

```yaml
services:
  keycloak:
    # … your existing settings …
    volumes:
      - ./providers:/opt/keycloak/providers
```

or `docker run … -v /srv/keycloak/providers:/opt/keycloak/providers …`.

Copy `runecrawl-login-theme.jar` into that host folder, then restart the container:

```sh
docker compose restart keycloak     # or: docker restart <container>
```

If the container starts with `start --optimized` (a custom image built with `kc.sh build`), a new provider needs a
rebuild: drop `--optimized` once, or rebuild the image with the JAR in `/opt/keycloak/providers`. The plain
`start` command picks it up by itself.

## 3. Use it for RuneCrawl only

Admin console (Keycloak 26.3):

1. Pick the **friends** realm (top left).
2. **Clients** → **runecrawl** → **Settings** tab.
3. Scroll to **Login settings** → **Login theme** → choose **runecrawl** → **Save**.

Leave **Realm settings → Themes → Login theme** as it is: that one would change the look for every app in the realm.

## 4. Forgot password needs two realm settings

- **Realm settings** → **Login** tab → **Forgot password**: on.
- **Realm settings** → **Email** tab: an SMTP server that works (**Test connection**), otherwise the reset email never
  arrives.

## 5. Check

Open https://runecrawl.matsv.me (or the dev URL), press log in: the dungeon page should appear. Try a wrong password
(the error shows in the parchment), **Forgot password?**, and log out.

Updating later: replace the JAR in `providers/` and restart. Keycloak caches themes, so a restart is needed for every
new version.
