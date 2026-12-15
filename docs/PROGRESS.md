# Progress Log

What is actually done, what was verified, and what was not. Status words are used in their literal
sense: "implemented" means the code is written; "verified" means a command was run and its output
observed.

## Current state

| Area | Written | Verified |
|---|---|---|
| Database migrations (5 files, 34 tables) | ✅ | ✅ Applied to PostgreSQL 16 and inspected |
| Seed data (51 permissions, 8 roles, 40 settings, 11 pages, 8 sections, 11 nav items) | ✅ | ✅ Counted in the live database |
| Backend (246 Java files) | ✅ | ✅ **`mvn verify` green in CI**: compiles, 115 unit + 6 integration tests pass |
| Backend unit tests (7 suites) | ✅ | ✅ Executed by the Backend workflow on every `backend/**` change |
| Backend integration tests (`SchemaValidationIT`, `EntityPersistenceIT`, `ImpactMetricIT`) | ✅ | ✅ Executed by the Backend workflow against a `postgres:16-alpine` service |
| Frontend (129 TS, 27 HTML, 34 SCSS files) | ✅ | ✅ `ng build` clean, `ng test` 23 green |
| Frontend unit tests (3 specs, 23 assertions) | ✅ | ✅ Executed |
| CI workflows (4) | ✅ | ✅ Triggered on every push; Backend, Security and CodeQL all green |
| Deployment artifacts (Dockerfile, compose, `_redirects`) | ✅ | ✅ Image built and started in CI (`backend.yml`, `image` job) |


## Design-system pass — what was verified, and what was not

The redesign claims are separated here because the acceptance standard includes a visual audit at
ten widths and that audit **has not been run**: Playwright's browser download is blocked in the
environment this work was done in, so `scripts/check-responsive.mjs` exists, is committed, and is
unrunnable. Everything below distinguishes what a command proved from what only reasoning supports.

### Verified by command

```
cd frontend && npm run build
  → Application bundle generation complete. 0 errors, 0 NG8113 warnings.

cd frontend && npm run check:tokens
  → CSS tokens: 160 defined, 135 referenced, all resolve.

cd frontend && npx ng test --watch=false
  → Test Files 3 passed, Tests 23 passed

grep -rn 'icon="[^a-z]' src/app            → no results (no glyph named as a raw character)
grep -rn 'minmax([0-9]' src/app             → no results (no bare rem grid floor)
```

Route coverage was **not** verified by requesting URLs: the dev server answers 200 for every path,
including nonsense, because it serves `index.html` and Angular renders the not-found component.
That check was measuring the server, not the routes.

What replaced it is `npm run check:routes`, which compares the route table against every
`routerLink`, every seeded navigation and CTA path, and the configurable paths. It found five real
dead links (see the CHANGELOG). That is the only route evidence in this document.

### Not verified — and must not be described as done

| Claim | Why it is unverified |
| --- | --- |
| No overflow at 320 / 360 / 375 / 390 / 430 / 768 / 1024 / 1280 / 1440 / 1920 | No layout engine ran. jsdom computes no geometry, so a unit test cannot answer this. The screenshots the acceptance criteria ask for do not exist. |
| No overlap or clipping at those widths | Same. |
| Contrast meets WCAG 2.2 AA on every pair | The token values were chosen against the ratios, and the two known failures (soft-text chips, footer small print) were fixed, but no automated contrast sweep was run. |
| Keyboard traversal of dropdowns, drawer and dialogs | Focus management was written and reviewed; it was not driven by a keyboard in a browser. |
| Charts resize | The dashboard charts use a resize observer; resizing was not observed. |
| Hero proportions at 320/360/390/430/768/1024/1280/1440/1920 | Computed arithmetically from the token values and checked for overflow; **not** seen on a real screen. A wrong number shows as an uneven baseline between the headline and the photograph, not as a build failure. |
| News section on the homepage | New. Reads the same cached `/public/news` the news index uses, sliced to three. Nobody has looked at it. |
| Hero slideshow advances, pauses, and stops under reduced motion | The timer, the hover/focus pause and the media-query check are written and reviewed. None of them was watched running. |
| Programmes strip scrolls, snaps, and its dots track position | `programsPerView` reads `offsetWidth` and `clientWidth` at runtime; those numbers were never measured in a browser, so a layout that reports zero or an unexpected card width would be discovered at runtime, not here. This is the one most likely to need a tweak. |

The honest summary is: the code is built, tested and token-checked; the visual audit is outstanding
and should be run wherever a browser can be installed. Do not close the responsive criterion on the
strength of this pass.

### Structural work that a command did verify

- 160 tokens, 135 referenced, none dangling — every colour in the product resolves through the token
  layer except the three permitted gradient stops, the scrim, and shadow tints.
- The build is warning-free. Stale component imports (five on the detail pages) were pruned by
  iterating until `NG8113` stopped appearing, so "no warnings" here means the compiler said nothing,
  not that nobody looked.
- `.prose` and `.sr-only` each have exactly one definition; the duplicate in `styles.scss` was
  deleted, not overridden.
- `.data-table` has one definition and five consumers; `_editor-form.scss` has one definition and
  five consumers. Both were previously copy-pasted, and both copies had already drifted.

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

## Home page redesign and responsive sweep (2026-12-08)

### Verified

