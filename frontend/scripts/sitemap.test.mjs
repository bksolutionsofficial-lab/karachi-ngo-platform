import { test } from 'node:test';
import assert from 'node:assert/strict';
import {generateSitemap} from '../public/_worker.js';
test('only safe published routes and canonical CMS aliases enter the sitemap', async () => {
  const body = await generateSitemap(async url => new Response(JSON.stringify(url.endsWith('indexable-pages') ?
    [{slug:'become-a-partner',updatedAt:'2026-12-01T05:00:00Z'},{slug:'new-page'},{slug:'financial-transparency'},{slug:'donation-information'},{slug:'bad?x=1'},{slug:'hidden',noIndex:true}] :
    [{slug:'published-project'},{slug:'hidden',noIndex:true}]), {status:200}));
  assert.match(body, /\/partner<\/loc><lastmod>2026-12-01<\/lastmod>/);
  assert.match(body, /\/pages\/new-page<\/loc>/);
  assert.match(body, /\/programs\/published-project<\/loc>/);
  assert.doesNotMatch(body, /\/admin|\/search|hidden|bad\?|become-a-partner|\/pages\/financial-transparency|\/pages\/donation-information/);
});
test('does not serve incomplete data if API fails', async () => {
  await assert.rejects(() => generateSitemap(async () => new Response('', {status:503})));
});
