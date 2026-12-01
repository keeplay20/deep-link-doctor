# Team usage guide — Deep Link Doctor CLI + Cursor skill

For **mobile engineers** in an app repo (React Native, Expo, native). No need to clone [deep-link-doctor](https://github.com/keeplay20/deep-link-doctor) unless you work on the product itself.

## One-time setup (per app repo)

```bash
cd /path/to/your-app
npx --yes deeplink-doctor-cli install --yes
git add .cursor/skills/deep-link-validator
git commit -m "Add deep-link-validator Cursor skill"
```

Open the project in **Cursor**. The skill loads automatically from `.cursor/skills/deep-link-validator/SKILL.md`.

## When to use what

| Problem | Tool |
|---------|------|
| `https://…` opens browser, wrong app, or wrong screen | `npx deeplink-doctor-cli diagnose … --json` |
| Custom scheme (`myapp://path`) | On-device: `simctl openurl` / `adb am start`; `app-scan.mjs` + `linking` code in repo |
| “Is our domain configured?” | `diagnose <domain> --json` |
| Cursor investigation | Agent chat: describe the link or say **“use deep-link-validator”** |

## Common commands

```bash
# Infra only (domain + optional path)
npx deeplink-doctor-cli diagnose www.example.com --json

# With campaign URL or path
npx deeplink-doctor-cli diagnose www.example.com \
  --path 'https://www.example.com/doctor-listing' \
  --json

# Full mobile association checks (when you have IDs)
npx deeplink-doctor-cli diagnose www.example.com \
  --ios TEAMID.com.company.app \
  --package com.company.app \
  --sha256 AA:BB:... \
  --path '/doctor-listing' \
  --json

# Scan app repo for manifests, entitlements, Expo scheme
node .cursor/skills/deep-link-validator/scripts/app-scan.mjs --path /doctor-listing

# Skill / CLI versions
npx deeplink-doctor-cli version
npx deeplink-doctor-cli update --yes
```

Exit code **0** from `diagnose` means the run completed — **`fail` in JSON is a finding**, not a crashed tool.

## Cursor workflow (short)

1. Paste the **exact failing link** and platform (iOS/Android).
2. Run `diagnose` (or ask the agent to).
3. Run `app-scan.mjs` if the server checks pass but the wrong screen opens.
4. Use the report template under `.cursor/skills/deep-link-validator/report-template.md` for tickets to web/mobile.

## Custom URL schemes vs Universal Links

| Type | Example | Server AASA/assetlinks |
|------|---------|------------------------|
| Custom scheme | `superapp://doctor-listing` | Not required |
| Universal / App Link | `https://www.example.com/…` | **Required** (200 JSON on `.well-known`) |

## Updates

```bash
npx deeplink-doctor-cli update --yes
```

Custom edits inside the skill folder are preserved unless you pass `--force`.

## Getting help

- Install details: [.cursor/skills/deep-link-validator/INSTALL.md](../.cursor/skills/deep-link-validator/INSTALL.md)
- Release notes: [RELEASE-v0.2.0.md](RELEASE-v0.2.0.md)
- npm: https://www.npmjs.com/package/deeplink-doctor-cli