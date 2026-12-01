# deep-link-doctor (npm CLI)

Install the **deep-link-validator** Cursor skill and run the same diagnostics engine as the [Deep Link Doctor](https://github.com) web app — no clone required.

## Quick start

```bash
cd your-mobile-app
npx deep-link-doctor install
npx deep-link-doctor diagnose links.example.com --path /offer --json
```

## Commands

| Command | Description |
|---------|-------------|
| `install` | Copy skill into `.cursor/skills/deep-link-validator/` |
| `update` | Refresh skill files; skips customized files |
| `version` | Show npm package and installed skill versions |
| `diagnose` | Run infra checks (AASA, assetlinks, DNS, redirects) |

### Install flags

- `--cwd <dir>` — target project (default: current directory)
- `--yes` — non-interactive confirm
- `--force` — overwrite customized skill files

## Hosted API

There is **no** default public API. Use the local CLI above, or set `DEEPLINK_DOCTOR_API_URL` only if you deploy the Next.js app yourself.

## For maintainers

See [../../docs/PUBLISHING.md](../../docs/PUBLISHING.md).