# Requirements Specification

Derived from the client master brief. Each requirement carries an ID used in `TESTING.md` and
`PROGRESS.md`. Status legend: **✅ implemented**, **🧪 implemented + automated test**, **⏳ pending**,
**🚫 blocked externally**.

## 1. Functional requirements

### 1.1 Public website

| ID | Requirement | Status |
|----|-------------|--------|
| FR-PUB-01 | Home page with hero, impact statistics from real DB aggregates, featured programs/projects/campaigns, latest news, CTA sections | ✅ |
| FR-PUB-02 | About, Mission & Vision, Our Story, Our Team pages driven by CMS content | ✅ |
| FR-PUB-03 | Education Programs listing + detail page | ✅ |
| FR-PUB-04 | Projects listing + detail, filter by category/status | ✅ |
| FR-PUB-05 | Active Campaigns listing + detail with verified-only progress | ✅ |
| FR-PUB-06 | Success Stories listing + detail | ✅ (rendered from CMS pages — see KI-09) |
| FR-PUB-07 | Our Impact page with aggregate statistics | ✅ |
| FR-PUB-08 | Volunteer With Us page with validated application form + CAPTCHA | ✅ |
| FR-PUB-09 | Become a Partner page with partner inquiry form | ✅ |
| FR-PUB-10 | News listing + article detail, category filter, search | ✅ |
| FR-PUB-11 | Events listing + detail | ✅ |
| FR-PUB-12 | Gallery with albums and lightbox | ✅ |
| FR-PUB-13 | Annual Reports page listing downloadable published reports | ✅ |
| FR-PUB-14 | Financial Transparency page with published transparency documents | ✅ |
| FR-PUB-15 | Donation Information page (bank transfer instructions from settings, no gateway) | ✅ |
| FR-PUB-16 | Contact Us page with validated form + CAPTCHA | ✅ |
| FR-PUB-17 | Privacy Policy and Terms & Conditions rendered from CMS-managed legal pages | ✅ |
| FR-PUB-18 | Global navigation and footer editable through CMS | ✅ |
| FR-PUB-19 | SEO: per-page title/description/OG/Twitter metadata, canonical URL, JSON-LD organization schema | ✅ |
| FR-PUB-20 | `robots.txt` + JSON-LD organisation/article/breadcrumb structured data | ✅ |
| FR-PUB-21 | `sitemap.xml` generation | ⏳ static SPA; requires build-time generation from published slugs |

### 1.2 Authentication & security

| ID | Requirement | Status |
|----|-------------|--------|
| FR-AUTH-01 | Admin login with email + password, generic error messages | 🧪 |
| FR-AUTH-02 | Server-side CAPTCHA verification (Cloudflare Turnstile), secret key backend-only | 🧪 |
| FR-AUTH-03 | Risk-based CAPTCHA: challenge only after risk signal (failed attempts) or when always-on policy is enabled | ✅ |
| FR-AUTH-04 | Argon2id password hashing (BCrypt fallback verifier for legacy hashes) | 🧪 |
| FR-AUTH-05 | Short-lived JWT access token (15 min) held in memory by the SPA | 🧪 |
| FR-AUTH-06 | Refresh token in `HttpOnly; Secure; SameSite=Strict` cookie, rotated on every use | 🧪 |
| FR-AUTH-07 | Refresh token reuse detection → whole session family revoked + audit event | 🧪 |
| FR-AUTH-08 | CSRF double-submit protection for cookie-based refresh/logout endpoints | 🧪 |
| FR-AUTH-09 | TOTP 2FA: enrol, confirm, verify at login, disable with password + current code, recovery codes | 🧪 |
| FR-AUTH-10 | Failed-login tracking with progressive delay and temporary lockout | 🧪 |
| FR-AUTH-11 | Email verification tokens and password reset tokens (hashed at rest, single-use, expiring) | 🧪 |
| FR-AUTH-12 | Session listing and revocation (individual + all) | 🧪 |
| FR-AUTH-13 | Login history for the current user and for admins per user | 🧪 |
| FR-AUTH-14 | Re-authentication (password confirmation) required for sensitive operations | ✅ |
| FR-AUTH-15 | Admin invitation flow with one-time token | ✅ |

### 1.3 Users, roles, permissions

