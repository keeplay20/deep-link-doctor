# Deep Link Doctor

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

## Cursor skill (npm)

In your **mobile app repo**:

```bash
npx deeplink-doctor-cli install
npx deeplink-doctor-cli diagnose links.example.com --path /offer --json
```

Docs: [.cursor/skills/deep-link-validator/INSTALL.md](.cursor/skills/deep-link-validator/INSTALL.md) · Publishing: [docs/PUBLISHING.md](docs/PUBLISHING.md) · Package: [packages/deep-link-doctor](packages/deep-link-doctor).

**What you get:** structured investigations (AASA, assetlinks, redirects, DNS/TLS), copy-paste verification commands, searches of your app’s entitlements/manifest/routes, and a diagnostic report template—triggered when you describe a broken Universal Link or App Link in Cursor Agent chat.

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
