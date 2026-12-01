# deeplink-doctor-cli

Install the **deep-link-validator** Cursor skill and run the same diagnostics engine as the Deep Link Doctor web app — no repo clone required.

## Quick start

```bash
cd your-mobile-app
npx deeplink-doctor-cli install
npx deeplink-doctor-cli diagnose links.example.com --path /offer --json
```

## Commands

| Command | Description |
|---------|-------------|
| `install` | Copy skill into `.cursor/skills/deep-link-validator/` |
| `update` | Refresh skill files; skips customized files |
| `version` | Show npm package and installed skill versions |
| `diagnose` | Run infra checks (AASA, assetlinks, DNS, redirects) |

npm package name: **`deeplink-doctor-cli`** (unscoped; avoids collision with `deeplink-doctor` on npm).

## For maintainers

See [../../docs/PUBLISHING.md](../../docs/PUBLISHING.md).