# Release notes — deeplink-doctor-cli v0.2.1

**Package:** [`deeplink-doctor-cli`](https://www.npmjs.com/package/deeplink-doctor-cli)  
**Date:** 2026-12-01

## Summary

Adds **Apple CDN AASA** validation: diagnostics now fetch the cached file iOS uses (`app-site-association.cdn-apple.com`) and compare it to your origin `/.well-known/apple-app-site-association`.

## New checks (iOS module)

| ID | What it means |
|----|----------------|
| `aasa.cdn.fetch` | Whether Apple has a cached AASA for this host (404 = not cached yet) |
| `aasa.cdn.sync` | Whether CDN JSON matches origin (warn on stale / mismatch) |

## Upgrade

```bash
# Skill + CLI tooling (in your app repo)
npx --yes deeplink-doctor-cli@0.2.1 update --yes

# Or fresh install
npx --yes deeplink-doctor-cli@0.2.1 install --yes
```

## Verify

```bash
npx --yes deeplink-doctor-cli@0.2.1 diagnose www.instagram.com --json \
  | jq '[.results[] | select(.id | startswith("aasa.cdn"))]'
```