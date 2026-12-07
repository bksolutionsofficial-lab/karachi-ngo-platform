/**
 * Production configuration. Replace `apiBaseUrl` and `captchaSiteKey` at build time through
 * CI variables (see docs/DEPLOYMENT.md). No secrets here — ever.
 */
export const environment = {
  production: true,
  apiBaseUrl: '/api/v1',
  captchaSiteKey: '',
  siteName: 'Karachi Education Foundation',
  defaultDescription:
    'An education NGO platform. Branding and content are configurable from the administration panel.',
};
