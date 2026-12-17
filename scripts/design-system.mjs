#!/usr/bin/env node
/**
 * Orchestrates the official `@google/design.md` CLI (`designmd`) across
 * Olmart's 5 DESIGN.md specifications (global + 4 verticals).
 *
 * Strictly delegates parsing, linting, contrast checks, and token export
 * to the official `@google/design.md` binary — zero reimplementation.
 *
 * Usage:
 *   node scripts/design-system.mjs lint
 *   node scripts/design-system.mjs export
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const BIN_NAME = process.platform === 'win32' ? 'designmd.cmd' : 'designmd';
const DESIGNMD_BIN = path.join(ROOT_DIR, 'node_modules', '.bin', BIN_NAME);
const OUT_DIR = path.join(ROOT_DIR, 'design-system', 'generated');

const SPECS = [
  { id: 'global', file: 'DESIGN.md', prefix: 'ds-global', emitTailwindV4: false, emitDtcg: true },
  {
    id: 'marketplace',
    file: 'design-system/marketplace/DESIGN.md',
    prefix: 'ds-mkt',
    emitTailwindV4: true,
    emitDtcg: true,
  },
  { id: 'auto', file: 'design-system/auto/DESIGN.md', prefix: 'ds-auto', emitTailwindV4: false, emitDtcg: true },
  {
    id: 'artisan',
    file: 'design-system/artisan/DESIGN.md',
    prefix: 'ds-artisan',
    emitTailwindV4: false,
    emitDtcg: true,
  },
  { id: 'immo', file: 'design-system/immo/DESIGN.md', prefix: 'ds-immo', emitTailwindV4: false, emitDtcg: true },
];

function ensureBinary() {
  if (!fs.existsSync(DESIGNMD_BIN)) {
    console.error(`[Olmart Design System] ERROR: Official binary not found at ${DESIGNMD_BIN}. Run npm install.`);
    process.exit(1);
  }
}

function runDesignMd(args) {
  const res = spawnSync(DESIGNMD_BIN, args, {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  });
  if (res.error) {
    throw res.error;
  }
  return res;
}

function cmdLint() {
  let hasFailure = false;
  for (const spec of SPECS) {
    const res = runDesignMd(['lint', spec.file]);
    const stdout = (res.stdout || '').trim();
    let summary = { errors: 1, warnings: 0, infos: 0 };
    try {
      const parsed = JSON.parse(stdout);
      summary = parsed.summary || summary;
    } catch {
      console.error(`[design:lint] Failed to parse output for ${spec.file}:\n${stdout}\n${res.stderr || ''}`);
      hasFailure = true;
      continue;
    }

    const status = res.status === 0 && summary.errors === 0 && summary.warnings === 0 ? 'PASS' : 'FAIL';
    console.log(
      `[design:lint] ${status} ${spec.file} (errors=${summary.errors}, warnings=${summary.warnings}, infos=${summary.infos})`
    );
    if (status === 'FAIL') {
      console.error(stdout);
      hasFailure = true;
    }
  }
  if (hasFailure) {
    process.exit(1);
  }
}

function writeExport(args, outputRelPath) {
  const res = runDesignMd(args);
  if (res.status !== 0) {
    console.error(`[design:export] ERROR running designmd ${args.join(' ')}:\n${res.stderr || res.stdout}`);
    process.exit(res.status || 1);
  }
  const dest = path.join(ROOT_DIR, outputRelPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, res.stdout, 'utf8');
  console.log(`[design:export] Wrote ${outputRelPath} (${Buffer.byteLength(res.stdout, 'utf8')} bytes)`);
}

function cmdExport() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const spec of SPECS) {
    writeExport(
      ['export', '--format', 'css-vars', '--prefix', spec.prefix, spec.file],
      `design-system/generated/${spec.id}.vars.css`
    );
    if (spec.emitTailwindV4) {
      writeExport(
        ['export', '--format', 'css-tailwind', spec.file],
        `design-system/generated/${spec.id}.theme.css`
      );
    }
    if (spec.emitDtcg) {
      writeExport(
        ['export', '--format', 'dtcg', spec.file],
        `design-system/generated/${spec.id}.tokens.json`
      );
    }
  }
}

ensureBinary();
const mode = process.argv[2];
if (mode === 'lint') {
  cmdLint();
} else if (mode === 'export') {
  cmdExport();
} else {
  console.error('Usage: node scripts/design-system.mjs <lint|export>');
  process.exit(2);
}
