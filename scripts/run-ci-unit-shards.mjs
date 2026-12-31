import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverTestSuites } from './discover-test-suites.mjs';

function calculateShardRange(filesCount, index, count) {
  const baseShardSize = Math.floor(filesCount / count);
  const remainderTestFilesCount = filesCount % count;
  if (remainderTestFilesCount >= index) {
    const shardSize = baseShardSize + 1;
    return [shardSize * (index - 1), shardSize * index];
  }
  const shardStart =
    remainderTestFilesCount * (baseShardSize + 1) + (index - remainderTestFilesCount - 1) * baseShardSize;
  return [shardStart, shardStart + baseShardSize];
}

function computeExpectedShardFiles(files, shardIndex, totalShards, rootDir) {
  const rootNorm = rootDir.split(path.sep).join('/');
  const [start, end] = calculateShardRange(files.length, shardIndex, totalShards);
  return [...files]
    .map((relPath) => {
      const absPath = path.resolve(rootDir, relPath).split(path.sep).join('/');
      const specPath = absPath.startsWith(rootNorm) ? absPath.slice(rootNorm.length) : `/${relPath}`;
      return {
        relPath,
        hash: crypto.createHash('sha1').update(specPath).digest('hex'),
      };
    })
    .sort((a, b) => (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0))
    .slice(start, end)
    .map((item) => item.relPath);
}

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

const { allSuites, unitSuites, buildSuites, emulatorSuites } = discoverTestSuites();

if (allSuites.length === 0) {
  console.error('ERROR: No test files discovered under src/tests/.');
  process.exit(1);
}

if (unitSuites.length === 0) {
  console.error('ERROR: No unit/domain test files discovered.');
  process.exit(1);
}

if (unitSuites.length + buildSuites.length + emulatorSuites.length !== allSuites.length) {
  console.error('ERROR: Test suite partition mismatch.');
  process.exit(1);
}

const modeLabel = isSingleShardMode
  ? `single CI matrix shard ${selectedShards[0]}/${totalShards}`
  : `${totalShards} native Vitest shards`;
console.log(
  `[Test Shards] Discovered ${allSuites.length} total test files (${unitSuites.length} unit/domain via ${modeLabel}, ${buildSuites.length} build-dependent suites in build job, ${emulatorSuites.length} auto-discovered emulator suites delegated to emulator job).`
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'olmart-vitest-shards-'));
const collectedUnitFiles = new Set();
const cwd = process.cwd();
const cwdNorm = cwd.split(path.sep).join('/');
const unitSuiteSet = new Set(unitSuites);
const shouldEnableCoverage = isSingleShardMode || args.includes('--coverage');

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
    const expectedShardFiles = computeExpectedShardFiles(unitSuites, shard, totalShards, cwd);
    const coverageArgs = shouldEnableCoverage
      ? isSingleShardMode
        ? [
            '--coverage',
            '--coverage.thresholds.lines=0',
            '--coverage.thresholds.functions=0',
            '--coverage.thresholds.branches=0',
            '--coverage.thresholds.statements=0',
          ]
        : ['--coverage']
      : [];
    const vitestArgs = [
      '--no-install',
      'vitest',
      'run',
      '--maxWorkers=1',
      '--fileParallelism=false',
      `--shard=${shard}/${totalShards}`,
      '--reporter=default',
      '--reporter=json',
      `--outputFile=${reportPath}`,
      ...coverageArgs,
      ...unitSuites,
    ];

    console.log(
      `\n[Test Shards] Running native Vitest shard ${shard}/${totalShards} (expected ${expectedShardFiles.length} suites, coverage=${shouldEnableCoverage})...`
    );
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

    const shardCollected = new Set();
    for (const fileResult of testResults) {
      const absName = String(fileResult.name || '').split(path.sep).join('/');
      const rel = absName.startsWith(`${cwdNorm}/`)
        ? absName.slice(cwdNorm.length + 1)
        : path.relative(cwd, absName).split(path.sep).join('/');
      if (!unitSuiteSet.has(rel)) {
        console.error(`[Test Shards] ERROR: Unexpected file outside unitSuites: ${rel}`);
        process.exit(1);
      }
      shardCollected.add(rel);
      collectedUnitFiles.add(rel);
    }

    const missingInShard = expectedShardFiles.filter((f) => !shardCollected.has(f));
    const unexpectedInShard = [...shardCollected].filter((f) => !expectedShardFiles.includes(f));
    if (missingInShard.length > 0 || unexpectedInShard.length > 0) {
      console.error(
        `[Test Shards] ERROR: Shard ${shard}/${totalShards} partition mismatch (executed ${shardCollected.size}/${expectedShardFiles.length}).`
      );
      for (const f of missingInShard) console.error(`  - missing: ${f}`);
      for (const f of unexpectedInShard) console.error(`  - unexpected: ${f}`);
      process.exit(1);
    }

    if (isSingleShardMode) {
      if (shouldEnableCoverage) {
        const covDir = path.resolve(cwd, 'coverage');
        fs.mkdirSync(covDir, { recursive: true });
        fs.writeFileSync(
          path.join(covDir, `shard-executed-${shard}.json`),
          JSON.stringify([...shardCollected].sort(), null, 2),
          'utf8'
        );
      }
      console.log(
        `\n[Test Shards] VERIFIED shard ${shard}/${totalShards}: ${shardCollected.size}/${expectedShardFiles.length} deterministic unit/domain suites executed.`
      );
    }
  }

  if (!isSingleShardMode) {
    // Enforce 100% file collection across allSuites = collectedUnitFiles U buildSuites U emulatorSuites
    const coveredFiles = new Set([...collectedUnitFiles, ...buildSuites, ...emulatorSuites]);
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
      `\n[Test Shards] VERIFIED 100% collection: ${collectedUnitFiles.size}/${unitSuites.length} unit/domain suites executed + ${buildSuites.length} build suites + ${emulatorSuites.length} emulator suites = ${coveredFiles.size}/${allSuites.length} total files.`
    );
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
