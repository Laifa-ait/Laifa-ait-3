import fs from 'node:fs';
import path from 'node:path';

const TEST_ROOT = path.resolve(process.cwd(), 'src/tests');
const TEST_FILE_PATTERN = /\.(test\.tsx?|spec\.ts)$/;
const EMULATOR_MARKERS = [
  'FIREBASE_EMULATOR_ACTIVE',
  '@firebase/rules-unit-testing',
  'describe.skipIf(!hasEmulator)',
];

/**
 * Suites explicitly requiring compiled build artifacts (dist/ and/or dist-server/server.cjs).
 * Executed inside the build job right after `npm run build` rather than in buildless unit shards.
 */
export const BUILD_REQUIRED_SUITES = [
  'src/tests/cloudRunDeploymentResilience.test.ts',
];

/**
 * Recursively collects all test files under src/tests matching vitest.config.ts include globs:
 * src/tests/**\/*.test.ts, src/tests/**\/*.test.tsx, src/tests/**\/*.spec.ts
 */
function walkTestFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTestFiles(fullPath, acc);
    } else if (entry.isFile() && TEST_FILE_PATTERN.test(entry.name)) {
      acc.push(path.relative(process.cwd(), fullPath).split(path.sep).join('/'));
    }
  }
  return acc;
}

export function discoverTestSuites() {
  const allSuites = walkTestFiles(TEST_ROOT).sort();
  const allSuiteSet = new Set(allSuites);
  const buildSuiteSet = new Set(BUILD_REQUIRED_SUITES);

  for (const suite of BUILD_REQUIRED_SUITES) {
    if (!allSuiteSet.has(suite)) {
      throw new Error(`BUILD_REQUIRED_SUITES references missing test file: ${suite}`);
    }
  }

  const emulatorSuites = [];
  const buildSuites = [];
  const unitSuites = [];

  for (const relPath of allSuites) {
    if (buildSuiteSet.has(relPath)) {
      buildSuites.push(relPath);
      continue;
    }
    const source = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    const requiresEmulator = EMULATOR_MARKERS.some((marker) => source.includes(marker));
    if (requiresEmulator) {
      emulatorSuites.push(relPath);
    } else {
      unitSuites.push(relPath);
    }
  }

  return {
    allSuites,
    unitSuites,
    buildSuites,
    emulatorSuites,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const discovered = discoverTestSuites();
  console.log(JSON.stringify(discovered, null, 2));
}
