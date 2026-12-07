# Architecture

## 1. System context

```
┌──────────────┐        HTTPS/JSON        ┌────────────────────────────┐        JDBC        ┌────────────┐
│  Browser     │ ───────────────────────► │  Spring Boot API           │ ─────────────────► │ PostgreSQL │
│  Angular 22  │ ◄─────────────────────── │  modular monolith          │ ◄───────────────── │ 16         │
│  (public +   │   HttpOnly refresh cookie│  Java 21 / Boot 3.5        │      Flyway        └────────────┘
│   /admin)    │                          │                            │
└──────────────┘                          │  ┌──────────────────────┐  │        ┌─────────────────────┐
                                          │  │ Storage abstraction  │──┼──────► │ Local disk (dev)     │
                                          │  └──────────────────────┘  │        │ S3-compatible (prod) │
                                          │  CAPTCHA verifier (HTTP)   │        └─────────────────────┘
                                          │  SMTP mail sender (async)  │
                                          └────────────────────────────┘
```

One deployable backend. One static frontend build. The frontend never talks to the database,
never sees secrets, and never makes authorization decisions the server trusts.

## 2. Backend architecture

**Style:** modular monolith. Each business capability is a vertical package with the same internal
shape, so a module can later be extracted without archaeology.

```
com.ngo.platform
├── config/            Cross-cutting Spring configuration (CORS, OpenAPI, Jackson, async, storage)
├── security/          SecurityFilterChain, JWT filter/service, Argon2 encoders, CSRF, rate limiting,
│                      CAPTCHA verifier, current-user resolution, method security
├── common/            ApiResponse envelope, PageResponse, BaseEntity, enums, utilities
├── exception/         Domain exceptions + @RestControllerAdvice producing RFC-7807-ish error bodies
├── audit/             AuditLog entity, AuditService, async writer, admin query API
├── auth/              Login, refresh, logout, 2FA, password reset, email verification, sessions
├── user/              User aggregate, staff user management, invitations, login history
├── role/              Role aggregate + role CRUD
├── permission/        Permission registry + CRUD
├── cms/               Pages, homepage sections, navigation, site settings
├── media/             Media library + storage abstraction
├── program/           Education programs
├── project/           Projects + categories
├── campaign/          Campaigns (+ verified donation progress projection)
├── donation/          Donation ledger, donors, exports, reporting
├── volunteer/         Volunteer applications → volunteers
├── news/              Articles + categories
├── event/             Events
├── gallery/           Albums + items
├── report/            Annual reports + transparency documents
├── inquiry/           Contact / partnership inquiries
├── notification/      In-app staff notifications
└── settings/          Global site & security settings
```

Per-module internal layout:

```
<module>/
├── <Entity>.java            JPA entity (extends BaseEntity where applicable)
├── <Entity>Repository.java  Spring Data repository
├── <Entity>Service.java     Business rules + @Transactional boundary
├── <Entity>Controller.java  Public and/or admin REST controller
├── <Entity>Mapper.java      Entity → DTO mapping (static methods, no reflection magic)
└── dto/                     Request/response records with Bean Validation
```

### Layer rules

1. Controllers never touch repositories; they call services.
2. Services own transactions; cross-module calls go through the other module's **service**, not its repository.
3. Entities never leave the service layer — responses are DTOs (records).
4. Validation is declarative (`@Valid`, Bean Validation) plus explicit business validation in services.
5. Every admin endpoint carries `@PreAuthorize("hasAuthority('<PERMISSION>')")`.
6. Audit events are written through `AuditService`, which is `REQUIRES_NEW` so a rolled-back business
   transaction still records the attempt where appropriate (e.g. failed login).

### Error contract

All errors return:

```json
{
  "timestamp": "2026-01-01T00:00:00Z",
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "Request validation failed",
  "path": "/api/v1/admin/projects",
  "fieldErrors": [{ "field": "title", "message": "must not be blank" }],
  "traceId": "a1b2c3"
}
```

Internal exception messages/stack traces are never returned; they are logged with the trace id.

