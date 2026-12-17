# Journal de Remédiation Olmart Marketplace (REMEDIATION_LOG.md)

## 📌 Registre Synthétique des Constats d'Audit

| ID | Sévérité | Statut | Commit / Étape | Preuve (commande + résultat, ou test ajouté) | Notes |
|---|---|---|---|---|---|
| **C-01** | Critique | Corrigé | Phase 1 | `sendTwoFactorOtpEmail` + validation transactionnelle dans `src/domains/auth/auth2fa.routes.ts` | 2FA sécurisée par email et hash salé/poivré en base |
| **C-02** | Critique | Corrigé | Phase 0 | `FIRESTORE_EMULATOR_HOST= ALLOW_TESTS_WITHOUT_EMULATOR= npx vitest run src/tests/adversarialHardeningAudit.test.ts` → `Error: Refus: aucun émulateur détecté` | Projet test isolé `demo-olmart-test`, blocage ADC en test |
| **C-03** | Critique | Corrigé | Phase 1 | `npm test -- src/tests/csrfProtection.test.ts src/tests/security.test.ts` → 36 tests passés, 0 failed | CSRF fail-closed en production, suppression bypass origin |
| **C-04** | Critique | Corrigé | Phase 2 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/orderPlacementStatusIntegrity.test.ts` → 16 passed | Vocabulaire canonique unifié (`isPurchasable`, `isSellerSellable`) |
| **C-05** | Critique | Corrigé | Phase 2 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/orderPlacementStatusIntegrity.test.ts src/tests/E2EUserFlows.test.ts` → 29 passed | Validation transactionnelle anti-TOCTOU des statuts produits et vendeurs dans `orderPlacement.service.ts` |
| **C-07** | Critique | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts` → 18 passed | Verrouillage auto-modification `rib`, `email`, `nif*`, `documents` dans `firestore.rules` |
| **C-08** | Critique | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts src/tests/storageRulesIdor.test.ts` → 32 passed | `storage.rules` : écriture produit réservée à `isActiveSeller()`, participant tickets optimisé |
| **C-09** | Critique | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts` → 18 passed | Rôles canoniques unifiés, claims `role` + `admin: true` + `isAdmin: true`, `superadmin ⊇ admin` partout |
| **C-10** | Critique | Corrigé | Phase 1 | `npm test -- src/tests/adversarialHardeningAudit.test.ts` → 14 passed | Empreinte `guestFingerprint`, préservation cookie invité, regex clé |
| **H-01** | Élevé | Corrigé | Phase 1 / Phase 6 | `npx vitest run src/tests/csrfProtection.test.ts` → rejet fail-closed en production sans `CSRF_SECRET` >= 32 chars | Fail-closed dans `src/middlewares/csrf.ts` |
| **H-02** | Élevé | Corrigé | Phase 1 / Phase 6 | `npx vitest run src/tests/auditReviewFixes.test.ts` → `frame-ancestors` strict en production sans domaines Google/AI Studio, sans `ws:`/`wss:` nus | Durcissement CSP dans `src/middlewares/security.ts` (aperçu opt-in via `ALLOW_PREVIEW_ORIGINS=true`) |
| **H-03** | Élevé | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts` → 18 passed | `DELETE /admin/users/:id` : anti-auto-suppression, hiérarchie de rôle, suppression Auth |
| **H-04** | Élevé | Corrigé | Phase 3 | `grep -n "match /translations" firestore.rules` → 1 résultat | Suppression doublons `translations`, `public_profiles`, `marketing_campaigns` |
| **H-05** | Élevé | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts` → 18 passed | `order_logs` et `withdrawals` : `allow write: if false;` (serveur uniquement) |
| **H-06** | Élevé | Corrigé | Phase 3 | `src/domains/admin/routes/adminSystemTelemetryAndTranslations.routes.ts` | `audit_logs` retiré de la liste de purge danger zone (append-only) |
| **H-07** | Élevé | Corrigé | Phase 3 | `ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/phase3AuthorizationSecurity.test.ts` → 18 passed | `GET /admin/users` : validation Zod `limit` (max 100), projection explicite sans PII |
| **H-08** | Élevé | Corrigé | Phase 0 | `npx tsx scripts/cleanup-fake-data.ts` → `[DRY-RUN MODE] - 0 DELETED` | Obligation `--confirm` et `--i-know-this-is-production` |
| **M-13** | Moyen | Remplacé par H-3 | Phase 0 / PR1 | Source unique `config/firestore-databases.json` (prod `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`, staging/test `(default)`) | **Correction historique** : `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` est la base Firestore réelle de production (`original-micron-7sjh2`), et non un identifiant d'aperçu à purger. Fail-closed conservé en production si `FIREBASE_DATABASE_ID` est absent. |
| **UI-01** | Élevé | Corrigé | Phase 4 | `FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npx vitest run src/tests/heroBannerModelsAndResponsive.test.tsx` → 4 passed | Refonte architecturale du Hero Studio Vendeur en 5 composants isolés (`HeroFullBleed`, `HeroSplit`, `HeroArch`, `HeroGallery`, `HeroDiptych`) |
| **UI-02** | Élevé | Corrigé | Phase 5 | `FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npx vitest run src/tests/homePageTranslationsAndColors.test.tsx` → 2 passed | Éradication des textes en dur sur `Home.tsx` et ses sous-composants, synchronisation trilingue FR/AR/EN et unification chromatique Mindazzle Twilight |

---

## 🔬 Preuves d'Exécution Vérifiées

### Phase 0 — Rendre les accidents impossibles
1. **Source unique de l'identifiant Firestore (`config/firestore-databases.json`) :**
   La base de production confirmée est `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (projet `original-micron-7sjh2`), tandis que staging (`olmart-staging-e2e`) et les tests (`demo-olmart-test`) utilisent `(default)`. Aucune consigne de purge ne doit viser cet identifiant de production ; les doublons codés en dur ont été remplacés par une lecture centralisée de `config/firestore-databases.json`.
