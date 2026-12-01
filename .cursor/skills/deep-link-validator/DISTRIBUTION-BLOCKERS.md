# Distribution status

## Shipped in-repo (not yet on npm registry)

- `packages/deep-link-doctor` — `install | update | version | diagnose`
- Sync from `src/engine` + `.cursor/skills/deep-link-validator` (`npm run sync:package`)
- CI: sync check, package build/test, `npm pack --dry-run`
- Consumer fixture test in `packages/deep-link-doctor/tests/consumer.test.ts`

## Before first `npm publish`

| Item | Status |
|------|--------|
| Claim `deep-link-doctor` name on npm | **TODO** |
| Publish dry-run from clean CI | **TODO** (local dry-run passes) |
| Post-publish: `npx deep-link-doctor@latest install` on real app | **TODO** after publish |
| npm provenance / trusted publishing | **Optional** |
| Phase 2 engine (manifest/router) | **Roadmap** |
| Global skill install / Claude Code | **v2** |

## Still optional

- Hosted public API (self-deploy only)
- Durable rate limiting for multi-instance API