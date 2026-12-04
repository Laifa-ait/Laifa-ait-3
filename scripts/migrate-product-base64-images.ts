import "dotenv/config";
import { auditAndMigrateProductBase64Images } from "../src/domains/product/productBase64Migration.service";

interface CliArgs {
  apply: boolean;
  limit: number;
  productId?: string;
}

function parseArgs(argv: string[]): CliArgs {
  let apply = false;
  let limit = 200;
  let productId: string | undefined;

  for (const arg of argv) {
    if (arg === "--apply") {
      apply = true;
    } else if (arg.startsWith("--limit=")) {
      const parsed = Number.parseInt(arg.slice("--limit=".length), 10);
      if (Number.isFinite(parsed) && parsed > 0) {
        limit = Math.min(parsed, 1000);
      }
    } else if (arg.startsWith("--product-id=")) {
      const val = arg.slice("--product-id=".length).trim();
      if (val) productId = val;
    }
  }

  return { apply, limit, productId };
}

async function run(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const modeLabel = args.apply ? "APPLY (ÉCRITURE STORAGE + FIRESTORE)" : "DRY-RUN (LECTURE SEULE)";

  console.log(`🟢 [Olmart Base64 Migration] Démarrage en mode ${modeLabel}...`);

  const report = await auditAndMigrateProductBase64Images({
    dryRun: !args.apply,
    limit: args.limit,
    productId: args.productId,
    adminId: "cli_script",
  });

  console.log("------------------------------------------------------------");
  console.log(`Bucket cible          : ${report.bucketName}`);
  console.log(`Produits scannés      : ${report.scannedProducts}`);
  console.log(`Produits avec Base64  : ${report.affectedProducts}`);
  console.log(`Produits migrés       : ${report.migratedProducts}`);
  console.log(`Images uploadées      : ${report.migratedImages}`);
  console.log(`Échecs                : ${report.failedProducts}`);
  console.log(`Volume Base64 libéré  : ${(report.bytesFreed / 1024).toFixed(1)} Ko`);
  console.log("------------------------------------------------------------");

  for (const item of report.details) {
    const suffix = item.error ? ` | erreur=${item.error}` : "";
    console.log(
      `  - ${item.productId} [${item.status}] slots=${item.base64SlotsFound} uploads=${item.uniqueUploads} (${(item.bytesFreed / 1024).toFixed(1)} Ko)${suffix}`
    );
  }

  if (!args.apply && report.affectedProducts > 0) {
    console.log("\nℹ️ Exécutez avec --apply pour migrer réellement ces images vers Firebase Storage.");
  }

  process.exit(report.failedProducts > 0 ? 1 : 0);
}

run().catch((err: unknown) => {
  console.error("❌ [Olmart Base64 Migration] Échec fatal:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
