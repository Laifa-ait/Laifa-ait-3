import { firestore } from "firebase-admin";
import { admin, db } from "../../../config/firebase-admin";
import { ALGERIA_SHIPPING_DATA } from "../../../constants";
import { orderBreaker } from "../../../utils/circuitBreaker";
import { resolveProductPrice } from "../../../utils/priceResolver";
import { CouponService, ProductItemForCoupon } from "../../marketing/coupon.service";
import { OrderEmailSubOrder } from "./orderEmailNotifier";

import { traceTransactionExecution } from "../../../utils/transactionTrace";
import { calculateCommissionBreakdown, resolveCommissionHierarchy } from "../../../utils/money";
import { isSellerSellable, SellerSellableCheckInput } from "../../user/user.status";
import { ConversationDocument } from "../../../types/messaging";
import { PlacedSubOrderItem, PlacedSubOrderSummary } from "../../../types/splitOrder";

export interface PlaceOrderInput {
  cart: Array<{
    id: string;
    quantity: number;
    selectedVariant?: string;
    priceSeen?: number;
    negotiationConversationId?: string;
    negotiationOfferId?: string;
  }>;
  shippingAddress: {
    name?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    wilaya: string;
    commune?: string;
    address?: string;
  };
  billingAddress?: unknown;
  couponCode?: string;
  deliveryMethod?: string;
  idempotencyKey?: string;
  negotiationConversationId?: string;
  negotiationOfferId?: string;
  userId: string;
  isGuest: boolean;
  guestRecoveryToken: string | null;
  guestTokenHash: string | null;
  guestFingerprint?: string | null;
}

export interface PlaceOrderResult {
  alreadyProcessed: boolean;
  orderId: string;
  parentOrderId: string;
  parcelCount: number;
  subOrders: PlacedSubOrderSummary[];
  total: number;
  codAmount: number;
  userId: string;
  subOrdersForEmail: OrderEmailSubOrder[];
  emailAlerts: { sellerId: string; message: string }[];
  sellerIdsSet: Set<string>;
  internalNotificationsToCreate: { ref: firestore.DocumentReference; data: Record<string, unknown> }[];
  pushAlertsToSend: { recipientId: string; title: string; body: string; productId: string }[];
}

interface CachedShippingSettings {
  dynWilayaFees: Record<string, number>;
  matrixFees: Record<string, Record<string, number>>;
  globalBaseFee: number;
  cachedAt: number;
}

let cachedSettings: CachedShippingSettings | null = null;
const SETTINGS_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes TTL

async function getCachedShippingSettings() {
  const now = Date.now();
  if (cachedSettings && (now - cachedSettings.cachedAt) < SETTINGS_CACHE_TTL_MS) {
    return cachedSettings;
  }

  let dynWilayaFees: Record<string, number> = {};
  let matrixFees: Record<string, Record<string, number>> = {};
  let globalBaseFee = 600;

  try {
    const settingsDoc = await db.collection("settings").doc("shipping").get();
    if (settingsDoc && settingsDoc.exists) {
      const d = settingsDoc.data() || {};
      dynWilayaFees = d.wilayaFees || {};
      matrixFees = d.matrixFees || {};
      globalBaseFee = d.globalBaseFee || 600;
    }

  } catch {
    // Fallback defaults
  }

  cachedSettings = {
    dynWilayaFees,
    matrixFees,
    globalBaseFee,
    cachedAt: now,
  };

  return cachedSettings;
}

interface CachedCategoryCommissions {
  commissions: Record<string, number>;
  cachedAt: number;
}

let cachedCategoryCommissions: CachedCategoryCommissions | null = null;

async function getCachedCategoryCommissions(): Promise<Record<string, number>> {
  const now = Date.now();
  if (cachedCategoryCommissions && (now - cachedCategoryCommissions.cachedAt) < SETTINGS_CACHE_TTL_MS) {
    return cachedCategoryCommissions.commissions;
  }

  const commissions: Record<string, number> = {};
  try {
    const categoriesDoc = await db.collection("settings").doc("categories").get();
    if (categoriesDoc && categoriesDoc.exists) {
      const raw = (categoriesDoc.data()?.commissions || {}) as Record<string, unknown>;
      for (const [key, val] of Object.entries(raw)) {
        if (typeof val === "number" && Number.isFinite(val) && val > 0) {
          commissions[key] = val;
          commissions[key.trim().toLowerCase()] = val;
        }
      }
    }
  } catch {
    // Fallback to empty category commission overrides
  }

  cachedCategoryCommissions = { commissions, cachedAt: now };
  return commissions;
}

