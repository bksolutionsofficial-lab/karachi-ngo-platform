# Changelog

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed — one design system, applied

The homepage language (deep forest, warm cream, gold, editorial display type) was previously a
homepage. It now governs every public page and the admin panel, from one token file.

- **One copy of each decision.** `.data-table` existed four times across the admin modules — same
  header, same paddings, same hover, one of them already drifted to a different border colour. It is
  now a global primitive in `styles/_layout.scss`, carrying the stacked mobile variant as well, so a
  table has one responsive answer instead of four. Five content editors (programmes, projects,
  campaigns, news, events) were byte-identical stylesheets that shipped the same defect five times;
  they are one `admin/styles/_editor-form.scss` now. The bug: `1fr 10rem` needs 336px and cannot fit
  a 320px screen. It is `min(10rem, 100%)`.
- **The footer's contrast failure.** Four hand-picked hex values sat on the dark forest; the fourth
  (`#8fa39d`, small print) did not meet contrast against it. Replaced by a `--footer-*` ladder beside
  the `--sidebar-*` ladder it mirrors. Form controls likewise pick up the shared `--control-*` scale
  (and a 44px floor), so an input, a select and a button on one row share a baseline without nudging.
- **Consolidated prose.** `.prose` and `.sr-only` were defined twice (once globally, once in
  `styles.scss` with different content). `.prose` in `_layout.scss` is now the only definition and it
  gained `hr`, `code`, `figure`, `figcaption` and the first-heading rule the CMS pages needed. Every
  CMS-rendered page (`about`, `our-story`, `mission-vision`, `our-team`, `partner`,
  `success-stories`, the legal pages) renders through `.prose`.
- **Five detail pages share one layout.** Programmes, projects, campaigns and events had each grown
  their own breadcrumb string, CTA card and fact list. They now use `DetailLayoutComponent` — reading
  column plus a rail — and the campaign's bespoke progress card fills the rail's `[aside]` slot, so
  the exception is expressed instead of duplicated. Articles keep their single-column reading measure
  (44rem) and take breadcrumbs only, which is what long-form needs.
- **404 rebuilt.** It offered four bare text links. It now uses the hero's warm wash and watermark
  numeral, offers four icon-led destinations, and stacks its buttons on a phone.
- **Emoji removed from the last nine surfaces** (dashboard bell, denial, gallery and media
  placeholders, user enablement, staff sign-in, and others) in favour of `app-icon`. An emoji renders
  in the platform's font, not the brand's.

- **Every hand-picked colour is gone.** `src/app` and `src/styles` now contain exactly two literal
  colour values, both the permitted gold glow inside a `radial-gradient`. The rest were not random:
  they were four separate attempts at the same few ideas. Light-on-forest existed five times
  (`#fff`, `#e8efec`, `#c3d5d0`, `#9fb8b1`, `#9fb2ad`); the scrim existed three times at three alphas;
  the focus ring three times, one of them a red nobody could name. These are now `--on-dark-*`,
  `--scrim*` and `--focus-ring-color-*`. The sweep also found three real defects: `#ccc` as a
  print-only border, `#226246` as a caption ink that already had a token, and a 160 + 160 + 16 grid
  in the page editor that cannot fit 320px.

### Added — a hero that rotates, and every programme reachable

- **Hero slideshow.** The public page read one row by key: the single `hero` section. The table
  never required that — `section_key` is unique, `section_type` is not — so a second and third
  HERO row were always legal; the page simply never looked. It now renders every enabled HERO
  section in `sort_order`. `V7` seeds `hero-2` and `hero-3` **disabled** with placeholder copy:
  a migration should not publish a headline.
- **Programmes carousel.** `programCards()` ended in `.slice(0, 3)`, so a fourth programme
  existed in the database, was editable in the admin panel, and never appeared on the homepage.
  The section capped silently at three with nothing in the UI to say so. It is a scroll-snap
  strip now, with the cards-per-view measured rather than assumed.
- **Admin.** `POST` and `DELETE` on `/admin/cms/homepage`, restricted to HERO. A new slide
  starts hidden and last; the server refuses to delete the final one.

### Fixed — links that went nowhere

The dev server serves `index.html` for every path, so a dead link returns **200** and renders the
not-found page. A 24-route `curl` sweep reporting "all 200" was therefore measuring nothing.

Comparing the route table against the URLs the product emits found five:

| Seeded URL | Correct route |
| --- | --- |
| `/our-impact` | `/impact` |
| `/reports` | `/annual-reports` |
| `/become-a-partner` | `/partner` |
| `/legal/privacy-policy` | `/privacy-policy` |
| `/legal/terms-and-conditions` | `/terms-and-conditions` |

V4 is applied everywhere, so `V6__fix_seeded_navigation_urls.sql` carries the corrections as data;
V4 is corrected too, so a fresh install seeds valid paths. The two legal paths also gained a
`/legal/:slug` route, because a navigation row is editable content and a reader may have bookmarked
the old address.