## 3. Frontend architecture

Angular 22, **zoneless**, standalone components, signals for state, functional guards/interceptors,
lazy `loadChildren` route groups.

```
src/app
├── core/            Singletons: auth store + service, guards, interceptors, API client, models,
│                    layout (public shell, admin shell), theme service, SEO service
├── shared/          Presentational + form components (buttons, cards, dialogs, toasts, pagination,
│                    skeleton, empty state, editor), directives, pipes, validators
├── public/          Public site feature routes (13 route groups, 21 pages)
└── admin/           Admin feature routes (dashboard + 17 modules)
```

### Auth state flow

```
Login form ──► POST /api/v1/auth/login ──► { accessToken, user } + Set-Cookie: refresh_token
                                   │
        AuthStore (signals) ◄──────┘   access token kept in memory only
                                   │
API calls ──► authInterceptor adds `Authorization: Bearer …`
                                   │
401 ──► refreshInterceptor ──► POST /api/v1/auth/refresh (cookie + X-XSRF-TOKEN)
                                   │ success: retry once with new token
                                   │ failure: clear store, redirect /admin/login?reason=expired
```

* Access token: memory only (never `localStorage`).
* Refresh token: backend `HttpOnly` cookie, never readable by JS.
* CSRF: backend issues `XSRF-TOKEN` cookie (readable), Angular sends `X-XSRF-TOKEN` header; the
  backend validates it for **cookie-authenticated** endpoints only (refresh/logout).
* Permissions are read from the login response and used **only** to hide UI; the API re-checks everything.

### Design system

SCSS with CSS custom properties so the admin can change brand colors at runtime (settings API →
`:root` variables). Tokens: color ramps, spacing scale, radii, shadows, typography scale, motion.
Components are consumed from `shared/` — no ad-hoc styling per page.

## 4. Data flow examples

**Publishing a page**
`PATCH /api/v1/admin/cms/pages/{id}/publish` → guard `hasAuthority('PUBLISH_PAGE')` → service sets
status/`publishedAt` → `AuditService.record(CONTENT_PUBLISHED)` → public cache region evicted →
public `GET /api/v1/public/pages/{slug}` now returns it.

**Recording a donation**
`POST /api/v1/admin/donations` (status forced to `PENDING`) → finance user verifies via
`PATCH /{id}/verify` (`MANAGE_DONATIONS`) → only `VERIFIED` donations are summed into
`CampaignPublicView.raisedAmount`. Public campaign API exposes amount/goal/percent and **never** donor
identity.

**Volunteer application**
Public `POST /api/v1/public/volunteer-applications` (CAPTCHA + rate limit) → stored `PENDING` →
notification created for users holding `MANAGE_VOLUNTEERS` → admin approves → volunteer record created
+ audit entry.

## 5. Security architecture (summary — full detail in SECURITY.md)

* Stateless access tokens (15 min) + stateful refresh sessions (hashed token, family id, rotation).
* Argon2id password hashing (parameters from OWASP cheat sheet), automatic rehash on login when params change.
* CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`, `Cross-Origin-*` policies.
* Rate limiter (token bucket, per IP+route) for `/auth/*` and public form POSTs.
* Upload pipeline: extension allowlist + magic-byte sniffing + size cap + random name + storage outside webroot.
* Audit log table is append-only from the application's perspective (no update/delete endpoints).

## 6. Deployment topology

| Environment | Frontend | Backend | DB |
|-------------|----------|---------|----|
| Local | `ng serve` :4200 | `mvn spring-boot:run` :8080 | Docker `postgres:16-alpine` |
| CI | `ng build` | `mvn verify` + Testcontainers | service container |
| Test/demo | Cloudflare Pages (static, SPA fallback) | Render / Railway / Fly.io Docker image | Managed PostgreSQL free tier |
| Production | CDN/static host | Container (≥1 vCPU, ≥1 GB) behind TLS | Managed PostgreSQL with PITR |

`docs/DEPLOYMENT.md` contains the concrete, verified instructions and the honest cost/limitation notes.
