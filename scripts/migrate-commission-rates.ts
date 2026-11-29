/**
 * Safe one-shot migration script to audit & normalize anomalous `commissionRate`
 * values in Firestore (`users` and `categories`).
 *
 * Dry-run by default: pass `--confirm` to apply writes (with `audit_logs` trace).
 */

import { admin, db } from "../src/config/firebase-admin";
import { normalizeCommissionRate } from "../src/utils/money";

interface MigrationSummary {
  scanned: number;
  anomalous: number;
  updated: number;
  dryRun: boolean;
}

async function migrateCollection(
  collectionName: "users" | "categories",
  confirm: boolean
): Promise<MigrationSummary> {
  const snap = await db.collection(collectionName).get();
  let anomalous = 0;
  let updated = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data();
    const raw = data?.commissionRate;
    if (typeof raw !== "number") continue;

    const isOutOfBounds = !Number.isFinite(raw) || raw < 0 || raw > 100;
    const isLegacyFraction = raw > 0 && raw < 1;

    if (!isOutOfBounds && !isLegacyFraction) {
      continue;
    }

    anomalous += 1;
    const normalizedRatio = isOutOfBounds ? 0.1 : normalizeCommissionRate(raw);
    const canonicalPercent = Math.round(normalizedRatio * 10_000) / 100;

    console.log(
      `[${confirm ? "APPLY" : "DRY-RUN"}] ${collectionName}/${docSnap.id}: raw=${raw} -> canonicalPercent=${canonicalPercent}% (ratio=${normalizedRatio})`
    );

    if (confirm) {
      await db.runTransaction(async (tx) => {
        const fresh = await tx.get(docSnap.ref);
        if (!fresh.exists) return;
        tx.update(docSnap.ref, {
          commissionRate: canonicalPercent,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        tx.set(db.collection("audit_logs").doc(), {
          type: "COMMISSION_MIGRATION",
          collection: collectionName,
          documentId: docSnap.id,
          previousValue: raw,
          newValue: canonicalPercent,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
        });
      });
      updated += 1;
    }
  }

  return { scanned: snap.size, anomalous, updated, dryRun: !confirm };
}

async function main(): Promise<void> {
  const confirm = process.argv.includes("--confirm");
  console.log(
    `[Olmart Commission Migration] Starting in ${confirm ? "COMMIT" : "DRY-RUN"} mode...`
  );

  const usersResult = await migrateCollection("users", confirm);
  const categoriesResult = await migrateCollection("categories", confirm);

  console.log("[Olmart Commission Migration] Summary:", {
    users: usersResult,
    categories: categoriesResult,
  });
}

main().catch((err: unknown) => {
  console.error("[Olmart Commission Migration] ❌ Failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
