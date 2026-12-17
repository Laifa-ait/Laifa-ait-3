import { execFile } from "child_process";
import { promisify } from "util";
import { format } from "date-fns";
import { FIRESTORE_DATABASES } from "../src/config/firestoreDatabase";

const execFileAsync = promisify(execFile);

type BackupEnv = "production" | "staging";

function resolveTargetEnv(): BackupEnv {
  const raw = (process.env.FIRESTORE_ENV || "production").trim().toLowerCase();
  if (raw === "production" || raw === "staging") {
    return raw;
  }
  console.error(
    `❌ Erreur : FIRESTORE_ENV invalide ("${raw}"). Valeurs autorisées : "production" ou "staging".`
  );
  process.exit(1);
}

async function backupFirestore() {
  const targetEnv = resolveTargetEnv();
  const targetConfig = FIRESTORE_DATABASES[targetEnv];

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    console.error("❌ Erreur : FIREBASE_PROJECT_ID n'est pas défini dans l'environnement.");
    process.exit(1);
  }

  if (projectId !== targetConfig.projectId) {
    console.error(
      `❌ Erreur : incohérence projet/environnement. FIREBASE_PROJECT_ID="${projectId}" ne correspond pas à la cible "${targetEnv}" attendue ("${targetConfig.projectId}") dans config/firestore-databases.json.`
    );
    process.exit(1);
  }

  const databaseId = process.env.FIREBASE_DATABASE_ID?.trim() || targetConfig.databaseId;
  const bucketPrefix = (
    process.env.FIRESTORE_BACKUP_BUCKET?.trim() || `gs://${projectId}-firestore-backups`
  ).replace(/\/+$/, "");

  const timestamp = format(new Date(), "yyyy-MM-dd_HH-mm");
  const destinationUri = `${bucketPrefix}/firestore/${timestamp}`;

  try {
    const { stdout } = await execFileAsync("gcloud", [
      "firestore",
      "export",
      destinationUri,
      `--project=${projectId}`,
      `--database=${databaseId}`,
    ]);
    console.log(`Backup réussi (${targetEnv} / db=${databaseId}) : ${destinationUri}`);
    if (stdout.trim()) {
      console.log(stdout);
    }
  } catch (error: unknown) {
    console.error("Backup échoué :", error);
    process.exit(1);
  }
}

backupFirestore();
