# RBAC Matrix

## 1. Permission model

Permissions are `string` authorities stored in the database and granted to roles. They are grouped by
module and named `<ACTION>_<RESOURCE>` for CRUD-ish actions plus a few explicit capability permissions.

| Group | Permissions |
|-------|-------------|
| Users | `VIEW_USER`, `MANAGE_USERS`, `EXPORT_USERS`, `VIEW_USER_AUDIT` |
| Roles & permissions | `VIEW_ROLE`, `MANAGE_ROLES`, `MANAGE_PERMISSIONS` |
| CMS | `VIEW_PAGE`, `MANAGE_PAGE`, `PUBLISH_PAGE`, `MANAGE_HOMEPAGE`, `MANAGE_NAVIGATION` |
| Media | `VIEW_MEDIA`, `MANAGE_MEDIA` |
| Programs | `VIEW_PROGRAM`, `MANAGE_PROGRAM`, `PUBLISH_PROGRAM` |
| Projects | `VIEW_PROJECT`, `MANAGE_PROJECT`, `PUBLISH_PROJECT` |
| Campaigns | `VIEW_CAMPAIGN`, `MANAGE_CAMPAIGN`, `PUBLISH_CAMPAIGN` |
| Donations | `VIEW_DONATION`, `MANAGE_DONATIONS`, `EXPORT_DONATIONS`, `VIEW_FINANCIALS` |
| Volunteers | `VIEW_VOLUNTEER`, `MANAGE_VOLUNTEERS`, `APPROVE_VOLUNTEER`, `EXPORT_VOLUNTEERS` |
| News | `VIEW_ARTICLE`, `MANAGE_ARTICLE`, `PUBLISH_ARTICLE`, `MANAGE_NEWS_CATEGORY` |
| Events | `VIEW_EVENT`, `MANAGE_EVENT`, `PUBLISH_EVENT` |
| Gallery | `VIEW_GALLERY`, `MANAGE_GALLERY` |
| Reports | `VIEW_REPORT`, `MANAGE_REPORT`, `PUBLISH_REPORT` |
| Inquiries | `VIEW_INQUIRY`, `MANAGE_INQUIRY` |
| Audit | `VIEW_AUDIT_LOG` |
| Notifications | `VIEW_NOTIFICATION` |
| Settings | `VIEW_SETTINGS`, `MANAGE_SETTINGS`, `MANAGE_SECURITY_SETTINGS` |
| Dashboard | `VIEW_DASHBOARD` |

`SUPER_ADMIN` implicitly holds every permission (resolved at login, not via a wildcard authority, so
the permission list is auditable).

## 2. Seeded roles

Legend: ✔ full access · ◐ limited/own-scope · – none

