import { z } from "zod";
import { ALGERIA_WILAYAS } from "../constants";

import { isValidAlgerianPhone } from "./phone";

const stripWilayaCode = (value: string): string =>
  value.trim().replace(/^\d{1,2}(?:\s*-\s*|\s+)/, "").trim();

const CANONICAL_WILAYA_BY_NAME = new Map<string, string>(
  ALGERIA_WILAYAS.map((entry) => [stripWilayaCode(entry).toLowerCase(), entry])
);

/**
 * Normalizes Algerian wilaya inputs ("16 Alger", "16 - Alger", or "Alger")
 * to the canonical ALGERIA_WILAYAS entry ("16 Alger"). Returns null if invalid.
 */
export const normalizeWilaya = (val: string): string | null => {
  if (!val || typeof val !== "string") return null;
  const trimmed = val.trim();
  if (ALGERIA_WILAYAS.includes(trimmed)) return trimmed;
  const byStripped = CANONICAL_WILAYA_BY_NAME.get(stripWilayaCode(trimmed).toLowerCase());
  return byStripped ?? null;
};

// 1. Onboarding Validation Schema
export const onboardingSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères.").max(100, "Nom trop long."),
  phone: z.string().refine(isValidAlgerianPhone, {
    message: "Numéro de téléphone algérien invalide (ex: 0555123456 ou +213555123456)."
  }),
  wilaya: z
    .string()
    .refine((val) => normalizeWilaya(val) !== null, {
      message: "Wilaya invalide. Veuillez sélectionner une wilaya parmi les 69 wilayas d'Algérie."
    })
    .transform((val) => normalizeWilaya(val) as string),
  address: z.string().min(5, "L'adresse doit être plus précise (min 5 caractères).").max(300),
  role: z.enum(["buyer", "seller"]),
  interests: z.array(z.string()).optional().default([])
});

// 2. Cart Item Validation Schema (inside Orders - sellerId is resolved server-side from product)
const cartItemSchema = z.object({
  id: z.string().min(1, "ID du produit requis."),
  quantity: z.number().int().positive("La quantité doit être un entier positif supérieur à 0."),
  selectedVariant: z.string().nullable().optional(),
  name: z.string().optional(),
  price: z.number().nullable().optional(),
  promoPrice: z.number().nullable().optional(),
  priceSeen: z.number().nullable().optional(),
  sellerId: z.string().optional(),
  negotiationConversationId: z.string().min(1).max(128).optional(),
  negotiationOfferId: z.string().min(1).max(128).optional(),
});

// 3. Address Validation Schema
const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Nom complet requis.").max(100),
  email: z.string().email("Format d'adresse e-mail invalide.").optional().or(z.literal('')),
  phone: z.string().refine(isValidAlgerianPhone, {
    message: "Numéro de téléphone algérien invalide."
  }),
  wilaya: z
    .string()
    .refine((val) => normalizeWilaya(val) !== null, {
      message: "Wilaya de livraison invalide."
    })
    .transform((val) => normalizeWilaya(val) as string),
  commune: z.string().trim().min(2, "Commune requise."),
  address: z.string().trim().min(5, "Adresse de livraison précise requise.")
});

// 4. Place Order Validation Schema
export const placeOrderSchema = z.object({
  cart: z.array(cartItemSchema).min(1, "Votre panier doit contenir au moins un article."),
  shippingAddress: shippingAddressSchema,
  deliveryMethod: z.enum(["domicile", "stopdesk"]),
  couponCode: z.string().nullable().optional(),
  negotiationConversationId: z.string().min(1).max(128).optional(),
  negotiationOfferId: z.string().min(1).max(128).optional(),
  idempotencyKey: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{16,128}$/, "Format de clé d'idempotence invalide (16 à 128 caractères alphanumériques).")
    .optional()
});
