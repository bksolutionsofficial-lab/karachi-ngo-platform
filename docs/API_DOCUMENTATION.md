# API Documentation

Base path: `/api/v1`. Machine-readable spec: `GET /v3/api-docs` (OpenAPI 3), browsable at
`/swagger-ui.html`.

## Conventions

| Concern | Decision |
|---|---|
| Versioning | Path segment `/api/v1`. A v2 would ship beside v1, not replace it. |
| Auth | `Authorization: Bearer <access token>`; 15-minute access tokens, 14-day refresh cookie. |
| Content type | `application/json` except file downloads and CSV exports. |
| Pagination | `?page=0&size=20`. Response is Spring's `PageResponse` shape: `content`, `page`, `size`, `totalElements`, `totalPages`, `first`, `last`. |
| Sorting | Server-defined per endpoint. The client never sends an `ORDER BY`. |
| Errors | Uniform body, below. |
| Idempotency | `POST` is not idempotent. Publish/unpublish are — repeat calls are no-ops. |
| Timestamps | ISO-8601 UTC with offset. |

### Error contract

```json
{
  "timestamp": "2026-01-14T09:31:07.442Z",
  "status": 422,
  "error": "Unprocessable Entity",
  "message": "Verified donations cannot be edited. Refund and re-record instead.",
  "path": "/api/v1/admin/donations/41",
  "fieldErrors": [
    { "field": "amount", "message": "must be greater than 0" }
  ],
  "traceId": "b1e6c0f0c2a34d0e"
}
```

`fieldErrors` is populated only for validation failures (400). `traceId` is echoed in the
`X-Trace-Id` response header and appears in the server log, so a user can quote it in a support
request without disclosing internals. Stack traces are never returned
(`server.error.include-stacktrace: never`).

| Status | Meaning |
|---|---|
| 400 | Validation failure — see `fieldErrors`. |
| 401 | Missing, expired or revoked token. The client refreshes once, then re-authenticates. |
| 403 | Authenticated but the authority is missing. |
| 404 | Not found, **or** the record is soft-deleted. The two are indistinguishable on purpose. |
| 409 | Conflict — unique constraint (duplicate slug, reference number). |
| 413 | Upload exceeds the 10 MB limit (or the configured `app.storage.max-upload-bytes`). |
| 422 | Domain rule violated (`BusinessRuleException`). |
| 423 | Account locked after repeated failed sign-ins. |
| 429 | Rate limited. `Retry-After` is set. |
| 500 | Unexpected. The `traceId` is the only detail returned. |

## Grouped endpoints

All admin routes require a bearer token and the stated authority. Rows marked *public* need no token.

### Authentication — `/auth`

| Method | Path | Authority | Notes |
|---|---|---|---|
| POST | `/auth/login` | — | Email, password, optional Turnstile token. Returns access token + sets refresh cookie; or a 2FA challenge. |
| POST | `/auth/refresh` | — | Reads the refresh cookie. Rotates the refresh token on every use; replay of an old token revokes the session family. |
| POST | `/auth/logout` | — | Clears the cookie and revokes the session. |
| POST | `/auth/2fa/setup` | authenticated | Returns a TOTP secret and otpauth URI. |
| POST | `/auth/2fa/confirm` | authenticated | Verifies the first code; returns recovery codes once. |
| POST | `/auth/2fa/disable` | authenticated | Requires the current password. |
| POST | `/auth/2fa/login-verify` | challenge token | Second step of sign-in. |
| POST | `/auth/password/forgot` | — | Always 200, whether or not the address exists. |
| POST | `/auth/password/reset` | — | Single-use token, 30-minute TTL. |
| POST | `/auth/password/change` | authenticated | Requires the current password; revokes other sessions. |
| POST | `/auth/invitation/accept` | — | Token from the invite email; sets the first password. |
| GET | `/auth/me` | authenticated | Identity, roles and flattened permission codes. |
| GET | `/auth/sessions` | authenticated | Active sessions with device and last-seen. |
| DELETE | `/auth/sessions/{id}` | authenticated | Revoke one session. |
| POST | `/auth/sessions/revoke-all` | authenticated | Revoke every session except the current one. |
| GET | `/auth/login-history` | authenticated | The caller's own sign-in attempts, paginated. |

