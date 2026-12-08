#!/usr/bin/env node
/**
 * Fails when a decorative element is positioned outside the box that clips it.
 *
 * The hero's ring lived at `inset-inline-start: -12rem` with a 30rem width. Its parent had
 * `overflow: clip`, so it never produced a scrollbar and never showed up in any overflow
 * check — but a third of a 480px circle sat against the edge of the page with nothing on it,
 * and on a screenshot it read as a graphic bleeding off the layout. That is the shape of bug
 * this file exists to catch: one an automated check misses and a person sees immediately.
 *
 * The rule is not "no negative offsets". A wash that bleeds a few pixels past its container
 * is a deliberate technique. The rule is that a *large* offset must be paired with a parent
 * that clips, and that it must not be so large that the element is mostly invisible — if
 * more than a third of the shape is outside, it was not intended to be there.
 *
 *   node scripts/check-decorative-overflow.mjs
 */
import { readFileSync } from 'node:fs';
import { globSync } from 'node:fs';
import { execSync } from 'node:child_process';

const FILES = execSync("find src -name '*.scss' -not -path '*/node_modules/*'", {
  encoding: 'utf8',
})
  .trim()
  .split('\n')
  .filter(Boolean);

/** A rem or percentage offset on a positional property. */
const OFFSET =
  /(inset-inline-(?:start|end)|inset-block-(?:start|end)|left|right|top|bottom)\s*:\s*(-\d*\.?\d+(?:rem|%))/;

/** Widths and heights, to work out how much of a shape falls outside. */
const SIZE = /^\s*(width|height)\s*:\s*([\d.]+)(rem|%)/m;

const problems = [];

for (const file of FILES) {
  const css = readFileSync(file, 'utf8');

  // Walk rule blocks. Enough for a lint: these files are flat, hand-written SCSS with no
  // nesting deeper than a media query, which the block scanner below respects.
  const blocks = css.split(/\n(?=[.#a-zA-Z@:\[])/);

  for (const block of blocks) {
    const selector = block.slice(0, block.indexOf('{')).trim();
    if (!selector || selector.startsWith('@') || !block.includes('{')) continue;

    const body = block.slice(block.indexOf('{'));
    const offsetMatch = body.match(OFFSET);
    const sizeMatch = body.match(SIZE);
    if (!offsetMatch || !sizeMatch) continue;

    const [, property, rawOffset] = offsetMatch;
    if (!rawOffset.endsWith('rem')) continue;

    const offset = Math.abs(parseFloat(rawOffset));
    const size = parseFloat(sizeMatch[2]);
    if (sizeMatch[3] !== 'rem') continue;

    // How much of the shape is outside, as a fraction, assuming the offset is along the
    // length the size describes.
    const outside = offset / size;
    if (outside >= 1) continue; // entirely outside: always intentional, e.g. a reveal

    if (outside > 0.34) {
      problems.push({
        file,
        selector,
        detail:
          `${property}: -${offset}rem against ${sizeMatch[1]}: ${size}rem means ` +
          `${Math.round(outside * 100)}% of the shape sits outside its container`,
      });
    }
  }
}

if (problems.length) {
  console.error('Decorative elements positioned mostly outside their container:\n');
  for (const p of problems) {
    console.error(`  ${p.file}`);
    console.error(`    ${p.selector}`);
    console.error(`    ${p.detail}\n`);
  }
  console.error('Fix by removing the shape, or by clipping it where it is declared —');
  console.error('not by adding overflow: hidden to a parent that also holds content.');
  process.exit(1);
}

console.log(`Decorative offsets: checked ${FILES.length} stylesheets, nothing mostly outside.`);
