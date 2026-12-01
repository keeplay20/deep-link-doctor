# Install Deep Link Validator (Cursor skill)

This folder is a **Cursor Agent Skill**. After you install it in a repository, Cursor’s agent can run a structured deep-link investigation workflow (server config, redirects, and app source) when you describe a broken link.

## What you get

When the skill is installed, you (and your team) get:

1. **Automatic triage** — The agent checks DNS/TLS, redirect chains, iOS `apple-app-site-association`, and Android `assetlinks.json` using Deep Link Doctor’s engine (CLI or API).
2. **Exact verification commands** — Copy-paste `curl` and optional `adb` steps appended to every investigation.
3. **App-repo pass** — The agent searches your mobile project for entitlements, manifest intent filters, Expo linking, and route files to separate **website vs OS vs in-app** failures.
4. **Diagnostic report** — A filled-in report from [report-template.md](report-template.md): evidence, fixes from the engine, ordered remediation, and a re-test checklist.
5. **Scripts** — [scripts/diagnose.sh](scripts/diagnose.sh) (clean JSON on stdout); [scripts/app-scan.mjs](scripts/app-scan.mjs) (app-repo scan).

The skill does **not** replace on-device QA (cached AASA, OEM browsers, deferred links). It shortens hours of cross-team guessing.

## Install

### Option A — npm (recommended)

From your mobile app repository:

```bash
npx deeplink-doctor-cli install
```

This writes `.cursor/skills/deep-link-validator/` and a version manifest. Commit that folder so the team shares the same skill.

```bash
npx deeplink-doctor-cli update    # refresh; preserves customized files
npx deeplink-doctor-cli version   # show installed vs npm version
```

### Option B — Copy from Deep Link Doctor repo

```bash
mkdir -p .cursor/skills
cp -r /path/to/deeplink/.cursor/skills/deep-link-validator .cursor/skills/
```

### Option C — Personal skill (all projects)

Not supported in v1; copy into each project repo or use Option A per repo.

## Configure diagnosis backend

Pick one:

### 1. Local CLI (default)

```bash
npx deeplink-doctor-cli diagnose example.com --path /offer --json
```

No clone required. Uses the same engine as the Deep Link Doctor web app.

### 2. Hosted API

This repo does **not** ship a default public API URL. Deploy the Next.js app yourself, or use local dev — see [API-HOSTING.md](API-HOSTING.md).

```bash
export DEEPLINK_DOCTOR_API_URL=http://localhost:3000   # or your deployment
```

### 3. Deep Link Doctor contributors only

From a clone of this repo: `npm run cli -- example.com --path /offer --json`.

## How to use

1. **Open the repo** where the skill is installed (app repo or Deep Link Doctor).
2. **Ask in Cursor Agent chat**, for example:
   - “This Universal Link opens Safari instead of the app: `https://links.example.com/promo`”
   - “Debug our Android App Link for `example.com/checkout`”
   - “Run deep-link-validator for domain `go.example.com`, iOS `ABCDE12345.com.foo.app`, path `/sale`”
3. **Provide** domain, failing URL, and (if known) Team ID + bundle, package name, and release SHA-256.
4. **Review** the diagnostic report and run suggested `curl` / device checks.

You can also type **“use deep-link-validator”** to load the skill explicitly.

## Update

Re-copy the folder from upstream Deep Link Doctor when `SKILL.md` or scripts change, or pull this repo if the skill lives here.

## Test without touching production

[TESTING-EXPO.md](TESTING-EXPO.md) — disposable Expo sandbox + `DEEPLINK_DOCTOR_ROOT`.

## License

Same as Deep Link Doctor (MIT).