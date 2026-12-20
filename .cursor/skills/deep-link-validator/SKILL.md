---
name: deep-link-validator
description: >-
  Automatically investigate why a mobile deep link does not open the correct
  screen. Check iOS AASA and Android assetlinks, trace redirects, hostnames,
  paths, and app route mappings. Classify whether the issue is website, OS
  config, or app. Generate verification commands and a diagnostic report. Use
  when the user mentions deep links, Universal Links, App Links, AASA,
  assetlinks, wrong screen, link opens in browser, or deferred deep links.
---

# Deep Link Validator

Teach the agent to debug end-to-end mobile deep linking using **Deep Link Doctor** (`src/engine` when cloned from this repository) plus the user’s app source.

## Before you start

Gather from the user (or infer from the repo):

| Input | Required | Notes |
|-------|----------|-------|
| Domain (associated host) | Yes | e.g. `links.example.com` — must match entitlements / intent filters |
| Failing link or path | Yes | Full `https://…` URL or path like `/offer/summer` |
| iOS App ID | For iOS path rules | `TEAMID.com.bundle` (10-char Team ID + bundle) |
| Android package | For Android verify | `com.example.app` |
| SHA-256 fingerprint(s) | For Android verify | Play **app signing** key, not only upload key |

If platform is unknown, run infra checks without app IDs first, then re-run with IDs.

## Workflow

Copy this checklist and track progress:

```text
- [ ] 1. Run infrastructure diagnosis (CLI or API)
- [ ] 2. Record manual verification commands
- [ ] 3. Run app-scan + manual app-repo checks
- [ ] 4. Classify root cause layer
- [ ] 5. Write diagnostic report (template below)
```

### 1. Run infrastructure diagnosis

**Preferred (npm CLI — no repo clone):**

```bash
# From the mobile app repo (reads app.json / entitlements / AndroidManifest)
npx deeplink-doctor-cli diagnose --from-project --path /product/1 --json

# Or pass host and IDs explicitly:
npx deeplink-doctor-cli diagnose <domain> \
  --ios TEAMID.com.example.app \
  --package com.example.app \
  --sha256 AA:BB:... \
  --path 'https://example.com/product/1' \
  --json
```

**Shortcut** (same CLI, installed with the skill):

```bash
.cursor/skills/deep-link-validator/scripts/diagnose.sh --from-project --path /product/1 --json
```

Install the skill once: `npx deeplink-doctor-cli install`.

**Hosted API** — only if **you** deploy the Next.js app (no default public URL). See [API-HOSTING.md](API-HOSTING.md). Set `DEEPLINK_DOCTOR_API_URL` and use `scripts/diagnose.sh` (API mode) or curl `POST /api/diagnose`.

Parse the JSON `Report`: `summary`, `results[]` with `module`, `status`, `message`, `evidence`, `fix`.

**Modules:** `domain` (DNS/TLS), `redirects`, `ios` (AASA + Apple CDN vs origin), `android` (assetlinks).

Treat `fail` first, then `warn`, then `info` (often “provide App ID to continue”).

### 2. Manual verification commands

Always include these in the report (replace `DOMAIN` and `PATH`):

```bash
# iOS AASA (must be 200, no redirect chain for the file itself)
curl -sS -D- -o /tmp/aasa.json \
  "https://DOMAIN/.well-known/apple-app-site-association"
jq . /tmp/aasa.json 2>/dev/null || head -c 500 /tmp/aasa.json

# Apple CDN copy (what iOS caches — CLI compares this to origin)
curl -sS -D- -o /tmp/aasa-cdn.json \
  "https://app-site-association.cdn-apple.com/a/v1/DOMAIN"
jq . /tmp/aasa-cdn.json 2>/dev/null || head -c 500 /tmp/aasa-cdn.json

# Legacy AASA path (some CDNs)
curl -sS -D- -o /dev/null \
  "https://DOMAIN/apple-app-site-association"

# Android Digital Asset Links
curl -sS -D- -o /tmp/assetlinks.json \
  "https://DOMAIN/.well-known/assetlinks.json"
jq . /tmp/assetlinks.json 2>/dev/null || head -c 500 /tmp/assetlinks.json

# Redirect chain for the campaign URL
curl -sS -D- -o /dev/null -L --max-redirs 10 "https://DOMAIN/PATH"
```

Optional on-device (user runs locally):

```bash
# iOS — installed apps and associated domains (simulator/device)
# Settings > Developer > Universal Links (device) is often faster for QA

# Android — statement list for a host (device with adb)
adb shell pm get-app-links --user cur DOMAIN
```

### 3. App repository analysis

Follow [app-repo-analysis.md](app-repo-analysis.md).

**Start with the scanner** (read-only JSON):

```bash
node .cursor/skills/deep-link-validator/scripts/app-scan.mjs \
  --root path/to/mobile/package \
  --path /campaign/path/from/user
```

If `looksLikeToolingOnly` is true, re-run with `--root` pointing at the app package (not the Deep Link Doctor repo).

Then verify manually:

| Platform | What to find |
|----------|----------------|
| iOS | `*.entitlements`, `applinks:`, `Info.plist` URL types |
| Android | `AndroidManifest.xml`, `autoVerify`, host/path filters |
| Expo | `app.json` / `app.config.*`, `app/` routes vs campaign path |

**Map the failing path** to a screen: if AASA/assetlinks **pass** but the wrong screen opens, suspect **in-app routing** (navigator config, trailing slash, query params, or web fallback).

### 4. Classify root cause

| Layer | Signals |
|-------|---------|
| **Website / CDN** | AASA/assetlinks unreachable, wrong Content-Type, HTML error page, redirect on `/.well-known/*` |
| **Host / redirect** | Campaign URL host ≠ diagnose domain; long cross-host redirect chain (`redirects` module) |
| **OS association** | Wrong Team ID, bundle, package, or SHA-256; path excluded in AASA; no matching AASA component |
| **App** | Server checks pass; manifest/entitlements missing host or path; router has no matching route |

State one **primary** layer and optional contributing issues.

### 5. Diagnostic report

Use [report-template.md](report-template.md). Fill every section; paste evidence verbatim from CLI/API results.

## Re-run guidance

- Host mismatch warning → re-diagnose with the **final** link host after redirects.
- Missing iOS App ID → re-run with `--ios` and `--path` to evaluate campaign rules.
- Android debug vs release → verify fingerprint matches the build the tester installed.

## Exit codes (CLI / diagnose.sh)

| Code | Meaning |
|------|---------|
| `0` | Diagnosis completed (including check `fail`s — broken links are expected output) |
| `1` | Only with `--exit-nonzero-on-fail` and one or more check failures |
| `2` | Usage error, missing deps, validation error, or API/transport failure |

## Additional resources

- Input fields and `CheckResult` shape: [reference.md](reference.md)
- Install and env vars: [INSTALL.md](INSTALL.md)
- Hosted API reality check: [API-HOSTING.md](API-HOSTING.md)
- Expo/RN sandbox testing: [TESTING-EXPO.md](TESTING-EXPO.md)
- Pre-npm blockers: [DISTRIBUTION-BLOCKERS.md](DISTRIBUTION-BLOCKERS.md)