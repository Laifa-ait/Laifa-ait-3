import { sanitizeStudioPayloadDeep } from "../../../security/studioCyberSecurity";
import { withFirestoreDeadline } from "../../../utils/firestoreDeadline";
import { invalidatePublicStorefrontCache } from "./storePublic.service";
import { StoreLayoutService } from "./storeLayout.service";
import { extractPuckReferencedProductIds } from "./storeLayout.helpers";
import { runStudioTransaction, STUDIO_OWNERSHIP_DEADLINE_MS, STUDIO_TX_DEADLINE_MS } from "./storeLayout.tx";
import { assertExpectedRevisionStrict } from "./storePage.helpers";
import { getStoreSymbolRef, getStoreSymbolsCol } from "./storePage.repository";
import type { OlmartSymbolDoc, OlmartSymbolId } from "../studioPageV4.types";

const MAX_SYMBOL_BYTES = 30_000;

export class StoreSymbolService {
  static async listSymbols(sellerId: string): Promise<OlmartSymbolDoc[]> {
    const snap = await withFirestoreDeadline(
      getStoreSymbolsCol(sellerId).limit(20).get(),
      STUDIO_TX_DEADLINE_MS,
      "studioV4.listSymbols"
    );
    return snap.docs.map((doc) => doc.data() as OlmartSymbolDoc);
  }

  static async getSymbol(sellerId: string, symbolId: OlmartSymbolId): Promise<OlmartSymbolDoc | null> {
    const snap = await withFirestoreDeadline(
      getStoreSymbolRef(sellerId, symbolId).get(),
      STUDIO_TX_DEADLINE_MS,
      "studioV4.getSymbol"
    );
    return snap.exists ? (snap.data() as OlmartSymbolDoc) : null;
  }

  static async saveSymbol(
    sellerId: string,
    symbolId: OlmartSymbolId,
    input: { data: Record<string, unknown>; expectedRevision: number; publish?: boolean }
  ): Promise<OlmartSymbolDoc> {
    const cleanData = sanitizeStudioPayloadDeep(input.data) as Record<string, unknown>;
    const sizeBytes = Buffer.byteLength(JSON.stringify(cleanData), "utf8");
    if (sizeBytes > MAX_SYMBOL_BYTES) {
      throw new Error("Le symbole dépasse la limite maximale (30 Ko).");
    }
    const referencedProductIds = extractPuckReferencedProductIds(cleanData);
    await withFirestoreDeadline(
      StoreLayoutService.verifyProductOwnership(sellerId, [], undefined, referencedProductIds),
      STUDIO_OWNERSHIP_DEADLINE_MS,
      "studioV4.symbolOwnership"
    );

    const now = new Date().toISOString();
    const shouldPublish = Boolean(input.publish);
    const saved = await runStudioTransaction("studioV4.saveSymbol", sellerId, async (t) => {
      const ref = getStoreSymbolRef(sellerId, symbolId);
      const snap = await t.get(ref);
      const existing = snap.exists ? (snap.data() as OlmartSymbolDoc) : null;
      const currentRev = existing?.revision ?? 0;
      assertExpectedRevisionStrict(currentRev, input.expectedRevision, `la sauvegarde du symbole '${symbolId}'`);
      const nextDoc: OlmartSymbolDoc = {
        id: symbolId,
        sellerId,
        revision: currentRev + 1,
        draftData: cleanData,
        ...(shouldPublish
          ? { publishedData: cleanData, publishedAt: now }
          : existing?.publishedData
          ? { publishedData: existing.publishedData, ...(existing.publishedAt ? { publishedAt: existing.publishedAt } : {}) }
          : {}),
        updatedAt: now,
        updatedBy: sellerId,
      };
      t.set(ref, nextDoc);
      return nextDoc;
    });

    if (shouldPublish) {
      invalidatePublicStorefrontCache(sellerId);
    }
    return saved;
  }
}
