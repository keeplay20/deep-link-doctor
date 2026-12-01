# Publishing `deeplink-doctor-cli` to npm

## Package name

Publish as **`deeplink-doctor-cli`** from `packages/deep-link-doctor/` (folder name unchanged).

Do **not** publish from the repo root (`private: true`).

## Preconditions

- npm account with 2FA for publish
- Node 18+
- `npm run sync:package` then `npm run build:package` and `npm run test:package`
- Root `npm test` and `npm run build` succeed

## Dry-run

```bash
npm ci
npm run sync:package
npm run build:package
npm pack --dry-run -w deeplink-doctor-cli
```

Confirm tarball includes `bin/deeplink-doctor-cli.js`, `dist/`, `skill/`, and **no** `src/app/`.

## Publish

```bash
cd packages/deep-link-doctor
npm publish --access public
```

## Post-publish smoke test

```bash
npx --yes deeplink-doctor-cli@latest diagnose example.com --json \
  | jq '[.results[] | select(.id | startswith("aasa.cdn"))]'
```