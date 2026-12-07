# Progress Log

What is actually done, what was verified, and what was not. Status words are used in their literal
sense: "implemented" means the code is written; "verified" means a command was run and its output
observed.

## Current state

| Area | Written | Verified |
|---|---|---|
| Database migrations (4 files, 33 tables) | ✅ | ✅ Applied to PostgreSQL 16 and inspected |
| Seed data (51 permissions, 8 roles, 40 settings, 11 pages, 8 sections, 11 nav items) | ✅ | ✅ Counted in the live database |
| Backend (246 Java files) | ✅ | ✅ **`mvn verify` green in CI**: compiles, 115 unit + 6 integration tests pass |
| Backend unit tests (7 suites) | ✅ | ✅ Executed by the Backend workflow on every `backend/**` change |
| Backend integration test (`SchemaValidationIT`) | ✅ | ✅ Executed by the Backend workflow against a `postgres:16-alpine` service |
| Frontend (129 TS, 27 HTML, 34 SCSS files) | ✅ | ✅ `ng build` clean, `ng test` 23 green |
| Frontend unit tests (3 specs, 23 assertions) | ✅ | ✅ Executed |
| CI workflows (4) | ✅ | ✅ Triggered on every push; Backend, Security and CodeQL all green |
| Deployment artifacts (Dockerfile, compose, `_redirects`) | ✅ | ✅ Image built and started in CI (`backend.yml`, `image` job) |

## Verification log

Commands actually run, with their real outcomes.

```
# Database schema and seed
python3 -c "import pgserver; ..."            # embedded PostgreSQL 16.2
psql -f V1__auth_and_audit.sql               # exit 0
psql -f V2__cms.sql                          # exit 0
psql -f V3__ngo_modules.sql                  # exit 0
psql -f V4__seed_reference_data.sql          # exit 0
  → 33 tables, 51 permissions, 8 roles, 40 settings, 11 CMS pages,
    8 homepage sections, 11 navigation items

# Frontend compile gate
cd frontend && npx ng build
  → Application bundle generation complete. 0 errors, 0 warnings.
  → (First run: 37 template errors — all fixed. See "Fixed during verification".)

# Frontend tests
cd frontend && npx ng test --watch=false
  → Test Files 3 passed (3), Tests 23 passed (23)

# Formatting
cd frontend && npx prettier --check "src/**/*.{ts,html,scss}"
  → All matched files use Prettier code style!

# FIRST REAL BUILD — GitHub Actions, run on every push since
mvn -B -ntp verify                        -> BUILD SUCCESS
  unit tests   115 pass, 0 fail           (8 suites)
  integration    6 pass, 0 fail           (SchemaValidationIT, Testcontainers + PostgreSQL 16)
  V1..V4 migrate clean against the container
ng build / ng test / prettier --check     -> all green in CI
OWASP dependency-check                    -> advisory without NVD_API_KEY, blocking with one
gitleaks                                  -> clean after the compose-file secret was removed
CodeQL (java-kotlin, javascript-typescript) -> both analyses succeed

# What the first build found that no static check had
11 defects, listed in KNOWN_ISSUES KI-01. Two had user-visible consequences:
  * the application could not start at all (Campaign repository, unresolvable property)
  * recovery codes threw an exception on roughly one call in three
The structural checks below are worth keeping — they cost seconds and catch drift — but
they found none of these. Only executing the code did.

# Java structural verification (no JDK available)
# Seed re-applied to a real PostgreSQL 16 after the identity change
V1..V4 apply clean, exit 0
  → 33 tables, 8 roles, 51 permissions, 40 settings (33 public)
  → 11 CMS pages, 8 homepage sections
  → SchemaValidationIT's assertions satisfied: site.name / contact.email /
    site.color_primary are public; security.max_failed_logins is not

tree-sitter-java parse of all 246 files
  → 0 syntax errors
  → every capitalised identifier in code resolves to a declared or imported type
  → every @Column/@JoinColumn matches a parsed DDL column: 0 mismatches
  → package and top-level type name match the file path: 0 mismatches
  → 33 tables parsed from the migrations, all entity @Table names found

# Cross-checks (scripts, not test suites)
  → every @PreAuthorize code exists in the seed: 51/51
  → every seeded permission is referenced by a controller: 51/51
  → every frontend permission string exists in the catalogue: 30/30 (after repair)
  → every frontend API call maps to a backend route: all match
  → all test imports resolve to real source files
  → all YAML files parse
```

## Fixed during verification

These were found and corrected, which is the point of running the checks:

1. **37 Angular template errors** invisible to `tsc` — missing `DatePipe` on eleven timestamp rows,
   `app-page-header` used in ten components without importing it, `block` bound as a string to a
   boolean input, `length` a plain field where the template called `length()`, an `[href]` binding on
   `app-button` that has no such input.
2. **31 invented permission codes** in the frontend (`CREATE_USER`, `EDIT_NEWS`, …) that do not
   exist on the server. Every one of those checks silently failed. Replaced with the real
   `MANAGE_*` authorities and made the type system prevent a recurrence.
3. **No `@SpringBootApplication` class** — the backend had no entry point and could not start.
4. **Reports linked to a slug route that does not exist**; the public contract is
   `GET /public/reports/{id}/download`.
5. **Non-reactive route parameter reads** copied into nine components — opening `/admin/x/1` then
   `/admin/x/2` would have shown stale data.
6. **Password validator** accepted three repeated characters while its own documentation and the
   test said four. The test caught it.
7. **`application.yml` shipped the test profile** inside the production jar.
8. **`docker-compose.yml` referenced by `.env.example`** did not exist.

## Next steps, in order

1. Push and watch `backend.yml`. Fix the compile errors it reports — this is the single largest
   unknown left (KI-01).
2. Run the manual checklist in `TESTING.md` against a seeded local database.
3. Replace placeholder settings and sample content (KI-10).
4. Decide on email delivery (KI-07) before inviting staff.

## How to update this file

Add a row to the verification log **with the command and its actual output** when you verify
something. Do not mark a row "verified" because the code looks right — that is what the current
⚠️ entries are for.
