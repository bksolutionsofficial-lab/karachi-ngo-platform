# Deployment

Two hosted components and a database. Nothing in this document depends on a paid tier, but the free
tiers have real limits — they are stated rather than glossed over.

## Topology

| Component | Where | Why |
|---|---|---|
| Frontend | Cloudflare Pages (static SPA) | Free, global CDN, automatic HTTPS, SPA fallback via a single rule |
| Backend | Render / Railway / Fly.io (Docker) | Always-on process for scheduled jobs and the in-memory rate limiter |
| Database | Managed PostgreSQL 16 (Neon, Supabase or Render) | Backups, PITR on paid tiers, no self-managed patching |
| Files | Local volume, or any S3-compatible bucket | Cloudflare R2 has no egress charge; MinIO works locally |

```
Browser ──► Cloudflare Pages (static)  ──► API (container) ──► PostgreSQL
                    │                            │
                    └── CORS allowlist ──────────┴──► Object storage (optional)
```

## 1. Database

```bash
# Create the database and a least-privilege role.
createuser --pwprompt ngo_app
createdb --owner=ngo_app ngo_platform
```

Migrations run automatically on backend start (Flyway, `validate-on-migrate: true`). The
application role needs `SELECT, INSERT, UPDATE, DELETE` on application tables — and **not**
`UPDATE`/`DELETE` on `audit_log`, which is append-only by design.

For a managed provider, copy the connection string into `SPRING_DATASOURCE_URL`. Add `?sslmode=require`
for any non-local host.

## 2. Backend container

```bash
cd backend
docker build -t ngo-platform-api .
docker run --rm -p 8080:8080 --env-file .env ngo-platform-api
```

Required environment variables (see `backend/.env.example` for the full annotated list):

| Variable | Required | Notes |
|---|---|---|
| `SPRING_DATASOURCE_URL` | yes | `jdbc:postgresql://host:5432/db?sslmode=require` |
| `SPRING_DATASOURCE_USERNAME` / `_PASSWORD` | yes | Never the superuser |
| `JWT_SECRET` | yes | `openssl rand -base64 48`. The app generates an ephemeral key and logs a warning if blank — fine locally, fatal in production thanks to the startup validator. |
| `CORS_ALLOWED_ORIGINS` | yes | Exact origins, comma separated. No wildcards: the API sends credentials. |
| `APP_BASE_URL` | yes | Used to build links in emails |
| `CSRF_MODE` | recommended | `COOKIE` when the SPA and API share a site; `ORIGIN` when they do not (Cloudflare Pages + Render) |
| `REFRESH_COOKIE_SECURE` | yes | `true` in production |
| `REFRESH_COOKIE_DOMAIN` | conditional | Set only when the API is on a subdomain of the SPA's site |
| `CAPTCHA_PROVIDER` | recommended | `TURNSTILE` + `TURNSTILE_SECRET_KEY`; `NOOP` is refused by the startup validator outside the local profile |
| `STORAGE_PROVIDER` | yes | `LOCAL` or `S3` |
| `MAIL_ENABLED` / `MAIL_HOST` … | for invitations | Without SMTP, invitation and reset links are written to the log instead of emailed |
| `BOOTSTRAP_ADMIN_EMAIL` / `_PASSWORD` | first boot only | Creates the first super administrator **if no user exists**. Unset afterwards. |

`StartupSecurityValidator` runs at boot. Under the `staging` and `prod` profiles it **refuses to
start** when `JWT_SECRET` is missing or shorter than 256 bits, when `CORS_ALLOWED_ORIGINS` contains
a wildcard, or when `CAPTCHA_PROVIDER=TURNSTILE` without a secret. It **logs a warning** (rather
than refusing) when `REFRESH_COOKIE_SECURE` is false, because a deployment behind a TLS-terminating
proxy may legitimately set it at the proxy instead. Failing loudly on the unambiguous mistakes is
deliberate: a container that will not start is easier to notice than a silently insecure one.

Example `.env` for the `prod` profile — see `infrastructure/docker/docker-compose.yml` for a local
equivalent.

Health check: `GET /actuator/health` returns `{"status":"UP"}`.

## 3. Frontend

```bash
cd frontend
npm ci
npm run build          # outputs dist/frontend/browser
```

