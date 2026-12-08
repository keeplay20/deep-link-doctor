# Publishing `deeplink-doctor-cli` to npm

## Package name

Publish as **`deeplink-doctor-cli`** from `packages/deep-link-doctor/` (folder name unchanged).

Do **not** publish from the repo root (`private: true`).

## Security (do this first)

### npm two-factor authentication

A package people run via **`npx`** is a high-value target if your npm account is compromised.

1. [npmjs.com](https://www.npmjs.com/) → **Account** → **Two-Factor Authentication**.
2. Use **Authorization and Publishing** (or stricter) so **publish** requires a second factor.
3. Use a password manager; do not reuse your npm password elsewhere.

### Provenance (verified source on npm)

[`npm publish --provenance`](https://docs.npmjs.com/generating-provenance-statements) attaches a **publication attestations** badge on npm linking the tarball to **this GitHub repository** and the workflow run.

Requirements:

- `repository`, `homepage`, and `bugs` set in `packages/deep-link-doctor/package.json` (done).
- Publish from **GitHub Actions** (see `.github/workflows/publish-npm.yml`) or another [supported CI](https://docs.npmjs.com/generating-provenance-statements#provenance-limitations).
- Workflow needs `permissions: id-token: write` for OIDC.

**Auth option A — Trusted publisher (recommended)**

1. npm → your package → **Settings** → **Publishing access** → **Add GitHub Actions** trusted publisher.
2. Repository: `keeplay20/deep-link-doctor`, workflow: `publish-npm.yml`, environment (optional).
3. You may still need a granular **Automation** token for some setups; follow npm’s UI after adding the publisher.

**Auth option B — Automation token**

1. npm → **Access Tokens** → **Generate New Token** → **Granular** or **Automation** (publish-only).
2. GitHub repo → **Settings** → **Secrets** → `NPM_TOKEN`.

Always pass **`--provenance`** on publish in CI (already in the workflow).

## Preconditions

- Version bumped in `packages/deep-link-doctor/package.json` and [CHANGELOG.md](../CHANGELOG.md)
- Node 18+ locally; CI uses Node 22
- `npm run sync:package` then `npm run build:package` and `npm run test:package`
- Root `npm test` and `npm run build` succeed

## Dry-run

```bash
npm ci
npm run sync:package
npm run build:package
npm pack --dry-run -w deeplink-doctor-cli
```

Confirm tarball **includes** `bin/`, `dist/` (compiled CLI + engine), `skill/`, `README.md`, `LICENSE`, and `package.json`.

Confirm it **excludes** monorepo-only paths: `src/` (Next app), `tests/`, `run-diagnose.mjs`, `engine/*.ts` (TypeScript sources are build inputs only; publish ships `dist/`).

## Publish

### From GitHub Actions (provenance)

1. Commit version bump and changelog.
2. Tag and push, or run the workflow manually:

```bash
git tag v0.2.3
git push origin v0.2.3
# triggers .github/workflows/publish-npm.yml
```

Or: **Actions** → **Publish npm** → **Run workflow** (after `NPM_TOKEN` / trusted publisher is configured).

### From your machine (emergency only)

Provenance may be **missing** if you publish outside supported CI:

```bash
cd packages/deep-link-doctor
npm publish --provenance --access public
```

Prefer CI for the npm **Verified** provenance badge.

## Post-publish smoke test

```bash
npm view deeplink-doctor-cli repository homepage version
npx --yes deeplink-doctor-cli@latest diagnose example.com --json \
  | jq '[.results[] | select(.id | startswith("aasa.cdn"))]'
```

Check the npm package page for **Provenance** / attestations linking to this repo.