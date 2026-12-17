#!/usr/bin/env node
/**
 * Checks `.trivyignore.yaml` exception expiration dates and alerts ahead of expiry.
 *
 * Usage:
 *   node scripts/check-trivyignore-expiry.mjs [--file=.trivyignore.yaml] [--warn-days=7] [--fail-on-warn]
 *
 * Behavior:
 *  - Parses `vulnerabilities[].expired_at` (ISO YYYY-MM-DD, UTC).
 *  - Fails if any entry is missing a valid `expired_at` or is already expired (`daysRemaining < 0`).
 *  - Emits GitHub Actions `::warning::` annotation when `0 <= daysRemaining <= warnDays`.
 *  - If `--fail-on-warn` is passed (used in the scheduled workflow), exits 1 when any exception
 *    is within `warnDays` of expiring so GitHub proactively alerts the repository owner.
 */

import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

function parseArgs(argv) {
  let file = '.trivyignore.yaml';
  let warnDays = 7;
  let failOnWarn = false;

  for (const arg of argv) {
    if (arg.startsWith('--file=')) {
      file = arg.slice('--file='.length);
    } else if (arg.startsWith('--warn-days=')) {
      warnDays = Number.parseInt(arg.slice('--warn-days='.length), 10);
    } else if (arg === '--fail-on-warn') {
      failOnWarn = true;
    }
  }

  if (!Number.isInteger(warnDays) || warnDays < 0) {
    throw new Error(`Invalid --warn-days value: ${warnDays}`);
  }
  return { file, warnDays, failOnWarn };
}

function getUtcDayStartMs(dateObj) {
  return Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate());
}

function parseIsoDateUtc(raw) {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const iso = raw.toISOString().slice(0, 10);
    return { iso, utcMs: getUtcDayStartMs(raw) };
  }
  const str = String(raw || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return null;
  }
  const [y, m, d] = str.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return { iso: str, utcMs: dt.getTime() };
}

function main() {
  const { file, warnDays, failOnWarn } = parseArgs(process.argv.slice(2));
  const absPath = path.resolve(process.cwd(), file);

  if (!fs.existsSync(absPath)) {
    console.log(`[Trivy Ignore Check] ${file} not found — no active exceptions.`);
    return;
  }

  const parsed = yaml.load(fs.readFileSync(absPath, 'utf8'));
  const vulns = Array.isArray(parsed?.vulnerabilities) ? parsed.vulnerabilities : [];
  if (vulns.length === 0) {
    console.log(`[Trivy Ignore Check] 0 exceptions listed in ${file}.`);
    return;
  }

  const todayUtcMs = getUtcDayStartMs(new Date());
  const todayIso = new Date(todayUtcMs).toISOString().slice(0, 10);
  const MS_PER_DAY = 86_400_000;

  let expiredCount = 0;
  let expiringSoonCount = 0;
  let invalidCount = 0;
  const rows = [];

  for (const entry of vulns) {
    const id = String(entry?.id || 'UNKNOWN');
    const parsedDate = parseIsoDateUtc(entry?.expired_at);

    if (!parsedDate) {
      invalidCount += 1;
      const msg = `${id} is missing a valid ISO YYYY-MM-DD expired_at date in ${file}`;
      console.error(`::error file=${file}::${msg}`);
      rows.push(`| \`${id}\` | INVALID | - | INVALID |`);
      continue;
    }

    const daysRemaining = Math.round((parsedDate.utcMs - todayUtcMs) / MS_PER_DAY);
    let status = 'OK';

    if (daysRemaining < 0) {
      status = 'EXPIRED';
      expiredCount += 1;
      console.error(
        `::error file=${file}::Trivy exception ${id} expired on ${parsedDate.iso} (${Math.abs(daysRemaining)} day(s) ago). Renew or fix upstream.`
      );
    } else if (daysRemaining <= warnDays) {
      status = 'EXPIRING_SOON';
      expiringSoonCount += 1;
      console.warn(
        `::warning file=${file}::Trivy exception ${id} expires on ${parsedDate.iso} (${daysRemaining} day(s) remaining; threshold=${warnDays}d).`
      );
    }

    rows.push(`| \`${id}\` | ${parsedDate.iso} | ${daysRemaining}d | ${status} |`);
    console.log(
      `[Trivy Ignore Check] ${id} | expired_at=${parsedDate.iso} | daysRemaining=${daysRemaining} | status=${status}`
    );
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    const summary = [
      `### Trivy Exceptions Expiration Audit (${todayIso}, alert threshold: ${warnDays}d)`,
      '',
      '| Vulnerability | `expired_at` | Days Remaining | Status |',
      '| :--- | :--- | ---: | :--- |',
      ...rows,
      '',
    ].join('\n');
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary, 'utf8');
  }

  if (invalidCount > 0 || expiredCount > 0) {
    console.error(
      `[Trivy Ignore Check] FAILED: ${expiredCount} expired, ${invalidCount} invalid exception(s) in ${file}.`
    );
    process.exit(1);
  }

  if (failOnWarn && expiringSoonCount > 0) {
    console.error(
      `[Trivy Ignore Check] ALERT: ${expiringSoonCount} exception(s) expire within ${warnDays} day(s) (--fail-on-warn active).`
    );
    process.exit(1);
  }

  console.log(
    `[Trivy Ignore Check] OK: ${vulns.length} active exception(s), ${expiringSoonCount} expiring within ${warnDays}d.`
  );
}

main();