`scripts/check-routes.mjs` (and `npm run verify`) now fails on a URL that cannot reach a declared
route — verified by breaking one deliberately and watching it exit 1.

### Removed

- **An unattributed quotation on the staff sign-in panel.** It was written to fill the panel; nobody
  said it. The panel now states what it is instead. Publishing an invented voice is the same failure
  as publishing an invented statistic, whether or not the public sees it.

### Fixed

- **Responsive** — `grid-template-columns` used bare rem floors (`minmax(20rem, 1fr)`), which never
  yields a track narrower than the floor. On a 320px screen that means the track is wider than the
  container and the whole page scrolls sideways. The same bug was fixed in profile, dashboard and
  settings earlier and was still present in fourteen other files; all nineteen floors are now
  capped with `min(N, 100%)`. The admin notification dropdown had a hard-coded `20rem` width and is
  now capped against the viewport.
- **HTTP headers** — the Content-Security-Policy was a YAML folded block, so it carried a trailing
  newline; Spring Security's firewall rejects CR/LF in header values, which turned every response
  into a 500 whitelabel page. It is now a single line, and `HttpResponseIT` asserts a real 200.
- **Persistence** — `@EnableJpaAuditing` was missing, so `@CreatedDate` / `@LastModifiedDate` on
  `BaseEntity` never fired and every INSERT carried explicit nulls into NOT NULL columns. The
  first admin could not be created and the API restarted on a loop. Caught by running the
  container, not by the suite; `EntityPersistenceIT` now covers the "maps but cannot persist" gap.
- **Docker image** — the build stage ran `mvn` on a JDK-only base image with no Maven and no
  wrapper, so the image could never be built; CI hid it because the workflow installs Maven
  separately. The stage now uses `maven:3.9-eclipse-temurin-21-alpine`, and `backend.yml` gained
  an `image` job that builds the Dockerfile and asserts the jar loads, so this class of defect is
  visible rather than silent.

### Added

- **Impact metrics** (`V5__impact_metrics.sql`, `com.ngo.platform.impact`) — the homepage's headline
  numbers had no place in the data model; `DashboardService` counts published programmes and
  projects, which answers a different question. A metric is now an editorial claim with provenance:
  a required `source`, a `verified_on` date and a `published` flag. `GET /api/v1/public/impact`
  returns only metrics that are published **and** sourced **and** non-zero **and** undeleted, so an
  unsourced figure cannot reach the page. V5 seeds the four rows the homepage wants at zero and
  unpublished — four fields waiting for an editor, no number in front of a donor until somebody
  verifies it. `ImpactMetricIT` covers each condition separately.
- **Admin** — `ImpactMetricsEditorComponent` in the homepage editor: create, edit, delete, with
  source and verified-on fields. Publishing without a source is allowed (blocking the save would
  lose a half-finished entry) but the editor is told the site will hide the row, and a metric the
  public site will not show is labelled *Hidden* rather than left looking saved-and-live.
- **Home page** — rebuilt as ten data-driven blocks: hero, impact band, programmes, projects,
  campaigns, our story, stories of impact, transparency, get involved, footer. Every block is
  conditional on real API data and hides itself when empty. Photography falls back to the six
  checked-in images when the CMS has none.
- **Navigation** — hover/active state was two similar coloured pills and depended on colour alone.
  Replaced with an underline rule (grows on hover, full width when active) so the current page is
  legible without colour; the action cluster is separated by a hairline so Donate reads as its own
  decision.
- **Database** — four Flyway migrations (33 tables) covering authentication, audit, CMS, media,
  programmes, projects, campaigns, donations, volunteers, news, events, gallery, reports, inquiries,
  notifications and settings; 51 permissions across 8 modules; 8 seeded roles; 40 typed settings.
- **Backend** — 235 Java files: JWT access tokens with rotating refresh cookies, TOTP two-factor
  authentication with recovery codes, invitation and password-reset flows, role-based authorisation
  with privilege-escalation guards, append-only audit logging, jsoup rich-text sanitisation,
  magic-byte upload validation, fixed-window rate limiting, CAPTCHA abstraction, OpenAPI
  documentation, structured error responses with trace ids.
- **Donations** — manual recording (no gateway by design), PENDING → VERIFIED as the only path into
  public totals, refunds that preserve the original record, receipt numbering, CSV export, and a
  `CardDataGuard` that refuses card numbers, security codes and expiry patterns in free text.
- **Frontend** — Angular 22 standalone application: public site (32 routes), five auth screens,
  admin shell, dashboard, user/role/permission management, page editor, homepage and navigation
  editors, media library, CRUD for programmes, projects, campaigns, news, events, reports,
  donations, volunteers, gallery, inquiries, audit log, notifications and settings.
