import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const tokens = read('../src/styles/_tokens.scss');
const buttons = read('../src/app/shared/components/button/button.component.scss');
const globalStyles = read('../src/styles.scss');
const homeStyles = read('../src/app/public/pages/home/home.component.scss');
const homeHtml = read('../src/app/public/pages/home/home.component.html');
const homeTs = read('../src/app/public/pages/home/home.component.ts');
const footerHtml = read('../src/app/public/layout/public-layout.component.html');
const footerTs = read('../src/app/public/layout/public-layout.component.ts');
const settings = read('../src/app/core/services/settings.service.ts');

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
  ['Get Involved heading', inverse, primary],
  ['Get Involved body', onDark, primary],
  ['Dark-section focus indicator', accent, primary],
  ['Light-surface focus indicator', primary, '#ffffff'],
]) {
  const ratio = contrast(foreground, background);
  expect(ratio >= 4.5, `${role} contrast is ${ratio.toFixed(2)}:1 (requires 4.5:1).`);
  console.log(`${ratio >= 4.5 ? 'PASS' : 'FAIL'} ${role}: ${ratio.toFixed(2)}:1`);
}

expect(settings.includes("primaryColor: '#123d58'"), 'Runtime primary fallback is not the approved navy.');
expect(settings.includes("secondaryColor: '#236a92'"), 'Runtime secondary fallback is not the approved blue.');
expect(settings.includes("accentColor: '#e6aa47'"), 'Runtime accent fallback is not the approved gold.');
expect(/\.btn--primary[\s\S]*?background:\s*var\(--color-primary\)[\s\S]*?color:\s*var\(--text-inverse\)/.test(buttons), 'Primary button must use navy with white text.');
expect(/\.btn--accent[\s\S]*?background:\s*var\(--color-accent\)[\s\S]*?color:\s*var\(--text-on-accent\)/.test(buttons), 'Accent/donate button must use gold with semantic navy text.');
expect(/:host-context\(\.hero\)[\s\S]*?\.btn--outline[\s\S]*?border-color:\s*var\(--text-inverse\)[\s\S]*?color:\s*var\(--text-inverse\)/.test(buttons), 'Outline buttons on dark surfaces must use a white border and text.');
expect(/opacity:\s*1;/.test(buttons), 'Disabled buttons must preserve their foreground/background contrast.');
expect(/:root body \.hero h1\.hero__title/.test(globalStyles), 'Hero heading does not outrank the global display color rule.');
expect(/:root body \.hero p\.hero__body\[class\]\[class\]/.test(globalStyles), 'Hero body does not outrank generic paragraph color.');
expect(/:root body \.site-footer \.footer-bottom p\.footer-bottom__copyright/.test(globalStyles), 'Footer copyright needs an explicit high-specificity foreground.');
expect(/\.programs-track\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/s.test(homeStyles), 'Programme track is not explicitly a four-column desktop grid.');
expect(/@media \(max-width:\s*1023px\)[\s\S]*?\.programs-track\s*\{[^}]*repeat\(2,\s*minmax\(0,\s*1fr\)\)[^}]*gap:\s*20px/s.test(homeStyles), 'Programme tablet grid must use two columns and a 20px gap.');
expect(/@media \(max-width:\s*599px\)[\s\S]*?\.programs-track\s*\{[^}]*minmax\(0,\s*1fr\)[^}]*gap:\s*16px/s.test(homeStyles), 'Programme mobile grid must use one column and a 16px gap.');
expect(/\.program-card__media[^}]*aspect-ratio:\s*16\s*\/\s*9/s.test(homeStyles), 'Programme card images must retain a 16:9 ratio.');
expect(/\.program-card__body\s*\{[^}]*flex:\s*1/s.test(homeStyles), 'Programme card bodies must stretch to keep CTAs aligned.');
expect(homeHtml.includes('Illustrative photo'), 'Fallback programme photography must be identified as illustrative.');
expect(/'school-support':\s*PHOTO\.girls[\s\S]*?'after-school-learning':\s*PHOTO\.literacy[\s\S]*?'teacher-development':\s*PHOTO\.training[\s\S]*?'digital-literacy':\s*PHOTO\.teacher/.test(read('../src/app/public/utils/photo-fallback.ts')), 'Seeded programmes must map to distinct, relevant fallback images.');
expect(!/hero__dots|hero__dot-btn|hero__autoplay/.test(homeHtml), 'Hero pagination or play/pause markup remains.');
expect(!/setInterval|Autoplay|autoplay/i.test(homeTs), 'Hero still contains auto-rotation logic.');
expect(footerHtml.includes('© {{ year }} Sindh Desert Development Organization. All rights reserved.'), 'Footer must display the required SDDO copyright line.');
expect(/footerAbout\s*=\s*computed\(\(\)\s*=>[\s\S]*?placeholder\|admin panel\|configured for\|managed from/i.test(footerTs), 'Public footer must suppress CMS placeholder/administration copy.');

if (failures.length) {
  console.error('\nPublic regression checks failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log('\nPublic regression checks passed.');
}
