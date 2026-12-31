import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverTestSuites } from './discover-test-suites.mjs';
import { renderStorageRules } from './render-storage-rules.mjs';

const { emulatorSuites } = discoverTestSuites();

if (emulatorSuites.length === 0) {
  console.error('[Emulator Suites] ERROR: Auto-discovery found 0 emulator test suites.');
  process.exit(1);
}

console.log(
  `[Emulator Suites] Auto-discovered ${emulatorSuites.length} emulator suites:\n` +
    emulatorSuites.map((f) => `  - ${f}`).join('\n')
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'olmart-vitest-emulator-'));
const reportPath = path.join(tmpDir, 'emulator-report.json');
const tempStorageRulesPath = path.join(tmpDir, 'storage.rules.test');
const cwdNorm = process.cwd().split(path.sep).join('/');

try {
  const { rendered: testStorageRules, databaseId: testDatabaseId } = renderStorageRules('test');
  fs.writeFileSync(tempStorageRulesPath, testStorageRules, 'utf8');
  console.log(
    `[Emulator Suites] Rendered temporary Storage rules for env "test" (databaseId="${testDatabaseId}").`
  );

  const vitestArgs = [
    '--no-install',
    'vitest',
    'run',
    '--reporter=default',
    '--reporter=json',
    `--outputFile=${reportPath}`,
    ...emulatorSuites,
  ];

  const res = spawnSync('npx', vitestArgs, {
    stdio: 'inherit',
    env: {
      ...process.env,
      FIREBASE_EMULATOR_ACTIVE: 'true',
      STORAGE_RULES_EMULATOR_PATH: tempStorageRulesPath,
      STORAGE_RULES_FIRESTORE_DATABASE_ID: testDatabaseId,
    },
  });

  if (res.status !== 0) {
    console.error(`[Emulator Suites] ERROR: Vitest exited with code ${res.status}.`);
    process.exit(res.status ?? 1);
  }

  if (!fs.existsSync(reportPath)) {
    console.error('[Emulator Suites] ERROR: Missing Vitest JSON report.');
    process.exit(1);
  }

  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const resultsByRel = new Map();

  for (const fileResult of Array.isArray(report.testResults) ? report.testResults : []) {
    const absName = String(fileResult.name || '').split(path.sep).join('/');
    const rel = absName.startsWith(`${cwdNorm}/`)
      ? absName.slice(cwdNorm.length + 1)
      : path.relative(process.cwd(), absName).split(path.sep).join('/');
    resultsByRel.set(rel, fileResult);
  }

  const failures = [];
  for (const suite of emulatorSuites) {
    const result = resultsByRel.get(suite);
    if (!result) {
      failures.push(`${suite}: not present in Vitest report (not collected/executed)`);
      continue;
    }

    const assertions = Array.isArray(result.assertionResults) ? result.assertionResults : [];
    const passed = assertions.filter((a) => a.status === 'passed').length;
    const failed = assertions.filter((a) => a.status === 'failed').length;
    const skipped = assertions.filter(
      (a) => a.status === 'skipped' || a.status === 'pending' || a.status === 'todo'
    ).length;

    console.log(
      `[Emulator Suites] ${suite} => passed=${passed}, failed=${failed}, skipped=${skipped}, status=${result.status}`
    );

    if (result.status !== 'passed' || failed > 0) {
      failures.push(`${suite}: suite status=${result.status}, failed=${failed}`);
    }
    if (passed === 0) {
      failures.push(`${suite}: executed 0 passing tests (possible whole-suite skip)`);
    }
    if (skipped > 0) {
      failures.push(`${suite}: ${skipped} test(s) skipped (forbidden in emulator integrity job)`);
    }
  }

  if (failures.length > 0) {
    console.error('\n[Emulator Suites] INTEGRITY FAILURE:');
    for (const msg of failures) {
      console.error(`  - ${msg}`);
    }
    process.exit(1);
  }

  console.log(
    `\n[Emulator Suites] VERIFIED: all ${emulatorSuites.length}/${emulatorSuites.length} auto-discovered emulator suites executed with 0 skipped tests.`
  );
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