```
$ npm run build            → Application bundle generation complete. [10.4 s]
$ npm run check:tokens     → CSS tokens: 75 defined, 59 referenced, all resolve.
$ npm run build (backend unaffected; Backend workflow on f865a58 → Build and test: success)
$ node -e 'balance check on all edited Java/SQL' → 15/15 columns mapped, 0 unmatched
```

### What changed

- **Home page** rebuilt as ten blocks (hero → impact → programmes → projects → campaigns → story
  → stories → transparency → get involved → footer). Every block is conditional on data the API
  returned; an empty collection renders nothing.
- **Impact metrics** are a new entity (`impact_metric`, V5) so the four counters have a real home.
  Public endpoint returns only metrics that are published, sourced, non-zero and undeleted.
- **Navigation** hover/active moved from colour-only pills to an underline rule.
- **Responsive**: 19 bare `minmax(rem, …)` floors capped with `min(N, 100%)`; admin dropdown width
  capped against the viewport.

### Not verified — and why

The acceptance criterion the user set was a **strict, per-route, ten-viewport** responsive audit
with screenshots. That has **not** been done, and it cannot be done in this environment:

- `npx playwright install chromium` fails — the browser download is blocked by the sandbox's
  network policy (`Installation process exited with code: 100`, "Failed to download Chrome for
  Testing"). No system Chrome or Chromium is installed either.
- `scripts/check-responsive.mjs` is written, formatted and checked in, but has never been executed.

What *was* verified is a **static** sweep, which catches the specific bug class that caused the
reported overflow but does not prove the layout correct:

```
$ grep -rn "grid-template-columns" | grep -v "min(" | grep -E "[0-9]+rem"
  → 14 files with bare rem floors (now 0)
$ grep -rn "width: *[3-9][0-9][0-9]px|min-width: *[0-9]{3,}px" | grep -v max-width
  → 0 occurrences
$ class cross-check home.component.html ↔ home.component.scss
  → 101 classes used, 0 undefined
```

So: the known overflow mechanisms are eliminated, and the page is built mobile-first against the
same patterns already corrected elsewhere. **It is not the same as having looked at it at 320px.**

To complete the audit, run locally where Chromium can download:

```powershell
cd frontend
npm install
npx playwright install chromium
npm start                                   # in one terminal
node scripts/check-responsive.mjs           # in another
```

Screenshots land in `frontend/target/responsive/`. The script fails with the offending element's
selector when any route is wider than the viewport.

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

## Brand identity: the circular badge (2026-12-08)

The operator supplied two references and a correction. The first attempt interpreted them as a
crest — shield, laurel, ribbon — and was wrong: the logo they wanted is a **circular badge**,
with the name around the rim and the province inside it.

### What the badge is

- The name set around the full circle, starting at the lower left, reading clockwise.
- The outline of **Sindh**, 115 points from Natural Earth via `@amcharts/amcharts4-geodata`.
- Inside that outline, a desert scene: a low sun with a halo over three dune bands.
- Blue `#0b76a0` field (sampled from the supplied reference), sand `#f6b544` scene.

### Verified

```
$ npm run verify             → tokens 163/138 ok, routes 76, build ok [10.5 s]
$ npx prettier --check       → All matched files use Prettier code style
$ resvg-js renders × 9       → badge, favicon at 16/32/48/64/128/256, exports — all inspected
```

Every render was inspected. Nine were wrong before one was right, and the failures are worth
recording because they are the mistakes this shape invites:

1. Text on a `<textPath>` bunched into a quarter of the circle — `textLength` was 75% of the
   circumference while the path was 100%.
2. `letter-spacing` plus `textLength` together made `resvg` overlap the glyphs entirely.
3. Per-glyph placement with a flip on the lower half made the whole name read backwards.
4. The province was drawn at 360 units inside a 1000-unit badge, leaving it lost in the middle.
5. The dune bands sat under the province rather than clipped inside it.
6. The favicon mixed a 1000-unit path with a 100-unit viewBox under a `scale()`, so the clip and
   the fill were in different coordinate spaces and nothing was painted.

The fix for (3) was to remove the flip: `rot = centre + 90` already points each glyph outward.

### Decisions

- **The site palette was not changed.** The blue belongs to the badge; the site stays teal,
  cream and gold. Recorded in UI_UX_GUIDELINES §12.
- **The badge replaces the crest everywhere** — header, footer, favicon, social, favicon.ico
  and the client export set. The crest assets are deleted rather than kept, so there is one
  logo and no question about which is current.
- **The favicon is a separate drawing**: no rim lettering, the province enlarged to fill the
  disc. Below ~90 px the lettering is unreadable and at 16 px it is noise.
- **Umerkot removed**, as instructed. Nothing replaced it — a second line of type inside the
  rim would crowd the province.
- **`site.name` is set by V11**, not by editing V4. V4 and V9 are applied and checksummed;
  editing either is the crash-loop from PR #7. V11 sets only the name, short name, logo and
  favicon URL — the tagline and description stay as placeholders for the operator to write.

### Not verified

- Nothing was seen in a real browser — the sandbox has none. The badge was rendered to PNG with
  `resvg-js` and inspected; no page was opened.
- V11 has not run against a live database.

### Assets

```
frontend/public/brand/badge.svg
frontend/public/{favicon.svg,favicon.ico,apple-touch-icon.png}
docs/brand-exports/01-badge-white-1600.{png,jpg}   ← send this one
docs/brand-exports/02-badge-transparent-1600.png
docs/brand-exports/03-icon-white-512.png
docs/preview/brand.html
```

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
