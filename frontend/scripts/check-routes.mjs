/**
 * Route audit — every URL the product links to must resolve to a declared route.
 *
 * WHY THIS EXISTS
 * ---------------
 * An HTTP status check cannot catch a dead link in this app. The dev server and
 * the `_redirects` rule both serve index.html for every path, so `/this/does/not/exist`
 * returns 200 — Angular then renders the not-found component. A 24-route sweep that
 * reported "all 200" was therefore measuring nothing at all; it was four separate
 * times true that the server was up.
 *
 * This script reads the route table and the URLs the UI actually points at, and
 * compares them as data. It cannot tell you a page looks right, but it can tell you
 * a link goes nowhere, and that is the failure a status code hides.
 *
 * WHAT IT CHECKS
 * --------------
 *   1. Every `routerLink="/…"` in a template or component.
 *   2. Every path in the seeded navigation and homepage CTAs (V4 + the V6 corrections).
 *   3. The paths a Settings row can hold, via the known set in PUBLIC_PATHS.
 *
 * Reported URLs are matched against the route table with parameters, so
 * `/programs/anything` resolves when `/programs/:slug` is declared, and a declared
 * parent route (`/admin`) counts as reachable for its children (`/admin/users`).
 *
 * USAGE
 *   node scripts/check-routes.mjs        # exits 1 if any URL is unreachable
 */
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const ROUTES = 'src/app/app.routes.ts';
const SEED = '../backend/src/main/resources/db/migration/V4__seed_reference_data.sql';
const SEED_FIX = '../backend/src/main/resources/db/migration/V6__fix_seeded_navigation_urls.sql';

/** Paths that are configuration rather than template links. */
const CONFIGURED_PATHS = [
  '/',
  '/programs',
  '/projects',
  '/campaigns',
  '/news',
  '/events',
  '/volunteer',
  '/contact',
  '/impact',
  '/annual-reports',
];

const routeSource = readFileSync(ROUTES, 'utf8');

/**
 * Flatten the nested route tree into full URL patterns.
 *
 * A `path` has to be interpreted relative to its parent: `admin` declares `users`,
 * which is `/admin/users`, and the public layout declares `''` whose children are the
 * site's top-level pages. Reading every `path:` literal as a root path produces both
 * false positives (admin children look missing) and false negatives.
 *
 * The routes file is a literal object tree, so brace depth plus `children: [` markers
 * is enough to reconstruct it without a TypeScript parser.
 */
function flattenRoutes(source) {
  const patterns = [];

  /** Depth-first walk of one `{ … }` route object starting at `start` (the '{'). */
  function walkObject(start, parentPath) {
    let depth = 0;
    let i = start;
    let objectEnd = source.length;

    // Find this object's closing brace.
    for (; i < source.length; i++) {
      if (source[i] === '{') depth++;
      else if (source[i] === '}') {
        depth--;
        if (depth === 0) {
          objectEnd = i;
          break;
        }
      }
    }

    const body = source.slice(start, objectEnd + 1);
    const pathMatch = body.match(/^\{\s*(?:(?:\/\/[^\n]*\n\s*)*)path:\s*'([^']*)'/);

    // `children: [` opens a nested array of route objects.
    const childrenIndex = body.indexOf('children: [');
    let selfPath = parentPath;

    if (pathMatch) {
      const segment = pathMatch[1];
      if (segment !== '' && segment !== '**') {
        selfPath = parentPath === '' ? segment : `${parentPath}/${segment}`;
        patterns.push(selfPath);
      } else if (segment === '' && parentPath !== '') {
        patterns.push(parentPath);
      }
    }

    if (childrenIndex !== -1) {
      const arrayStart = start + childrenIndex + 'children: ['.length;
      // Every top-level object inside the array is a child route.
      let d = 0;
      let childStart = -1;
      for (let j = arrayStart; j < objectEnd; j++) {
        const ch = source[j];
        if (ch === '{') {
          if (d === 0) childStart = j;
          d++;
        } else if (ch === '}') {
          d--;
          if (d === 0 && childStart !== -1) {
            walkObject(childStart, selfPath);
            childStart = -1;
          }
        } else if (ch === ']' && d === 0) {
          break;
        }
      }
    }
  }

  // Top-level array: walk each object at brace depth 0.
  const arrayStart = source.indexOf('export const routes');
  let d = 0;
  let objStart = -1;
  for (let i = arrayStart; i < source.length; i++) {
    const ch = source[i];
    if (ch === '[') d++;
    else if (ch === ']') {
      d--;
      if (d === 0) break;
    } else if (ch === '{') {
      if (d === 1 && objStart === -1) objStart = i;
    } else if (ch === '}') {
      objStart = -1;
    }
  }

  // Simpler and more reliable: find objects one level inside the outermost array.
  patterns.length = 0;
  d = 0;
  let current = -1;
  for (let i = source.indexOf('['); i < source.length; i++) {
    const ch = source[i];
    if (ch === '{') {
      if (d === 0) current = i;
      d++;
    } else if (ch === '}') {
      d--;
      if (d === 0 && current !== -1) {
        walkObject(current, '');
        current = -1;
      }
    } else if (ch === ']' && d === 0) {
      break;
    }
  }

  return patterns;
}

