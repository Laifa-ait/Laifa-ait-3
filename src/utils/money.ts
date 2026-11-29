/**
 * Monetary & Commission Rate Utilities (Olmart Core)
 *
 * Normalizes commission rates stored either as ratios (0.05 = 5%) or
 * percentages (5 = 5%, 10 = 10%) into a canonical ratio in [0, 1],
 * and enforces fail-closed payout calculation invariants.
 */

export const DEFAULT_COMMISSION_RATE = 0.10;
export const MAX_COMMISSION_PERCENT = 100;

export interface CommissionBreakdown {
  rate: number;
  commissionAmount: number;
  sellerEarned: number;
}

/**
 * Converts a raw commission rate into a canonical ratio in (0, 1].
 * - Values > 1 (e.g. 5, 10, 15) are interpreted as percentages and divided by 100.
 * - Values in (0, 1] (e.g. 0.05, 0.10) are preserved as ratios.
 * - Missing, non-finite, or <= 0 values fall back to DEFAULT_COMMISSION_RATE (0.10).
 * - Values > 100 throw an error (fail-closed) to prevent financial corruption.
 */
export function normalizeCommissionRate(
  raw: unknown,
  fallback: number = DEFAULT_COMMISSION_RATE
): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw <= 0) {
    return fallback;
  }

  if (raw > MAX_COMMISSION_PERCENT) {
    throw new Error(`Taux de commission hors bornes (max 100%): ${raw}`);
  }

  const ratio = raw > 1 ? raw / 100 : raw;
  if (!Number.isFinite(ratio) || ratio < 0 || ratio > 1) {
    throw new Error(`Taux de commission normalisé invalide: ${ratio}`);
  }

  return Math.round(ratio * 10_000) / 10_000;
}

/**
 * Validates an admin-submitted percentage commission rate in [0, 100].
 */
export function assertValidAdminCommissionRate(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw > MAX_COMMISSION_PERCENT) {
    throw new Error("Taux de commission invalide : doit être un nombre entre 0 et 100.");
  }
  return Math.round(raw * 100) / 100;
}

/**
 * Computes commission and net seller payout with a fail-closed guard.
 * Never silently clamps a negative seller payout to 0.
 */
export function calculateCommissionBreakdown(
  netMerchandise: number,
  rawRate: unknown,
  fallback: number = DEFAULT_COMMISSION_RATE
): CommissionBreakdown {
  if (!Number.isFinite(netMerchandise) || netMerchandise < 0) {
    throw new Error(`Montant net marchandise invalide: ${netMerchandise}`);
  }

  const rate = normalizeCommissionRate(rawRate, fallback);
  const commissionAmount = Math.round(netMerchandise * rate);

  if (commissionAmount > netMerchandise) {
    throw new Error(
      `Incohérence financière bloquée : commission (${commissionAmount}) supérieure au montant net (${netMerchandise}).`
    );
  }

  return {
    rate,
    commissionAmount,
    sellerEarned: netMerchandise - commissionAmount,
  };
}

export interface CommissionHierarchyInput {
  sellerRate?: unknown;
  categoryRate?: unknown;
  globalRate?: unknown;
}

/**
 * Resolves the effective commission ratio using strict precedence:
 *   1. Seller-specific commissionRate (if finite and > 0)
 *   2. Category-specific commissionRate (if finite and > 0)
 *   3. Global platform default (DEFAULT_COMMISSION_RATE = 0.10)
 */
export function resolveCommissionHierarchy(input: CommissionHierarchyInput): number {
  const hasPositiveNumber = (v: unknown): v is number =>
    typeof v === "number" && Number.isFinite(v) && v > 0;

  if (hasPositiveNumber(input.sellerRate)) {
    return normalizeCommissionRate(input.sellerRate);
  }
  if (hasPositiveNumber(input.categoryRate)) {
    return normalizeCommissionRate(input.categoryRate);
  }
  if (hasPositiveNumber(input.globalRate)) {
    return normalizeCommissionRate(input.globalRate);
  }
  return DEFAULT_COMMISSION_RATE;
}