### Users — `/admin/users`

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/users` | `VIEW_USER` |
| GET | `/admin/users/{id}` | `VIEW_USER` |
| POST | `/admin/users` | `MANAGE_USERS` |
| PUT | `/admin/users/{id}` | `MANAGE_USERS` |
| PATCH | `/admin/users/{id}/status` | `MANAGE_USERS` |
| PUT | `/admin/users/{id}/roles` | `MANAGE_USERS` |
| POST | `/admin/users/{id}/unlock` | `MANAGE_USERS` |
| POST | `/admin/users/{id}/reset-2fa` | `MANAGE_USERS` |
| POST | `/admin/users/{id}/invite` | `MANAGE_USERS` |
| POST | `/admin/users/{id}/password-reset` | `MANAGE_USERS` |
| POST | `/admin/users/{id}/revoke-sessions` | `MANAGE_USERS` |
| GET | `/admin/users/{id}/sessions` | `VIEW_USER` |
| GET | `/admin/users/{id}/login-history` | `VIEW_USER_AUDIT` |
| GET | `/admin/users/{id}/audit` | `VIEW_USER_AUDIT` |
| GET | `/admin/users/export` | `EXPORT_USERS` |
| DELETE | `/admin/users/{id}` | `MANAGE_USERS` |

Administrators cannot suspend, demote or delete their own account, and cannot remove the last
`SUPER_ADMIN` — both rules are enforced server-side, not in the UI.

### Roles and permissions

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/roles` | `VIEW_ROLE` |
| GET | `/admin/roles/{id}` | `VIEW_ROLE` |
| POST | `/admin/roles` | `MANAGE_ROLES` |
| PUT | `/admin/roles/{id}` | `MANAGE_ROLES` |
| DELETE | `/admin/roles/{id}` | `MANAGE_ROLES` |
| GET | `/admin/permissions` | `VIEW_ROLE` |
| GET | `/admin/permissions/grouped` | `VIEW_ROLE` |
| POST | `/admin/permissions` | `MANAGE_PERMISSIONS` |
| PUT | `/admin/permissions/{id}` | `MANAGE_PERMISSIONS` |

System roles (`SUPER_ADMIN` … `VIEWER`) cannot be deleted or renamed. A caller cannot grant a
permission they do not themselves hold, and cannot edit a role that outranks their own.

### CMS — `/admin/cms`

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/cms/pages` | `VIEW_PAGE` |
| GET | `/admin/cms/pages/{id}` | `VIEW_PAGE` |
| POST | `/admin/cms/pages` | `MANAGE_PAGE` |
| PUT | `/admin/cms/pages/{id}` | `MANAGE_PAGE` |
| POST | `/admin/cms/pages/{id}/publish` | `PUBLISH_PAGE` |
| POST | `/admin/cms/pages/{id}/unpublish` | `PUBLISH_PAGE` |
| DELETE | `/admin/cms/pages/{id}` | `MANAGE_PAGE` |
| GET | `/admin/cms/homepage` | `MANAGE_HOMEPAGE` |
| PUT | `/admin/cms/homepage/{id}` | `MANAGE_HOMEPAGE` |
| GET | `/admin/cms/navigation` | `MANAGE_NAVIGATION` |
| POST | `/admin/cms/navigation` | `MANAGE_NAVIGATION` |
| PUT | `/admin/cms/navigation/{id}` | `MANAGE_NAVIGATION` |
| DELETE | `/admin/cms/navigation/{id}` | `MANAGE_NAVIGATION` |

Rich text is sanitised on write (jsoup allowlist). Embeds are restricted to YouTube,
YouTube-nocookie and Vimeo. Slugs are unique and immutable once published.

### Media — `/admin/media`

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/media` | `VIEW_MEDIA` |
| GET | `/admin/media/{id}` | `VIEW_MEDIA` |
| POST | `/admin/media` | `MANAGE_MEDIA` |
| PUT | `/admin/media/{id}` | `MANAGE_MEDIA` |
| DELETE | `/admin/media/{id}` | `MANAGE_MEDIA` |

Uploads are `multipart/form-data`. The server re-checks the magic-byte signature — a renamed
`.exe` is rejected regardless of the client's `Content-Type`. Limits: 10 MB per file, JPEG, PNG,
WebP, GIF, AVIF. Files are served from `/api/v1/files/{id}/{key}`, where `key` is a random
segment that must match the row, so guessing an id alone does not yield a file.

### Content modules

Each of programmes, projects, campaigns, news, events, gallery and reports follows the same shape:
`GET` list, `GET` by id, `POST` create, `PUT` update, `POST /{id}/publish`,
`POST /{id}/unpublish`, `DELETE /{id}`. Authorities are `VIEW_X`, `MANAGE_X` and `PUBLISH_X`.

Module-specific extras:

| Method | Path | Authority | Notes |
|---|---|---|---|
| GET | `/admin/projects/categories` | `VIEW_PROJECT` | |
| POST | `/admin/projects/categories` | `MANAGE_PROJECT` | |
| GET | `/admin/news/categories` | `VIEW_ARTICLE` | |
| POST | `/admin/news/categories` | `MANAGE_ARTICLE` | |
| DELETE | `/admin/news/categories/{id}` | `MANAGE_NEWS_CATEGORY` | Refuses if articles reference it |
| POST | `/admin/events/{id}/cancel` | `MANAGE_EVENT` | Notifies registrants |
| GET | `/admin/gallery` | `VIEW_GALLERY` | Returns all albums (unpaginated) |
| POST | `/admin/gallery/{id}/images` | `MANAGE_GALLERY` | Body `{ mediaId, caption }` |
| DELETE | `/admin/gallery/{id}/images/{imageId}` | `MANAGE_GALLERY` | Removes the association only |

### Donations — `/admin/donations`