Point `src/environments/environment.prod.ts` (used by `ng build` via the `production`
configuration) at the API's public URL, then deploy
`dist/frontend/browser` to Cloudflare Pages. The public footer includes the short source commit and
UTC build time. Cloudflare Pages should use `npm run build` as its build command; the footer changes
when a new source revision has actually been built and deployed, rather than merely pushed.

`frontend/public/_redirects` provides the SPA fallback:

```
/*  /index.html  200
```

## 4. Cross-site notes

When the SPA and API are on different sites (the free-tier default), three settings must agree or
sign-in will appear to succeed and then silently fail:

1. `CORS_ALLOWED_ORIGINS` must list the exact SPA origin, including the scheme.
2. `CSRF_MODE=ORIGIN` — a double-submit cookie cannot be read across sites, so the API falls back
   to strict Origin/Referer verification (which is always applied as well).
3. `REFRESH_COOKIE_SAME_SITE=None` **and** `REFRESH_COOKIE_SECURE=true`. A `SameSite=Strict` cookie
   is not sent on a cross-site XHR, and browsers reject `SameSite=None` without `Secure`.

If the API is moved behind the same domain (e.g. `api.example.org` under a shared zone), switch back
to `CSRF_MODE=COOKIE`, which is the stronger of the two.

## 5. First-run checklist

1. Deploy the database, then the backend. Watch the logs for `Successfully applied 4 migrations`.
2. Set `BOOTSTRAP_ADMIN_*`, restart once, sign in, then **unset them**.
3. Enrol 2FA on the administrator account immediately.
4. Open Admin ▸ Settings and replace every placeholder: organisation name, logo, colours, contact
   details, bank details.
5. Replace the sample CMS pages, programmes and the seeded gallery placeholders, or delete them.
6. Create real roles for the team; do not share the super-administrator account.
7. Confirm `GET /api/v1/public/settings` no longer returns sample copy.

## Cost and limits

| Item | Free tier reality |
|---|---|
| Cloudflare Pages | 500 builds/month, unlimited requests, 100 MB per site |
| Render free web service | Sleeps after 15 minutes idle; cold start ~30–50 s. Scheduled jobs do not run while asleep — acceptable for notifications, **not** acceptable for session retention, which is why a small paid instance is recommended in production. |
| Neon / Supabase free | 0.5 GB storage, 1 project. Enough for this application's data volume. |
| Cloudflare R2 | 10 GB storage free, no egress charge |

The honest summary: the free tier runs the site correctly for a small team, but the backend sleeping
on idle makes scheduled jobs unreliable. Budget for the smallest paid instance before launch.

## Backups

- Database: enable the provider's daily automated backup. Test a restore into a scratch database
  before you need it.
- Uploads: with `STORAGE_PROVIDER=S3`, enable bucket versioning. With `LOCAL`, the volume must be
  backed up separately — a container restart without a persistent volume loses uploaded media.
- `.env` and secrets live in the platform's secret store, never in the repository.

## Rolling back

The frontend is static and immutable per deployment — roll back in the Pages dashboard.

The backend rolls back by redeploying the previous image. **Database migrations do not roll back
automatically.** Flyway migrations are therefore written forward-only and additive: a new column is
nullable or has a default, and a dropped column is removed in a later release than the code that
stopped using it. Follow the expand/migrate/contract pattern rather than editing an applied
migration.

## Repository secrets the CI expects

Set these under **Settings ▸ Secrets and variables ▸ Actions**:

| Secret | Required | Effect if absent |
|---|---|---|
| `NVD_API_KEY` | recommended | The OWASP dependency audit cannot query the NVD feed (the plugin aborts rather than degrading). Without it the job warns and passes instead of blocking. A free key: <https://nvd.nist.gov/developers/request-an-api-key>. |
| `GITLEAKS_LICENSE` | only for organisations | `gitleaks-action` is free for personal accounts and needs a licence for organisation-owned repositories. |

Nothing else is required: `GITHUB_TOKEN` is provided by Actions, and every runtime
secret (`JWT_SECRET`, `MAIL_PASSWORD`, `STORAGE_S3_*`) is supplied by the deployment
platform, never by the repository.

