/**
 * Runtime configuration.
 *
 * NOTHING secret belongs here. The Angular bundle is public by definition; the only values are
 * public URLs and feature flags that the backend independently enforces.
 *
 * <p>`apiBaseUrl` is relative on purpose. The dev server proxies `/api` to the backend
 * (`src/proxy.conf.json`) and a production deployment rewrites `/api/*` at the edge. Keeping it
 * relative means the browser never makes a cross-origin request, so the refresh cookie stays
 * first-party and `SameSite=Strict` remains usable.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api/v1',
  /** Cloudflare Turnstile *site* key (public by design). Empty disables the widget. */
  captchaSiteKey: '',
  /**
   * Neutral default, replaced by the `site.name` setting at runtime. It deliberately does not name
   * an organisation — a template must not bake in one client's identity.
   */
  siteName: 'NGO Platform',
  defaultDescription:
    'An education NGO platform. Branding and content are configurable from the administration panel.',
  /** Absolute origin used for canonical URLs and JSON-LD; empty means "use the current origin". */
  siteUrl: '',
};
