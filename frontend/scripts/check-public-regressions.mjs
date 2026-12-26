import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const tokens = read('../src/styles/_tokens.scss');
const buttons = read('../src/app/shared/components/button/button.component.scss');
const globalStyles = read('../src/styles.scss');
const homeStyles = read('../src/app/public/pages/home/home.component.scss');
const homeHtml = read('../src/app/public/pages/home/home.component.html');
const homeTs = read('../src/app/public/pages/home/home.component.ts');
const campaignsTs = read('../src/app/public/pages/campaigns/campaigns.component.ts');
const footerHtml = read('../src/app/public/layout/public-layout.component.html');
const layoutStyles = read('../src/app/public/layout/public-layout.component.scss');
const footerTs = read('../src/app/public/layout/public-layout.component.ts');
const settings = read('../src/app/core/services/settings.service.ts');
const paletteMigration = read('../../backend/src/main/resources/db/migration/V17__set_sddo_canonical_palette.sql');
const sddoContentMigration = read('../../backend/src/main/resources/db/migration/V19__refresh_sddo_program_and_project_content.sql');
const partnerContentMigration = read('../../backend/src/main/resources/db/migration/V20__refresh_partner_page_from_profile.sql');

const failures = [];
const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

function token(name) {
  const match = tokens.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  if (!match) throw new Error(`Missing or non-hex design token --${name}`);
  return match[1];
}

