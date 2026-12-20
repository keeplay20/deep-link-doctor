# Changelog

All notable consumer-facing changes to **deeplink-doctor-cli** and the **deep-link-validator** skill.

## [0.2.4] - 2026-12-20

### Added

- **`diagnose --from-project`** — reads associated host, iOS bundle + team (when present), and Android package from Expo (`app.json`, `app.config.*`, `eas.json`) or bare RN (`*.entitlements`, `AndroidManifest.xml`, `ios/*.pbxproj`). Optional `--cwd` for monorepos. Explicit `<domain>` / `--ios` / `--package` / `--sha256` override detected values.

## [0.2.3] - 2026-12-08

### Changed

- Ship **MIT `LICENSE`** in the npm tarball; sync from repo root via `npm run sync:package`
- **README** on npm: consumer-focused docs (sample output, flags, exit codes, GitHub links)
- **GitHub Actions** `publish-npm.yml` with `npm publish --provenance`; [PUBLISHING.md](docs/PUBLISHING.md) covers 2FA and trusted publisher setup
- npm **badges** (version, downloads, license) on root and package README
- **`prepublishOnly`**: build + test before npm publish
- **CLI validation errors**: stable `{ error, issues }` JSON with `--json` (exit 2); human-readable stderr without `--json`

## [0.2.2] - 2026-12-08

### Changed

- npm `package.json`: `author`, `repository`, `homepage`, `bugs`, and `keywords` for discoverability

## [0.2.1] - 2026-12-01

### Added

- **Apple CDN AASA checks** — fetches `app-site-association.cdn-apple.com` and compares to origin (`aasa.cdn.fetch`, `aasa.cdn.sync`)
- Pipe-friendly runners: `run-diagnose.mjs` (package) and `scripts/diagnose.mjs` (monorepo root)
- Root/package `npm run diagnose` scripts

### Notes

- Explains stale CDN, missing cache (404), and origin vs CDN mismatches
- Same engine in web app, CLI, and skill after `sync:package`

## [0.2.0] - 2026-12-01

### Added

- npm package **`deeplink-doctor-cli`**: `install`, `update`, `version`, `diagnose`
- Cursor skill bundle: full tree under `.cursor/skills/deep-link-validator/`
- Manifest-based install/update with customization preservation
- `app-scan.mjs` for Expo/RN repo heuristics
- [Team usage guide](docs/TEAM-GUIDE.md) and [release notes](docs/RELEASE-v0.2.0.md)

### Notes

- Same diagnostic engine as Deep Link Doctor web app (`src/engine`)
- No bundled public API URL; optional self-hosted Next.js app

[0.2.3]: https://www.npmjs.com/package/deeplink-doctor-cli/v/0.2.3
[0.2.2]: https://www.npmjs.com/package/deeplink-doctor-cli/v/0.2.2
[0.2.1]: https://www.npmjs.com/package/deeplink-doctor-cli/v/0.2.1
[0.2.0]: https://www.npmjs.com/package/deeplink-doctor-cli/v/0.2.0