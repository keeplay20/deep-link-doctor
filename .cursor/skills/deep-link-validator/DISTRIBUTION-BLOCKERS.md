# Distribution status

## Shipped in-repo (not yet on npm registry)

- `packages/deep-link-doctor` — `install | update | version | diagnose`
- Sync from `src/engine` + `.cursor/skills/deep-link-validator` (`npm run sync:package`)
- CI: sync check, package build/test, `npm pack --dry-run`
- Consumer fixture test in `packages/deep-link-doctor/tests/consumer.test.ts`

## Before first `npm publish`

| Item | Status |
|------|--------|
| Publish `deeplink-doctor-cli` on npm | **Ready to retry** (renamed from `deep-link-doctor`) |
| `bin` via `bin/deeplink-doctor-cli.js` | **Fixed** |
| Post-publish: `npx deeplink-doctor-cli@latest install` on real app | **TODO** after publish |
| npm provenance / trusted publishing | **Optional** |
| Phase 2 engine (manifest/router) | **Roadmap** |
| Global skill install / Claude Code | **v2** |

## Still optional

- Hosted public API (self-deploy only)
- Durable rate limiting for multi-instance API