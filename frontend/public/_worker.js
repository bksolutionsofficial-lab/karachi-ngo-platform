const ORIGIN = 'https://karachi-ngo-platform.pages.dev';
const API = 'https://karachi-ngo-platform-production.up.railway.app/api/v1/public';
const staticPaths = ['/', '/programs', '/projects', '/campaigns', '/news', '/events', '/gallery',
  '/annual-reports', '/financial-transparency', '/donation-information', '/contact', '/volunteer'];
const cmsAliases = {
  about: '/about', 'mission-vision': '/mission-vision', 'our-story': '/our-story', 'our-team': '/our-team',
  'our-impact': '/impact', 'become-a-partner': '/partner', 'success-stories': '/success-stories',
  'privacy-policy': '/privacy-policy', 'terms-and-conditions': '/terms-and-conditions',
  'financial-transparency': '/financial-transparency', 'donation-information': '/donation-information',
};
const collections = ['programs', 'projects', 'campaigns', 'news', 'events'];
const validSlug = slug => typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
const xml = value => String(value).replace(/[<>&"']/g, ch => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[ch]));
function date(value) {
  if (!value) return '';
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? d.toISOString().slice(0, 10) : '';
}
async function load(path, fetcher) {
  const response = await fetcher(API + '/' + path, {headers: {Accept:'application/json'}, signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Upstream unavailable');
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Invalid sitemap data');
  return data;
}
export async function generateSitemap(fetcher = fetch) {
  const data = await Promise.all([...collections, 'cms/indexable-pages'].map(path => load(path, fetcher)));
  const entries = new Map(staticPaths.map(path => [path,'']));
  for (let i = 0; i < collections.length; i++) {
    for (const item of data[i]) {
      if (validSlug(item.slug) && !item.noIndex) entries.set('/' + collections[i] + '/' + item.slug, date(item.updatedAt || item.publishedAt));
    }
  }
  for (const item of data[collections.length]) {
    if (validSlug(item.slug) && !item.noIndex) entries.set(Object.hasOwn(cmsAliases, item.slug) ? cmsAliases[item.slug] : '/pages/' + item.slug, date(item.updatedAt));
  }
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    [...entries].map(([path, modified]) => '  <url><loc>' + xml(ORIGIN + path) + '</loc>' + (modified ? '<lastmod>' + modified + '</lastmod>' : '') + '</url>').join('\n') + '\n</urlset>\n';
}
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/sitemap.xml') return env.ASSETS.fetch(request);
    if (!['GET','HEAD'].includes(request.method)) return new Response(null, {status:405,headers:{Allow:'GET, HEAD'}});
    try {
      const body = await generateSitemap();
      return new Response(request.method === 'HEAD' ? null : body, {headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
    } catch {
      return new Response('Sitemap temporarily unavailable', {status:503,headers:{'Retry-After':'300','Cache-Control':'no-store'}});
    }
  }
};
