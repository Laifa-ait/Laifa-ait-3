import { getStorage, FirebaseStorage } from "firebase/storage";
import { initializeFirestore, getFirestore, Firestore, setLogLevel } from "firebase/firestore";
import { safeLogger } from "../utils/logger";
import {
  app,
  auth,
  isFirebaseInitialized,
  firebaseAppletConfig,
  isTestEnv,
} from "./firebaseAuth";
import {
  PRODUCTION_FIRESTORE_DATABASE_ID,
  TEST_FIRESTORE_DATABASE_ID,
} from "../config/firestoreDatabase";

let storage: FirebaseStorage;
let db: Firestore;

const resolveDatabaseId = (): string =>
  import.meta.env?.VITE_FIREBASE_DATABASE_ID ||
  firebaseAppletConfig?.firestoreDatabaseId ||
  (typeof process !== "undefined" ? process.env?.FIREBASE_DATABASE_ID : undefined) ||
  (isTestEnv ? TEST_FIRESTORE_DATABASE_ID : PRODUCTION_FIRESTORE_DATABASE_ID);

try {
  storage = getStorage(app);

  if (!isTestEnv) {
    try {
      setLogLevel("error");
    } catch {
      // ignore
    }
  }

  const effectiveDbId = resolveDatabaseId();
  try {
    db = initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      effectiveDbId !== "(default)" ? effectiveDbId : undefined
    );
  } catch {
    db = effectiveDbId !== "(default)" ? getFirestore(app, effectiveDbId) : getFirestore(app);
  }
} catch (err: unknown) {
  const errorObj = err as { message?: string };
  const errorMsg = errorObj?.message || String(err);
  safeLogger.error(
    "[Firebase Client] ❌ Échec initialisation Firestore/Storage, fallback actif",
    { err: errorMsg }
  );
  storage = {} as FirebaseStorage;
  db = {} as Firestore;
}

export { app, auth, storage, db, isFirebaseInitialized };

// Firestore Error Handler
export const OperationType = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
} as const;
export type OperationType = (typeof OperationType)[keyof typeof OperationType];

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  safeLogger.error("Firestore Error", { errInfo: JSON.stringify(errInfo) });
  throw new Error(JSON.stringify(errInfo));
}

// Timeout helper to avoid indefinite hanging on slow connection
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 15000,
  errorMsg = "La requête de base de données a expiré. Veuillez vérifier votre connexion."
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(errorMsg));
    }, timeoutMs);

    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}