2. **Rejet strict sans émulateur actif :**
```bash
$ FIRESTORE_EMULATOR_HOST= ALLOW_TESTS_WITHOUT_EMULATOR= npx vitest run src/tests/adversarialHardeningAudit.test.ts
# Résultat : FAIL - Error: Refus: aucun émulateur détecté (port 8085 inactif et FIRESTORE_EMULATOR_HOST non défini).
```

### Phase 1 — Rétablir la vérité des tests et de la CI
1. **Exécution des tests de sécurité et protection CSRF :**
```bash
$ ALLOW_TESTS_WITHOUT_EMULATOR=true vitest run src/tests/csrfProtection.test.ts src/tests/security.test.ts
# Résultat : 2 passed (2 test files), 36 passed (36 tests), 0 failed
```

### Phase 2 — Intégrité des Statuts, de l'Agrégation et des Commandes (C-04, C-05)
1. **Exécution des tests de la Phase 2 :**
```bash
$ ALLOW_TESTS_WITHOUT_EMULATOR=true npx vitest run src/tests/orderPlacementStatusIntegrity.test.ts src/tests/reviewAggregationIntegrity.test.ts src/tests/reviewsAndTrustScore.test.ts src/tests/shopPublic.test.ts
# Résultat : 4 passed (4 test files), 84 passed (84 tests), 0 failed
```

### Phase 4 & 5 — Refonte Hero Studio Vendeur & Audit Page d'Accueil (UI-01, UI-02)
1. **Vérification des 5 styles Hero isolés et de la parité trilingue FR/AR/EN de la page d'accueil :**
```bash
$ FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 npx vitest run src/tests/heroBannerModelsAndResponsive.test.tsx src/tests/homePageTranslationsAndColors.test.tsx
# Résultat : 2 passed (2 test files), 6 passed (6 tests), 0 failed
```

---

### Phase 6 — Remédiation Revue Finale Olmart (C-3, H-7, C-1/H-2, H-11/M-3, M-9, M-12, M-15, M-25, H-9, M-6, H-3)

