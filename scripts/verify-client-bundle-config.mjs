#!/usr/bin/env node
/**
 * Verifies that a built client bundle (`dist/assets/*.js`) compiled with the shared
 * Docker build-args list actually embeds the exact expected `VITE_FIREBASE_PROJECT_ID`,
 * `VITE_FIREBASE_DATABASE_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, and `VITE_FIREBASE_APP_ID`
 * for the target environment (`production` or `staging`), and does NOT embed the
 * opposite environment's values as compiled `VITE_FIREBASE_*` env entries.
 *
 * Uses strict key-value matching on Vite's serialized `import.meta.env` object
 * (avoiding false positives from bundled `config/firestore-databases.json` JSON literals).
 *
 * Usage:
 *   node scripts/verify-client-bundle-config.mjs --env=production|staging --dist-dir=/path/to/dist
 */

import fs from 'node:fs';
import path from 'node:path';
import { resolveDockerBuildArgs } from './resolve-docker-build-args.mjs';

function parseArgs(argv) {
  let env = '';
  let distDir = '';
  for (const arg of argv) {
    if (arg.startsWith('--env=')) env = arg.slice('--env='.length).trim();
    else if (arg.startsWith('--dist-dir=')) distDir = arg.slice('--dist-dir='.length).trim();
    else throw new Error(`Unknown argument: ${arg}`);
  }
  if (env !== 'production' && env !== 'staging') {
    throw new Error(`--env must be "production" or "staging" (received "${env}")`);
  }
  if (!distDir) {
    throw new Error('--dist-dir is required');
  }
  return { env, distDir };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasCompiledEnvPair(jsContent, key, value) {
  const re = new RegExp(`["'\`]?${escapeRegex(key)}["'\`]?\\s*:\\s*["'\`]${escapeRegex(value)}["'\`]`);
  return re.test(jsContent);
}

function collectJsFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

function main() {
  const { env, distDir } = parseArgs(process.argv.slice(2));
  const expected = resolveDockerBuildArgs(env);
  const oppositeEnv = env === 'production' ? 'staging' : 'production';
  const opposite = resolveDockerBuildArgs(oppositeEnv);

  const assetsDir = path.resolve(distDir, 'assets');
  const jsFiles = collectJsFiles(assetsDir);
  if (jsFiles.length === 0) {
    console.error(`[Bundle Config Check] ERROR: No .js assets found in ${assetsDir}`);
    process.exit(1);
  }

  const combined = jsFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');

  const requiredPairs = [
    ['VITE_FIREBASE_PROJECT_ID', expected.VITE_FIREBASE_PROJECT_ID],
    ['VITE_FIREBASE_DATABASE_ID', expected.VITE_FIREBASE_DATABASE_ID],
    ['VITE_FIREBASE_AUTH_DOMAIN', expected.VITE_FIREBASE_AUTH_DOMAIN],
    ['VITE_FIREBASE_APP_ID', expected.VITE_FIREBASE_APP_ID],
  ];

  const failures = [];
  for (const [key, val] of requiredPairs) {
    if (!hasCompiledEnvPair(combined, key, val)) {
      failures.push(`Missing compiled ${key}="${val}" in ${assetsDir}`);
    }
  }

  // Ensure the opposite environment's projectId / databaseId was NOT compiled into VITE_FIREBASE_*
  if (hasCompiledEnvPair(combined, 'VITE_FIREBASE_PROJECT_ID', opposite.VITE_FIREBASE_PROJECT_ID)) {
    failures.push(
      `Cross-environment contamination: found ${oppositeEnv} VITE_FIREBASE_PROJECT_ID="${opposite.VITE_FIREBASE_PROJECT_ID}" in ${env} bundle`
    );
  }
  if (hasCompiledEnvPair(combined, 'VITE_FIREBASE_DATABASE_ID', opposite.VITE_FIREBASE_DATABASE_ID)) {
    failures.push(
      `Cross-environment contamination: found ${oppositeEnv} VITE_FIREBASE_DATABASE_ID="${opposite.VITE_FIREBASE_DATABASE_ID}" in ${env} bundle`
    );
  }

  if (failures.length > 0) {
    console.error(`[Bundle Config Check] FAIL (${env}) across ${jsFiles.length} asset(s):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(
    `[Bundle Config Check] PASS (${env}): verified compiled VITE_FIREBASE_PROJECT_ID="${expected.VITE_FIREBASE_PROJECT_ID}", VITE_FIREBASE_DATABASE_ID="${expected.VITE_FIREBASE_DATABASE_ID}", VITE_FIREBASE_APP_ID="${expected.VITE_FIREBASE_APP_ID}" across ${jsFiles.length} JS asset(s).`
  );
}

main();