| Method | Path | Authority | Notes |
|---|---|---|---|
| GET | `/admin/donations` | `VIEW_DONATION` | Filter by q, status, campaign, date range |
| GET | `/admin/donations/{id}` | `VIEW_DONATION` | |
| POST | `/admin/donations` | `MANAGE_DONATIONS` | Creates a **PENDING** record |
| PUT | `/admin/donations/{id}` | `MANAGE_DONATIONS` | 422 if already VERIFIED |
| POST | `/admin/donations/{id}/verify` | `MANAGE_DONATIONS` | PENDING → VERIFIED; the only path into public totals |
| POST | `/admin/donations/{id}/reject` | `MANAGE_DONATIONS` | PENDING → REJECTED, reason required |
| POST | `/admin/donations/{id}/refund` | `MANAGE_DONATIONS` | VERIFIED → REFUNDED, reason required |
| POST | `/admin/donations/{id}/receipt` | `MANAGE_DONATIONS` | Idempotent |
| GET | `/admin/donations/summary` | `VIEW_FINANCIALS` | Verified and pending totals, monthly series |
| GET | `/admin/donations/export` | `EXPORT_DONATIONS` | CSV, `text/csv` |
| DELETE | `/admin/donations/{id}` | `MANAGE_DONATIONS` | Refused for VERIFIED |

**There is no payment gateway.** Donations are recorded by finance staff after a bank transfer is
confirmed. Requests are rejected if the reference or notes look like cardholder data (a 13–19 digit
run, `cvv`/`cvc`, or an expiry pattern) — see `CardDataGuard`.

### Volunteers — `/admin/volunteers`

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/volunteers/applications` | `VIEW_VOLUNTEER` |
| GET | `/admin/volunteers/applications/{id}` | `VIEW_VOLUNTEER` |
| POST | `/admin/volunteers/applications/{id}/review` | `APPROVE_VOLUNTEER` |
| GET | `/admin/volunteers` | `VIEW_VOLUNTEER` |
| PUT | `/admin/volunteers/{id}` | `MANAGE_VOLUNTEERS` |
| DELETE | `/admin/volunteers/{id}` | `MANAGE_VOLUNTEERS` |
| GET | `/admin/volunteers/export` | `EXPORT_VOLUNTEERS` |

A decision is terminal: re-reviewing an approved or rejected application returns 422. Approval
creates the volunteer record in the same transaction and links it back to the application.

### Inquiries, notifications, audit

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/inquiries` | `VIEW_INQUIRY` |
| GET | `/admin/inquiries/{id}` | `VIEW_INQUIRY` |
| PATCH | `/admin/inquiries/{id}` | `MANAGE_INQUIRY` |
| GET | `/admin/notifications` | `VIEW_NOTIFICATION` |
| GET | `/admin/notifications/recent` | `VIEW_NOTIFICATION` |
| POST | `/admin/notifications/{id}/read` | `VIEW_NOTIFICATION` |
| POST | `/admin/notifications/read-all` | `VIEW_NOTIFICATION` |
| GET | `/admin/audit-logs` | `VIEW_AUDIT_LOG` |

The audit log is append-only: there is no `PUT`, `PATCH` or `DELETE` route, and the database grants
the application role `INSERT` and `SELECT` only on that table.

### Settings

| Method | Path | Authority |
|---|---|---|
| GET | `/admin/settings` | `VIEW_SETTINGS` |
| PUT | `/admin/settings` | `MANAGE_SETTINGS` |
| PUT | `/admin/settings/security` | `MANAGE_SECURITY_SETTINGS` |

Values are validated by declared type (`BOOLEAN`, `NUMBER`, `COLOR`, `URL`, `EMAIL`, …). Unknown
keys are ignored rather than created.

### Public endpoints

No token required. Rate-limited per IP and CAPTCHA-protected where they accept input.

| Method | Path | Notes |
|---|---|---|
| GET | `/public/settings` | Public branding, contact and donation keys only |
| GET | `/public/cms/homepage` | Published sections, ordered |
| GET | `/public/cms/pages/{slug}` | Published page |
| GET | `/public/cms/navigation` | Header/footer items the visitor can see |
| GET | `/public/programs`, `/{slug}` | Published only |
| GET | `/public/projects`, `/{slug}`, `/categories` | |
| GET | `/public/campaigns`, `/{slug}` | Includes verified totals only |
| GET | `/public/news`, `/{slug}`, `/categories` | |
| GET | `/public/events`, `/{slug}` | |
| GET | `/public/gallery`, `/{slug}` | |
| GET | `/public/reports`, `/{id}/download` | Download increments a counter |
| GET | `/public/impact` | Published + sourced + non-zero metrics only. Empty array until configured |
| POST | `/public/inquiries` | Contact form |
| POST | `/public/volunteer-applications` | Application form |

Public responses never include donor identity, staff emails, draft content or any field the settings
table does not mark `is_public`.

## Rate limits

| Scope | Default | Notes |
|---|---|---|
| `/auth/login`, `/auth/password/*` | 10 / minute / IP | Fixed window |
| Public form submissions | 10 / hour / IP | Inquiries and applications |
| Everything else | none | Behind the CDN's own limits |

The in-memory limiter is correct for the single-instance deployment this project targets. Scaling
horizontally requires a shared store — recorded in `KNOWN_ISSUES.md`.
