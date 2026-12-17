export class FirestoreTimeoutError extends Error {
  public readonly code = "FIRESTORE_TIMEOUT";
  public readonly statusCode = 504;

  constructor(operationLabel: string, timeoutMs: number) {
    super(
      `Délai dépassé lors de l'opération serveur (${operationLabel}, >${Math.round(timeoutMs / 1000)}s). Veuillez réessayer.`
    );
    this.name = "FirestoreTimeoutError";
  }
}

export async function withFirestoreDeadline<T>(
  work: Promise<T>,
  timeoutMs = 15_000,
  operationLabel = "Firestore"
): Promise<T> {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) return work;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const deadlinePromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      work.catch(() => undefined);
      reject(new FirestoreTimeoutError(operationLabel, timeoutMs));
    }, timeoutMs);
  });
  try {
    return await Promise.race([work, deadlinePromise]);
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}
