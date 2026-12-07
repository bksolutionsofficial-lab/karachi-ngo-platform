# Project Context — Karachi Education NGO Platform

> **This file is the durable project memory.** Any future development session must read this file and
> `PROGRESS.md` before touching code. Chat history is not a source of truth.

## 1. What this project is

A complete, production-oriented website **and** administration platform for an education-focused NGO
operating in Karachi, Pakistan. It is a real client engagement: the platform must be secure,
maintainable, responsive and professionally presented.

The platform consists of:

| Part | Purpose |
|------|---------|
| **Public website** | 21 public content pages (home, about, programs, projects, campaigns, success stories, impact, volunteer, partner, news, events, gallery, reports, financial transparency, donation info, contact, legal). Editorial content is served by the backend CMS, never hardcoded. |
| **Admin panel** | Separate, guarded application shell for NGO staff: dashboard, user/role/permission management, CMS, media library, business modules (projects, programs, campaigns, donations, volunteers, news, events, gallery, reports), inquiries, notifications, audit logs, website settings, security settings. |
| **Backend API** | Spring Boot modular monolith exposing a versioned REST API, JWT access tokens + rotating refresh cookies, dynamic RBAC, CAPTCHA verification, TOTP 2FA, audit logging. |

## 2. Client information policy (IMPORTANT)

The NGO's real identity has **not** been supplied. Therefore:

- All branding is **configurable** through the `WEB_SETTINGS`-style settings API and admin UI.
- The organisation name is **not seeded at all**. `site.name`, `site.short_name`,
  `seo.default_title` and `donation.receipt_prefix` ship empty; the public site falls back to the
  neutral `NGO Platform` label and receipts to `NGO-<year>-<id>` until an administrator fills them
  in. Inventing a registered name would be the most misleading thing the seed could do
  (`docs/KNOWN_ISSUES.md` KI-10 tracks this).
- **No** registration numbers, addresses, phone numbers, emails, bank details, financial figures,
  beneficiary statistics or impact claims have been invented. Sample editorial content in the seed
  migration is marked with `[Sample]` and is only there so the CMS can be demonstrated; it is
  replaceable from the admin panel and must be replaced before any public launch.
- Donation records exist as an offline/manual ledger only. **No payment gateway is integrated.**
  An unverified donation never counts towards a campaign total.
- When real client data arrives, the single source of truth is the admin panel (Website Settings,
  Financial Transparency, Reports) — no code change should be required for branding.

## 3. Actors

| Actor | Description | Authentication |
|-------|-------------|----------------|
| Visitor | Anonymous public user | None |
| Applicant | Submits volunteer application / contact inquiry | None (CAPTCHA protected) |
| Staff user | Admin-panel user with one or more roles | Email + password (+ TOTP 2FA) |
| Super Admin | Irreducible privileged role; cannot be deactivated or stripped if last one | Same, 2FA enforced |

## 4. Guiding constraints

1. **Money is never assumed.** Donation success requires an explicit `VERIFIED` state set by a user
   holding `MANAGE_DONATIONS`. No card data is ever stored.
2. **Authorization lives on the server.** Angular route guards are UX only.
3. **No fake statistics.** Dashboard numbers come from real aggregate queries.
4. **No secrets in the repo.** Everything is environment-variable driven with `.env.example` placeholders.
5. **No TODO placeholders for required features.** Blockers go to `docs/KNOWN_ISSUES.md` instead.
6. **Never render data the API did not supply.** If a statistic, total or chart has no source, hide
   the section. A plausible-looking invented figure is worse than an empty space — see ADR-011.
6. **Every schema change is a Flyway migration.** Hibernate never runs `ddl-auto=update`.

## 5. Non-goals (explicitly out of scope for this iteration)

- Online payment processing (deliberately deferred until client + provider approval).
- Multi-tenant / multi-NGO support.
- Native mobile apps.
- Realtime chat or websockets.
- Public user accounts (donor portal) — donations are recorded by staff.

## 6. Technology decisions at a glance

See `docs/DECISIONS.md` for the full ADR list. Summary:

- **Frontend:** Angular 22 (standalone components, signals, zoneless), SCSS design system, lazy routes,
  functional guards/interceptors, Vitest unit tests, Playwright E2E.
- **Backend:** Java 21, Spring Boot 3.5.x, Spring Security 6, Spring Data JPA + Hibernate, Flyway,
  PostgreSQL, Maven, springdoc-openapi, JJWT.
- **Architecture:** modular monolith — one deployable, packages per business module, transaction
  boundaries at service layer, DTO-only API surface.
- **Infrastructure:** Docker Compose for local dev, GitHub Actions CI, container-based deployment.

## 7. Repository layout

```
karachi-ngo-platform/
├── frontend/            Angular application (independently buildable)
├── backend/             Spring Boot application (independently buildable)
├── docs/                Living project documentation and project memory
├── infrastructure/      docker/, deployment/, scripts/
└── .github/workflows/   CI: frontend, backend, security scanning
```

Frontend and backend share **no build tooling**; the only contract between them is the REST API
documented in `docs/API_DOCUMENTATION.md` and the OpenAPI spec at `GET /v3/api-docs`.

## 8. How to resume work

1. `git status` — confirm a clean or understood working tree.
2. Read this file, then `docs/PROGRESS.md`, then `docs/KNOWN_ISSUES.md`.
3. Read `docs/ARCHITECTURE.md` + the module you are about to touch.
4. Run the verification commands in `docs/TESTING.md` before and after changes.
5. Update `PROGRESS.md`, `CHANGELOG.md` and `KNOWN_ISSUES.md` when you finish.
