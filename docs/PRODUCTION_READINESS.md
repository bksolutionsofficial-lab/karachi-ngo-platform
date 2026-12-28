# Production readiness and release checks

This repository deploys the Angular public/admin frontend to Cloudflare Pages and the Java API to Railway. The current canonical URL is https://karachi-ngo-platform.pages.dev. Update both the frontend environment and sitemap origin when introducing a custom domain.

## Release checklist
- Run frontend `npm run verify`, `npm test -- --watch=false`, and `node --test scripts/sitemap.test.mjs`; backend `mvn test` against an isolated test DB.
- Check live frontend and API on both desktop/mobile: navigation, program/project relationship, content details, contact/volunteer, staff login, protected admin routes, media uploads and publication. Use test accounts and controlled test data only.
- Check `/robots.txt`, `/sitemap.xml` (XML response, only published public URLs), page metadata and noindex on staff/search pages. Submit sitemap using the verified organization's Search Console property. SPA client metadata is not equivalent to server-rendered pages for every crawler.
- Configure Cloudflare build environment `TURNSTILE_SITE_KEY` and Railway `CAPTCHA_PROVIDER=TURNSTILE`, `TURNSTILE_SECRET_KEY` together. Validate successful and rejected challenges after deploying; never store secrets in Git. Preview may run without CAPTCHA; do not treat that as launch-ready.
- Require HTTPS, precise allowed origins, secure refresh cookie, a strong unique JWT secret, MFA for staff, minimum necessary permissions. Confirm credentials and email SMTP delivery in the hosting dashboards, not in committed files.
- Rate limit has per-IP and process-wide budgets; when horizontally scaling use shared storage and a trusted proxy configuration. Do not rely on forwarded IP headers alone.
- Configure monitoring and alerts for uptime, API 5xx, database disk space and failed email. Analytics requires a real property ID and a consent-aware integration; the admin field alone does not activate tracking.
- Establish automatic encrypted offsite database and media backups; rehearse restoration to an isolated database, verify row counts, relationships, file access and staff login. Keep credentials out of logs and artifacts.

## Backup rehearsal
On a trusted machine with matching PostgreSQL tools and the approved database connection configured through the environment, run:
```sh
umask 077
pg_dump --format=custom --no-owner --file="sddo-$(date -u +%Y%m%dT%H%M%SZ).dump" "$DATABASE_URL"
pg_restore --list sddo-YYYYMMDDTHHMMSSZ.dump
```
Store snapshots privately, encrypted, with restricted access. Test restore to an **isolated** database, never overwrite production while rehearsing. Database backups do not include separate object storage: back up uploaded media independently.
