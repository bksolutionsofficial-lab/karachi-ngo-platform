# Known Issues

Everything here is real. Nothing is listed as an excuse — each entry states the impact, so the
reader can decide whether it matters for their use.

## Blocking for a real deployment

### KI-01 — RESOLVED — the backend compiles and its tests pass

**Was:** no JDK or Maven in the development sandbox, so `mvn verify` had never run and
compile errors could not be ruled out. Symbolic checks (tree-sitter parse, entity↔schema
column matching, `@PreAuthorize`↔seed comparison) found nothing, but none of them is
`javac`.

**Closed by GitHub Actions.** `mvn -B -ntp verify` now runs green: the 115 unit tests and
6 Testcontainers integration tests all pass against PostgreSQL 16, and the packaging step
succeeds. Eleven real defects were found and fixed in the process — none of them symbolic:

| Defect | Why nothing else caught it |
|---|---|
| `MediaController` used `@RequestBody` without importing it | missing imports are only an error to `javac` |
| `User` had `getRoles()` but no `setRoles()`, called from two places | a cross-file method index needed the call graph |
| `MailService` extended Thymeleaf's final `Context` via a double-brace initialiser | Java's rule about final classes |
| `Campaign` derived queries said `publishStatus` but the field is `status` | Spring Data resolves these at startup, not compile time |
| `TokenUtil.recoveryCode` sliced `substring(4,8)` from 5 bytes | threw on ~1 run in 3, never on the happy path a test author writes first |
| `HtmlSanitizer` added `loading=lazy` to an attribute set that excluded it | jsoup stripped it back out silently |
| `ConfigurationContractTest` asserted the opposite of its own intent | `containsAll` where `removeAll` was meant |
| `SchemaValidationIT.expectedTables` listed six tables that never existed | the list was written from memory, not from the migrations |
| `BootstrapSeeder` logged a generated password | CodeQL |
| CSRF disabled outright in cross-site mode | CodeQL |
| `SlugUtil` ran regexes over unbounded input | CodeQL |

**Lesson recorded in `PROGRESS.md`:** the symbolic checks were genuinely useful — they
found nothing wrong because the *structure* was sound — but they could not see a single
one of the eleven defects above. Only execution finds those. Run the build.

### KI-01b — RESOLVED — the Docker image could never have been built

**Was:** the build stage ran `mvn` on `eclipse-temurin:21-jdk-alpine`, which contains a JDK and
nothing else, and there was no Maven wrapper. `docker compose up --build` therefore could not
succeed, while CI stayed green the whole time because the workflow installs Maven on the runner
itself and never built the image.

**Fix:** the build stage now uses `maven:3.9-eclipse-temurin-21-alpine`, Maven's own published
image on the same 3.9.x line. A hand-rolled "download a tarball and verify it" script was written
first and abandoned: it put a mirror and a checksum between the developer and a working image, and
its own failures were invisible.

**Guard:** `backend.yml` gained an `image` job that builds the Dockerfile and then asserts the jar
is where the entrypoint looks. Without a database the application cannot finish starting, so the
job asserts the opposite of a full start and that the JVM reported a datasource failure rather
than "no main manifest attribute". The class of bug is now visible to CI.

### KI-01c — RESOLVED — nothing could be written to the database

**Was:** `BaseEntity` declares `@CreatedDate` / `@LastModifiedDate` and registers
`AuditingEntityListener`, but no class carried `@EnableJpaAuditing`. The listener was inert, so
`createdAt` and `updatedAt` stayed null. Hibernate includes every mapped column in its INSERT, so
the columns arrived as explicit nulls and PostgreSQL's `DEFAULT now()` never applied — a NOT NULL
violation on the first save. In practice: `BootstrapSeeder` could not create the first admin, the
`ApplicationRunner` threw, the context shut down, and the container restarted forever. The stack
trace named `PgPreparedStatement.executeUpdate` and nothing above it, because the useful frames
were in the `Caused by` section that the first `docker logs` window had scrolled past.

**Why CI missed it:** every unit test passed and `SchemaValidationIT` passed. `ddl-auto: validate`
proves the mapping agrees with the schema; it does not prove an INSERT works. Nothing in the
suite wrote a row, and the test profile sets `bootstrap-admin-email: ""` so the seeder is skipped
there — which is also what made `noDefaultUser` a meaningful assertion.

**Fix:** `@EnableJpaAuditing` on `NgoPlatformApplication`, plus `EntityPersistenceIT`, which saves a
user, clears the persistence context and reads it back so the assertions come from the database
rather than from an in-memory instance. The class of bug — "maps, but cannot persist" — now fails
`mvn verify`.

### KI-01d — RESOLVED — every response was a 500 whitelabel page

**Was:** the Content-Security-Policy was written as a YAML folded block (`>`), which joins the
lines with spaces but **keeps a trailing newline**. Spring Security's `FirewalledResponse` rejects
any header value containing CR or LF, so `ContentSecurityPolicyHeaderWriter` threw while writing
headers — after the request had already been handled. Every single response, including
`/actuator/health` and every public CMS endpoint, came back as "Whitelabel Error Page … 500".

**Why it was hard to see:** startup was clean, the context was healthy, the admin user existed and
the database answered. The stack trace named `FirewalledResponse.validateCrlf`, four frames below
`HeaderWriterFilter` — nothing pointed at YAML. The only trace was in the container log, and the
Chrome error page does not show it.

**Fix:** the policy is a single quoted line. A comment above it records why it must stay one line.
`HttpResponseIT` now makes real HTTP requests and asserts 200 + a CR/LF-free CSP header, so the
"the context starts but nothing is served" gap is closed.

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

The sample CMS pages, eight homepage sections, sample programmes/projects/campaigns, sample news and
events, and the seeded gallery album are all labelled `[Sample]`. They exist so the design can be
reviewed, not to describe a real organisation. Every value must be replaced before launch — the
first-run checklist in `DEPLOYMENT.md` says so.

The organisation's *identity* is deliberately not seeded at all. `site.name`, `site.short_name`,
`seo.default_title` and `donation.receipt_prefix` ship empty, because inventing a registered NGO
name, a short name and a receipt prefix would be the most misleading thing the seed could do. Until
an administrator fills them in, the site shows the neutral `NGO Platform` fallback, receipts use
`NGO-<year>-<id>`, and the JSON-LD `Organization` block is omitted entirely.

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
