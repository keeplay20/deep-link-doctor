# Release notes — deeplink-doctor-cli v0.2.0

**Published:** npm package [`deeplink-doctor-cli`](https://www.npmjs.com/package/deeplink-doctor-cli)  
**Date:** 2026-12-01

## Summary

First public release of the **Deep Link Validator** Cursor skill installer and the same **diagnostics engine** used by the Deep Link Doctor web app. Mobile teams can install the skill and run infrastructure checks without cloning this repository.

## What’s included

### npm CLI (`deeplink-doctor-cli`)

| Command | Description |
|---------|-------------|
| `install` | Copies the full skill tree to `.cursor/skills/deep-link-validator/` |
| `update` | Refreshes skill files; skips user-customized files |
| `version` | Shows npm package vs installed skill version |
| `diagnose` | DNS/TLS, redirects, AASA, assetlinks (same engine as the web API) |

### Cursor skill (`deep-link-validator`)

- Workflow, report template, `app-scan.mjs`, `diagnose.sh`
- Primary CLI: `npx deeplink-doctor-cli diagnose …`
- No default public hosted API — local CLI only unless you self-deploy the Next.js app

## Install (consumers)

```bash
cd your-mobile-app-repo
npx --yes deeplink-doctor-cli@0.2.0 install --yes
```

Commit `.cursor/skills/deep-link-validator` for your team.

## Breaking / naming

- npm name is **`deeplink-doctor-cli`** (not `deep-link-doctor`) due to registry similarity rules with `deeplink-doctor`.
- Monorepo root package remains private `deep-link-doctor` (web app only).

## Known limitations

- `diagnose` campaign paths must be `https://…` or `/path` — not custom schemes like `superapp://…` (use on-device tests + `app-scan.mjs` for those).
- Hosted API is optional; no shared public endpoint is shipped.
- Global skill install and Claude Code adapters are planned for a future release.

## Maintainers

- Bump version in `packages/deep-link-doctor/package.json`
- `npm run sync:package && npm run build:package && npm run test:package`
- Publish from `packages/deep-link-doctor` — see [PUBLISHING.md](PUBLISHING.md)

## Verified before release

- Package build, unit + consumer fixture tests
- Real-app install (Expo/RN) and `diagnose` against production domains
- `npm pack --dry-run` tarball: `dist/`, `skill/`, `bin/` only