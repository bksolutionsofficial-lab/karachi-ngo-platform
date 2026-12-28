import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const frontendDir = resolve(scriptDir, '..');

function gitValue(args) {
  try {
    return execFileSync('git', args, {
      cwd: frontendDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

const sourceRef =
  process.env.BUILD_VERSION ||
  process.env.GITHUB_SHA ||
  process.env.CF_PAGES_COMMIT_SHA ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.RAILWAY_GIT_COMMIT_SHA ||
  process.env.SOURCE_VERSION ||
  gitValue(['rev-parse', 'HEAD']);
const buildVersion = sourceRef ? sourceRef.slice(0, 8) : 'unversioned';
const builtAt =
  process.env.BUILD_TIME ||
  new Date()
    .toISOString()
    .replace('T', ' ')
    .replace(/\.\d{3}Z$/, ' UTC');
const ngCli = resolve(frontendDir, 'node_modules/@angular/cli/bin/ng.js');

const result = spawnSync(
  process.execPath,
  [
    ngCli,
    'build',
    `--define=__APP_BUILD_VERSION__=${JSON.stringify(buildVersion)}`,
    `--define=__APP_BUILD_TIME__=${JSON.stringify(builtAt)}`,
    `--define=__TURNSTILE_SITE_KEY__=${JSON.stringify(process.env.TURNSTILE_SITE_KEY || "")}`,
  ],
  { cwd: frontendDir, stdio: 'inherit' },
);

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
