# Hosted `POST /api/diagnose`

## Verified in this repository

| Item | Status |
|------|--------|
| Route implementation | **Yes** — `src/app/api/diagnose/route.ts` |
| Input validation | **Yes** — same `InputSchema` as the CLI |
| SSRF protection | **Yes** — `allowPrivate: false` on the API |
| Rate limiting | **Yes** — in-memory per IP / per domain (`rateLimit.ts`) |
| Shipped production URL in repo | **No** — README only says “Deploy to Vercel”; no default `DEEPLINK_DOCTOR_API_URL` |

Until you deploy, use **local CLI** (`DEEPLINK_DOCTOR_ROOT`) or **local dev API** below.

## Local verification (smoke test)

```bash
cd /path/to/deeplink
npm run dev
# another terminal:
curl -sS -X POST http://localhost:3000/api/diagnose \
  -H 'Content-Type: application/json' \
  -d '{"domain":"example.com","paths":["/product/1"]}' | jq .summary
```

Or:

```bash
export DEEPLINK_DOCTOR_API_URL=http://localhost:3000
.cursor/skills/deep-link-validator/scripts/diagnose.sh example.com --path /product/1 --json | jq .
```

Expected: HTTP `200`, JSON body with `domain`, `summary`, `results`.

## After you deploy

Set:

```bash
export DEEPLINK_DOCTOR_API_URL=https://<your-vercel-or-custom-host>
```

`diagnose.sh` and `diagnose-api.mjs` call `POST $DEEPLINK_DOCTOR_API_URL/api/diagnose`.

**Note:** Public API is subject to rate limits (8 req/min per IP, 20/min per domain in code). Plan Vercel Firewall / Redis for production scale (see root README).