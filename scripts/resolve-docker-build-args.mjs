#!/usr/bin/env node
/**
 * Single source of truth resolver for Docker build arguments used identically by:
 *   - cloudbuild.yaml (production)
 *   - .cloudbuild/staging.yaml (staging)
 *   - .github/workflows/ci.yml (Job A: Docker Build & Runtime Smoke Verification)
 *
 * Combines:
 *   - config/firestore-databases.json (projectId + databaseId — never duplicated)
 *   - config/docker-build-args.json (public Firebase web app build-args per environment)
 *
 * Zero external dependencies so it runs cleanly inside bare `node:22-alpine` Cloud Build steps.
 *
 * Usage:
 *   node scripts/resolve-docker-build-args.mjs --env=production|staging [options]
 *     --write-build-args=<path>   Write `--build-arg=KEY=VALUE` lines (for Cloud Build `mapfile`)
 *     --write-deploy-env=<path>   Write shell-quoted deploy env vars (`<PREFIX>_FIREBASE_PROJECT_ID`, `<PREFIX>_FIREBASE_DATABASE_ID`)
 *     --format=json|docker-args|keyval|github-output
 */

import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_NON_EMPTY_KEYS = [
  'APP_ENV',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_DATABASE_ID',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_DATABASE_ID',
];

function parseArgs(argv) {
  const opts = {
    env: '',
    format: 'keyval',
    writeBuildArgs: '',
    writeDeployEnv: '',
  };
  for (const arg of argv) {
    if (arg.startsWith('--env=')) opts.env = arg.slice('--env='.length).trim();
    else if (arg.startsWith('--format=')) opts.format = arg.slice('--format='.length).trim();
    else if (arg.startsWith('--write-build-args='))
      opts.writeBuildArgs = arg.slice('--write-build-args='.length).trim();
    else if (arg.startsWith('--write-deploy-env='))
      opts.writeDeployEnv = arg.slice('--write-deploy-env='.length).trim();
    else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (opts.env !== 'production' && opts.env !== 'staging') {
    throw new Error(`--env must be "production" or "staging" (received "${opts.env}")`);
  }
  return opts;
}

export function resolveDockerBuildArgs(env, rootDir = process.cwd()) {
  const dbConfigPath = path.resolve(rootDir, 'config', 'firestore-databases.json');
  const buildArgsPath = path.resolve(rootDir, 'config', 'docker-build-args.json');

  const dbAll = JSON.parse(fs.readFileSync(dbConfigPath, 'utf8'));
  const argsAll = JSON.parse(fs.readFileSync(buildArgsPath, 'utf8'));

  const dbCfg = dbAll[env];
  const envCfg = argsAll[env];

  if (!dbCfg || typeof dbCfg !== 'object') {
    throw new Error(`Missing "${env}" entry in config/firestore-databases.json`);
  }
  if (!envCfg || typeof envCfg !== 'object') {
    throw new Error(`Missing "${env}" entry in config/docker-build-args.json`);
  }

  const projectId = String(dbCfg.projectId || '').trim();
  const databaseId = String(dbCfg.databaseId || '').trim();
  if (!projectId || !databaseId) {
    throw new Error(
      `Empty projectId ("${projectId}") or databaseId ("${databaseId}") for "${env}" in config/firestore-databases.json`
    );
  }

  const resolved = {
    APP_ENV: String(envCfg.APP_ENV || '').trim(),
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_AUTH_DOMAIN: `${projectId}.firebaseapp.com`,
    VITE_FIREBASE_API_KEY: String(envCfg.VITE_FIREBASE_API_KEY || '').trim(),
    VITE_FIREBASE_APP_ID: String(envCfg.VITE_FIREBASE_APP_ID || '').trim(),
    VITE_FIREBASE_STORAGE_BUCKET: `${projectId}.firebasestorage.app`,
    VITE_FIREBASE_MESSAGING_SENDER_ID: String(envCfg.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
    VITE_FIREBASE_MEASUREMENT_ID: String(envCfg.VITE_FIREBASE_MEASUREMENT_ID || '').trim(),
    VITE_FIREBASE_DATABASE_ID: databaseId,
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_DATABASE_ID: databaseId,
  };

  for (const key of REQUIRED_NON_EMPTY_KEYS) {
    if (!resolved[key]) {
      throw new Error(`Resolved Docker build-arg "${key}" is empty for environment "${env}".`);
    }
    if (/[\r\n]/.test(resolved[key])) {
      throw new Error(`Resolved Docker build-arg "${key}" contains illegal newline characters.`);
    }
  }

  return resolved;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const resolved = resolveDockerBuildArgs(opts.env);

  const entries = Object.entries(resolved).filter(
    ([key, val]) => val !== '' || key !== 'VITE_FIREBASE_MEASUREMENT_ID'
  );

  if (opts.writeBuildArgs) {
    const lines = entries.map(([k, v]) => `--build-arg=${k}=${v}`).join('\n') + '\n';
    fs.writeFileSync(opts.writeBuildArgs, lines, 'utf8');
  }

  if (opts.writeDeployEnv) {
    const prefix = opts.env === 'production' ? 'PROD' : 'STAGING';
    const content =
      `${prefix}_FIREBASE_PROJECT_ID=${JSON.stringify(resolved.FIREBASE_PROJECT_ID)}\n` +
      `${prefix}_FIREBASE_DATABASE_ID=${JSON.stringify(resolved.FIREBASE_DATABASE_ID)}\n`;
    fs.writeFileSync(opts.writeDeployEnv, content, 'utf8');
  }

  if (opts.writeBuildArgs || opts.writeDeployEnv) {
    console.log(
      `Resolved ${opts.env} Docker build config: projectId=${resolved.FIREBASE_PROJECT_ID} databaseId=${resolved.FIREBASE_DATABASE_ID} buildArgsCount=${entries.length}`
    );
    return;
  }

  if (opts.format === 'json') {
    console.log(JSON.stringify(resolved, null, 2));
  } else if (opts.format === 'docker-args') {
    console.log(entries.map(([k, v]) => `--build-arg=${k}=${v}`).join('\n'));
  } else if (opts.format === 'github-output') {
    const outFile = process.env.GITHUB_OUTPUT;
    const payload = entries.map(([k, v]) => `${k}=${v}`).join('\n');
    if (!outFile) {
      throw new Error('GITHUB_OUTPUT environment variable is not set.');
    }
    const delimiter = `DOCKER_BUILD_ARGS_${opts.env.toUpperCase()}_EOF`;
    fs.appendFileSync(
      outFile,
      `build_args<<${delimiter}\n${payload}\n${delimiter}\n` +
        `project_id=${resolved.FIREBASE_PROJECT_ID}\n` +
        `database_id=${resolved.FIREBASE_DATABASE_ID}\n`,
      'utf8'
    );
    console.log(
      `Exported ${entries.length} ${opts.env} build-args to GITHUB_OUTPUT (projectId=${resolved.FIREBASE_PROJECT_ID}, databaseId=${resolved.FIREBASE_DATABASE_ID})`
    );
  } else {
    console.log(entries.map(([k, v]) => `${k}=${v}`).join('\n'));
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  try {
    main();
  } catch (err) {
    console.error(`[Docker Build Args Resolver] ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}
