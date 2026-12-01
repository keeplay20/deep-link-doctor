# Deep Link Validator — reference

## Engine input (`DiagnoseInput`)

| Field | CLI flag | JSON body key |
|-------|----------|---------------|
| Domain | positional | `domain` |
| iOS App ID | `--ios` | `iosAppId` |
| Android package | `--package` | `androidPackage` |
| SHA-256 (repeatable) | `--sha256` | `androidFingerprints[]` |
| Paths / full URLs (repeatable, max 10) | `--path` | `paths[]` |

Validation lives in `src/engine/types.ts` (`InputSchema`).

## Report shape

```ts
interface Report {
  domain: string;
  generatedAt: string;
  summary: { pass: number; fail: number; warn: number; info: number };
  results: CheckResult[];
}

interface CheckResult {
  id: string;
  module: "domain" | "ios" | "android" | "redirects";
  title: string;
  status: "pass" | "fail" | "warn" | "info";
  message: string;
  evidence?: string;
  fix?: string;
}
```

CLI exit code: `0` when diagnosis completes; `2` on tool/validation errors. Use `--exit-nonzero-on-fail` for exit `1` when `summary.fail > 0`.

## Common check IDs (non-exhaustive)

**domain:** `dns.resolve`, `tls.valid`

**redirects:** `redir.https`, `redir.http`, campaign-specific redirect checks

**ios:** `aasa.fetch`, `aasa.json`, `aasa.schema`, `aasa.appid`, `aasa.path:<path>`, `campaign.host:<path>`

**android:** `al.fetch`, `al.json`, `al.schema`, `al.package`, `al.fp:*`, path hints when package known

## Environment variables (skill scripts)

| Variable | Purpose |
|----------|---------|
| `DEEPLINK_DOCTOR_API_URL` | Optional: **your** deployment or `http://localhost:3000` (no default public URL) |

Primary CLI: `npx deeplink-doctor-cli diagnose …` (see installed `scripts/diagnose.sh`).

## App scan (`scripts/app-scan.mjs`)

Read-only JSON report: `detectedStack`, `configFindings`, `routeGuess`. See [app-repo-analysis.md](app-repo-analysis.md).

## Repo grep patterns (agent)

```text
associated-domains
applinks:ENTITLEMENTS
android:host
android:pathPrefix
android:pathPattern
autoVerify
intent-filter
expo-router
linking:
createURL
```