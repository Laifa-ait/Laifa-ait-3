import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { discoverTestSuites } from './discover-test-suites.mjs';

const { buildSuites } = discoverTestSuites();

if (buildSuites.length === 0) {
  console.error('[Build Suites] ERROR: No build-dependent suites configured.');
  process.exit(1);
}

const requiredArtifacts = ['dist/index.html', 'dist-server/server.cjs'];
for (const rel of requiredArtifacts) {
  if (!fs.existsSync(path.resolve(process.cwd(), rel))) {
    console.error(`[Build Suites] ERROR: Required build artifact missing: ${rel}`);
    process.exit(1);
  }
}

console.log(
  `[Build Suites] Running ${buildSuites.length} build-dependent suite(s):\n` +
    buildSuites.map((f) => `  - ${f}`).join('\n')
);

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'olmart-vitest-build-'));
const reportPath = path.join(tmpDir, 'build-report.json');
const cwdNorm = process.cwd().split(path.sep).join('/');

try {
  const vitestArgs = [
    '--no-install',
    'vitest',
    'run',
    '--maxWorkers=1',
    '--fileParallelism=false',
    '--reporter=default',
    '--reporter=json',
    `--outputFile=${reportPath}`,
    ...buildSuites,
  ];

  const res = spawnSync('npx', vitestArgs, {
    stdio: 'inherit',
    env: process.env,
  });

  if (res.status !== 0) {
    console.error(`[Build Suites] ERROR: Vitest exited with code ${res.status}.`);
    process.exit(res.status ?? 1);
  }

  if (!fs.existsSync(reportPath)) {
    console.error('[Build Suites] ERROR: Missing Vitest JSON report.');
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

  for (const suite of buildSuites) {
    const result = resultsByRel.get(suite);
    if (!result || result.status !== 'passed') {
      console.error(`[Build Suites] ERROR: Suite did not pass: ${suite}`);
      process.exit(1);
    }
    const assertions = Array.isArray(result.assertionResults) ? result.assertionResults : [];
    const skipped = assertions.filter((a) => a.status === 'skipped' || a.status === 'pending' || a.status === 'todo').length;
    if (assertions.length === 0 || skipped > 0) {
      console.error(`[Build Suites] ERROR: Suite had empty or skipped tests: ${suite}`);
      process.exit(1);
    }
  }

  console.log(`[Build Suites] VERIFIED: ${buildSuites.length}/${buildSuites.length} build-dependent suite(s) passed.`);
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
