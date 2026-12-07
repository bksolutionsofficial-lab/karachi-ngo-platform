# NGO Platform

A configurable website and administration platform for a small education NGO: a public site driven
entirely by CMS content, and an admin panel for the staff who run it.

Built for an organisation that needs a credible public presence and a workflow it can actually
operate — not a marketing site pretending to be a product, and not an enterprise suite nobody will
learn.

> **Status:** feature-complete, and both halves build green in CI —
> `mvn verify` (115 unit tests, 6 Testcontainers integration tests against PostgreSQL 16),
> `ng build`, `ng test` (23 tests), Prettier, OWASP dependency audit, gitleaks and both
> CodeQL analyses. What is still unverified is narrower: no browser has rendered the admin
> screens and no deployment has been run. See [`docs/PROGRESS.md`](docs/PROGRESS.md) for the
> evidence and [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) for the gaps.

---

## What it does

**Public site** — home page with real aggregated statistics, programmes, projects, campaigns, news,
events, gallery, annual reports, financial transparency, volunteer application, contact, and any
number of CMS-managed pages including the legal ones. Navigation, homepage sections and branding are
all editable without a deployment.

**Admin panel** — role-based access across 51 permissions, a page editor with rich text and media
picking, homepage and navigation builders, a media library, CRUD for every content type, donation
recording and reconciliation, volunteer applications and register, an inquiry inbox, an append-only
audit log, and typed website settings.

**Deliberately absent** — no payment gateway. Donations are recorded by staff after a bank transfer,
because a half-integrated gateway is worse than an honest manual process. See
[ADR-002](docs/DECISIONS.md).

## Technical shape

| | |
|---|---|
| Frontend | Angular 22, standalone components, signals, OnPush everywhere |
| Backend | Spring Boot 3.5, Java 21, PostgreSQL 16 |
| Auth | JWT access token (15 min, memory only) + rotating HttpOnly refresh cookie; TOTP 2FA |
| Data | Flyway migrations, hand-written SQL, `ddl-auto: validate` |
| Files | Local volume or any S3-compatible bucket; magic-byte validation |
| Tests | JUnit 5 + AssertJ + Testcontainers; Vitest for the frontend |

## Running it

Prerequisites: Node 22, JDK 21, Maven, Docker.

```bash
# 1. Database and API
docker compose -f infrastructure/docker/docker-compose.yml up -d --build

# 2. Frontend (hot reload)
cd frontend
npm ci
npm start           # http://localhost:4200
```

Sign in at <http://localhost:4200/admin/login> with `admin@ngo.local` /
`ChangeMe-Local-Only-1!` — a local-only seeded administrator you are forced to change on
first sign-in. The API applies migrations on start.

Laptop instructions, both the Docker path and a manual `mvn spring-boot:run` path, plus what
to click and how to fix the usual failures: [`docs/RUNNING_LOCALLY.md`](docs/RUNNING_LOCALLY.md).

Deployment, including the free-tier path: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Verifying a change

```bash
cd backend  && mvn -B verify                  # unit + Testcontainers integration tests
cd frontend && npx ng build                   # the real compile gate (type-checks templates)
cd frontend && npx ng test --watch=false      # unit tests
```

`tsc --noEmit` is **not** sufficient for the frontend: it does not type-check Angular templates. This
distinction is not academic — 37 template errors once hid behind a green `tsc` run.

## Documentation

| File | Contents |
|---|---|
| [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) | The operating manual — read this first |
| [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md) | Functional and non-functional requirements with status |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Modules, layers, request lifecycle, data model |
| [`docs/RBAC_MATRIX.md`](docs/RBAC_MATRIX.md) | All 51 permissions and what each seeded role holds |
| [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) | Every endpoint, authority and error code |
| [`docs/RUNNING_LOCALLY.md`](docs/RUNNING_LOCALLY.md) | Run it on your laptop: Docker path, manual path, what to click |
| [`docs/TESTING.md`](docs/TESTING.md) | What each test layer proves and the manual checklist |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Deployment topology, environment variables, first run |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Twelve ADRs with the rejected alternatives |
| [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md) | Every real limitation, with its impact stated |
| [`docs/PROGRESS.md`](docs/PROGRESS.md) | Verification log — commands run and their output |
| [`docs/CHANGELOG.md`](docs/CHANGELOG.md) | What changed |

## Making it yours

Nothing in the code assumes a specific organisation. The name, logo, colours, contact details, bank
details and legal identifiers are settings — change them in **Admin ▸ Settings**. The four sample CMS
pages and the seeded gallery are labelled `[Sample]` and are meant to be replaced.

To rebrand a fork: update the settings, replace `frontend/public/favicon.ico`, and adjust the default
palette in `frontend/src/styles/_tokens.scss`. No source file contains the organisation's name.

## Licence

See [`LICENSE`](LICENSE).
