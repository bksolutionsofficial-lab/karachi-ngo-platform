#!/usr/bin/env node
/**
 * Fails the build when a stylesheet references a custom property that is never defined.
 *
 * This is not pedantry. An undefined custom property makes every declaration that uses it
 * invalid at computed-value time, and CSS reports nothing: `width: min(100% - 2.5rem,
 * var(--container))` becomes no width at all, silently. That is exactly how the whole site
 * shipped edge-to-edge with no gutters while every build and test passed.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const files = [];

(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full);
    else if (entry.endsWith('.scss')) files.push(full);
  }
})(SRC);

const defined = new Set();
const used = new Map();

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)) defined.add(m[1]);
  for (const m of text.matchAll(/var\((--[a-z0-9-]+)/g)) {
    if (!used.has(m[1])) used.set(m[1], new Set());
    used.get(m[1]).add(relative(SRC, file));
  }
}

const missing = [...used.keys()].filter((name) => !defined.has(name)).sort();

if (missing.length) {
  console.error(
    `\n${missing.length} custom propert${missing.length === 1 ? 'y is' : 'ies are'} used but never defined:\n`,
  );
  for (const name of missing) {
    console.error(`  ${name}`);
    for (const file of [...used.get(name)].sort()) console.error(`      ${file}`);
  }
  console.error(
    '\nAn undefined custom property makes the whole declaration invalid, and CSS reports' +
      ' nothing. Define the token, or pass a fallback: var(--name, 1rem).\n',
  );
  process.exit(1);
}

console.log(`CSS tokens: ${defined.size} defined, ${used.size} referenced, all resolve.`);
