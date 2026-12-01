# Deep link diagnostic report

**Domain:**
**Failing link:**
**Platforms:** iOS / Android / both
**Generated:**

## Executive summary

One paragraph: what fails, primary root-cause layer (website | OS config | app), and the single most important fix.

## Infrastructure scan

| Module | Pass | Fail | Warn |
|--------|------|------|------|
| domain | | | |
| redirects | | | |
| ios | | | |
| android | | | |

### Failed and warning checks

For each non-pass check:

- **Title / status:**
- **Message:**
- **Evidence:** (verbatim)
- **Fix:**

## Verification commands

```bash
# Paste commands you ran or recommend (AASA, assetlinks, redirects)
```

## App repository findings

*(From `app-scan.mjs` + manual review — see app-repo-analysis.md)*

- **detectedStack / looksLikeToolingOnly:**
- **configFindings (paste snippets):**
- **routeGuess vs actual navigator:**
- **Mismatch with server config:**

## Root cause classification

| Layer | Verdict | Rationale |
|-------|---------|-----------|
| Website / CDN | | |
| Host / redirects | | |
| OS association | | |
| App routing | | |

**Primary owner:** (web platform / mobile / both)

## Recommended actions (ordered)

1.
2.
3.

## Re-test checklist

- [ ] AASA and assetlinks return 200 on correct host
- [ ] App ID / package / fingerprint match the installed build
- [ ] Campaign URL opens app on device (cold start + warm)
- [ ] Correct screen renders for the path