| Permission | SUPER_ADMIN | ADMIN | CONTENT_MANAGER | PROJECT_MANAGER | VOLUNTEER_MANAGER | FINANCE_MANAGER | EDITOR | VIEWER |
|---|---|---|---|---|---|---|---|---|
| VIEW_DASHBOARD | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| VIEW_USER | ✔ | ✔ | – | – | – | – | – | – |
| MANAGE_USERS | ✔ | ✔ | – | – | – | – | – | – |
| EXPORT_USERS | ✔ | ✔ | – | – | – | – | – | – |
| VIEW_USER_AUDIT | ✔ | ✔ | – | – | – | – | – | – |
| VIEW_ROLE | ✔ | ✔ | – | – | – | – | – | – |
| MANAGE_ROLES | ✔ | ◐¹ | – | – | – | – | – | – |
| MANAGE_PERMISSIONS | ✔ | – | – | – | – | – | – | – |
| VIEW_PAGE / MANAGE_PAGE / PUBLISH_PAGE | ✔ | ✔ | ✔ | – | – | – | ◐² | – |
| MANAGE_HOMEPAGE / MANAGE_NAVIGATION | ✔ | ✔ | ✔ | – | – | – | – | – |
| VIEW_MEDIA / MANAGE_MEDIA | ✔ | ✔ | ✔ | ✔ | ✔ | – | ✔ | – |
| VIEW_PROGRAM / MANAGE_PROGRAM / PUBLISH_PROGRAM | ✔ | ✔ | ✔ | – | – | – | ◐² | – |
| VIEW_PROJECT / MANAGE_PROJECT / PUBLISH_PROJECT | ✔ | ✔ | – | ✔ | – | – | – | – |
| VIEW_CAMPAIGN / MANAGE_CAMPAIGN / PUBLISH_CAMPAIGN | ✔ | ✔ | – | ✔ | – | ◐³ | – | – |
| VIEW_DONATION | ✔ | ✔ | – | – | – | ✔ | – | – |
| MANAGE_DONATIONS | ✔ | ✔ | – | – | – | ✔ | – | – |
| EXPORT_DONATIONS / VIEW_FINANCIALS | ✔ | ✔ | – | – | – | ✔ | – | – |
| VIEW_VOLUNTEER | ✔ | ✔ | – | – | ✔ | – | – | – |
| MANAGE_VOLUNTEERS / APPROVE_VOLUNTEER | ✔ | ✔ | – | – | ✔ | – | – | – |
| EXPORT_VOLUNTEERS | ✔ | ✔ | – | – | ✔ | – | – | – |
| VIEW_ARTICLE / MANAGE_ARTICLE / PUBLISH_ARTICLE | ✔ | ✔ | ✔ | – | – | – | ✔ | – |
| MANAGE_NEWS_CATEGORY | ✔ | ✔ | ✔ | – | – | – | ✔ | – |
| VIEW_EVENT / MANAGE_EVENT / PUBLISH_EVENT | ✔ | ✔ | ✔ | – | – | – | ✔ | – |
| VIEW_GALLERY / MANAGE_GALLERY | ✔ | ✔ | ✔ | – | – | – | ✔ | – |
| VIEW_REPORT / MANAGE_REPORT / PUBLISH_REPORT | ✔ | ✔ | ✔ | – | – | ✔ | – | – |
| VIEW_INQUIRY / MANAGE_INQUIRY | ✔ | ✔ | – | – | ✔ | – | – | – |
| VIEW_AUDIT_LOG | ✔ | ✔ | – | – | – | – | – | – |
| VIEW_NOTIFICATION | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| VIEW_SETTINGS | ✔ | ✔ | ◐⁴ | – | – | – | – | – |
| MANAGE_SETTINGS | ✔ | ✔ | – | – | – | – | – | – |
| MANAGE_SECURITY_SETTINGS | ✔ | – | – | – | – | – | – | – |

Notes:
1. `ADMIN` may manage roles **only** with permission sets that are a subset of its own permissions
   (privilege-escalation guard, enforced server-side).
2. `EDITOR` can create/edit drafts and submit for review but **cannot publish**; `PUBLISH_*` belongs to
   `CONTENT_MANAGER`/`ADMIN`.
3. `FINANCE_MANAGER` sees campaign financials but does not edit campaign creative content.
4. `CONTENT_MANAGER` reads branding/contact settings (needed for content work) but cannot change them.

## 3. Enforcement points

1. **Backend** — `@PreAuthorize` on every admin controller method, `requestMatchers` in
   `SecurityFilterChain` for `/api/v1/admin/**` (must be authenticated with a permission-bearing token).
2. **Backend, data level** — donors' personal data is only returned to callers with `VIEW_DONATION`;
   public campaign endpoints project aggregates only.
3. **Frontend** — `permissionGuard('MANAGE_USERS')` on routes + `*appHasPermission` directive to hide
   navigation. This is cosmetic; tampering with it grants nothing.

## 4. Protected invariants

| Invariant | Enforcement |
|---|---|
| At least one active `SUPER_ADMIN` must always exist | `UserService` + `RoleService` count active super admins in the same transaction before deactivation/role removal/suspension/deletion |
| A user cannot grant a role they do not "contain" | `RoleService.assertCanGrant(actor, targetPermissions)` |
| A user cannot edit their own privileged roles | explicit check in `UserService.assignRoles` |
| `SUPER_ADMIN` role cannot be deleted or renamed | `role.systemRole = true` guard |
| Sensitive operations require password re-auth | `ReauthService.verify(password)` used by role/permission/security-settings changes |
