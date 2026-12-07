/**
 * Production configuration, swapped in for `environment.ts` by the `production` build
 * configuration (`angular.json` › `fileReplacements`).
 *
 * <p>Before deploying, confirm that the API is reachable at `/api/v1` on the same origin — either
 * through the edge rewrite described in `docs/DEPLOYMENT.md` or by setting this to the API's
 * absolute URL. A relative base is the better default: it keeps the refresh cookie first-party.
 */
export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',
  /** Turnstile site key — public by design. Empty renders no widget; the API still verifies tokens. */
  captchaSiteKey: '',
  siteName: 'NGO Platform',
  defaultDescription:
    'An education NGO platform. Branding and content are configurable from the administration panel.',
  /** Absolute origin for canonical URLs and JSON-LD. Empty falls back to the current origin. */
  siteUrl: '',
};
