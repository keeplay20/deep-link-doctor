# App repository analysis

Server-side checks (AASA, assetlinks, DNS) run via `diagnose.sh`. **In-app configuration** lives in the mobile repo and needs a separate pass.

## When to run

Run after infrastructure diagnosis when:

- AASA/assetlinks **pass** but the wrong screen appears, or
- You need to confirm associated domains / intent filters match the diagnose **domain** and **path**.

## Step 0 — Point at the app package

Monorepos often nest the app:

```bash
node .cursor/skills/deep-link-validator/scripts/app-scan.mjs \
  --root apps/mobile \
  --path /offer/summer
```

If `--root` is omitted, the scan uses the current working directory (repo root).

## Step 1 — Automated scan

```bash
node .cursor/skills/deep-link-validator/scripts/app-scan.mjs --path /offer/summer
```

Stdout is JSON:

| Field | Meaning |
|-------|---------|
| `detectedStack` | `expo`, `react-native`, `ios-native`, `none`, etc. |
| `looksLikeToolingOnly` | No mobile artifacts (e.g. Deep Link Doctor itself) |
| `files` | Discovered entitlements, manifests, Expo config |
| `configFindings` | Pattern hits (hosts, `applinks:`, `autoVerify`, schemes) |
| `routeGuess.candidateFiles` | Heuristic Expo Router / screen paths for `--path` |

**Exit code:** always `0` on successful scan (empty mobile repo is still valid output).

## Step 2 — Agent manual verification

Cross-check scan output against the failing link:

1. **Host alignment** — `applinks:` / `android:host` includes the same host as `Report.domain` (after redirects).
2. **Path alignment** — `pathPrefix` / intent filter covers the campaign path; compare with AASA `components` or paths from infra report.
3. **Expo** — `app.json` / `app.config.*` `associatedDomains` and `scheme`; Expo Router file for the path exists under `app/` or `src/app/`.
4. **iOS native** — `*.entitlements` lists `applinks:your.host`; no typo vs staging/prod bundle.
5. **Android** — `autoVerify="true"` intent filter; package name matches `--package` in diagnose.

## Step 3 — Record in the report

In [report-template.md](report-template.md) **App repository findings**:

- Paste relevant `configFindings` snippets.
- State `detectedStack` and whether `looksLikeToolingOnly` is true (skill ran in wrong repo).
- Note route gaps: path in AASA but no matching `routeGuess` file.

## Testing without production code

See [TESTING-EXPO.md](TESTING-EXPO.md) for a throwaway Expo app + skill install that never touches your production repo.