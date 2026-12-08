/**
 * Responsive audit.
 *
 * Walks the public routes at phone, tablet and desktop widths and fails when the document
 * is wider than the viewport. That single measurement catches the whole class of bug the
 * user reported: content flush against the screen edge, a grid refusing to stack, a table
 * pushing the page sideways. Screenshots are written alongside so a failure can be looked
 * at, not only read.
 *
 * Run against the dev server:  node scripts/check-responsive.mjs
 * Against a built app:         BASE_URL=http://localhost:4000 node scripts/check-responsive.mjs
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4200';
const OUT = 'target/responsive';

const VIEWPORTS = [
  { name: 'phone-360', width: 360, height: 780 },
  { name: 'phone-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

// Public routes only: the admin panel needs a signed-in session, and this script must run
// without a database.
const ROUTES = [
  '/',
  '/home',
  '/about',
  '/programs',
  '/projects',
  '/campaigns',
  '/news',
  '/events',
  '/contact',
  '/volunteer',
];

const OVERFLOW_ALLOWANCE = 1; // sub-pixel rounding is not a layout bug

mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const failures = [];

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  for (const route of ROUTES) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' }).catch(() => {});
    // The API is not running in most runs of this script; the page still lays out.
    await page.waitForTimeout(350);

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      // Find the widest element that actually sticks out, so the report names a culprit
      // instead of only a number.
      let worst = { selector: '', right: 0 };
      for (const el of document.body.querySelectorAll('*')) {
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) continue;
        const overshoot = Math.round(box.right - window.innerWidth);
        if (overshoot > worst.right) {
          const id = el.id ? `#${el.id}` : '';
          const cls =
            el.className && typeof el.className === 'string'
              ? `.${el.className.trim().split(/\s+/).slice(0, 3).join('.')}`
              : '';
          worst = { selector: `${el.tagName.toLowerCase()}${id}${cls}`, right: overshoot };
        }
      }
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        worst,
      };
    });

    const overflow = metrics.scrollWidth - metrics.clientWidth;
    if (overflow > OVERFLOW_ALLOWANCE) {
      failures.push({
        viewport: viewport.name,
        route,
        overflow,
        culprit: metrics.worst.selector,
        culpritOvershoot: metrics.worst.right,
      });
      await page.screenshot({
        path: `${OUT}/${viewport.name}${route.replace(/\//g, '_') || '_root'}.png`,
        fullPage: false,
      });
    }
  }

  await context.close();
  console.log(`  ${viewport.name.padEnd(12)} checked ${ROUTES.length} routes`);
}

await browser.close();

if (failures.length) {
  console.error(`\n${failures.length} layout overflow${failures.length === 1 ? '' : 's'}:\n`);
  for (const f of failures) {
    console.error(
      `  ${f.viewport.padEnd(12)} ${f.route.padEnd(14)} +${f.overflow}px  ${f.culprit} (+${f.culpritOvershoot}px)`,
    );
  }
  console.error(`\nScreenshots: ${OUT}/`);
  process.exit(1);
}

console.log(
  `\nNo horizontal overflow on ${ROUTES.length} routes across ${VIEWPORTS.length} viewports.`,
);
