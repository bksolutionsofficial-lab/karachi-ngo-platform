# Testing

The project is honest about what is verified and what is not. This file records the commands, what
each layer proves, and the gaps that remain.

## Quick reference

```bash
# Backend — unit tests only (no Docker needed)
cd backend && mvn -B test

# Backend — everything, including Testcontainers integration tests
cd backend && mvn -B verify

# Frontend — unit tests
cd frontend && npx ng test --watch=false

# Frontend — the real compile gate (type-checks templates and component styles)
cd frontend && npx ng build
```

## What each layer proves

### `ng build` — the gate that matters most

Plain `tsc` does **not** parse Angular templates, check `styleUrl` files exist, or verify that
`imports: [...]` contains the components a template actually uses. During development this let 37
template errors accumulate undetected: missing `DatePipe` on timestamp rows, `app-page-header` used
without importing it, a string passed to a boolean-only input. `ng build` catches all of them.

Treat a green `ng build` as the minimum bar for "the frontend compiles".

### Frontend unit tests (Vitest)

| Spec | Covers |
|---|---|
| `core/services/api.service.spec.ts` | Base URL prefixing, `withCredentials` on every call, query-parameter elision (`null`, `undefined` and `''` dropped; `0` kept), text vs JSON response handling, error propagation. |
| `shared/validators/password.validators.spec.ts` | The client-side policy: 12 characters, four character classes, repeated-character rule, common-password list, confirmation match, and that empty input is left to the `required` validator. |
| `core/auth/permission-catalogue.spec.ts` | The permission catalogue: 51 unique codes, no invented `CREATE_*`/`EDIT_*` codes, every data module has a view permission, roles match the seed. |

Run with `npx ng test --watch=false`. The builder is `@angular/build:unit-test` with Vitest and
jsdom; no zone.js and no `TestBed` boilerplate needed for pure unit tests.

### Backend unit tests (JUnit 5 + AssertJ)

| Test | Covers |
|---|---|
| `common/HtmlSanitizerTest` | Stored XSS: script tags, event handlers, `javascript:` hrefs, SVG payloads, iframe allowlisting. Plus what must *survive*: headings, lists, blockquotes, `rel="noopener"` on `target="_blank"`. |
| `security/TokenUtilTest` | 256-bit tokens are URL-safe and never repeat across 5 000 draws; recovery codes match `xxxx-xxxx`; SHA-256 is deterministic; constant-time comparison agrees with equality. |
| `security/JwtServiceTest` | Claims round-trip; wrong key, tampered payload, expired token, wrong issuer and garbage input all yield `null` rather than an exception or a half-trusted principal. |
| `security/RateLimiterTest` | Fixed-window budget, per-client isolation, per-scope isolation, window expiry, and that `enabled: false` really disables it. |
| `donation/CardDataGuardTest` | Card numbers in any grouping, security codes and expiry patterns are rejected; realistic bank references (IBFT, cheque numbers, `SCB-4471-2298`) are not. |
| `donation/DonationStatusTest` | The four statuses, and that no card payment method exists. |
| `volunteer/VolunteerStatusTest` | Lifecycle: decisions are terminal, withdrawn is not reviewable, only approval creates a volunteer. |
| `settings/SettingValueSanitizerTest` | Type-driven normalisation: booleans, digit extraction, hex colours (CSS injection rejected), URL allowlisting (`javascript:`, `data:`, protocol-relative rejected), email shape, tag stripping that leaves `5 < 10` intact. |

### Backend integration tests (Testcontainers)

`platform/SchemaValidationIT` extends `PostgresIntegrationTestBase`, which starts
`postgres:16-alpine`. It asserts:

- the Spring context starts with `ddl-auto: validate`, so every entity maps to a real column;
- all four migrations apply, with no failed entries in `flyway_schema_history`;
- all 33 expected tables exist;
- the seed produced 8 roles and 51 permissions;
- no user exists before bootstrap seeding (so a fresh deployment cannot be accessed with a
  guessed default account);
- 40 settings are seeded, the branding keys are public, and the security keys are not.

This is the only test that needs Docker. It runs in CI on every push to `main`.

## Deliberate gaps

These are known and recorded rather than hidden:

| Gap | Why | Consequence |
|---|---|---|
| No end-to-end browser tests | Playwright was evaluated but adds a large, slow dependency for a project of this size | Sign-in, upload and editor flows are verified manually; see the checklist below |
| No coverage threshold | A percentage target invites tests written to satisfy it | Coverage is reviewed, not enforced |
| No load testing | The target deployment is a single instance serving a small team | Rate limiter and pagination behaviour are unit-tested instead |
| No accessibility automation | axe-core would be a valuable addition | Landmarks, focus order, labels and contrast were checked by hand |
| Integration tests need Docker | Testcontainers cannot run in every environment | `mvn test` is the fallback; the schema assertions then do not run |

## Manual verification checklist

Run against a seeded local database before a release:

1. **Sign-in** — wrong password five times locks the account for 15 minutes; the message does not
   reveal whether the email exists.
2. **2FA** — enrol, sign out, sign in with a code; a reused code is rejected.
3. **Session refresh** — leave a tab idle past the access-token lifetime and interact; the request
   succeeds after a silent refresh. Revoke the session in another tab and the next request
   redirects to sign-in.
4. **Permissions** — sign in as `EDITOR`; the Publish buttons are absent, and calling the publish
   endpoint directly returns 403.
5. **Donations** — record a donation, verify it, confirm it is now immutable (the edit route
   returns 422), record a refund, and confirm the public total drops.
6. **Card data** — paste a 16-digit number into the reference field; the request is refused with a
   clear message.
7. **Uploads** — upload a 12 MB file (refused), a renamed `.exe` (refused), and a large JPEG
   (accepted, re-encoded if configured).
8. **Rich text** — paste content from a browser page and from a Word document; formatting survives,
   scripts and styles do not.
9. **Accessibility** — navigate the admin shell by keyboard alone; every control is reachable, the
   focus ring is visible, and the mobile table exposes its column labels.

## CI

`.github/workflows/` runs:

- **backend** — `mvn -B verify` against a PostgreSQL service container;
- **frontend** — `npm ci`, `npx ng build`, `npx ng test --watch=false`.

Both must pass before a pull request is mergeable.
