/**
 * The platform's authoritative permission catalogue.
 *
 * <p>These 51 codes mirror the rows seeded into the `permission` table and the strings checked by
 * `@PreAuthorize` on the API. The list lives here so that permission checks are typed: passing
 * `'VIEW_CMS_PAGE'` — a plausible-looking code that does not exist — is now a compile error rather
 * than a button that silently never appears.
 *
 * <p>Granularity is deliberate. The API is coarse-grained: `MANAGE_PROGRAM` covers create, update
 * and delete of programmes. There are no `CREATE_*`/`EDIT_*`/`DELETE_*` codes, because a permission
 * that does not exist on the server would let the UI offer an action the API will always reject.
 *
 * <p>Keep in step with `backend/src/main/resources/db/migration/V4__seed_reference_data.sql`;
 * `permissions.spec.ts` asserts the two agree.
 */
export const PERMISSIONS = [
  // Dashboard & reporting
  'VIEW_DASHBOARD',
  'VIEW_FINANCIALS',
  'VIEW_AUDIT_LOG',
  'VIEW_NOTIFICATION',

  // Users, roles and permissions
  'VIEW_USER',
  'MANAGE_USERS',
  'EXPORT_USERS',
  'VIEW_USER_AUDIT',
  'VIEW_ROLE',
  'MANAGE_ROLES',
  'MANAGE_PERMISSIONS',

  // CMS: pages, homepage, navigation, media
  'VIEW_PAGE',
  'MANAGE_PAGE',
  'PUBLISH_PAGE',
  'MANAGE_HOMEPAGE',
  'MANAGE_NAVIGATION',
  'VIEW_MEDIA',
  'MANAGE_MEDIA',

  // Programmes, projects and campaigns
  'VIEW_PROGRAM',
  'MANAGE_PROGRAM',
  'PUBLISH_PROGRAM',
  'VIEW_PROJECT',
  'MANAGE_PROJECT',
  'PUBLISH_PROJECT',
  'VIEW_CAMPAIGN',
  'MANAGE_CAMPAIGN',
  'PUBLISH_CAMPAIGN',

  // News, events, gallery and reports
  'VIEW_ARTICLE',
  'MANAGE_ARTICLE',
  'PUBLISH_ARTICLE',
  'MANAGE_NEWS_CATEGORY',
  'VIEW_EVENT',
  'MANAGE_EVENT',
  'PUBLISH_EVENT',
  'VIEW_GALLERY',
  'MANAGE_GALLERY',
  'VIEW_REPORT',
  'MANAGE_REPORT',
  'PUBLISH_REPORT',

  // Donations and finance
  'VIEW_DONATION',
  'MANAGE_DONATIONS',
  'EXPORT_DONATIONS',

  // Volunteers
  'VIEW_VOLUNTEER',
  'MANAGE_VOLUNTEERS',
  'APPROVE_VOLUNTEER',
  'EXPORT_VOLUNTEERS',

  // Inquiries
  'VIEW_INQUIRY',
  'MANAGE_INQUIRY',

  // Settings
  'VIEW_SETTINGS',
  'MANAGE_SETTINGS',
  'MANAGE_SECURITY_SETTINGS',
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number];

/** Roles seeded into the `role` table. */
export const ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'CONTENT_MANAGER',
  'EDITOR',
  'FINANCE_MANAGER',
  'PROJECT_MANAGER',
  'VOLUNTEER_MANAGER',
  'VIEWER',
] as const;

export type RoleCode = (typeof ROLES)[number];
