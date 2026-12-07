# Known Issues

Everything here is real. Nothing is listed as an excuse — each entry states the impact, so the
reader can decide whether it matters for their use.

## Blocking for a real deployment

### KI-01 — The Maven build has never been executed

**Impact: high.** No JDK or Maven is available in the development sandbox, and Maven Central is
unreachable from it, so `mvn verify` has never run. The Java sources have been reviewed and
cross-checked mechanically (every `@PreAuthorize` code appears in the seed, every entity column
appears in a migration, every frontend route maps to a controller), but **compilation is unproven**.

**Mitigation.** The CI workflow runs `mvn -B -ntp verify` on the first push. Expect a round of
compile errors on the first run; they are the normal consequence of writing 235 files without a
compiler, not a sign the design is wrong.

**Resolution.** Push, watch the backend workflow, fix what it reports.

### KI-02 — Admin screens have never been rendered in a real browser

**Impact: medium.** `ng build` proves the templates compile; it does not prove they look right or
that a click does what it says. The admin CMS, donations, volunteers, gallery, settings and audit
screens were written and type-checked but not exercised against a running API.

**Mitigation.** The manual checklist in `TESTING.md` covers the flows most likely to be wrong.

### KI-03 — No e2e tests

**Impact: medium.** A regression in a sign-in flow or an editor would be caught by a human or by CI
compilation, not by an automated test. Playwright was considered and declined for the size of this
project; that trade-off is recorded in ADR-011's neighbours.

## Operational limitations

### KI-04 — Rate limiting is per-instance

An in-memory `ConcurrentHashMap` enforces limits within one JVM. Running two API instances doubles
every budget. Acceptable for the single-instance target deployment; a horizontal scale-out requires
moving the limiter to Redis (ADR-009).

### KI-05 — Retention jobs do not run on a sleeping free-tier host

Expired sessions, stale refresh tokens and abandoned uploads are cleaned by a scheduled job. On a
free Render instance the process sleeps after 15 minutes idle, so the job is skipped for the duration
of the sleep. This delays cleanup; it does not corrupt data, because every expiry is also enforced on
read.

### KI-06 — `LOCAL` storage does not survive a container restart

With `STORAGE_PROVIDER=LOCAL`, uploaded files live on the container's filesystem. Without a mounted
volume, every restart loses them while the database keeps the rows. Use `S3` (or R2) in any
deployment that matters, or mount a persistent volume.

### KI-07 — Email requires SMTP

With `MAIL_ENABLED=false`, invitation and password-reset links are written to the application log
instead of being sent. This is a deliberate development convenience and an accidental-information
risk in production: the log becomes a source of account-takeover links. Set real SMTP settings before
inviting anyone.

### KI-08 — Notifications have no delivery channel

In-app notifications are created and displayed. There is no email or push delivery, so a user who
never signs in never learns an inquiry arrived.

## Content and completeness

### KI-09 — Success Stories is a CMS page, not a first-class module

`FR-PUB-06` is met by rendering a CMS page at `/success-stories`. There is no `story` entity, no
listing pagination and no linkage between a story and the programme it describes. Adequate for a
handful of stories; insufficient if the organisation wants fifty.

### KI-10 — Seeded content is placeholder copy

The four sample CMS pages, eight homepage sections and the seeded gallery album are labelled
`[Sample]`. They exist so the design can be reviewed, not to describe a real organisation. Every
value must be replaced before launch — the first-run checklist in `DEPLOYMENT.md` says so.

### KI-11 — No data-import path

Donors, volunteers and historical donations must be entered through the UI or with SQL. There is no
CSV import. For an organisation migrating years of records this is a real gap.

## Security notes (not vulnerabilities, but worth knowing)

### KI-12 — CAPTCHA is `NOOP` in development

`CAPTCHA_PROVIDER=NOOP` accepts every submission. `StartupSecurityValidator` refuses this in the
`prod` profile only when `TURNSTILE` is selected without a secret — it does not force Turnstile. A
deployment that forgets to set it is unprotected against automated form spam. Set
`CAPTCHA_PROVIDER=TURNSTILE` and the secret key.

### KI-13 — Permission changes require a new access token

Permissions are embedded in the JWT. Changing a user's roles bumps their token version, which
invalidates existing tokens — but the user keeps working with their (now stale) token until it is
rejected on the next request after the bump. The window is at most 15 minutes. This is a deliberate
trade for statelessness; revoking sessions immediately is available and is the remedy.

### KI-14 — Audit log has no retention policy

Audit rows accumulate forever. Correct for compliance, but the table will grow without bound. A
partitioning or archival strategy is needed before it reaches tens of millions of rows.

## Deliberately out of scope

- Multi-tenancy. One deployment serves one organisation.
- Localisation. The UI is English; Urdu would need RTL layout work, which the token system supports
  but the templates do not yet use.
- Offline/PWA support.
- A public API for third parties.
