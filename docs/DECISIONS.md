# Architectural Decisions

Each decision is recorded with the alternative that was rejected and the condition that would make
us revisit it. Decisions are not revisited casually — the point of writing them down is that a future
contributor can see what was already considered.

---

## ADR-001 — Monolith, not microservices

**Decision.** One Spring Boot application, one Angular SPA, one database.

**Why.** The domain is small (content, donations, volunteers, users) and the team maintaining it is
smaller. Microservices would multiply deployment surfaces, tracing requirements and failure modes
without buying anything: the modules already communicate in-process and share a transaction where
that matters (approving an application creates a volunteer record atomically).

**Rejected.** Service-per-domain with an API gateway.

**Revisit if.** A module needs to scale or deploy independently (e.g. media processing), or a second
consumer with a genuinely different availability profile appears.

---

## ADR-002 — No payment gateway; manual donation recording

**Decision.** Donations are recorded by finance staff after a bank transfer is confirmed. There is no
card form, no gateway SDK, and no cardholder data anywhere in the system.

**Why.** The organisation cannot obtain a payment-gateway merchant account for a demonstration
platform, and a half-integrated gateway would be worse than none: it would create the impression that
money is being captured while nothing was. Manual recording is honest — the public donation page
points to bank details and states plainly that online payment is not enabled.

A PENDING → VERIFIED transition performed by a human is the *only* path into published totals. That
one rule makes every number on the transparency pages auditable.

**Rejected.** Stripe/JazzCash test-mode integration; a "pledge" form presented as a donation.

**Revisit if.** The organisation obtains a merchant account. The `Donation` entity is designed so a
gateway reference can be added without reshaping it.

---

## ADR-003 — Access token in memory, refresh token in an HttpOnly cookie

**Decision.** The 15-minute access token lives in a JavaScript variable and nowhere else. The 14-day
refresh token is an `HttpOnly`, `Secure`, `SameSite` cookie scoped to `/api/v1/auth`.

**Why.** An XSS payload cannot read a variable that only exists in the current closure during a
request, and it cannot read an `HttpOnly` cookie at all. The alternative — storing tokens in
`localStorage` — would make any XSS immediately equivalent to permanent account takeover.

The cost is a page reload relying on the refresh cookie to restore the session, which is why
`AuthService.restoreSession` exists and why the app shows a brief restoring state on load.

**Rejected.** `localStorage` tokens (simple, and indefensible).

**Revisit if.** Never for the "store the access token" half. The refresh half may move to a
same-site-cookie rotation scheme with reuse detection — which is largely what is implemented already.

---

## ADR-004 — Coarse-grained permissions (`MANAGE_X`, not `CREATE_X`)

**Decision.** 51 permission codes, grouped by module, with `VIEW_*`, `MANAGE_*` and `PUBLISH_*`
variants. No `CREATE_*`, `EDIT_*` or `DELETE_*`.

**Why.** Publishing is a distinct capability from editing (an editor writes, a manager publishes), so
it earns its own code. Distinguishing create from edit from delete does not: in practice the same
role does all three, and the extra codes quadruple the matrix, the seed data and the places a typo can
hide.

**Consequence.** The frontend once invented `CREATE_USER`, `EDIT_NEWS` and 29 other codes that did
not exist on the server; the buttons those codes guarded were invisible to everyone. That bug is why
`PermissionCode` is now a union type and why `permission-catalogue.spec.ts` asserts the catalogue.

**Rejected.** Fine-grained CRUD permissions; ABAC policies.

**Revisit if.** A role genuinely needs create-but-not-delete on the same entity.

---

## ADR-005 — Hand-written SQL migrations, validated at startup

**Decision.** Flyway with four hand-written migrations. Hibernate runs with `ddl-auto: validate`.

**Why.** Generated schema hides the decisions that matter: which index exists, which constraint is
deferred, how a timestamp column is typed. Writing the SQL makes those decisions reviewable, and
`validate` makes any drift between the SQL and the entities fail at startup rather than at the first
query against a column that was renamed in only one place.

**Rejected.** `ddl-auto: update` (silently destructive, never drops anything, masks drift).

**Revisit if.** Never. This is a floor, not a preference.

---

## ADR-006 — Testcontainers with real PostgreSQL, not H2

**Decision.** Integration tests run against `postgres:16-alpine` in a container.

**Why.** The schema uses `TIMESTAMPTZ`, check constraints, partial unique indexes and text columns
holding enum values. H2 accepts a different subset of that, so a green H2 suite proves remarkably
little about the migration that will actually run in production.

**Cost.** Docker is required for `mvn verify`. `mvn test` still runs the unit suites without it.

**Rejected.** H2 in PostgreSQL compatibility mode; an embedded Postgres binary.

---

## ADR-007 — `ng build` as the compile gate, not `tsc`

**Decision.** CI runs `npx ng build` and `npx ng test`; nobody treats `tsc --noEmit` as proof the
frontend compiles.

