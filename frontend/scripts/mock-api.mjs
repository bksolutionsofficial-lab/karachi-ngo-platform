/**
 * Development-only stand-in for the Spring Boot API.
 *
 * WHY THIS EXISTS
 * ---------------
 * The frontend's public pages are deliberately honest: a section renders only when the API
 * returns data, and hides itself otherwise. That is the correct behaviour, but it means that
 * running `ng serve` without the backend shows a home page consisting of the hero and nothing
 * else — which looks like a broken redesign rather than an empty database.
 *
 * The sandbox this was developed in has no JDK, no Docker and no PostgreSQL, so the real API
 * cannot run there. This server answers the handful of public GETs the home page and its layout
 * need, using the exact DTO field names from the Java records (`ProgramResponse`,
 * `ProjectResponse`, `HomepageSectionDto`, …) so the Angular models deserialise against the same
 * shape the backend produces.
 *
 * WHAT IT IS NOT
 * --------------
 * Not part of the build. Not referenced by any application code. Not deployed — `.github`
 * workflows and the Dockerfile never see it. It has no auth, no writes and no database.
 *
 * The content below is *sample* content: invented programme titles and copy, exactly like the
 * `[Sample]` rows V4 seeds, so an editor can see the layout with realistic lengths. The one thing
 * it deliberately does not invent is impact metrics — look at `/public/impact`: it returns an
 * empty array, because an unverified figure on the homepage is the specific failure this project
 * refuses to ship. Drop `MOCK_METRICS=1` in front of `node scripts/mock-api.mjs` to see the band.
 *
 * USAGE
 *   node scripts/mock-api.mjs          # listens on 8080, which src/proxy.conf.json targets
 */
import { createServer } from 'node:http';

const PORT = Number(process.env.MOCK_PORT ?? 8080);
const WITH_METRICS = process.env.MOCK_METRICS === '1';

const now = '2025-11-04T10:00:00Z';

/* ------------------------------------------------------------------ fixtures */

const homepageSections = [
  {
    id: 1,
    sectionKey: 'hero',
    sectionType: 'HERO',
    title: 'Every child deserves a classroom worth walking to.',
    subtitle: 'Education, built with Karachi',
    body: 'We work alongside communities across Karachi so that quality education is reachable — safe classrooms, trained teachers, and learning that starts where each child actually is.',
    imageId: null,
    imageUrl: null,
    ctaLabel: 'Explore our programmes',
    ctaUrl: '/programs',
    secondaryCtaLabel: 'Volunteer with us',
    secondaryCtaUrl: '/volunteer',
    sortOrder: 10,
    enabled: true,
  },
  {
    id: 2,
    sectionKey: 'impact-story',
    sectionType: 'IMPACT_STORY',
    title: 'Founded in Karachi, answerable to Karachi.',
    subtitle: 'Who we are',
    body: 'Our work began with a single after-school class in Lyari and grew because families kept asking for more. We stay small enough to know every partner school by name, and we publish enough that anyone funding us can check what changed.',
    imageId: null,
    imageUrl: '/images/story-community.jpg',
    ctaLabel: 'Read our story',
    ctaUrl: '/our-story',
    secondaryCtaLabel: null,
    secondaryCtaUrl: null,
    sortOrder: 30,
    enabled: true,
  },
  {
    id: 3,
    sectionKey: 'quote-1',
    sectionType: 'IMPACT_STORY',
    title: 'Ayesha, Class 7',
    subtitle: 'Student, Korangi',
    body: 'Before the after-school class I did not understand the sums. Now I finish my homework before my brother and I help him with his.',
    imageId: null,
    imageUrl: null,
    ctaLabel: null,
    ctaUrl: null,
    secondaryCtaLabel: null,
    secondaryCtaUrl: null,
    sortOrder: 40,
    enabled: true,
  },
  {
    id: 4,
    sectionKey: 'quote-2',
    sectionType: 'IMPACT_STORY',
    title: 'Sana Iqbal',
    subtitle: 'Teacher, government primary school',
    body: 'The coaching changed how I plan a week. I used to teach to the fastest three children; now I know what the other thirty are doing.',
    imageId: null,
    imageUrl: null,
    ctaLabel: null,
    ctaUrl: null,
    secondaryCtaLabel: null,
    secondaryCtaUrl: null,
    sortOrder: 50,
    enabled: true,
  },
];

