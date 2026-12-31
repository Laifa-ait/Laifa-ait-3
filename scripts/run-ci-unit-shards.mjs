import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverTestSuites } from './discover-test-suites.mjs';

const args = process.argv.slice(2);
const singleShardArg = args.find((a) => a.startsWith('--shard='));
const totalShardsArg = args.find((a) => a.startsWith('--shards='));

let selectedShards = [];
let totalShards = 3;
let isSingleShardMode = false;

if (singleShardArg) {
  const raw = singleShardArg.slice('--shard='.length);
  const match = /^(\d+)\/(\d+)$/.exec(raw);
  if (!match) {
    console.error(`Invalid --shard value: ${raw} (expected <index>/<total>, e.g. 1/3)`);
    process.exit(1);
  }
  const shardIndex = Number.parseInt(match[1], 10);
  totalShards = Number.parseInt(match[2], 10);
  if (!Number.isInteger(totalShards) || totalShards < 1 || totalShards > 16 || shardIndex < 1 || shardIndex > totalShards) {
    console.error(`Invalid --shard bounds: ${raw}`);
    process.exit(1);
  }
  selectedShards = [shardIndex];
  isSingleShardMode = true;
} else {
  totalShards = totalShardsArg ? Number.parseInt(totalShardsArg.split('=')[1], 10) : 3;
  if (!Number.isInteger(totalShards) || totalShards < 1 || totalShards > 16) {
    console.error(`Invalid --shards value: ${totalShards}`);
    process.exit(1);
  }
  selectedShards = Array.from({ length: totalShards }, (_, i) => i + 1);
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

const modeLabel = isSingleShardMode
  ? `single CI matrix shard ${selectedShards[0]}/${totalShards}`
  : `${totalShards} native Vitest shards`;
console.log(
  `[Test Shards] Discovered ${allSuites.length} total test files (${unitSuites.length} unit/domain via ${modeLabel}, ${emulatorSuites.length} auto-discovered emulator suites delegated to emulator job).`
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'olmart-vitest-shards-'));
const collectedUnitFiles = new Set();
const cwdNorm = process.cwd().split(path.sep).join('/');

// Warm up Firestore emulator only when explicitly enabled for local/emulator runs
const shouldWarmupEmulator =
  process.env.ALLOW_TESTS_WITHOUT_EMULATOR !== 'true' && Boolean(process.env.FIRESTORE_EMULATOR_HOST);

if (shouldWarmupEmulator) {
  const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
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
}

try {
  for (const shard of selectedShards) {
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

  if (isSingleShardMode) {
    console.log(
      `\n[Test Shards] VERIFIED shard ${selectedShards[0]}/${totalShards}: ${collectedUnitFiles.size} unit/domain suites executed.`
    );
  } else {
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
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
