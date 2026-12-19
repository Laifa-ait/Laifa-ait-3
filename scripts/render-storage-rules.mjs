import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const TEMPLATE_PATH = path.join(ROOT_DIR, "storage.rules.template");
const CONFIG_PATH = path.join(ROOT_DIR, "config", "firestore-databases.json");
const DEFAULT_OUTPUT_PATH = path.join(ROOT_DIR, "storage.rules");
const PLACEHOLDER = "__FIRESTORE_DATABASE_ID__";

function parseArgs(argv) {
  let envName = process.env.APP_ENV || "production";
  let outPath = DEFAULT_OUTPUT_PATH;
  let toStdout = false;
  let checkOnly = false;

  for (const arg of argv) {
    if (arg.startsWith("--env=")) {
      envName = arg.slice("--env=".length).trim();
    } else if (arg.startsWith("--out=")) {
      outPath = path.resolve(ROOT_DIR, arg.slice("--out=".length).trim());
    } else if (arg === "--stdout") {
      toStdout = true;
    } else if (arg === "--check") {
      checkOnly = true;
    }
  }

  return { envName, outPath, toStdout, checkOnly };
}

export function renderStorageRules(envName = "production") {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Missing template file: ${TEMPLATE_PATH}`);
  }
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Missing database config file: ${CONFIG_PATH}`);
  }

  const configRaw = fs.readFileSync(CONFIG_PATH, "utf8");
  const config = JSON.parse(configRaw);
  const envConfig = config[envName];

  if (!envConfig || typeof envConfig.databaseId !== "string" || envConfig.databaseId.trim().length === 0) {
    const available = Object.keys(config).join(", ");
    throw new Error(`Unknown APP_ENV "${envName}" or missing databaseId. Available environments: ${available}`);
  }

  const databaseId = envConfig.databaseId.trim();
  const template = fs.readFileSync(TEMPLATE_PATH, "utf8");

  if (!template.includes(PLACEHOLDER)) {
    throw new Error(`Template ${TEMPLATE_PATH} does not contain placeholder "${PLACEHOLDER}".`);
  }

  const rendered = template.split(PLACEHOLDER).join(databaseId);

  if (rendered.includes(PLACEHOLDER)) {
    throw new Error(`Unresolved placeholder "${PLACEHOLDER}" remained after rendering.`);
  }

  return { rendered, databaseId, envName };
}

function main() {
  const { envName, outPath, toStdout, checkOnly } = parseArgs(process.argv.slice(2));
  const { rendered, databaseId } = renderStorageRules(envName);

  if (toStdout) {
    process.stdout.write(rendered);
    return;
  }

  if (checkOnly) {
    if (!fs.existsSync(outPath)) {
      process.stderr.write(`[render-storage-rules] Missing output file: ${outPath}\n`);
      process.exit(1);
    }
    const existing = fs.readFileSync(outPath, "utf8");
    if (existing !== rendered) {
      process.stderr.write(
        `[render-storage-rules] Out of sync for env "${envName}" (databaseId="${databaseId}"). Run "npm run render:storage-rules".\n`
      );
      process.exit(1);
    }
    process.stdout.write(
      `[render-storage-rules] OK: ${path.relative(ROOT_DIR, outPath)} matches "${envName}" (${databaseId}).\n`
    );
    return;
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, rendered, "utf8");
  process.stdout.write(
    `[render-storage-rules] Rendered ${path.relative(ROOT_DIR, outPath)} for env "${envName}" (databaseId="${databaseId}").\n`
  );
}

const isDirectCli =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === path.resolve(ROOT_DIR, "scripts", "render-storage-rules.mjs");
if (isDirectCli) {
  main();
}
