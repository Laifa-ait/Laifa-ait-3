import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverTestSuites } from './discover-test-suites.mjs';

const args = process.argv.slice(2);
const shardArg = args.find((a) => a.startsWith('--shards='));
const totalShards = shardArg ? Number.parseInt(shardArg.split('=')[1], 10) : 3;

if (!Number.isInteger(totalShards) || totalShards < 1 || totalShards > 16) {
  console.error(`Invalid --shards value: ${totalShards}`);
  process.exit(1);
}

const { allSuites, unitSuites, emulatorSuites } = discoverTestSuites();

if (allSuites.length === 0) {
  console.error('ERROR: No test files discovered under src/tests/.');
  process.exit(1);
}

if (unitSuites.length === 0) {
  console.error('ERROR: No unit/domain test files discovered.');
  process.exit(1);
}

if (unitSuites.length + emulatorSuites.length !== allSuites.length) {
  console.error('ERROR: Test suite partition mismatch.');
  process.exit(1);
}

console.log(
  `[Test Shards] Discovered ${allSuites.length} total test files (${unitSuites.length} unit/domain across ${totalShards} native Vitest shards, ${emulatorSuites.length} auto-discovered emulator suites delegated to emulator job).`
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'olmart-vitest-shards-'));
const collectedUnitFiles = new Set();
const cwdNorm = process.cwd().split(path.sep).join('/');

// Warm up local Firestore emulator JVM so first real query inside Shard 1 does not incur cold JIT latency
const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085';
const warmupProject = process.env.FIREBASE_TEST_PROJECT_ID || 'demo-olmart-test';
try {
  await fetch(
    `http://${emulatorHost}/v1/projects/${warmupProject}/databases/(default)/documents/auto_listings?pageSize=1`
  );
  await fetch(
    `http://${emulatorHost}/v1/projects/${warmupProject}/databases/(default)/documents/auto_parts?pageSize=1`
  );
} catch {
  // Ignore warmup errors; setup.ts remains authoritative for emulator presence
}

try {
  for (let shard = 1; shard <= totalShards; shard += 1) {
    const reportPath = path.join(tmpDir, `shard-${shard}.json`);
    const vitestArgs = [
      'vitest',
      'run',
      '--maxWorkers=1',
      '--fileParallelism=false',
      `--shard=${shard}/${totalShards}`,
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${reportPath}`,
      ...unitSuites,
    ];

    console.log(`\n[Test Shards] Running native Vitest shard ${shard}/${totalShards}...`);
    const res = spawnSync('npx', vitestArgs, {
      stdio: 'inherit',
      env: process.env,
    });

    if (res.status !== 0) {
      console.error(`[Test Shards] ERROR: Shard ${shard}/${totalShards} failed (exit ${res.status}).`);
      process.exit(res.status ?? 1);
    }

    if (!fs.existsSync(reportPath)) {
      console.error(`[Test Shards] ERROR: Missing Vitest JSON report for shard ${shard}/${totalShards}.`);
      process.exit(1);
    }

    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const testResults = Array.isArray(report.testResults) ? report.testResults : [];

    if (testResults.length === 0) {
      console.error(`[Test Shards] ERROR: Shard ${shard}/${totalShards} executed 0 test files.`);
      process.exit(1);
    }

    for (const fileResult of testResults) {
      const absName = String(fileResult.name || '').split(path.sep).join('/');
      const rel = absName.startsWith(`${cwdNorm}/`)
        ? absName.slice(cwdNorm.length + 1)
        : path.relative(process.cwd(), absName).split(path.sep).join('/');
      collectedUnitFiles.add(rel);
    }
  }

  // Enforce 100% file collection across allSuites = collectedUnitFiles U emulatorSuites
  const coveredFiles = new Set([...collectedUnitFiles, ...emulatorSuites]);
  const missingFiles = allSuites.filter((f) => !coveredFiles.has(f));
  const missingUnitFiles = unitSuites.filter((f) => !collectedUnitFiles.has(f));

  if (missingFiles.length > 0 || missingUnitFiles.length > 0) {
    console.error('[Test Shards] ERROR: Some test files were NOT collected by CI:');
    for (const f of new Set([...missingFiles, ...missingUnitFiles])) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }

  console.log(
    `\n[Test Shards] VERIFIED 100% collection: ${collectedUnitFiles.size}/${unitSuites.length} unit/domain suites executed + ${emulatorSuites.length} emulator suites = ${coveredFiles.size}/${allSuites.length} total files.`
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
