import fs from 'node:fs';
import path from 'node:path';
import istanbulCoverage from 'istanbul-lib-coverage';
import istanbulReport from 'istanbul-lib-report';
import istanbulReports from 'istanbul-reports';
import { discoverTestSuites } from './discover-test-suites.mjs';

const args = process.argv.slice(2);
const shardsDirArg = args.find((a) => a.startsWith('--shards-dir='));
const expectedArg = args.find((a) => a.startsWith('--expected-shards='));
const shardsDir = path.resolve(process.cwd(), shardsDirArg ? shardsDirArg.slice('--shards-dir='.length) : 'coverage-shards');
const expectedShards = expectedArg ? Number.parseInt(expectedArg.slice('--expected-shards='.length), 10) : 3;
const outDir = path.resolve(process.cwd(), 'coverage');

const thresholdsPath = path.resolve(process.cwd(), 'config', 'coverage-thresholds.json');
const GLOBAL_THRESHOLDS = JSON.parse(fs.readFileSync(thresholdsPath, 'utf8'));
for (const metric of ['lines', 'functions', 'branches', 'statements']) {
  if (typeof GLOBAL_THRESHOLDS[metric] !== 'number' || !Number.isFinite(GLOBAL_THRESHOLDS[metric])) {
    console.error(`[Coverage Merge] ERROR: Invalid threshold "${metric}" in ${thresholdsPath}`);
    process.exit(1);
  }
}

function findFilesByName(dir, fileName, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      findFilesByName(full, fileName, acc);
    } else if (entry.isFile() && entry.name === fileName) {
      acc.push(full);
    }
  }
  return acc.sort();
}

const coverageFiles = findFilesByName(shardsDir, 'coverage-final.json');
if (coverageFiles.length !== expectedShards) {
  console.error(
    `[Coverage Merge] ERROR: Expected ${expectedShards} coverage-final.json files under ${shardsDir}, found ${coverageFiles.length}.`
  );
  process.exit(1);
}

// Verify 100% union of executed unit suites across all shards
const { allSuites, unitSuites, buildSuites, emulatorSuites } = discoverTestSuites();
const executedFiles = new Set();
const manifestPattern = /^shard-executed-\d+\.json$/;
const manifestPaths = [];

function findManifests(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) findManifests(full);
    else if (entry.isFile() && manifestPattern.test(entry.name)) manifestPaths.push(full);
  }
}
findManifests(shardsDir);

if (manifestPaths.length !== expectedShards) {
  console.error(
    `[Coverage Merge] ERROR: Expected ${expectedShards} shard-executed-*.json manifests, found ${manifestPaths.length}.`
  );
  process.exit(1);
}

const unitSuiteSet = new Set(unitSuites);
const seenShardIndices = new Set();

for (const manifestPath of manifestPaths.sort()) {
  const baseName = path.basename(manifestPath);
  const idxMatch = /^shard-executed-(\d+)\.json$/.exec(baseName);
  const shardIdx = idxMatch ? Number.parseInt(idxMatch[1], 10) : NaN;
  if (!Number.isInteger(shardIdx) || shardIdx < 1 || shardIdx > expectedShards) {
    console.error(`[Coverage Merge] ERROR: Unexpected shard index in manifest: ${manifestPath}`);
    process.exit(1);
  }
  if (seenShardIndices.has(shardIdx)) {
    console.error(`[Coverage Merge] ERROR: Duplicate shard manifest for shard ${shardIdx}: ${manifestPath}`);
    process.exit(1);
  }
  seenShardIndices.add(shardIdx);

  const list = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!Array.isArray(list) || list.length === 0) {
    console.error(`[Coverage Merge] ERROR: Empty shard manifest: ${manifestPath}`);
    process.exit(1);
  }
  for (const rel of list) {
    if (typeof rel !== 'string' || !unitSuiteSet.has(rel)) {
      console.error(`[Coverage Merge] ERROR: Manifest ${baseName} contains suite outside unitSuites: ${rel}`);
      process.exit(1);
    }
    if (executedFiles.has(rel)) {
      console.error(`[Coverage Merge] ERROR: Suite executed in multiple shards (non-disjoint partition): ${rel}`);
      process.exit(1);
    }
    executedFiles.add(rel);
  }
}

for (let i = 1; i <= expectedShards; i += 1) {
  if (!seenShardIndices.has(i)) {
    console.error(`[Coverage Merge] ERROR: Missing shard manifest for shard index ${i}/${expectedShards}.`);
    process.exit(1);
  }
}

const missingUnitSuites = unitSuites.filter((f) => !executedFiles.has(f));
if (missingUnitSuites.length > 0) {
  console.error('[Coverage Merge] ERROR: Unit suites missing from shard union:');
  for (const f of missingUnitSuites) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `[Coverage Merge] VERIFIED 100% union: ${executedFiles.size}/${unitSuites.length} unit suites + ${buildSuites.length} build suites + ${emulatorSuites.length} emulator suites = ${allSuites.length} total files.`
);

// Merge coverage maps
const map = istanbulCoverage.createCoverageMap({});
for (const file of coverageFiles) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  map.merge(data);
}

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'coverage-final.json'), JSON.stringify(map.toJSON()), 'utf8');

const context = istanbulReport.createContext({
  dir: outDir,
  coverageMap: map,
});
istanbulReports.create('lcovonly').execute(context);
istanbulReports.create('json-summary').execute(context);
istanbulReports.create('text-summary').execute(context);

const summary = map.getCoverageSummary();
const failures = [];
for (const [metric, minPct] of Object.entries(GLOBAL_THRESHOLDS)) {
  const pct = Number(summary[metric]?.pct ?? 0);
  if (pct < minPct) {
    failures.push(`${metric}: ${pct.toFixed(2)}% < required ${minPct}%`);
  }
}

if (failures.length > 0) {
  console.error('\n[Coverage Merge] GLOBAL COVERAGE THRESHOLD FAILURE:');
  for (const msg of failures) console.error(`  - ${msg}`);
  process.exit(1);
}

console.log(
  `\n[Coverage Merge] PASSED global thresholds across ${expectedShards} shards (lines=${summary.lines.pct.toFixed(2)}%, functions=${summary.functions.pct.toFixed(2)}%, branches=${summary.branches.pct.toFixed(2)}%, statements=${summary.statements.pct.toFixed(2)}%).`
);
