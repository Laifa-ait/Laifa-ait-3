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
