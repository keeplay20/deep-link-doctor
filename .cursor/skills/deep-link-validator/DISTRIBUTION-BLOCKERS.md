# Distribution status

## Shipped on npm

- **[deeplink-doctor-cli@0.2.4](https://www.npmjs.com/package/deeplink-doctor-cli)** — `install | update | version | diagnose` (incl. `diagnose --from-project`)
- Sync from `src/engine` + `.cursor/skills/deep-link-validator` (`npm run sync:package`)
- Post-publish smoke: real Expo app install + `diagnose` — **verified**

| Item | Status |
|------|--------|
| npm publish `deeplink-doctor-cli` | **Done** (v0.2.3) |
| `bin` via `bin/deeplink-doctor-cli.js` | **Done** |
| npm provenance (`publish-npm.yml`, `--provenance`) | **Documented** — enable trusted publisher + `NPM_TOKEN` on GitHub |
| Phase 2 engine (manifest/router) | **Roadmap** — [GitHub #1](https://github.com/keeplay20/deep-link-doctor/issues/1) |
| Global skill install / Claude Code | **v2** |

## Still optional

- Hosted public API (self-deploy only)
- Durable rate limiting for multi-instance API