# Testing the skill on Expo / React Native (without production)

Use an **isolated fixture** so you never copy the skill into or modify your production app repo.

## Recommended layout

```text
~/deep-link-fixtures/
  deep-link-doctor/          # git clone of this repo (engine + skill source)
  expo-deeplink-sandbox/     # disposable `npx create-expo-app` project
```

Production app: **unchanged**.

## One-time setup

```bash
# 1. Engine (if not already present)
git clone <deep-link-doctor-url> ~/deep-link-fixtures/deep-link-doctor
cd ~/deep-link-fixtures/deep-link-doctor && npm install

# 2. Throwaway Expo app
cd ~/deep-link-fixtures
npx create-expo-app@latest expo-deeplink-sandbox --template tabs

# 3. Skill only in the sandbox (not production)
mkdir -p expo-deeplink-sandbox/.cursor/skills
cp -r deep-link-doctor/.cursor/skills/deep-link-validator expo-deeplink-sandbox/.cursor/skills/

# 4. Point scripts at the engine clone
export DEEPLINK_DOCTOR_ROOT=~/deep-link-fixtures/deep-link-doctor
```

Open **only** `expo-deeplink-sandbox` in Cursor.

## What to run

```bash
cd ~/deep-link-fixtures/expo-deeplink-sandbox

# Infrastructure (use a domain you control in the sandbox, or example.com for smoke)
DEEPLINK_DOCTOR_ROOT=~/deep-link-fixtures/deep-link-doctor \
  .cursor/skills/deep-link-validator/scripts/diagnose.sh links.example.com \
  --path /tabs/home --json | jq .summary

# App-repo scan (should detect expo + app/)
node .cursor/skills/deep-link-validator/scripts/app-scan.mjs --path /tabs/home
```

In Agent chat (sandbox window):

> Use deep-link-validator. Domain `links.example.com`, path `/tabs/home`. Expo app in this repo.

## Optional: local API instead of CLI

```bash
cd ~/deep-link-fixtures/deep-link-doctor
npm run dev   # http://localhost:3000

export DEEPLINK_DOCTOR_API_URL=http://localhost:3000
.cursor/skills/deep-link-validator/scripts/diagnose.sh example.com --json
```

There is **no official public hosted URL** in this repository until you deploy yourself (see [API-HOSTING.md](API-HOSTING.md)).

## Fixture ideas (no production data)

- Add `expo.linkedDomain` / `associatedDomains` in `app.json` pointing at a **staging** host you own.
- Add a route file under `app/` that matches a test path and compare with `app-scan.mjs` `routeGuess`.

Discard the sandbox anytime: `rm -rf expo-deeplink-sandbox`.