const declared = flattenRoutes(routeSource);

/** Does `url` resolve to a route pattern (parameters consume one segment)? */
function resolves(url) {
  const clean = url.replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (clean === '') return true; // the layout's own empty child is the home route

  const segments = clean.replace(/^\//, '').split('/');

  return declared.some((pattern) => {
    const parts = pattern.split('/');
    if (parts.length !== segments.length) return false;
    return parts.every((part, i) => part.startsWith(':') || part === segments[i]);
  });
}

// 1. Links written in templates and components.
const links = new Set();
const routerLinks = execSync(
  `grep -rhoE 'routerLink="[^"]+"' src/app --include=*.html --include=*.ts || true`,
  { encoding: 'utf8', shell: '/bin/bash' },
);
for (const match of routerLinks.matchAll(/routerLink="(\/[^"]*)"/g)) {
  if (!match[1].includes('{{')) links.add(match[1]);
}

// 2. Seeded navigation and CTAs.
//
// V6 rewrites the paths V4 got wrong. A migrated database therefore holds V4's
// values with V6's UPDATEs applied — so the set to check is "every URL V4 mentions,
// minus the ones V6 replaces, plus the ones V6 writes". Checking V4 alone would
// report three dead links that no migrated database has; checking V6 alone would
// never notice a new mistake in V4.
const SEED_URL = /'(\/[a-z0-9][a-z0-9/:.-]*)'/gi;

function readIfPresent(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

const v4 = readIfPresent(SEED);
const v6 = readIfPresent(SEED_FIX);

const replaced = new Set();
for (const match of v6.matchAll(/WHERE\s+\w+\s*=\s*'(\/[^']*)'/gi)) replaced.add(match[1]);

const seedUrls = new Set();
for (const match of v4.matchAll(SEED_URL)) {
  if (!replaced.has(match[1])) seedUrls.add(match[1]);
}
// V6's `SET … = '/new'` clauses are the values a migrated database holds.
for (const match of v6.matchAll(/SET\s+\w+\s*=\s*'(\/[^']*)'/gi)) seedUrls.add(match[1]);

// Slugs like `become-a-partner` are CMS keys, not paths, and carry no leading slash,
// so they never reach this set.
for (const url of seedUrls) links.add(url);

// 3. Settings-driven paths.
for (const path of CONFIGURED_PATHS) links.add(path);

const unreachable = [...links].filter((url) => !resolves(url)).sort();

console.log(`Declared routes:  ${declared.length}`);
console.log(`URLs checked:     ${links.size}`);

if (unreachable.length === 0) {
  console.log('\nEvery in-app URL resolves to a declared route.');
  process.exit(0);
}

console.error(`\n${unreachable.length} URL(s) would land on the not-found route:`);
for (const url of unreachable) console.error(`  ${url}`);
console.error('\nA 200 from the dev server does not mean the route exists — it serves index.html');
console.error('for every path. Fix the link, or declare the route.');
process.exit(1);