const programs = [
  {
    id: 1,
    slug: 'foundational-literacy',
    title: 'Foundational literacy',
    shortDescription:
      'Daily small-group reading in Urdu and English for children who reached Class 4 without reading fluently.',
    descriptionHtml: null,
    icon: null,
    coverImageId: null,
    coverImageUrl: '/images/program-literacy.jpg',
    status: 'PUBLISHED',
    featured: true,
    sortOrder: 10,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 2,
    slug: 'girls-secondary',
    title: 'Girls through secondary',
    shortDescription:
      'Fees, transport and a female mentor for girls at risk of leaving school between Class 8 and matric.',
    descriptionHtml: null,
    icon: null,
    coverImageId: null,
    coverImageUrl: '/images/program-girls.jpg',
    status: 'PUBLISHED',
    featured: true,
    sortOrder: 20,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 3,
    slug: 'teacher-development',
    title: 'Teacher development',
    shortDescription:
      'Coaching and materials for teachers in partner schools, built around what they already teach.',
    descriptionHtml: null,
    icon: null,
    coverImageId: null,
    coverImageUrl: '/images/program-training.jpg',
    status: 'PUBLISHED',
    featured: true,
    sortOrder: 30,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
];

const projects = [
  {
    id: 1,
    slug: 'korangi-library',
    title: 'A lending library in Korangi',
    categoryId: 1,
    categoryName: 'Infrastructure',
    programId: 1,
    shortDescription:
      'Converting a disused storeroom into a lending library with 2,000 titles, open to every child in the neighbourhood.',
    descriptionHtml: null,
    coverImageId: null,
    coverImageUrl: '/images/story-teacher.jpg',
    location: 'Korangi, Karachi',
    status: 'ACTIVE',
    publishStatus: 'PUBLISHED',
    startDate: '2025-06-01',
    endDate: null,
    budgetAmount: null,
    spentAmount: null,
    beneficiaryCount: null,
    featured: true,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 2,
    slug: 'summer-bridge-camp',
    title: 'Summer bridge camp',
    categoryId: 2,
    categoryName: 'Learning',
    programId: 2,
    shortDescription:
      'Six weeks of catch-up classes through the summer holidays for children returning to formal school in August.',
    descriptionHtml: null,
    coverImageId: null,
    coverImageUrl: '/images/hero-classroom.jpg',
    location: 'Lyari, Karachi',
    status: 'COMPLETED',
    publishStatus: 'PUBLISHED',
    startDate: '2025-06-15',
    endDate: '2025-07-27',
    budgetAmount: null,
    spentAmount: null,
    beneficiaryCount: null,
    featured: false,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
];

const campaigns = [
  {
    id: 1,
    slug: 'library-books-2026',
    title: 'Fill the Korangi library',
    shortDescription: 'Two thousand titles, chosen with the children who will read them.',
    descriptionHtml: null,
    coverImageId: null,
    coverImageUrl: '/images/program-literacy.jpg',
    goalAmount: 850000,
    raisedAmount: 412500,
    progressPercent: 48,
    currency: 'PKR',
    startDate: '2025-10-01',
    endDate: '2026-03-31',
    status: 'ACTIVE',
    featured: true,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 2,
    slug: 'scholarships-2026',
    title: 'Keep forty girls in school',
    shortDescription:
      'A full year of fees, books and transport for forty girls in Classes 8 to 10.',
    descriptionHtml: null,
    coverImageId: null,
    coverImageUrl: '/images/program-girls.jpg',
    goalAmount: 1200000,
    raisedAmount: 960000,
    progressPercent: 80,
    currency: 'PKR',
    startDate: '2025-09-01',
    endDate: '2026-06-30',
    status: 'ACTIVE',
    featured: true,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 3,
    slug: 'teacher-stipends',
    title: 'Teacher coaching stipends',
    shortDescription: 'Release two teachers a week from class so they can coach their colleagues.',
    descriptionHtml: null,
    coverImageId: null,
    coverImageUrl: '/images/program-training.jpg',
    goalAmount: 400000,
    raisedAmount: 112000,
    progressPercent: 28,
    currency: 'PKR',
    startDate: '2025-11-01',
    endDate: '2026-05-31',
    status: 'ACTIVE',
    featured: false,
    seoTitle: null,
    seoDescription: null,
    publishedAt: now,
    createdAt: now,
    updatedAt: now,
  },
];

const reports = [
  {
    id: 1,
    reportType: 'ANNUAL_REPORT',
    title: 'Annual report 2025',
    description: null,
    documentMediaId: 1,
    documentUrl: null,
    documentFilename: 'annual-report-2025.pdf',
    documentSizeBytes: 2400000,
    periodYear: 2025,
    status: 'PUBLISHED',
    publishedAt: now,
    downloadCount: 0,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 2,
    reportType: 'FINANCIAL_STATEMENT',
    title: 'Audited financial statements 2025',
    description: null,
    documentMediaId: 2,
    documentUrl: null,
    documentFilename: 'financials-2025.pdf',
    documentSizeBytes: 1800000,
    periodYear: 2025,
    status: 'PUBLISHED',
    publishedAt: now,
    downloadCount: 0,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 3,
    reportType: 'ANNUAL_REPORT',
    title: 'Annual report 2024',
    description: null,
    documentMediaId: 3,
    documentUrl: null,
    documentFilename: 'annual-report-2024.pdf',
    documentSizeBytes: 2100000,
    periodYear: 2024,
    status: 'PUBLISHED',
    publishedAt: now,
    downloadCount: 0,
    createdAt: now,
    updatedAt: now,
  },
];

/**
 * Empty by default, and that is the point.
 *
 * The backend returns metrics only when an editor has published them *and* recorded a source.
 * Until then the homepage hides the impact band. Setting MOCK_METRICS=1 shows what the band looks
 * like with four verified figures — useful for reviewing the design, never a default.
 */
const impactMetrics = WITH_METRICS
  ? [
      { key: 'students', label: 'Students supported', value: 1240, unit: 'students' },
      { key: 'schools', label: 'Schools supported', value: 18, unit: 'schools' },
      { key: 'teachers', label: 'Teachers supported', value: 96, unit: 'teachers' },
      { key: 'communities', label: 'Communities reached', value: 7, unit: 'communities' },
    ]
  : [];

const navigation = {
  HEADER: [
    {
      id: 1,
      location: 'HEADER',
      parentId: null,
      label: 'About',
      url: '/about',
      sortOrder: 10,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 2,
      location: 'HEADER',
      parentId: null,
      label: 'Programmes',
      url: '/programs',
      sortOrder: 20,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 3,
      location: 'HEADER',
      parentId: null,
      label: 'Projects',
      url: '/projects',
      sortOrder: 30,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 4,
      location: 'HEADER',
      parentId: null,
      label: 'Campaigns',
      url: '/campaigns',
      sortOrder: 40,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 5,
      location: 'HEADER',
      parentId: null,
      label: 'News',
      url: '/news',
      sortOrder: 50,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 6,
      location: 'HEADER',
      parentId: null,
      label: 'Contact',
      url: '/contact',
      sortOrder: 60,
      visible: true,
      openNewTab: false,
      children: [],
    },
  ],
  FOOTER: [
    {
      id: 11,
      location: 'FOOTER',
      parentId: null,
      label: 'Our story',
      url: '/our-story',
      sortOrder: 10,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 12,
      location: 'FOOTER',
      parentId: null,
      label: 'Impact',
      url: '/impact',
      sortOrder: 20,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 13,
      location: 'FOOTER',
      parentId: null,
      label: 'Annual reports',
      url: '/annual-reports',
      sortOrder: 30,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 14,
      location: 'FOOTER',
      parentId: null,
      label: 'Gallery',
      url: '/gallery',
      sortOrder: 40,
      visible: true,
      openNewTab: false,
      children: [],
    },
  ],
  FOOTER_LEGAL: [
    {
      id: 21,
      location: 'FOOTER_LEGAL',
      parentId: null,
      label: 'Privacy policy',
      url: '/privacy-policy',
      sortOrder: 10,
      visible: true,
      openNewTab: false,
      children: [],
    },
    {
      id: 22,
      location: 'FOOTER_LEGAL',
      parentId: null,
      label: 'Terms',
      url: '/terms-and-conditions',
      sortOrder: 20,
      visible: true,
      openNewTab: false,
      children: [],
    },
  ],
};

/**
 * Settings, in the shape the admin API uses (`key` / `value`) because `SettingsService` maps that
 * into its view model. Only the keys the public shell reads are supplied; everything else falls
 * back to the client-side defaults.
 */
const settings = [
  { key: 'site.name', value: 'Roshan Taleem Foundation' },
  { key: 'site.tagline', value: 'Education, built with Karachi' },
  {
    key: 'site.description',
    value: 'An education charity working with partner schools across Karachi.',
  },
  {
    key: 'site.footer_about',
    value:
      'We support safe classrooms, trained teachers and children who are the first in their family to finish school.',
  },
  { key: 'contact.email', value: 'hello@roshantaleem.org' },
  { key: 'contact.phone', value: '+92 21 3456 7890' },
  { key: 'contact.address', value: '2nd Floor, 14-C, Shahrah-e-Faisal' },
  { key: 'contact.city', value: 'Karachi' },
  { key: 'contact.country', value: 'Pakistan' },
  { key: 'contact.office_hours', value: 'Mon–Fri, 9am–5pm PKT' },
  { key: 'footer.copyright', value: 'Registered charity. All rights reserved.' },
  { key: 'social.facebook', value: 'https://facebook.com/' },
  { key: 'social.instagram', value: 'https://instagram.com/' },
  { key: 'social.linkedin', value: 'https://linkedin.com/' },
];

/* ------------------------------------------------------------------ routing */

const routes = {
  'GET /api/v1/public/cms/homepage': () => homepageSections,
  'GET /api/v1/public/impact': () => impactMetrics,
  'GET /api/v1/public/programs': () => programs,
  'GET /api/v1/public/projects': () => projects,
  'GET /api/v1/public/projects/categories': () => [
    { id: 1, slug: 'infrastructure', name: 'Infrastructure' },
    { id: 2, slug: 'learning', name: 'Learning' },
  ],
  'GET /api/v1/public/campaigns': () => campaigns,
  'GET /api/v1/public/reports': () => reports,
  'GET /api/v1/public/news': () => [],
  'GET /api/v1/public/events': () => [],
  'GET /api/v1/public/gallery': () => [],
  'GET /api/v1/public/settings': () => settings,
  'GET /api/v1/public/cms/navigation': (url) => {
    const location = url.searchParams.get('location') ?? 'HEADER';
    return navigation[location] ?? [];
  },
};

const server = createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const key = `${req.method} ${url.pathname}`;

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  const handler = routes[key];
  if (handler) {
    const body = JSON.stringify(handler(url));
    res.writeHead(200);
    res.end(body);
    return;
  }

  // A CMS page that does not exist is a 404 the client already handles; anything else is
  // logged so a typo in a fixture path is visible rather than silent.
  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found', path: url.pathname }));
  console.log(`  404  ${key}`);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Mock API listening on http://0.0.0.0:${PORT}`);
  console.log(
    `  impact metrics: ${WITH_METRICS ? '4 verified (MOCK_METRICS=1)' : 'empty — the homepage hides the band, as designed'}`,
  );
  console.log('  Development only. Not part of the build, not deployed.');
});