- **Accessibility** — skip links, focus management in modals, labelled form controls with
  `aria-describedby`, live regions for toasts, `data-label` mobile tables, visible focus rings.
- **Tests** — 7 backend unit suites, 1 Testcontainers schema test, 3 frontend specs (23 assertions).
- **Tooling** — Dockerfile, docker-compose, four GitHub Actions workflows, Prettier configuration.
- **Documentation** — architecture, requirements, RBAC matrix, API reference, testing, deployment,
  decisions, known issues, this changelog.

### Fixed

- **Footer printed the copyright twice.** The template rendered
  `© <year> <site name>.` and then appended the whole `footer.copyright` setting,
  which itself began with `© Karachi Education Foundation. All rights reserved.` —
  producing two © symbols and two organisation names. The year/name prefix now
  renders only when a name exists, and the seed value is just the rights sentence.
- **The seed invented an organisation identity.** `site.name`, `site.short_name`,
  `seo.default_title` and `donation.receipt_prefix` were seeded as
  "Karachi Education Foundation" / "KEF". No real organisation was ever supplied, and
  every other client-specific field (email, phone, bank details, registration
  numbers) was deliberately left empty — so seeding a name was inconsistent with the
  stated anti-fabrication rule and would have shipped a fabricated NGO identity.
  They now ship empty; the site falls back to `NGO Platform`, receipts to
  `NGO-<year>-<id>`, and the JSON-LD Organization block is omitted until a real name
  is entered.
- Frontend gated 31 admin actions on permission codes that do not exist on the server; every such
  check silently failed. Aligned with the real authorities and typed `AuthStore.can` so an unknown
  code is now a compile error.
- Backend had no `@SpringBootApplication` class and could not start.
- 37 Angular template errors that `tsc` does not report (missing pipes and components, boolean
  attribute bindings).
- Nine components read route parameters once, so navigating between two records showed stale data.
- Reports linked to a nonexistent slug route instead of the id-based download endpoint.
- Password validator tolerated three repeated characters while documenting four.

#### Found by the first real build

The backend had never been compiled. GitHub Actions compiled it, and eleven defects
surfaced that no static check had caught:

- **The application could not start.** `CampaignRepository` declared
  `countByPublishStatusAndDeletedAtIsNull`, but `Campaign` names that field `status`
  (`Project` is the one entity that calls it `publishStatus`). Spring Data refused to
  create the repository, so every integration test errored in context startup.
- **Recovery codes threw.** `TokenUtil.recoveryCode` allocated five bytes and sliced
  `substring(4, 8)`; it also mapped `Math.abs(b % 10)`, which is `-128` for one byte
  value in 256. Fixed by reading eight bytes with `Byte.toUnsignedInt`.
- `MediaController` annotated a parameter with `@RequestBody` without importing it.
- `User` declared `getRoles()` but no `setRoles()`, although `UserService` and
  `BootstrapSeeder` both call it. The setter copies into a `HashSet`, because
  `BootstrapSeeder` passes `Set.of(...)`, which is immutable.
- `MailService` built Thymeleaf contexts with a double-brace initialiser, which compiles
  only by creating an anonymous subclass of a **final** class.
- `HtmlSanitizer` set `loading="lazy"` on embedded iframes but never whitelisted the
  attribute for `iframe`, so jsoup stripped it straight back out.
- `ConfigurationContractTest.noPhantomVariables` asserted the inverse of its own intent.
  Corrected, it immediately found three real entries.
- `SchemaValidationIT.expectedTables` named six tables that have never existed, and
  omitted three that do.

### Security

- **No committed secrets in `docker-compose.yml`.** It shipped a literal `JWT_SECRET`
  and datasource password (gitleaks, correctly, objected). Both now come from the
  environment; `JWT_SECRET` has no fallback, so the prod startup validator fails loudly
  instead of signing tokens with a key published on GitHub.

- Access token held in memory only; never in `localStorage` or `sessionStorage`.
- Refresh token in an `HttpOnly`, `Secure`, `SameSite` cookie, rotated on every use.
- CSRF defence in two modes (double-submit cookie, or strict Origin allowlist for cross-site
  deployments), with Origin verification always applied.
- Rich text sanitised on write, so stored content can never be executable markup.
- `StartupSecurityValidator` refuses to boot the `staging`/`prod` profiles with a weak JWT secret, a
  wildcard CORS origin, or Turnstile selected without a secret.
- Uploads validated by magic bytes, not extension; served through an opaque key.

## [0.1.0] — unreleased

Initial build. Not yet deployed; see `PROGRESS.md` for what has been verified.

### Verified
- Migrations V1–V4 re-applied to a real PostgreSQL 16 after the seed change:
  33 tables, 8 roles, 51 permissions, 40 settings (33 public), 11 CMS pages,
  8 homepage sections — the exact values `SchemaValidationIT` asserts.
