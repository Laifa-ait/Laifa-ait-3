import firestoreDatabases from "../../config/firestore-databases.json";

export interface FirestoreEnvironmentTarget {
  readonly projectId: string;
  readonly databaseId: string;
}

export interface FirestoreDatabasesConfig {
  readonly production: FirestoreEnvironmentTarget;
  readonly staging: FirestoreEnvironmentTarget;
  readonly test: FirestoreEnvironmentTarget;
}

export const FIRESTORE_DATABASES: FirestoreDatabasesConfig = firestoreDatabases;

export const PRODUCTION_FIRESTORE_PROJECT_ID = FIRESTORE_DATABASES.production.projectId;
export const PRODUCTION_FIRESTORE_DATABASE_ID = FIRESTORE_DATABASES.production.databaseId;

export const STAGING_FIRESTORE_PROJECT_ID = FIRESTORE_DATABASES.staging.projectId;
export const STAGING_FIRESTORE_DATABASE_ID = FIRESTORE_DATABASES.staging.databaseId;

export const TEST_FIRESTORE_PROJECT_ID = FIRESTORE_DATABASES.test.projectId;
export const TEST_FIRESTORE_DATABASE_ID = FIRESTORE_DATABASES.test.databaseId;

export type FirestoreEnvironmentName = "production" | "staging" | "test";

export interface FirestorePairValidationOptions {
  readonly isTestOrEmulator?: boolean;
}

export interface ValidatedFirestoreTarget extends FirestoreEnvironmentTarget {
  readonly environment: FirestoreEnvironmentName;
}

/**
 * Validates that a (projectId, databaseId) pair matches config/firestore-databases.json.
 * Fails closed on unknown projects or mismatched project/database pairs to prevent
 * cross-environment reads/writes or silent fallback to the wrong database.
 */
export function validateFirestoreProjectDatabasePair(
  projectId: string,
  databaseId: string,
  options: FirestorePairValidationOptions = {}
): ValidatedFirestoreTarget {
  const normalizedProjectId = projectId.trim();
  const normalizedDatabaseId = databaseId.trim();

  if (!normalizedProjectId || !normalizedDatabaseId) {
    throw new Error(
      `Invalid Firestore target: both projectId ("${normalizedProjectId}") and databaseId ("${normalizedDatabaseId}") must be non-empty.`
    );
  }

  const configuredEnvs: ReadonlyArray<
    readonly [Exclude<FirestoreEnvironmentName, "test">, FirestoreEnvironmentTarget]
  > = [
    ["production", FIRESTORE_DATABASES.production],
    ["staging", FIRESTORE_DATABASES.staging],
  ];

  for (const [envName, target] of configuredEnvs) {
    if (normalizedProjectId === target.projectId) {
      if (normalizedDatabaseId !== target.databaseId) {
        throw new Error(
          `Firestore project/database pair mismatch for ${envName} project "${normalizedProjectId}": expected databaseId "${target.databaseId}", received "${normalizedDatabaseId}".`
        );
      }
      return {
        environment: envName,
        projectId: normalizedProjectId,
        databaseId: normalizedDatabaseId,
      };
    }
  }

  if (options.isTestOrEmulator) {
    if (normalizedProjectId === FIRESTORE_DATABASES.test.projectId) {
      if (normalizedDatabaseId !== FIRESTORE_DATABASES.test.databaseId) {
        throw new Error(
          `Firestore project/database pair mismatch for test project "${normalizedProjectId}": expected databaseId "${FIRESTORE_DATABASES.test.databaseId}", received "${normalizedDatabaseId}".`
        );
      }
      return {
        environment: "test",
        projectId: normalizedProjectId,
        databaseId: normalizedDatabaseId,
      };
    }

    if (normalizedDatabaseId === TEST_FIRESTORE_DATABASE_ID) {
      return {
        environment: "test",
        projectId: normalizedProjectId,
        databaseId: normalizedDatabaseId,
      };
    }

    throw new Error(
      `Firestore test/emulator target mismatch for project "${normalizedProjectId}": expected databaseId "${TEST_FIRESTORE_DATABASE_ID}", received "${normalizedDatabaseId}".`
    );
  }

  const knownProjects = configuredEnvs.map(([, target]) => target.projectId).join(", ");
  throw new Error(
    `Unknown Firestore projectId "${normalizedProjectId}" (databaseId "${normalizedDatabaseId}"). Configured projects in config/firestore-databases.json: ${knownProjects}.`
  );
}

export type FirestoreTransportMode = "rest" | "grpc";

/** Resolves Firestore transport mode: defaults to native gRPC HTTP/2 to avoid REST commit stalls; opt in via FIRESTORE_PREFER_REST=true. */
export function resolveFirestorePreferRest(isTestOrEmulator: boolean, envValue = process.env.FIRESTORE_PREFER_REST): boolean {
  if (isTestOrEmulator) return false;
  return envValue?.trim().toLowerCase() === "true";
}