| ID | Sévérité | Statut | Fichiers modifiés | Preuve vérifiée |
|---|---|---|---|---|
| **C-3** | Critique | Corrigé | `src/utils/money.ts`, `src/domains/order/services/orderPlacement.service.ts`, `src/domains/order/services/orderStatus.service.ts`, `src/domains/admin/services/adminProduct.service.ts`, `scripts/migrate-commission-rates.ts` | `calculateCommissionBreakdown(10_000, 5)` → `rate=0.05`, `commissionAmount=500`, `sellerEarned=9_500`; hiérarchie `resolveCommissionHierarchy` (vendeur > catégorie `settings/categories` > 10% global) ; fail-closed sur taux > 100% |
| **H-7** | Élevé | Corrigé | `firestore.rules`, `src/tests/escrowConfirmationSecurity.test.ts` | Interdiction écriture client sur `confirmedByBuyer`, `confirmedByBuyerAt`, `deliveryPhoto`, `payoutAmount`, `sellerEarned`, `commissionAmount`, `commissionRateApplied`, `escrowReleasedAt`, `disputeStatus` + sous-collection append-only `orders/{orderId}/confirmations/{uid}` + suite de tests dédiée (`OrderStatusService` + rules) |
| **H-3** | Élevé | Corrigé | `config/firestore-databases.json`, `src/config/firestoreDatabase.ts`, `firebase.json`, `Dockerfile`, `cloudbuild.yaml`, `.cloudbuild/staging.yaml`, `src/lib/firebase.ts`, `src/config/firebase-admin.ts`, `src/domains/marketing/analytics.routes.ts`, `scripts/backup-firestore.ts`, `scripts/setup-firestore-backup.sh` | Source unique `config/firestore-databases.json` alignant la production sur la base réelle `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` et séparant explicitement staging (`olmart-staging-e2e` / `(default)`) ; fail-closed en production (`NODE_ENV === "production"` hors Vitest) si `FIREBASE_DATABASE_ID` est absent ou si le mappage échoue. |
| **C-1 / H-2** | Élevé | Corrigé | `src/middlewares/security.ts` | Production stricte : `frame-ancestors` restreint à `'self'`, `olmart.dz`, `www.olmart.dz` (aperçu opt-in via `ALLOW_PREVIEW_ORIGINS=true`) ; suppression des schémas nus `ws:`/`wss:` de `connect-src` en production |
| **H-11 / M-3** | Élevé | Corrigé | `src/domains/marketing/analytics.routes.ts`, `src/domains/seller/shopPublic.routes.ts`, `src/middlewares/rateLimiters.ts` | Suppression totale du parsing `x-forwarded-for` (analytics sponsorisé + garde brute-force VIP `verify-access`) au profit de `req.ip` ; `sponsorshipTrackLimiter` + `authenticateToken` |
| **M-2** | Moyen | Corrigé | `src/domains/seller/shopPublic.routes.ts`, `src/middlewares/rateLimiters.ts`, `firestore.indexes.json` | Rate limiter anti-énumération `publicCouponsLimiter` (20 req / 5 min / IP), filtrage strict `isPublicShopCouponVisible`, borne Firestore `.limit(20)` + max 10 coupons publics retournés + index composite `coupons(sellerId, isActive)` |
| **M-5** | Moyen | Corrigé | `src/domains/product/controllers/productCatalog.controller.ts` | Remplacement de tous les `.limit(200)` / `.limit(250)` résiduels par des bornes dynamiques `<= 100` |
| **M-9** | Moyen | Corrigé | `src/domains/order/controllers/OrderDisputeController.ts`, `src/services/adminRepository.ts` | Écriture canonique `"return_requested"` (minuscules) et comptage rétrocompatible `["return_requested", "RETURN_REQUESTED"]` |
| **M-12** | Moyen | Corrigé | Tous les routeurs mutants sous `src/domains/admin/routes/` + routes d'écriture admin de `src/domains/ai/ai.routes.ts` | Middleware `require2FA` appliqué sur toutes les mutations sensibles d'administration |
| **M-15** | Moyen | Corrigé | `index.html`, suppression de `public/ws-filter.js` | Suppression du patch global de `unhandledrejection`/`error` et `stopImmediatePropagation()` |
| **M-25 / F-2** | Moyen | Corrigé | `Dockerfile`, `package.json` | Suppression de `apk upgrade --no-cache` et `|| npm install`, épinglage digest SHA256 `node:22-alpine@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a`, alignement `engines.node >=22.18.0` |
| **M-26** | Moyen | Implémenté (prêt activation env) | `src/lib/appCheck.ts`, `src/lib/firebase.ts`, `src/lib/api.ts`, `src/middlewares/appCheck.ts`, `app.ts`, `.env.example`, `src/tests/appCheck.test.ts` | App Check client (`ReCaptchaEnterpriseProvider`) + en-tête automatique `X-Firebase-AppCheck` + middleware Express (`APP_CHECK_MONITOR=true` 2 semaines puis `APP_CHECK_ENFORCE=true` fail-closed 401, bypass `/healthz`) |
| **H-9** | Élevé | Corrigé | Ensemble des contrôleurs et routeurs sous `src/domains/` (27 fichiers audités et nettoyés) | 0 fuite de `error.message` / `msg` brut sur HTTP 500 dans tout `src/domains/` (journalisation serveur `safeLogger.error` + message générique client) |
| **M-6** | Moyen | Corrigé | `firestore.indexes.json` | Ajout des index composites pour `sponsored_campaigns`, `user_store_follows`, `supportTickets` et `coupons(sellerId, isActive)` |

*Actions ops/console externes restantes (hors code) : déployer les règles et index (`firebase deploy --only firestore:rules,firestore:indexes`), activer reCAPTCHA Enterprise + `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY` et `APP_CHECK_MONITOR=true` (puis `APP_CHECK_ENFORCE=true` après 2 semaines) sur Cloud Run (`M-26`), vérifier une lecture `products` en production (`H-3`), et exécuter `npx tsx scripts/migrate-commission-rates.ts` (`--apply` après dry-run) sur la base production (`C-3`).*


