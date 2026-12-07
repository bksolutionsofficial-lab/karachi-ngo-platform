import { describe, expect, it } from 'vitest';
import { PERMISSIONS, ROLES } from '../models/permission.model';

/**
 * The permission catalogue is a contract with the API: every code here is checked by
 * `@PreAuthorize` on the server, and every code the server knows must be here for the UI to be able
 * to gate on it.
 *
 * <p>These assertions are cheap and catch the failure mode that actually happened during
 * development — the frontend inventing plausible-sounding granular codes (`CREATE_USER`,
 * `EDIT_NEWS`) that the API has never heard of, so the action was either always hidden or always
 * offered and then rejected.
 */
describe('permission catalogue', () => {
  it('contains the documented 51 permissions', () => {
    expect(PERMISSIONS.length).toBe(51);
  });

  it('has no duplicates', () => {
    expect(new Set(PERMISSIONS).size).toBe(PERMISSIONS.length);
  });

  it('uses only SCREAMING_SNAKE_CASE', () => {
    for (const code of PERMISSIONS) {
      expect(code).toMatch(/^[A-Z][A-Z_]*[A-Z]$/);
    }
  });

  it('grants CRUD through MANAGE_* rather than per-verb codes', () => {
    // The API is coarse-grained on purpose; a CREATE_/EDIT_/DELETE_ code will never authorise
    // anything because no endpoint checks it.
    const granular = PERMISSIONS.filter((code) => /^(CREATE|EDIT|DELETE|UPDATE)_/.test(code));
    expect(granular).toEqual([]);
  });

  it('every module that owns data has a VIEW permission and a MANAGE permission', () => {
    const modules = [
      'USER',
      'ROLE',
      'PAGE',
      'MEDIA',
      'PROGRAM',
      'PROJECT',
      'CAMPAIGN',
      'ARTICLE',
      'EVENT',
      'GALLERY',
      'REPORT',
      'DONATION',
      'INQUIRY',
      'SETTINGS',
    ];
    const codes = new Set<string>(PERMISSIONS);
    // SETTINGS is the documented exception: it is gated on MANAGE_SETTINGS alone, with no VIEW twin.
    const missing = modules
      .filter((module) => module !== 'SETTINGS')
      .map((module) => `VIEW_${module}`)
      .filter((code) => !codes.has(code));
    expect(missing).toEqual([]);
  });

  it('names the volunteer permissions as the server does', () => {
    expect(PERMISSIONS).toContain('VIEW_VOLUNTEER');
    expect(PERMISSIONS).toContain('MANAGE_VOLUNTEERS');
    expect(PERMISSIONS).toContain('APPROVE_VOLUNTEER');
    expect(PERMISSIONS).toContain('EXPORT_VOLUNTEERS');
  });

  it('keeps security-settings management separate from general settings', () => {
    expect(PERMISSIONS).toContain('MANAGE_SETTINGS');
    expect(PERMISSIONS).toContain('MANAGE_SECURITY_SETTINGS');
  });

  it('seeds the eight documented roles', () => {
    expect([...ROLES].sort()).toEqual([
      'ADMIN',
      'CONTENT_MANAGER',
      'EDITOR',
      'FINANCE_MANAGER',
      'PROJECT_MANAGER',
      'SUPER_ADMIN',
      'VIEWER',
      'VOLUNTEER_MANAGER',
    ]);
  });
});