| ID | Requirement | Status |
|----|-------------|--------|
| FR-RBAC-01 | Seeded roles: SUPER_ADMIN, ADMIN, CONTENT_MANAGER, PROJECT_MANAGER, VOLUNTEER_MANAGER, FINANCE_MANAGER, EDITOR, VIEWER | 🧪 |
| FR-RBAC-02 | Granular permissions (module-scoped: `VIEW_PROJECT`, `MANAGE_PROJECT`, `MANAGE_USERS`, …) | 🧪 |
| FR-RBAC-03 | Custom role creation/editing, permission assignment, `SYSTEM` roles protected from deletion | 🧪 |
| FR-RBAC-04 | Backend `@PreAuthorize` on every admin endpoint | 🧪 |
| FR-RBAC-05 | Privilege-escalation guard: a user may only grant roles/permissions they hold | 🧪 |
| FR-RBAC-06 | Last active SUPER_ADMIN cannot be deactivated, locked, deleted or de-roled | 🧪 |
| FR-RBAC-07 | Admin navigation and widgets filtered by permission | ✅ |
| FR-USER-01 | User CRUD, search, filter by role/status, sort, paginate | ✅ |
| FR-USER-02 | Activate, deactivate, suspend, lock, unlock, force-password-change, reset password | ✅ |
| FR-USER-03 | Role assignment/revocation | ✅ |
| FR-USER-04 | CSV export gated by `EXPORT_USERS` | ✅ |
| FR-USER-05 | Password hashes and secrets never serialized | 🧪 |

### 1.4 Business modules

| ID | Requirement | Status |
|----|-------------|--------|
| FR-CMS-01 | Pages with TipTap-style rich text, slug, status (DRAFT/PUBLISHED/ARCHIVED), SEO fields, publish scheduling | ✅ |
| FR-CMS-02 | Homepage sections (ordered, typed, toggleable) | ✅ |
| FR-CMS-03 | Site settings (branding, contact, social, bank/transfer instructions, SEO defaults) | ✅ |
| FR-MEDIA-01 | Media library: upload, sniffed content-type validation, random filenames, alt text, categories, delete guard | 🧪 |
| FR-PRJ-01 | Projects CRUD, categories, status, publish | ✅ |
| FR-PRG-01 | Programs CRUD, publish | ✅ |
| FR-CAM-01 | Campaigns CRUD, goal amount, dates, status; progress = verified donations only | 🧪 |
| FR-DON-01 | Manual donation ledger: donor, amount, method, reference, status (PENDING/VERIFIED/REJECTED/REFUNDED) | ✅ |
| FR-DON-02 | Donor privacy: public API never exposes donor identity | 🧪 |
| FR-DON-03 | Donation CSV export + reports, gated by `VIEW_FINANCIALS` | ✅ |
| FR-VOL-01 | Volunteer application public form → admin review (approve/reject) → volunteer record | ✅ |
| FR-NEWS-01 | News articles: categories, tags, publish, scheduling, SEO | ✅ |
| FR-EVT-01 | Events: date/location, publish, registration info | ✅ |
| FR-GAL-01 | Gallery albums + images, captions, publishing | ✅ |
| FR-REP-01 | Reports & transparency documents with download endpoints | ✅ |
| FR-INQ-01 | Contact/partner inquiries: status tracking, internal notes, spam protection | ✅ |
| FR-AUD-01 | Immutable audit log for security + admin actions, filterable, export forbidden for normal admins | ✅ |
| FR-NOT-01 | In-app notifications for staff on new inquiries/applications | ✅ |
| FR-DASH-01 | Dashboard with real counts, recent activity from audit log, pending work queue | ✅ |

### 1.5 Non-functional

| ID | Requirement | Status |
|----|-------------|--------|
| NFR-01 | Responsive 320 px → 2560 px, no horizontal overflow | ✅ |
| NFR-02 | WCAG 2.2 AA target: semantics, labels, focus visible, contrast, reduced motion | ✅ |
| NFR-03 | API pagination on all collections; DB indexes on filter/sort columns | ✅ |
| NFR-04 | Security headers: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, frame-ancestors | ✅ |
| NFR-05 | Strict CORS allowlist, no credentials with wildcard | 🧪 |
| NFR-06 | Rate limiting on public form + auth endpoints | 🧪 |
| NFR-07 | No JPA entity serialization; DTOs only | ✅ |
| NFR-08 | Environment-driven configuration, no secrets in source | ✅ |
| NFR-09 | Individually buildable frontend and backend | ✅ |
| NFR-10 | OpenAPI documentation for every endpoint | ✅ |

## 2. Acceptance criteria

The project is only "complete" when: frontend builds, backend builds, PostgreSQL + Flyway migrations run,
public site renders, admin auth + 2FA + RBAC work, all business modules persist through the API,
automated tests pass in CI, security scanning runs green (or findings documented), and all documentation
files are current. See `docs/PROGRESS.md` § Verification Log for the executed evidence.
