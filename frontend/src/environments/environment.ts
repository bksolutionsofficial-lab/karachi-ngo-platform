/**
 * Runtime configuration.
 *
 * NOTHING secret belongs here. The Angular bundle is public by definition; the only values are
 * public URLs and feature flags that the backend independently enforces.
 */
export const environment = {
  production: false,
  /** Base URL of the REST API. Empty means "same origin" (use a proxy in dev, or a reverse proxy in prod). */
  apiBaseUrl: 'http://localhost:8080/api/v1',
  /** Cloudflare Turnstile *site* key (public by design). Empty disables the widget. */
  captchaSiteKey: '',
  siteName: 'Karachi Education Foundation',
  defaultDescription:
    'An education NGO platform. Branding and content are configurable from the administration panel.',
};