export class OrderPlacementService {
  static async executeOrderPlacement(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const {
      cart,
      shippingAddress,
      billingAddress,
      couponCode,
      deliveryMethod,
      idempotencyKey,
      negotiationConversationId: rootNegotiationConvId,
      negotiationOfferId: rootNegotiationOfferId,
      userId,
      isGuest,
      guestTokenHash,
      guestFingerprint,
    } = input;

    const sellerIdsSet = new Set<string>();
    const [{ dynWilayaFees, matrixFees, globalBaseFee }, categoryCommissions] = await Promise.all([
      getCachedShippingSettings(),
      getCachedCategoryCommissions(),
    ]);

    const uniqueProductIds: string[] = Array.from(new Set(cart.map((item) => item.id)));
    if (uniqueProductIds.length === 0) throw new Error("Panier vide.");

    let sellerIdsArray: string[] = [];
    const shopSnapshots = new Map<string, firestore.DocumentSnapshot>();
    const emailAlerts: { sellerId: string; message: string }[] = [];

    const preProductRefs = uniqueProductIds.map((pId) => db.collection("products").doc(pId));
    const preProductSnaps = await db.getAll(...preProductRefs);

    preProductSnaps.forEach((productSnap, idx) => {
      const pId = uniqueProductIds[idx];
      if (!productSnap.exists) {
        throw new Error(`Produit ${pId} introuvable.`);
      }
      const sId = productSnap.data()?.sellerId;
      if (sId) sellerIdsSet.add(sId);
    });

    // Multi-vendor split-order: each seller receives an independent parcel/order
    // atomically within the same Firestore ACID transaction so each merchant ships separately.
    sellerIdsArray = Array.from(sellerIdsSet);
    const sellerRefs = sellerIdsArray.map((sId) => db.collection("users").doc(sId));

    const internalNotificationsToCreate: { ref: firestore.DocumentReference; data: Record<string, unknown> }[] = [];
    const pushAlertsToSend: { recipientId: string; title: string; body: string; productId: string }[] = [];

    const result = await orderBreaker.execute(
      () =>
        traceTransactionExecution("order_checkout_placement", () =>
          db.runTransaction(async (t: firestore.Transaction) => {
            emailAlerts.length = 0;
            internalNotificationsToCreate.length = 0;
            pushAlertsToSend.length = 0;

          let couponDoc: firestore.QueryDocumentSnapshot | null = null;
          let idempotencyDocRef: firestore.DocumentReference | null = null;

          if (idempotencyKey) {
            const scopedKey = `${userId}_${idempotencyKey}`;
            idempotencyDocRef = db.collection("idempotency_keys").doc(scopedKey);
            const keySnap = await t.get(idempotencyDocRef);
            if (keySnap.exists) {
              const keyData = keySnap.data();
              const isOwner =
                (!isGuest && !keyData?.isGuest && keyData?.userId === userId) ||
                (isGuest && keyData?.isGuest === true && (
                  (guestFingerprint && keyData?.guestFingerprint && keyData?.guestFingerprint === guestFingerprint) ||
                  (guestTokenHash && keyData?.guestTokenHash && keyData?.guestTokenHash === guestTokenHash) ||
                  (!keyData?.guestFingerprint && !keyData?.guestTokenHash)
                ));
              if (!isOwner) {
                throw new Error("Conflit d'idempotence: cette clé appartient à un autre utilisateur.");
              }
              const cachedSubOrders = Array.isArray(keyData?.subOrders)
                ? (keyData.subOrders as PlacedSubOrderSummary[])
                : [];
              return {
                alreadyProcessed: true,
                orderId: keyData?.orderId || "",
                parentOrderId: keyData?.parentOrderId || keyData?.orderId || "",
                parcelCount: typeof keyData?.parcelCount === "number" ? keyData.parcelCount : Math.max(1, cachedSubOrders.length),
                subOrders: cachedSubOrders,
                total: keyData?.total || 0,
                codAmount: keyData?.codAmount || keyData?.total || 0,
                userId: keyData?.userId || userId,
                subOrdersForEmail: [],
              };
            }
          }

          const sellerCommerceConfigs = new Map<string, { codEnabled?: boolean; minOrderAmountDZD?: number; freeShippingThresholdDZD?: number }>();

          // Anti-TOCTOU: Atomically read and verify seller status & commerceConfig inside the transaction
          if (sellerRefs.length > 0) {
            const storeConfigRefs = sellerIdsArray.map((sId) => db.collection("store_configs").doc(sId));
            const [sellerSnaps, storeConfigSnaps] = await Promise.all([
              t.getAll(...sellerRefs),
              t.getAll(...storeConfigRefs),
            ]);
            sellerSnaps.forEach((shopSnap, idx) => {
              const sellerId = sellerIdsArray[idx];
              if (shopSnap.exists) {
                const sd = shopSnap.data() as SellerSellableCheckInput | undefined;
                if (!isSellerSellable(sd)) {
                  throw new Error(
                    `La boutique "${sd?.shopName || sd?.displayName || sellerId}" est fermée temporairement ou non autorisée à la vente.`
                  );
                }
                shopSnapshots.set(sellerId, sd as unknown as firestore.DocumentSnapshot);
              } else {
                shopSnapshots.set(sellerId, {} as firestore.DocumentSnapshot);
              }
            });
            storeConfigSnaps.forEach((cfgSnap, idx) => {
              const sellerId = sellerIdsArray[idx];
              if (cfgSnap?.exists) {
                const cfgData = cfgSnap.data() as { commerceConfig?: { codEnabled?: boolean; minOrderAmountDZD?: number; freeShippingThresholdDZD?: number } } | undefined;
                if (cfgData?.commerceConfig && typeof cfgData.commerceConfig === "object") {
                  sellerCommerceConfigs.set(sellerId, cfgData.commerceConfig);
                }
              }
            });
          }

          const productSnaps = new Map<string, firestore.DocumentSnapshot>();
          const productRefs = new Map<string, firestore.DocumentReference>();

          const refs = uniqueProductIds.map((pId) => db.collection("products").doc(pId));
          const snaps = await t.getAll(...refs);

          snaps.forEach((productSnap, idx: number) => {
            const pId = uniqueProductIds[idx];
            if (!productSnap.exists) {
              throw new Error(`Produit ${pId} introuvable.`);
            }
            productSnaps.set(pId, productSnap);
            productRefs.set(pId, refs[idx]);
          });

          const productDocs: {
            cartIndex: number;
            cartItem: {
              id: string;
              quantity: number;
              selectedVariant?: string;
              priceSeen?: number;
              negotiationConversationId?: string;
              negotiationOfferId?: string;
            };
            productSnap: firestore.DocumentSnapshot;
            productRef: firestore.DocumentReference;
          }[] = [];

          for (let cartIndex = 0; cartIndex < cart.length; cartIndex++) {
            const cartItem = cart[cartIndex];
            if (
              !cartItem.id ||
              !cartItem.quantity ||
              typeof cartItem.quantity !== "number" ||
              !Number.isInteger(cartItem.quantity) ||
              cartItem.quantity < 1
            ) {
              throw new Error(`Article invalide fourni.`);
            }
            const snap = productSnaps.get(cartItem.id)!;
            const ref = productRefs.get(cartItem.id)!;
            productDocs.push({ cartIndex, cartItem, productSnap: snap, productRef: ref });
          }

          if (couponCode) {
            const couponQuery = await t.get(db.collection("coupons").where("code", "==", couponCode.toUpperCase()));
            const resolveResult = CouponService.resolveActiveCouponFromDocs(couponQuery.docs);
            if (resolveResult.couponDoc) {
              couponDoc = resolveResult.couponDoc;
            } else {
              throw new Error(resolveResult.error || "Code promo invalide.");
            }
          }

          // PHASE 1 (cont.): Read any referenced negotiation conversations BEFORE writes
          const uniqueConvIds = new Set<string>();
          if (rootNegotiationConvId) {
            uniqueConvIds.add(rootNegotiationConvId);
          }
          for (const { cartItem } of productDocs) {
            if (cartItem.negotiationConversationId) {
              uniqueConvIds.add(cartItem.negotiationConversationId);
            }
          }

          const convSnapsMap = new Map<string, { ref: firestore.DocumentReference; snap: firestore.DocumentSnapshot }>();
          if (uniqueConvIds.size > 0) {
            if (isGuest) {
              throw new Error("Authentification requise pour utiliser une offre négociée.");
            }
            const convIdList = Array.from(uniqueConvIds);
            const convRefs = convIdList.map((cId) => db.collection("conversations").doc(cId));
            const convSnaps = await t.getAll(...convRefs);
            convIdList.forEach((cId, idx) => {
              convSnapsMap.set(cId, { ref: convRefs[idx], snap: convSnaps[idx] });
            });
          }

          const parentOrderId = db.collection("orders").doc().id;
          const negotiatedPriceByCartIndex = new Map<number, number>();
          const negotiationsToMarkUsed = new Map<
            string,
            { ref: firestore.DocumentReference; data: firestore.UpdateData<firestore.DocumentData> }
          >();
          const nowIso = new Date().toISOString();

          if (rootNegotiationConvId && !rootNegotiationOfferId) {
            throw new Error("Identifiant d'offre négociée manquant.");
          }

          for (const { cartIndex, cartItem, productSnap } of productDocs) {
            const explicitConvId = cartItem.negotiationConversationId;
            const explicitOfferId = cartItem.negotiationOfferId;
            if (explicitConvId && !explicitOfferId) {
              throw new Error("Identifiant d'offre négociée manquant pour l'article.");
            }

            let targetConvId: string | undefined = explicitConvId;
            let targetOfferId: string | undefined = explicitOfferId;

            if (!targetConvId && rootNegotiationConvId && rootNegotiationOfferId) {
              const rootEntry = convSnapsMap.get(rootNegotiationConvId);
              const rootData = rootEntry?.snap.data() as ConversationDocument | undefined;
              const rootProductId = rootData?.context?.productId;
              if (rootProductId) {
                if (rootProductId === cartItem.id) {
                  targetConvId = rootNegotiationConvId;
                  targetOfferId = rootNegotiationOfferId;
                }
              } else if (productDocs.length === 1) {
                targetConvId = rootNegotiationConvId;
                targetOfferId = rootNegotiationOfferId;
              }
            }

            if (!targetConvId || !targetOfferId) continue;

            const convEntry = convSnapsMap.get(targetConvId);
            if (!convEntry || !convEntry.snap.exists) {
              throw new Error("Conversation de négociation introuvable.");
            }
            const convData = convEntry.snap.data() as ConversationDocument;
            if (convData.isBlocked) {
              throw new Error("La conversation de négociation est bloquée.");
            }
            if (!Array.isArray(convData.participants) || !convData.participants.includes(userId)) {
              throw new Error("Accès non autorisé à cette offre négociée.");
            }

            const prodSellerId = String(productSnap.data()?.sellerId || "");
            if (prodSellerId && !convData.participants.includes(prodSellerId)) {
              throw new Error("Le vendeur du produit ne correspond pas à l'offre négociée.");
            }
            if (convData.context?.productId && convData.context.productId !== cartItem.id) {
              throw new Error("L'offre négociée ne correspond pas à ce produit.");
            }

            const activeOffer = convData.activeNegotiation;
            if (!activeOffer || activeOffer.offerId !== targetOfferId) {
              throw new Error("Offre négociée introuvable ou remplacée.");
            }
            if (activeOffer.status !== "ACCEPTED") {
              throw new Error(`L'offre négociée n'est pas valide (statut: ${activeOffer.status}).`);
            }
            const expiresMs = new Date(activeOffer.expiresAt).getTime();
            if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
              throw new Error("L'offre négociée a expiré.");
            }
            if (!Number.isFinite(activeOffer.amountDZD) || activeOffer.amountDZD <= 0) {
              throw new Error("Montant de l'offre négociée invalide.");
            }

            negotiatedPriceByCartIndex.set(cartIndex, Number(activeOffer.amountDZD));
            negotiationsToMarkUsed.set(targetConvId, {
              ref: convEntry.ref,
              data: {
                activeNegotiation: {
                  ...activeOffer,
                  status: "USED",
                  usedAt: nowIso,
                  usedOrderId: parentOrderId,
                },
                updatedAt: nowIso,
              },
            });
          }

          if (rootNegotiationConvId && negotiatedPriceByCartIndex.size === 0) {
            throw new Error("L'offre négociée ne correspond à aucun article du panier.");
          }

          let subtotal = 0;
          const orderItems: Record<string, unknown>[] = [];
          const productInMemoryStates = new Map<string, Record<string, unknown>>();

          for (const [pId, snap] of productSnaps.entries()) {
            productInMemoryStates.set(pId, JSON.parse(JSON.stringify(snap.data())));
          }

          for (const { cartIndex, cartItem, productSnap } of productDocs) {
            const productId = productSnap.id;
            const productData = productInMemoryStates.get(productId)!;

            if (productData.status !== "active") {
              throw new Error(
                `Le produit "${productData.name || productId}" n'est pas disponible à l'achat (statut: ${productData.status || "inconnu"}).`
              );
            }

            const negotiatedPrice = negotiatedPriceByCartIndex.get(cartIndex);
            const targetPrice =
              negotiatedPrice !== undefined
                ? negotiatedPrice
                : resolveProductPrice(productData, cartItem.selectedVariant);
            let availableStock = Number(productData.stock) || 0;

            let variantInfo: { name: string; stock: number; priceOverride?: number | string; priceDiff?: number | string } | null = null;
            if (cartItem.selectedVariant && productData.variants && Array.isArray(productData.variants)) {
              const variant = (productData.variants as Array<{ name: string; stock: number; priceOverride?: number | string; priceDiff?: number | string }>).find(
                (v) => v.name === cartItem.selectedVariant
              );
              if (!variant) {
                throw new Error(`Variante ${cartItem.selectedVariant} introuvable pour ${productData.name}.`);
              }
              availableStock = Number(variant.stock) || 0;
              variantInfo = variant;
            }

            if (typeof cartItem.priceSeen === "number" && cartItem.priceSeen !== targetPrice) {
              const conflictErr = new Error(
                `Le prix de l'article "${productData.name}" a été mis à jour par le vendeur (de ${cartItem.priceSeen} DA à ${targetPrice} DA).`
              ) as Error & { code?: string };
              conflictErr.code = "PRICE_CONFLICT";
              throw conflictErr;
            }

            if (availableStock < cartItem.quantity) {
              throw new Error(`Stock insuffisant pour ${productData.name} (Reste: ${availableStock}).`);
            }

            subtotal += targetPrice * cartItem.quantity;
            const sellerId = productData.sellerId;

            orderItems.push({
              id: productId,
              name: productData.name,
              price: targetPrice,
              image: typeof productData.image === "string" ? productData.image : "",
              quantity: cartItem.quantity,
              sellerId: sellerId,
              selectedVariant: cartItem.selectedVariant || null,
            });

            if (variantInfo) {
              productData.variants = (productData.variants as Array<{ name: string; stock: number }>).map((v) => {
                if (v.name === variantInfo!.name) {
                  return { ...v, stock: Number(v.stock) - cartItem.quantity };
                }
                return v;
              });
              productData.hasOutOfStockVariants = (productData.variants as Array<{ stock: number }>).some(
                (v) => Math.max(0, Number(v.stock) || 0) <= 0
              );
              productData.stock = (productData.variants as Array<{ stock: number }>).reduce(
                (acc: number, curr) => acc + Math.max(0, Number(curr.stock) || 0),
                0
              );
            } else {
              productData.stock = (Number(productData.stock) || 0) - cartItem.quantity;
            }
          }

          const parsedMinOrder = process.env.MIN_ORDER_AMOUNT ? parseInt(process.env.MIN_ORDER_AMOUNT, 10) : 100;
          const minOrderAmount = Number.isInteger(parsedMinOrder) && parsedMinOrder >= 0 ? parsedMinOrder : 100;
          if (subtotal < minOrderAmount) {
            const minOrderErr = new Error(`Le montant minimum de commande (${minOrderAmount} DA) n'est pas atteint.`) as Error & { code?: string };
            minOrderErr.code = "MIN_ORDER_AMOUNT_NOT_MET";
            throw minOrderErr;
          }

          interface TransactionalStockUpdate {
            ref: firestore.DocumentReference;
            update: {
              variants?: unknown[];
              hasOutOfStockVariants?: boolean;
              stock: number;
              version: firestore.FieldValue;
            };
          }

          const stockUpdates: TransactionalStockUpdate[] = [];

          for (const pId of uniqueProductIds) {
            const finalData = productInMemoryStates.get(pId)!;
            const ref = productRefs.get(pId)!;
            const stockThreshold = Number(finalData.lowStockAlert) || 5;

            let needsAlert = false;
            let alertMessage = "";

            if (finalData.variants) {
              const lowVariants = (finalData.variants as Array<{ isActive?: boolean; stock: number; name: string }>).filter(
                (v) => v.isActive !== false && Number(v.stock) <= stockThreshold
              );
              if (lowVariants.length > 0) {
                needsAlert = true;
                alertMessage = `Alerte: La(es) variante(s) ${lowVariants.map((v) => v.name).join(", ")} du produit "${finalData.name}" a atteint le stock critique (<= ${stockThreshold}).`;
              }
              stockUpdates.push({
                ref,
                update: {
                  variants: finalData.variants as unknown[],
                  hasOutOfStockVariants: finalData.hasOutOfStockVariants as boolean,
                  stock: Number(finalData.stock),
                  version: admin.firestore.FieldValue.increment(1),
                },
              });
            } else {
              if (Number(finalData.stock) <= stockThreshold) {
                needsAlert = true;
                alertMessage = `Alerte: Le produit "${finalData.name}" a atteint le stock critique (${finalData.stock} restants, seuil: ${stockThreshold}).`;
              }
              stockUpdates.push({
                ref,
                update: {
                  stock: Number(finalData.stock),
                  version: admin.firestore.FieldValue.increment(1),
                },
              });
            }

            if (needsAlert) {
              emailAlerts.push({ sellerId: String(finalData.sellerId), message: alertMessage });

              const alertRef = db.collection("internal_notifications").doc();
              internalNotificationsToCreate.push({
                ref: alertRef,
                data: {
                  type: "LOW_STOCK_ALERT",
                  title: "⚠️ Stock Critique",
                  message: alertMessage,
                  sellerId: finalData.sellerId,
                  productId: pId,
                  createdAt: admin.firestore.FieldValue.serverTimestamp(),
                  read: false,
                  priority: "high",
                },
              });

              pushAlertsToSend.push({
                recipientId: String(finalData.sellerId),
                title: "⚠️ Stock Critique",
                body: alertMessage,
                productId: pId,
              });
            }
          }

          let discountAmount = 0;
          let appliedCouponData: Record<string, unknown> | null = null;
          let eligibleItemsForCoupon: ProductItemForCoupon[] = [];
          let eligibleCouponSubtotal = 0;

          if (couponDoc) {
            appliedCouponData = couponDoc.data() as Record<string, unknown>;

            if (appliedCouponData.sellerId) {
              const couponSeller = String(appliedCouponData.sellerId);
              const cartSellers = Array.from(sellerIdsSet);
              if (!cartSellers.includes(couponSeller)) {
                throw new Error("Ce code promo appartient à une autre boutique et ne s'applique pas à votre commande.");
              }
            }

            const integrity = CouponService.validateCouponIntegrity(appliedCouponData);
            if (!integrity.valid) {
              throw new Error(integrity.error || "Code promo corrompu ou invalide.");
            }

            if (!CouponService.isCouponActive(appliedCouponData)) {
              throw new Error("Code promo inactif.");
            }

            const timeCheck = CouponService.isCouponTimeValid(appliedCouponData);
            if (!timeCheck.valid) {
              throw new Error(timeCheck.error || "Code promo expiré.");
            }

            const usageCheck = CouponService.isCouponUsageAllowed(appliedCouponData, userId, isGuest);
            if (!usageCheck.valid) {
              throw new Error(usageCheck.error || "Limite d'utilisation du code promo atteinte.");
            }

            const itemsForCoupon: ProductItemForCoupon[] = productDocs.map(({ cartIndex, cartItem, productSnap }) => {
              const pData = productInMemoryStates.get(productSnap.id)!;
              const negotiatedP = negotiatedPriceByCartIndex.get(cartIndex);
              const targetP = negotiatedP !== undefined ? negotiatedP : resolveProductPrice(pData, cartItem.selectedVariant);
              return {
                productId: productSnap.id,
                sellerId: String(pData.sellerId || ""),
                category: String(pData.category || ""),
                categoryId: String(pData.categoryId || pData.category || ""),
                price: targetP,
                quantity: cartItem.quantity,
              };
            });

            const { eligibleItems, eligibleSubtotal, hasRestrictions } = CouponService.filterEligibleItems(
              appliedCouponData,
              itemsForCoupon
            );

            if (hasRestrictions && eligibleItems.length === 0) {
              throw new Error("Aucun article de votre panier n'est éligible à ce code promo.");
            }

            const discountCalc = CouponService.calculateDiscountAmount(appliedCouponData, eligibleSubtotal);
            if (discountCalc.error) {
              throw new Error(discountCalc.error);
            }

            discountAmount = discountCalc.discountAmount;
            eligibleItemsForCoupon = eligibleItems;
            eligibleCouponSubtotal = eligibleSubtotal;
          }

          const cashbackApplied = 0;
          const userWilaya = shippingAddress.wilaya;
          const sellerGroups = new Map<string, typeof productDocs>();

          for (const item of productDocs) {
            const sId = String(item.productSnap.data()?.sellerId);
            if (!sellerGroups.has(sId)) {
              sellerGroups.set(sId, []);
            }
            sellerGroups.get(sId)!.push(item);
          }

          const subOrdersToCreate: { ref: firestore.DocumentReference; data: Record<string, unknown> }[] = [];
          let totalShipping = 0;

          const eligibleSubtotalBySeller = new Map<string, number>();
          for (const item of eligibleItemsForCoupon) {
            const cur = eligibleSubtotalBySeller.get(item.sellerId) || 0;
            eligibleSubtotalBySeller.set(item.sellerId, cur + item.price * item.quantity);
          }

          const discountBreakdownMap: Record<string, number> = {};
          let remainingBreakdownDiscount = discountAmount;
          const eligibleSellersList = sellerIdsArray.filter((sId) => (eligibleSubtotalBySeller.get(sId) || 0) > 0);

          for (const sId of sellerIdsArray) {
            const sEligibleSub = eligibleSubtotalBySeller.get(sId) || 0;
            if (sEligibleSub <= 0 || eligibleCouponSubtotal <= 0 || discountAmount <= 0) {
              discountBreakdownMap[sId] = 0;
              continue;
            }

            let sDisc = 0;
            if (sId === eligibleSellersList[eligibleSellersList.length - 1]) {
              sDisc = remainingBreakdownDiscount;
            } else {
              sDisc = Math.round(discountAmount * (sEligibleSub / eligibleCouponSubtotal));
              remainingBreakdownDiscount -= sDisc;
            }
            discountBreakdownMap[sId] = Math.max(0, sDisc);
          }

          const parcelCount = sellerIdsArray.length;
          const placedSubOrdersSummary: PlacedSubOrderSummary[] = [];

          for (let sellerIdx = 0; sellerIdx < sellerIdsArray.length; sellerIdx++) {
            const sellerId = sellerIdsArray[sellerIdx];
            const parcelIndex = sellerIdx + 1;
            const groupItems = sellerGroups.get(sellerId) || [];
            const shop = shopSnapshots.get(sellerId) as unknown as Record<string, unknown> | undefined;
            const resolvedSellerName = String(
              shop?.shopName || shop?.name || shop?.displayName || "Boutique Partenaire"
            );

            let sellerSubtotal = 0;
            let sellerItemsCount = 0;
            const sellerOrderItems: PlacedSubOrderItem[] = [];

            for (const { cartIndex, cartItem, productSnap } of groupItems) {
              const productData = productSnap.data() || {};
              const negotiatedP = negotiatedPriceByCartIndex.get(cartIndex);
              const targetPrice =
                negotiatedP !== undefined ? negotiatedP : resolveProductPrice(productData, cartItem.selectedVariant);

              sellerSubtotal += targetPrice * cartItem.quantity;
              sellerItemsCount += cartItem.quantity;
              sellerOrderItems.push({
                id: productSnap.id,
                name: String(productData.name || "Article"),
                price: targetPrice,
                image: typeof productData.image === "string" ? productData.image : "",
                quantity: cartItem.quantity,
                sellerId: sellerId,
                sellerName: resolvedSellerName,
                selectedVariant: cartItem.selectedVariant || null,
              });
            }

            const sellerCommerceCfg = sellerCommerceConfigs.get(sellerId);
            if (sellerCommerceCfg?.codEnabled === false) {
              const codErr = new Error(
                `La boutique "${resolvedSellerName}" n'accepte pas le paiement à la livraison (COD).`
              ) as Error & { code?: string };
              codErr.code = "COD_DISABLED_BY_SELLER";
              throw codErr;
            }
            const sellerMinOrder =
              typeof sellerCommerceCfg?.minOrderAmountDZD === "number" &&
              Number.isFinite(sellerCommerceCfg.minOrderAmountDZD) &&
              sellerCommerceCfg.minOrderAmountDZD > 0
                ? sellerCommerceCfg.minOrderAmountDZD
                : 0;
            if (sellerMinOrder > 0 && sellerSubtotal < sellerMinOrder) {
              const minErr = new Error(
                `La boutique "${resolvedSellerName}" requiert un montant minimum de commande de ${sellerMinOrder} DA.`
              ) as Error & { code?: string };
              minErr.code = "MIN_ORDER_AMOUNT_NOT_MET";
              throw minErr;
            }

            let sellerShippingCost: number;
            const freeShippingThreshold =
              typeof sellerCommerceCfg?.freeShippingThresholdDZD === "number" &&
              Number.isFinite(sellerCommerceCfg.freeShippingThresholdDZD) &&
              sellerCommerceCfg.freeShippingThresholdDZD > 0
                ? sellerCommerceCfg.freeShippingThresholdDZD
                : 0;
            const tariffs = shop?.shippingTariffs as Record<string, number> | undefined;
            if (freeShippingThreshold > 0 && sellerSubtotal >= freeShippingThreshold) {
              sellerShippingCost = 0;
            } else if (shop && tariffs && tariffs[userWilaya] != null) {
              const rawTariff = Number(tariffs[userWilaya]);
              sellerShippingCost =
                deliveryMethod === "stopdesk" ? Math.max(400, rawTariff - 200) : rawTariff;
            } else {
              const shopAddress = shop?.address as { wilaya?: string } | undefined;
              const sellerWilaya = shopAddress?.wilaya || "DEFAULT_ORIGIN";
              const cleanWilaya = userWilaya.replace(/^\d{1,2}(?:\s*-\s*|\s+)/, "").trim();

              let wFee: number | undefined = undefined;
              if (matrixFees[sellerWilaya] && matrixFees[sellerWilaya][userWilaya] !== undefined) {
                wFee = matrixFees[sellerWilaya][userWilaya];
              } else if (matrixFees[sellerWilaya] && matrixFees[sellerWilaya][cleanWilaya] !== undefined) {
                wFee = matrixFees[sellerWilaya][cleanWilaya];
              } else if (matrixFees["DEFAULT_ORIGIN"] && matrixFees["DEFAULT_ORIGIN"][userWilaya] !== undefined) {
                wFee = matrixFees["DEFAULT_ORIGIN"][userWilaya];
              } else if (matrixFees["DEFAULT_ORIGIN"] && matrixFees["DEFAULT_ORIGIN"][cleanWilaya] !== undefined) {
                wFee = matrixFees["DEFAULT_ORIGIN"][cleanWilaya];
              } else if (dynWilayaFees[userWilaya] !== undefined) {
                wFee = dynWilayaFees[userWilaya];
              } else if (dynWilayaFees[cleanWilaya] !== undefined) {
                wFee = dynWilayaFees[cleanWilaya];
              }

              let rawMethodPrice = wFee !== undefined ? wFee : globalBaseFee;
              if (wFee === undefined && ALGERIA_SHIPPING_DATA[cleanWilaya]) {
                rawMethodPrice = ALGERIA_SHIPPING_DATA[cleanWilaya].price;
              }
              const methodPrice =
                deliveryMethod === "domicile" ? rawMethodPrice : Math.max(400, rawMethodPrice - 200);
              sellerShippingCost = Math.round(methodPrice / 10) * 10;
            }
            totalShipping += sellerShippingCost;

            const sellerDiscount = discountBreakdownMap[sellerId] || 0;
            const sellerCashbackApp = 0;
            const netMerchandise = Math.max(0, sellerSubtotal - sellerDiscount - sellerCashbackApp);
            const sellerGrandTotal = netMerchandise + sellerShippingCost;

            const primaryCategory = groupItems
              .map(({ productSnap }) => String(productSnap.data()?.category || "").trim())
              .find((c) => c.length > 0);
            const categoryRate = primaryCategory
              ? (categoryCommissions[primaryCategory] ?? categoryCommissions[primaryCategory.toLowerCase()])
              : undefined;
            const effectiveCommissionRate = resolveCommissionHierarchy({
              sellerRate: shop?.commissionRate,
              categoryRate,
            });

            const {
              rate: commissionRate,
              commissionAmount,
              sellerEarned,
            } = calculateCommissionBreakdown(netMerchandise, effectiveCommissionRate);

            const subOrderRef = db.collection("orders").doc();
            const resolvedDeliveryMethod = deliveryMethod || "domicile";
            const subOrderData = {
              parentOrderId,
              parcelIndex,
              parcelCount,
              userId,
              sellerId,
              sellerName: resolvedSellerName,
              items: sellerOrderItems,
              itemsCount: sellerItemsCount,
              subtotal: sellerSubtotal,
              shippingTotal: sellerShippingCost,
              shippingCost: sellerShippingCost,
              deliveryMethod: resolvedDeliveryMethod,
              discountAmount: sellerDiscount,
              cashbackApplied: sellerCashbackApp,
              couponCode: appliedCouponData && sellerDiscount > 0 ? (appliedCouponData.code as string) : null,
              total: sellerGrandTotal,
              commissionRateApplied: commissionRate,
              commissionAmount: commissionAmount,
              sellerEarned: sellerEarned,
              status: "pending",
              paymentStatus: "unpaid",
              shippingAddress,
              billingAddress: billingAddress || shippingAddress,
              sellerIds: [sellerId],
              shippingBreakdown: { [sellerId]: sellerShippingCost },
              // Strictly scoped to this seller to prevent cross-vendor data leakage
              discountBreakdown: { [sellerId]: sellerDiscount },
              idempotencyKey: idempotencyKey || null,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            };

            subOrdersToCreate.push({ ref: subOrderRef, data: subOrderData });
            placedSubOrdersSummary.push({
              orderId: subOrderRef.id,
              parentOrderId,
              parcelIndex,
              parcelCount,
              sellerId,
              sellerName: resolvedSellerName,
              itemsCount: sellerItemsCount,
              subtotal: sellerSubtotal,
              shippingTotal: sellerShippingCost,
              discountAmount: sellerDiscount,
              total: sellerGrandTotal,
              codAmount: sellerGrandTotal,
              deliveryMethod: resolvedDeliveryMethod,
              items: sellerOrderItems,
            });
          }

          const grandTotal = Math.max(0, subtotal - discountAmount - cashbackApplied) + totalShipping;
          const codAmount = grandTotal;

          for (const item of subOrdersToCreate) {
            item.data.codAmount = item.data.total;
            item.data.paymentMethod = "cod";
            item.data.paymentStatus = "unpaid";
          }

          const masterOrderRef = db.collection("order_masters").doc(parentOrderId);
          const masterOrderData = {
            id: parentOrderId,
            userId,
            isGuest: !!isGuest,
            guestTokenHash: isGuest ? guestTokenHash : null,
            parcelCount,
            subtotal,
            shippingTotal: totalShipping,
            discountAmount,
            cashbackApplied,
            codAmount,
            paymentMethod: "cod",
            total: grandTotal,
            status: "pending",
            shippingAddress,
            billingAddress: billingAddress || shippingAddress,
            subOrderIds: subOrdersToCreate.map((so) => so.ref.id),
            couponCode: appliedCouponData ? (appliedCouponData.code as string) : null,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          };

          for (const req of stockUpdates) {
            t.update(req.ref, req.update);
          }

          for (const negUpdate of negotiationsToMarkUsed.values()) {
            t.update(negUpdate.ref, negUpdate.data);
          }

          if (couponDoc) {
            t.update(couponDoc.ref, {
              usageCount: admin.firestore.FieldValue.increment(1),
              usedCount: admin.firestore.FieldValue.increment(1),
              usedBy: admin.firestore.FieldValue.arrayUnion(userId),
              [`userUsages.${userId}`]: admin.firestore.FieldValue.increment(1),
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          }

          if (isGuest) {
            const userRef = db.collection("users").doc(userId);
            t.set(userRef, {
              uid: userId,
              email: shippingAddress.email || "",
              displayName: shippingAddress.name || shippingAddress.fullName || "",
              role: "buyer",
              isGuest: true,
              guestTokenHash: guestTokenHash || null,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              phone: shippingAddress.phone || "",
              wilaya: shippingAddress.wilaya || "",
              commune: shippingAddress.commune || "",
              address: shippingAddress.address || "",
            });

            if (guestTokenHash) {
              const tokenRef = db.collection("guest_recovery_tokens").doc(userId);
              t.set(tokenRef, {
                guestUserId: userId,
                tokenHash: guestTokenHash,
                email: shippingAddress.email ? String(shippingAddress.email).toLowerCase().trim() : "",
                parentOrderId,
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                expiresAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
                used: false,
                convertedToUid: null,
              });
            }
          }

          for (const subOrder of subOrdersToCreate) {
            t.set(subOrder.ref, subOrder.data);
          }

          t.set(masterOrderRef, masterOrderData);

          if (idempotencyDocRef) {
            t.set(idempotencyDocRef, {
              orderId: subOrdersToCreate[0].ref.id,
              parentOrderId,
              parcelCount,
              subOrders: placedSubOrdersSummary,
              total: grandTotal,
              codAmount,
              userId,
              isGuest: !!isGuest,
              guestFingerprint: isGuest ? guestFingerprint || null : null,
              guestTokenHash: isGuest ? guestTokenHash : null,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          }

          return {
            alreadyProcessed: false,
            orderId: subOrdersToCreate[0].ref.id,
            parentOrderId,
            parcelCount,
            subOrders: placedSubOrdersSummary,
            total: grandTotal,
            codAmount,
            userId,
            subOrdersForEmail: placedSubOrdersSummary.map((so) => ({
              sellerId: so.sellerId,
              sellerName: so.sellerName,
              subOrderId: so.orderId,
              parcelIndex: so.parcelIndex,
              parcelCount: so.parcelCount,
              shippingTotal: so.shippingTotal,
              items: so.items,
              total: so.total,
            })),
          };
        })),
      userId
    );

    return {
      ...result,
      emailAlerts,
      sellerIdsSet,
      internalNotificationsToCreate,
      pushAlertsToSend,
    };
  }
}
