/**
 * Development configuration — identical in shape to `environment.ts`, kept separate so that
 * `ng serve` can diverge (e.g. a remote API, a Turnstile test key) without touching the default.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api/v1',
  captchaSiteKey: '',
  siteName: 'NGO Platform',
  defaultDescription:
    'An education NGO platform. Branding and content are configurable from the administration panel.',
  siteUrl: 'http://localhost:4200',
};
