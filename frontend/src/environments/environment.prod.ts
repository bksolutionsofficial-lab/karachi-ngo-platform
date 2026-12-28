/**
 * Production configuration, swapped in for `environment.ts` by the `production` build
 * configuration (`angular.json` › `fileReplacements`).
 *
 * <p>The API is hosted separately for the client preview, so use its HTTPS public URL here.
 * For a same-origin production deployment, switch back to `/api/v1` behind the edge rewrite.
 */
declare const __TURNSTILE_SITE_KEY__: string;
export const environment = {
  production: true,
  apiBaseUrl: 'https://karachi-ngo-platform-production.up.railway.app/api/v1',
  /** Turnstile site key — public by design. Empty renders no widget; the API still verifies tokens. */
  captchaSiteKey: typeof __TURNSTILE_SITE_KEY__ === 'string' ? __TURNSTILE_SITE_KEY__ : '',
  siteName: 'Sindh Desert Development Organization',
  defaultDescription:
    'Sindh Desert Development Organization works with communities across Sindh on education, inclusion and sustainable development.',
  /** Absolute origin for canonical URLs and JSON-LD. Empty falls back to the current origin. */
  siteUrl: 'https://karachi-ngo-platform.pages.dev',
};
