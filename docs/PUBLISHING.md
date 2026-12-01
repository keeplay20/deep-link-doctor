# Publishing `deep-link-doctor` to npm

**Do not publish until consumer fixture tests pass locally.**

## Preconditions

- npm account with access to the `deep-link-doctor` package name (verify availability)
- Node 18+
- Clean git tree; `npm run sync:package -- --check` passes
- `npm run build:package` succeeds
- `npm run test:package` succeeds
- `npm run test` and `npm run build` (web app) succeed

## Build the publishable tarball

```bash
npm ci
npm run sync:package
npm run build:package
npm pack --workspace=deep-link-doctor --dry-run
cd packages/deep-link-doctor && npm pack --dry-run
```

Inspect the file list: only `dist/`, `skill/`, `README.md`, and `package.json` — no Next.js, no `.env`.

## Version bump

1. Update `packages/deep-link-doctor/package.json` `version` (semver).
2. Run sync so skill docs match if needed.
3. Tag `v0.x.x` matching the package version.

## Publish (when ready)

```bash
cd packages/deep-link-doctor
npm publish --access public
```

Enable [npm provenance](https://docs.npmjs.com/generating-provenance-statements) in CI when you automate releases.

## Post-publish smoke test

```bash
cd /tmp/expo-fixture
npx deep-link-doctor@latest install --yes
npx deep-link-doctor@latest diagnose example.com --json | head
```