function luminance(hex) {
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground, background) {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const primary = token('color-primary');
const accent = token('color-accent');
expect(token('color-navy') === '#123d58', 'Canonical navy token is incorrect.');
expect(token('color-blue') === '#1769a6', 'Canonical blue token is incorrect.');
expect(accent === '#f4bb55', 'Canonical gold token is incorrect.');
expect(token('color-gold-hover') === '#eba83d', 'Canonical gold hover token is incorrect.');
expect(token('color-surface') === '#f4f7fa', 'Canonical surface token is incorrect.');
expect(token('color-heading') === '#142433', 'Canonical heading token is incorrect.');
expect(token('color-border') === '#dce4eb', 'Canonical border token is incorrect.');
const accentHover = token('color-accent-hover');
const inverse = token('text-inverse');
const onDark = token('on-dark-body');
const footer = token('footer-text');

for (const [role, foreground, background] of [
  ['Primary and secondary button text', inverse, primary],
  ['Donate/accent button text', primary, accent],
  ['Donate/accent hover text', primary, accentHover],
  ['Hero heading', inverse, primary],
  ['Hero body', onDark, primary],
  ['Dark-section eyebrow', accent, primary],
  ['Footer copyright', footer, primary],
  ['Get Involved heading', primary, accent],
  ['Get Involved body', primary, accent],
  ['Dark-section focus indicator', accent, primary],
  ['Light-surface focus indicator', primary, '#ffffff'],
]) {
  const ratio = contrast(foreground, background);
  expect(ratio >= 4.5, `${role} contrast is ${ratio.toFixed(2)}:1 (requires 4.5:1).`);
  console.log(`${ratio >= 4.5 ? 'PASS' : 'FAIL'} ${role}: ${ratio.toFixed(2)}:1`);
}

expect(settings.includes("primaryColor: '#123d58'"), 'Runtime primary fallback is not the approved navy.');
expect(settings.includes("secondaryColor: '#1769a6'"), 'Runtime secondary fallback is not the approved blue.');
expect(settings.includes("accentColor: '#f4bb55'"), 'Runtime accent fallback is not the approved gold.');
expect(paletteMigration.includes("setting_value = '#1769A6'"), 'Forward palette migration does not update the default blue.');
expect(paletteMigration.includes("setting_value = '#F4BB55'"), 'Forward palette migration does not update the default gold.');
expect(/min-height:\s*48px;[\s\S]*?padding-inline:\s*24px;/.test(buttons), 'Shared buttons must be at least 48px high with 24px horizontal padding.');
expect(buttons.includes('box-shadow 180ms ease'), 'Shared button transition must remain a restrained 180ms.');
expect(/\.btn--primary[\s\S]*?background:\s*var\(--color-primary\)[\s\S]*?color:\s*var\(--text-inverse\)/.test(buttons), 'Primary button must use navy with white text.');
expect(/\.btn--accent\s*\{[^}]*background:\s*var\(--color-gold\);[^}]*color:\s*var\(--color-navy\);[^}]*border-color:\s*var\(--color-gold\)/s.test(buttons), 'Accent/donate buttons must use the fixed gold and navy palette.');
expect(/\.btn--accent\s*\{[\s\S]*?&:hover:not\(:disabled\):not\(\[aria-disabled='true'\]\)\s*\{[^}]*background:\s*var\(--color-gold-hover\)/s.test(buttons), 'Accent/donate button hover must use the fixed darker gold.');
expect(/:host-context\(\.hero\)[\s\S]*?\.btn--outline[\s\S]*?border-color:\s*var\(--text-inverse\)[\s\S]*?color:\s*var\(--text-inverse\)/.test(buttons), 'Outline buttons on dark surfaces must use a white border and text.');
expect(/opacity:\s*1;/.test(buttons), 'Disabled buttons must preserve their foreground/background contrast.');
expect(/:root body \.hero h1\.hero__title/.test(globalStyles), 'Hero heading does not outrank the global display color rule.');
expect(/:root body \.hero p\.hero__body\[class\]\[class\]/.test(globalStyles), 'Hero body does not outrank generic paragraph color.');
expect(/:root body \.site-footer \.footer-bottom p\.footer-bottom__copyright/.test(globalStyles), 'Footer copyright needs an explicit high-specificity foreground.');
expect(/\.programs-track\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s.test(homeStyles), 'Programme track is not explicitly a four-column desktop grid.');
expect(/\.involve\s*\{[^}]*background:\s*var\(--color-gold\)/s.test(homeStyles), 'Get Involved must use the warm gold band.');
expect(/\.involve__band-title[\s\S]*?color:\s*var\(--color-navy\)/s.test(homeStyles), 'Get Involved heading must use navy on gold.');
expect(/@media \(max-width:\s*1023px\)[\s\S]*?\.programs-track\s*\{[^}]*repeat\(2,\s*minmax\(0,\s*1fr\)\)[^}]*gap:\s*20px/s.test(homeStyles), 'Programme tablet grid must use two columns and a 20px gap.');
expect(/@media \(max-width:\s*599px\)[\s\S]*?\.programs-track\s*\{[^}]*minmax\(0,\s*1fr\)[^}]*gap:\s*16px/s.test(homeStyles), 'Programme mobile grid must use one column and a 16px gap.');
expect(/\.program-card__media[^}]*aspect-ratio:\s*16\s*\/\s*9/s.test(homeStyles), 'Programme card images must retain a 16:9 ratio.');
expect(/\.program-card__body\s*\{[^}]*flex:\s*1/s.test(homeStyles), 'Programme card bodies must stretch to keep CTAs aligned.');
expect(homeHtml.includes('Illustrative photo'), 'Fallback programme photography must be identified as illustrative.');
expect(/'school-support':\s*PHOTO\.girls[\s\S]*?'after-school-learning':\s*PHOTO\.literacy[\s\S]*?'teacher-development':\s*PHOTO\.training[\s\S]*?'digital-literacy':\s*PHOTO\.teacher/.test(read('../src/app/public/utils/photo-fallback.ts')), 'Seeded programmes must map to distinct, relevant fallback images.');
expect(!/hero__arrow|hero__dots|hero__dot-btn|Previous slide|Next slide|hero__controls/.test(homeHtml + homeStyles), 'Visible hero arrows, pagination, or a control bar remain.');
expect(/hero__playback-toggle/.test(homeHtml) && /:focus-visible[\s\S]*?opacity:\s*1/.test(homeStyles), 'Keyboard users need a focus-revealed playback control.');
expect(/import Swiper from 'swiper'/.test(homeTs) && /modules:\s*\[A11y, Autoplay\]/.test(homeTs), 'The hero must use the Swiper carousel library.');
expect(/delay:\s*3000/.test(homeTs) && /waitForTransition:\s*false/.test(homeTs) && /transition:\s*opacity 800ms ease/.test(homeStyles), 'Hero autoplay must run every three seconds without waiting on the CSS fade transition.');
expect(/loop:\s*slides\.length > 1/.test(homeTs) && /allowTouchMove:\s*slides\.length > 1/.test(homeTs), 'Hero must loop and accept swipes when multiple images exist.');
expect(/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(homeTs) && /!this\.reducedMotion[\s\S]*?\? \{ delay: 3000/.test(homeTs), 'Reduced-motion preferences must disable autoplay.');
expect(/\.hero__image\s*\{[^}]*object-fit:\s*cover/s.test(homeStyles), 'Hero images must cover a consistent slide frame.');
expect(/title = 'About SDDO'[\s\S]*?subtitle = 'A community-rooted organization working with underserved communities across Sindh\.'/s.test(sddoContentMigration), 'About page should use a concise title and summary from the SDDO profile.');
expect(['aaltp-umerkot-kunri', 'arb-school-system-karachi', 'assistive-devices-cm-fund', 'nfe-centres-umerkot', 'nfe-centres-tharparkar', 'computer-lab-arb-sindh-bank', 'dems-study-unesco-iiep-mofept', 'arb-school-umerkot-enrollment-2025', 'flood-response-awaz-cds', 'middle-high-school-program-sef', 'bbsydp-youth-development'].every((slug) => sddoContentMigration.includes(`'${slug}'`)), 'Projects listed in the supplied SDDO profile must be published from the existing projects page.');
expect(/SET publish_status = 'DRAFT'[\s\S]*?WHERE slug = 'scholarship-cycle'/s.test(sddoContentMigration), 'The generic scholarship seed project must no longer appear as a real SDDO project.');
expect(/title = 'Partner with SDDO'[\s\S]*?WHERE slug = 'become-a-partner'/s.test(partnerContentMigration), 'The existing partner page must use SDDO profile content.');
expect(/does not mean every relationship is current, funded or a formal institutional partnership/i.test(partnerContentMigration), 'Partner names must be qualified according to the source profile’s verification caution.');
expect(/app-alert\.campaigns__transparency\s*\{[^}]*margin-block-end:\s*var\(--s-8\)/s.test(campaignsTs), 'Campaign transparency alert must be separated from the campaign list heading.');
expect(/\.group-title\s*\{[^}]*margin:\s*0 0 var\(--s-4\)/s.test(campaignsTs), 'Campaign headings must have clear spacing before their cards.');
expect(/:host-context\(\.involve\) \.btn--accent\s*\{[^}]*background:\s*var\(--color-navy\)[^}]*color:\s*var\(--color-on-dark\)/s.test(buttons), 'Donate in the gold involvement band must use a visible navy button, not gold-on-gold.');
expect(/:host-context\(\.involve\) \.btn--ghost-light\s*\{[^}]*background:\s*var\(--color-navy\)[^}]*color:\s*var\(--color-on-dark\)[^}]*border-color:\s*var\(--color-navy\)/s.test(buttons), 'Every involvement action must use the same solid navy button treatment on gold.');
expect(/onHeroImageError\(\$event, slide\.fallbackImageUrl\)/.test(homeHtml) && /fallbackApplied/.test(homeTs), 'CMS image load failures must fall back to an approved local hero image.');
expect(/\.hero__inner\s*\{[^}]*min-height:\s*490px/s.test(homeStyles), 'Desktop hero height should target 480–500px.');
expect(/\.hero__title\s*\{[^}]*font-size:\s*48px/s.test(homeStyles), 'Desktop hero title should be 48px.');
expect(/@media \(max-width:\s*1023px\)[\s\S]*?\.hero__title\s*\{[^}]*font-size:\s*40px/s.test(homeStyles), 'Tablet hero title should be 40px.');
expect(/@media \(max-width:\s*767px\)[\s\S]*?\.hero__title\s*\{[^}]*font-size:\s*32px/s.test(homeStyles), 'Mobile hero title should be 32px.');
expect(/class="header-container header-bar__inner"/.test(footerHtml), 'Public header must use its own wide container.');
expect(/\.header-container\s*\{[^}]*max-width:\s*1840px/.test(layoutStyles), 'Header max width should be 1840px without widening page sections.');
expect(/padding-inline:\s*40px/.test(layoutStyles) && /padding-inline:\s*24px/.test(layoutStyles) && /padding-inline:\s*16px/.test(layoutStyles), 'Header horizontal padding must adapt from desktop to mobile.');
expect(footerHtml.includes('© {{ year }} Sindh Desert Development Organization. All rights reserved.'), 'Footer must display the required SDDO copyright line.');
expect(/footerAbout\s*=\s*computed\(\(\)\s*=>[\s\S]*?placeholder\|admin panel\|configured for\|managed from/i.test(footerTs), 'Public footer must suppress CMS placeholder/administration copy.');

// Phase 3: guard the observed desktop story issue and shared listing card contract.
const cardStyles = read('../src/app/public/components/content-card/content-card.component.scss');
const listingStyles = read('../src/styles/_layout.scss');
expect(
  /\.story__inner\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:/s.test(homeStyles),
  'Homepage story must use a real grid, not a full-width stacked desktop image.',
);
expect(
  /\.card__media\s*\{[^}]*aspect-ratio:\s*16\s*\/\s*9/s.test(cardStyles),
  'Public listing images must have a consistent 16:9 aspect ratio.',
);
expect(
  contrast(token('color-blue'), token('color-surface')) >= 4.5,
  'Public card category labels must meet 4.5:1 contrast.',
);
expect(
  /\.listing-grid\s*\{[^}]*display:\s*grid;[^}]*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s.test(
    listingStyles,
  ),
  'Public listing grid must use three columns on desktop.',
);
expect(
  /@media \(max-width:\s*599px\)[\s\S]*?\.listing-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s.test(
    listingStyles,
  ),
  'Public listing grid must stack on phones.',
);
for (const page of ['programs', 'projects']) {
  const source = read('../src/app/public/pages/' + page + '/' + page + '.component.ts');
  expect(
    !source.includes('scroll-row'),
    page + ' listing may not hide cards in a sideways scroller.',
  );
}

if (failures.length) {
  console.error('\nPublic regression checks failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nPublic regression checks passed.');
}
