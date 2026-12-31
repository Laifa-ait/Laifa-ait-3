#!/usr/bin/env node
/**
 * Validates Cloud Build YAML files to catch unescaped shell variables (${VAR} or $VAR)
 * that Cloud Build would misinterpret as substitutions (and either reject or silently
 * replace with empty strings under substitutionOption: ALLOW_LOOSE).
 *
 * Rules enforced:
 *  - Every single-$ reference ($VAR or ${...}) in steps, images, artifacts, tags, options
 *    must match either an official Cloud Build built-in substitution OR a key declared
 *    in the file's top-level `substitutions:` map.
 *  - Escaped `$$` pairs represent a literal `$` for the container shell and are skipped
 *    left-to-right using exact Cloud Build lexer rules (`$$` consumes two `$`, so `$$VAR`
 *    and `$${VAR}` are valid shell expansions, whereas `$$${VAR}` has a trailing substitution).
 *  - Unescaped `${...}` containing shell operators (e.g., `${VAR:-default}`) is always rejected.
 */

import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const BUILTIN_SUBSTITUTIONS = new Set([
  'PROJECT_ID',
  'PROJECT_NUMBER',
  'BUILD_ID',
  'LOCATION',
  'TRIGGER_NAME',
  'COMMIT_SHA',
  'REVISION_ID',
  'SHORT_SHA',
  'REPO_NAME',
  'REPO_FULL_NAME',
  'BRANCH_NAME',
  'TAG_NAME',
  'REF_NAME',
  'TRIGGER_BUILD_CONFIG_PATH',
  'SERVICE_ACCOUNT_EMAIL',
  'SERVICE_ACCOUNT',
  '_HEAD_BRANCH',
  '_BASE_BRANCH',
  '_HEAD_REPO_URL',
  '_PR_NUMBER',
]);

function discoverCloudBuildFiles(rootDir) {
  const candidates = [];
  const rootFile = path.join(rootDir, 'cloudbuild.yaml');
  if (fs.existsSync(rootFile)) {
    candidates.push(rootFile);
  }
  const cloudbuildDir = path.join(rootDir, '.cloudbuild');
  if (fs.existsSync(cloudbuildDir)) {
    for (const entry of fs.readdirSync(cloudbuildDir).sort()) {
      if (entry.endsWith('.yaml') || entry.endsWith('.yml')) {
        candidates.push(path.join(cloudbuildDir, entry));
      }
    }
  }
  return candidates;
}

/**
 * Scans a string left-to-right for unescaped Cloud Build substitutions.
 * Returns an array of { token, name, reason } violations.
 */
function findViolationsInString(text, declaredSubs) {
  const violations = [];
  let i = 0;
  while (i < text.length) {
    if (text[i] !== '$') {
      i += 1;
      continue;
    }
    // Escaped literal dollar `$$` -> skip both characters
    if (text[i + 1] === '$') {
      i += 2;
      continue;
    }

    // Braced expression `${...}`
    if (text[i + 1] === '{') {
      const closeIdx = text.indexOf('}', i + 2);
      if (closeIdx === -1) {
        violations.push({
          token: text.slice(i, Math.min(text.length, i + 32)),
          name: '',
          reason: 'Unclosed `${...` expression (escape shell `$` as `$$`)',
        });
        i += 2;
        continue;
      }
      const inside = text.slice(i + 2, closeIdx);
      const token = text.slice(i, closeIdx + 1);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(inside)) {
        violations.push({
          token,
          name: inside,
          reason:
            'Unescaped `${...}` contains shell syntax or invalid Cloud Build substitution name (must be escaped as `$${...}`)',
        });
      } else if (!BUILTIN_SUBSTITUTIONS.has(inside) && !declaredSubs.has(inside)) {
        violations.push({
          token,
          name: inside,
          reason:
            'Undefined Cloud Build substitution (neither built-in nor declared in `substitutions:`; escape shell variables as `$${' +
            inside +
            '}`)',
        });
      }
      i = closeIdx + 1;
      continue;
    }

    // Bare `$NAME`
    const rest = text.slice(i + 1);
    const match = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)/);
    if (match) {
      const name = match[1];
      const token = `$${name}`;
      if (!BUILTIN_SUBSTITUTIONS.has(name) && !declaredSubs.has(name)) {
        violations.push({
          token,
          name,
          reason:
            'Undefined Cloud Build substitution (neither built-in nor declared in `substitutions:`; escape shell variables as `$$' +
            name +
            '`)',
        });
      }
      i += 1 + name.length;
      continue;
    }

    i += 1;
  }
  return violations;
}

function walkNode(node, yamlPath, declaredSubs, findings) {
  if (typeof node === 'string') {
    const violations = findViolationsInString(node, declaredSubs);
    for (const v of violations) {
      findings.push({ yamlPath, ...v });
    }
    return;
  }
  if (Array.isArray(node)) {
    node.forEach((item, idx) => walkNode(item, `${yamlPath}[${idx}]`, declaredSubs, findings));
    return;
  }
  if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      walkNode(value, yamlPath ? `${yamlPath}.${key}` : key, declaredSubs, findings);
    }
  }
}

function main() {
  const rootDir = process.cwd();
  const explicitFiles = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
  const files =
    explicitFiles.length > 0
      ? explicitFiles.map((f) => path.resolve(rootDir, f))
      : discoverCloudBuildFiles(rootDir);

  if (files.length === 0) {
    console.error('[Cloud Build Validator] No Cloud Build YAML files found.');
    process.exit(1);
  }

  let totalErrors = 0;

  for (const filePath of files) {
    const relPath = path.relative(rootDir, filePath);
    const raw = fs.readFileSync(filePath, 'utf8');
    let parsed;
    try {
      parsed = yaml.load(raw);
    } catch (err) {
      console.error(`[Cloud Build Validator] YAML parse error in ${relPath}: ${err.message}`);
      totalErrors += 1;
      continue;
    }

    if (!parsed || typeof parsed !== 'object') {
      console.error(`[Cloud Build Validator] Empty or non-object YAML in ${relPath}`);
      totalErrors += 1;
      continue;
    }

    const declaredSubs = new Set(Object.keys(parsed.substitutions || {}));
    const findings = [];

    for (const section of ['steps', 'images', 'artifacts', 'tags', 'options']) {
      if (parsed[section] !== undefined) {
        walkNode(parsed[section], section, declaredSubs, findings);
      }
    }

    if (parsed.options?.substitutionOption !== 'MUST_MATCH') {
      findings.push({
        yamlPath: 'options.substitutionOption',
        token: String(parsed.options?.substitutionOption ?? '<missing>'),
        name: 'substitutionOption',
        reason: 'Must be explicitly set to `MUST_MATCH` (ALLOW_LOOSE silently blanks undefined substitutions)',
      });
    }

    if (findings.length > 0) {
      console.error(`[Cloud Build Validator] FAIL ${relPath} (${findings.length} violation(s)):`);
      for (const f of findings) {
        console.error(`  - ${f.yamlPath}: ${f.token} -> ${f.reason}`);
      }
      totalErrors += findings.length;
    } else {
      console.log(
        `[Cloud Build Validator] OK ${relPath} (declared substitutions: ${declaredSubs.size})`
      );
    }
  }

  if (totalErrors > 0) {
    console.error(
      `[Cloud Build Validator] Failed with ${totalErrors} unescaped/undefined Cloud Build substitution(s).`
    );
    process.exit(1);
  }

  console.log(`[Cloud Build Validator] All ${files.length} Cloud Build file(s) validated cleanly.`);
}

main();
