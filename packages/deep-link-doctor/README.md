# deeplink-doctor-cli

[![npm version](https://img.shields.io/npm/v/deeplink-doctor-cli.svg)](https://www.npmjs.com/package/deeplink-doctor-cli)
[![npm downloads](https://img.shields.io/npm/dm/deeplink-doctor-cli.svg)](https://www.npmjs.com/package/deeplink-doctor-cli)
[![license](https://img.shields.io/npm/l/deeplink-doctor-cli.svg)](https://github.com/keeplay20/deep-link-doctor/blob/main/LICENSE)

Install the **deep-link-validator** [Cursor Agent skill](https://github.com/keeplay20/deep-link-doctor/tree/main/.cursor/skills/deep-link-validator) and run the same diagnostics engine as the [Deep Link Doctor](https://github.com/keeplay20/deep-link-doctor) web app — no repo clone required.

**Requirements:** Node.js **18+** (`engines` in `package.json`).

npm package name: **`deeplink-doctor-cli`** (unscoped; avoids collision with `deeplink-doctor` on npm).

## What it checks

Diagnostics run against the **domain that hosts your link files** (the host in `applinks:` / Android intent filters), not your API backend.

| Area | Typical failures it surfaces |
|------|-------------------------------|
| **Domain** | DNS/TLS problems; certificate expiring soon |
| **Redirects** | Long chains; campaign URL lands on a **different host** than the one you associated with the app |
| **iOS (Universal Links)** | AASA missing or redirected (Apple’s crawler won’t follow redirects); wrong `Content-Type`; App ID or path rules don’t match your link; **origin AASA ≠ Apple CDN cache** (stale `app-site-association.cdn-apple.com`) |
| **Android (App Links)** | `assetlinks.json` unreachable; wrong package; **SHA-256 fingerprint** not listed (often upload key vs Play signing key) |

## Quick start

From your **mobile app** repository:

```bash
npx deeplink-doctor-cli install
npx deeplink-doctor-cli diagnose --from-project --path /offer --json
```

Install copies `.cursor/skills/deep-link-validator/` so Cursor Agent can run the full investigation workflow (server + your RN/Expo source). Commit that folder for your team.

## Sample output

**Human-readable (default):**

```text
✔ [domain] DNS resolution: Resolves to 1 address(es).
✔ [ios] AASA reachable: Fetched with HTTP 200 and no redirects.
! [ios] AASA content-type: Content-Type is "text/plain", expected application/json.
    Fix: Serve the file with Content-Type: application/json.
✔ [ios] Apple CDN AASA: Fetched AASA from Apple's CDN (cached copy used by iOS).
! [ios] Origin vs Apple CDN: Origin and Apple CDN AASA differ — devices may still use the older CDN copy.
✖ [android] Signing fingerprint: Fingerprint is not listed for this package.
    Fix: Add the SHA-256 from Play Console → App signing to assetlinks.json.

4 passed, 1 failed, 2 warnings
```

**JSON (`--json`)** — stable for scripts and CI; top-level shape:

```json
{
  "domain": "links.example.com",
  "generatedAt": "2026-12-08T12:00:00.000Z",
  "summary": { "pass": 8, "fail": 1, "warn": 2, "info": 0 },
  "results": [
    {
      "id": "aasa.ctype",
      "module": "ios",
      "title": "AASA content-type",
      "status": "warn",
      "message": "Content-Type is \"text/plain\", expected application/json.",
      "fix": "Serve the file with Content-Type: application/json."
    }
  ]
}
```

Pipe JSON to `jq`:

```bash
npx deeplink-doctor-cli diagnose links.example.com --json | jq '.results[] | select(.status=="fail")'
```

## Commands

| Command | Description |
|---------|-------------|
| `install` | Copy skill into `.cursor/skills/deep-link-validator/` |
| `update` | Refresh skill files; skips user-customized files |
| `version` | Show npm package vs installed skill version |
| `diagnose` | Run infra checks (DNS, redirects, AASA + Apple CDN, assetlinks) |

## `diagnose` options

```text
deeplink-doctor-cli diagnose [--from-project] [<domain>] [options]
```

| Flag | Description |
|------|-------------|
| `--from-project` | Read domain, iOS/Android IDs from this repo (Expo `app.json` / `app.config.*`, `eas.json`; bare RN entitlements & `AndroidManifest.xml`). No `<domain>` required. |
| `--cwd <dir>` | Project root for `--from-project` (default: current directory) |
| `<domain>` | Associated host, e.g. `links.example.com` (optional with `--from-project`; overrides detected host) |
| `--ios TEAMID.bundle` | iOS App ID — verify listing and path rules |
| `--package com.app` | Android application ID |
| `--sha256 FP` | SHA-256 cert fingerprint (repeatable); Play **app signing** key |
| `--path URL-or-/path` | Campaign link or path (repeatable); full `https://…` URLs ok |
| `--json` | Print a `Report` object (see sample above) |
| `--exit-nonzero-on-fail` | Exit **1** if any check has `status: "fail"` (for CI gates) |
| `--allow-private` | Allow fetching hosts that resolve to private IPs (local dev only) |

Example with iOS + Android context:

```bash
npx deeplink-doctor-cli diagnose go.example.com \
  --ios ABCDE12345.com.example.app \
  --package com.example.app \
  --sha256 "AA:BB:…" \
  --path 'https://go.example.com/offer/summer' \
  --json --exit-nonzero-on-fail
```

## Exit codes

| Code | When |
|------|------|
| **0** | Diagnosis finished. **Fails in the report still exit 0** unless you pass `--exit-nonzero-on-fail` (broken links are normal output). |
| **1** | `--exit-nonzero-on-fail` and `summary.fail > 0` |
| **2** | Bad usage, invalid domain/path input, or unexpected error. With `--json`, validation errors are `{"error":"Invalid input","issues":[...]}` (not a `Report`). |

## Docs

- [Changelog](https://github.com/keeplay20/deep-link-doctor/blob/main/CHANGELOG.md)
- [Team guide](https://github.com/keeplay20/deep-link-doctor/blob/main/docs/TEAM-GUIDE.md)
- [Skill install & usage](https://github.com/keeplay20/deep-link-doctor/blob/main/.cursor/skills/deep-link-validator/INSTALL.md)
- [Web app source](https://github.com/keeplay20/deep-link-doctor)

## For maintainers (monorepo)

Publish and sync are documented in [PUBLISHING.md](https://github.com/keeplay20/deep-link-doctor/blob/main/docs/PUBLISHING.md) in the GitHub repo. Local pipe-friendly runners (`run-diagnose.mjs`, `scripts/diagnose.mjs`) exist only in that repo, not in the npm tarball.