**Why.** Angular compiles templates, not just TypeScript. `tsc` does not notice a missing `DatePipe`
for `{{ x | date }}`, an unimported `<app-page-header>`, a `styleUrl` pointing at a file that does not
exist, or a string bound to a boolean-only input. During development all of those accumulated — 37
template errors — while `tsc` reported a clean build.

**Rejected.** A custom script that greps for common mistakes (fragile; would have missed most of them).

---

## ADR-008 — Sanitise rich text on write, not on read

**Decision.** `HtmlSanitizer` runs before content is stored. The database never contains executable
markup.

**Why.** Sanitising on read means every consumer must remember to do it — the public page, the RSS
feed, a future export, a preview pane. One forgotten call is an XSS. Sanitising on write means the
data is safe by construction and the cost is paid once.

**Rejected.** Sanitise on render; trust the editor because authoring is privileged.

**Revisit if.** Never. Stored content is the highest-risk surface precisely because it is trusted.

---

## ADR-009 — In-memory rate limiting behind the CDN

**Decision.** A fixed-window limiter in a `ConcurrentHashMap`, plus the hosting platform's own limits.

**Why.** The target deployment is a single instance for a small team. A Redis dependency would add an
operational component, a failure mode and a bill to solve a problem the application does not yet have.

**Known limitation.** Horizontally scaling the API would let each instance enforce its own budget.
This is recorded in `KNOWN_ISSUES.md` rather than hidden.

**Revisit if.** More than one instance runs behind the load balancer.

---

## ADR-010 — Soft delete for content, hard delete for nothing

**Decision.** Content rows carry `deleted_at`. Queries filter on it. There is no `DELETE` that removes
a content row.

**Why.** A CMS is judged by whether it can recover from a mistaken click. Soft delete makes "I
deleted the wrong page" a support request rather than a data-loss incident. The same reasoning
underlies the append-only audit log.

**Cost.** Every repository method must remember the filter. This is enforced by naming
(`findByIdAndDeletedAtIsNull`) and by specification-based queries used in list endpoints.

**Rejected.** Hard delete with backups; an event-sourced content store.

---

## ADR-011 — No fake data, ever

**Decision.** No endpoint returns a number the database did not supply. Where data is missing, the
component hides the section rather than rendering a plausible placeholder.

**Why.** A chart showing invented figures is worse than a blank space: it is a lie that looks like
evidence, and it will end up in a funding proposal. The seeded demo content is clearly labelled
`[Sample]` for the same reason.

**Consequence.** Some public sections are empty on a fresh install. That is correct — the operator is
expected to fill them, and an empty state says so.

---

## ADR-012 — Placeholder-friendly configuration

**Decision.** Organisation name, colours, contact details, bank details and legal identifiers are all
settings, not constants in source. The name ships **empty** rather than as an invented placeholder,
so nothing anywhere in the codebase or the database asserts an identity the client never supplied.

**Why.** The platform is a reusable template. A fork should be a settings change and a logo upload,
not a find-and-replace across two codebases.

**Revisit if.** Never. Coupling a template to one client's copy is how templates stop being reusable.

---

## ADR-013 — Fix a migration by adding another one, never by editing it

**Decision.** A migration file that has been applied anywhere is frozen. A bug in it is fixed by
writing the next migration, even when the fix is one statement and the file is one commit old.

**Why.** Flyway records a checksum for every applied migration and compares it with the file on
every start. When they differ it refuses to migrate:

```
Migration checksum mismatch for migration version 9
-> Applied to database : 1378699896
-> Resolved locally    : 1642777118
```

This is not pedantry. The schema in a database is the result of the file *as it stood*, so a
changed file is no longer a description of what happened there, and the next database built from
the same history will not match the first. Flyway has no way to tell a harmless edit from a
dangerous one, so it stops.

**What it cost.** V9 was corrected in place on this branch. Every machine that had run it got a
crash loop on the next start: `restart: unless-stopped` restarted the API, Flyway refused
validation, and the health endpoint sent no data. The build reported success at every step.

**The part that hides it.** CI starts from an empty database, applies the file and validates it
in the same run, so a file always matches itself. **A migration can pass in CI and fail on a
laptop with identical code**, and the difference is a volume that remembers the old checksum.
There is now a test, `SchemaValidationIT.appliedChecksumsMatch`, that recomputes Flyway's
checksum for every applied version and fails when a file has moved.

**Correcting a database that already has the bad checksum.** Restoring the file is the whole fix
if the edit was never applied anywhere else. If a database applied the *edited* file and another
applied the *original*, the row cannot be reconciled for both by editing; add a forward migration
that makes the end state correct and identical on each, which is what V10 does.

**Revisit if.** Never. The alternative — `validate-on-migrate: false` — turns off the one check
that catches this, and moves the failure from "will not start" to "started and ran the wrong
schema".
