# Deep Link Doctor

[![npm version](https://img.shields.io/npm/v/deeplink-doctor-cli.svg)](https://www.npmjs.com/package/deeplink-doctor-cli)
[![npm downloads](https://img.shields.io/npm/dm/deeplink-doctor-cli.svg)](https://www.npmjs.com/package/deeplink-doctor-cli)
[![license](https://img.shields.io/npm/l/deeplink-doctor-cli.svg)](https://github.com/keeplay20/deep-link-doctor/blob/main/LICENSE)

Open-source diagnostics for iOS Universal Links and Android App Links. Explains *why* links fail and how to fix them.

## Run
```bash
npm install
npm run dev                      # web app at http://localhost:3000
npm run cli -- example.com --ios TEAMID.com.example.app \
  --package com.example.app --sha256 AA:BB:... --path /product/1
# CLI exits 0 when diagnosis completes; use --exit-nonzero-on-fail for CI. diagnose.sh --json prints clean JSON only.
npm test
```
Deploy to Vercel by importing the repo. No database required.

## Install for mobile teams (npm)

Published on npm as **[`deeplink-doctor-cli`](https://www.npmjs.com/package/deeplink-doctor-cli)** (v0.2.3). Use this in **your app repo**, not in this monorepo root.

```bash
cd your-mobile-app
npx --yes deeplink-doctor-cli install --yes
npx deeplink-doctor-cli diagnose links.example.com --path /offer --json
```

| Command | Purpose |
|---------|---------|
| `npx deeplink-doctor-cli install` | Install Cursor skill under `.cursor/skills/deep-link-validator/` |
| `npx deeplink-doctor-cli diagnose <domain> --json` | Run the same engine as this web app (AASA, assetlinks, DNS, redirects) |
| `npx deeplink-doctor-cli update` | Refresh skill files (keeps local customizations) |
| `npx deeplink-doctor-cli version` | Installed skill vs npm version |

**Team guide:** [docs/TEAM-GUIDE.md](docs/TEAM-GUIDE.md) · **Release notes:** [docs/RELEASE-v0.2.1.md](docs/RELEASE-v0.2.1.md) · **Changelog:** [CHANGELOG.md](CHANGELOG.md)

**Skill install (copy):** [.cursor/skills/deep-link-validator/INSTALL.md](.cursor/skills/deep-link-validator/INSTALL.md)  
**Maintainers (publish):** [docs/PUBLISHING.md](docs/PUBLISHING.md) · Package source: [packages/deep-link-doctor](packages/deep-link-doctor)

In Cursor Agent chat, describe a broken Universal Link / App Link or say **“use deep-link-validator”**. Custom URL schemes (e.g. `myapp://`) are debugged on-device and via `app-scan.mjs`; use `diagnose` for `https://` hosts.

### Analytics (optional)
PostHog is off until you set **private** env vars (never `NEXT_PUBLIC_*`). UI events go through `POST /api/analytics` so the key is not exposed to the browser.

| Variable | Description |
|---|---|
| `POSTHOG_KEY` | Project API key (server only) |
| `POSTHOG_HOST` | Ingest host, e.g. `https://us.i.posthog.com` |

Events: `diagnose_completed` (domain + counts), `pageview`, `sample_report_viewed`, `diagnose_submitted`. No fingerprints or campaign URLs.

## Architecture
`src/engine` is framework-independent (no Next.js imports) and is used by the web API (`src/app/api/diagnose`) and the CLI (`src/cli`).
Modules: domain (DNS/TLS), redirects, ios (AASA), android (assetlinks). Each returns `CheckResult { status, message, evidence, fix }`.

## Security
The hosted API blocks requests to private/loopback addresses (SSRF), at connection time. `--allow-private` is CLI-only.
Add rate limiting (e.g. Vercel Firewall) before public launch.

## Roadmap
Phase 2: Expo config / entitlements / manifest / route analysis. Phase 3: GitHub scanning, Action. Phase 4: emulator tests.

MIT licensed.
