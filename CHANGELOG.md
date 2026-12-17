# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.6.0] - 2026-12-15

### 🛡️ Résilience Firestore, Quota (`8 RESOURCE_EXHAUSTED`) & Cache Catalogue
- **Circuit-Breaker Quota Global (`src/utils/firestoreTimeout.ts`)** : Détection centralisée des erreurs gRPC `8 RESOURCE_EXHAUSTED`, ouverture d'une fenêtre de protection courte pour éviter l'amplification de lectures redondantes et classification explicite des erreurs de quota.
- **Catalogue Produits & Bootstrap Haute Fluidité (`src/domains/product/controllers/productCatalog.controller.ts`, `src/domains/bootstrap/bootstrap.routes.ts`, `vite.config.ts`)** : Cache mémoire par produit (LRU borné), requêtes `GET /api/v1/products?ids=...` découpées en lots de 30 (`FieldPath.documentId()`), compaction des galeries secondaires *inline* via `projectProductForCard` sur l'ensemble des listes publiques et du bootstrap (`-47 %` sur `/api/v1/bootstrap`), pré-bundling Vite (`lucide-react`, `motion/react`), restitution *stale-if-error* et réponse `HTTP 503 Service Unavailable` + `Retry-After` en cas de quota épuisé (zéro `HTTP 500` brut).
- **Auto-Pause Worker (`src/workers/productPublisher.ts`)** : Suspension temporaire automatique des cycles de publication programmée lorsqu'un dépassement de quota Firestore est détecté.
- **Validation Stricte des Paires Projet/Base Firestore (`config/firestore-databases.json`, `src/config/firestoreDatabase.ts`)** : Source unique de vérité validée en CI et au démarrage pour staging et production.

### 🏛️ Olmart Studio V3.2 — Moteur Puck, Audit Exhaustif des Sections & Résilience Sauvegarde/Publication
- **Moteur Puck Sécurisé (`src/pages/Seller/StoreBuilder/engine/`)** : Intégration de `@puckeditor/core` (`PuckEditorAdapter`, `PuckPublicRenderer`, adaptateurs `product`/`section`/`theme`, champs `MediaPickerField`, `ProductSelectorField`, `ResponsiveVisibilityField`, `ThemeColorField`, migrations) avec validation serveur (`src/security/puckLayoutValidator.ts`) et assainissement HTML riche (`src/security/puckRichTextSanitizer.ts`).
- **Identité de Marque & Médias Sociaux** : Nouveaux panneaux `BrandMediaIdentitySection`, `BrandMediaSlotCard` et aperçu OpenGraph `BrandOpenGraphPreviewCard`.
- **Audit & Cohérence des 5 Modèles Hero Banner (`hero_banner`)** : Alignement complet des réglages et règles par modèle (`cinema-full`, `editorial-split`, `arch-palace`, `atelier-collage`, `bento-hero`), synchronisation bidirectionnelle Design/Contenu (`heroStyleSyncHelper.ts`) et diagnostics (`heroDiagnosticsHelper.ts`).
- **Audit Carrousel Promotionnel & Rayons (`promo_carousel`, `featured_categories`)** : Ajout de `PromoCarouselSpecialLayouts.tsx`, `promoCarouselStyleUtils.ts` et `categoryStyleUtils.ts` garantissant la cohérence des réglages sur chaque architecture visuelle.
- **Sauvegarde & Publication Anti-Blocage** : Ajout de `src/lib/apiTimeout.ts`, `src/utils/firestoreDeadline.ts`, `studioSaveErrors.ts` et `useStudioCustomPageAutoSave.ts` — délais maîtrisés, protection anti-deadlock sur `useStudioSaveManager` / `useStudioPublishActions` et résolution fiable des conflits `CONFLICT_NEWER_VERSION`.

### 🏠 Refonte Olma Immo & Design System Officiel (`@google/design.md`)
- **Design System Global & 4 Verticaux** : Création de `DESIGN.md` et `design-system/{marketplace,auto,artisan,immo}/DESIGN.md`, tokens générés (`design-system/generated/`) et script `scripts/design-system.mjs`.
- **Olma Immo Enrichi** : Ajout de la page carte interactive `OlmaImmoMapPage.tsx`, sections vitrine dédiées (`OlmaImmoCategoriesShowcase`, `OlmaImmoLocationsSection`, `OlmaImmoReassuranceSection`, `OlmaImmoSellerBanner`, `OlmaImmoFooter`), tableau de bord analytique propriétaire (`OwnerAnalyticsPanel`), chargement paresseux des communes algériennes (`algerianCommunesLazy.ts`) et suppression des modules obsolètes (`MyBookings`, `AlgerianTerritoryExplainer*`, `OlmaImmoFloatingToggle`).

### 🚀 Durcissement CI/CD, Sécurité Conteneur & Exploitation
- **CI Shardée & Vérifications Complètes** : `scripts/run-ci-unit-shards.mjs`, `scripts/run-emulator-suites.mjs`, `scripts/discover-test-suites.mjs`, `scripts/validate-cloudbuild.mjs`, `scripts/verify-client-bundle-config.mjs`, `scripts/resolve-docker-build-args.mjs`, `scripts/run-k6-smoke.sh` et `scripts/preflight-prod-traffic.sh`.
- **Sécurité Supply Chain & Déploiement Production** : Workflows `.github/workflows/deploy-production.yml` (WIF GCP) et `.github/workflows/trivy-scheduled-scan.yml`, contrôle d'expiration `.trivyignore.yaml` (`scripts/check-trivyignore-expiry.mjs`), SBOM CycloneDX, mise à niveau de `vite` vers `^8.4.4` (correctif `GHSA-p4f5-76q4-ffq7`) + override `zod@^4.6.7`, et runbooks complets (`docs/PROD_FIRST_DEPLOY_RUNBOOK.md`, `docs/FIRESTORE_RESTORE_PROCEDURE.md`, `docs/GCP_WIF_DEPLOY_SETUP.md`, `docs/TRIVY_EXCEPTIONS_POLICY.md`, `docs/PACKAGE_OVERRIDES_AUDIT.md`).

## [1.5.0] - 2026-11-12

### 🏠 Audit & Unification Complète de la Page d'Accueil (`Home.tsx`)
- **Éradication Totale du Code Dur & Parité Trilingue (`fr`, `ar`, `en`)** : Création du dictionnaire synchrone `src/locales/homeTranslations.ts` injecté dans `src/i18n.ts` et synchronisé avec `public/locales/{fr,ar,en}.json`. Traduction intégrale de `SponsoredSection`, `SponsoredProductCard`, `NeoCategoryGrid`, `CategoryCard` (tags d'édition `cat_tag.*` et actions), `BentoHero`, `BentoHeroSlide`, `DynamicSection`, `SectionHeader`, `SectionLayouts` (badge `Vedette`, pagination et `aria-label`), `HomeEndlessGrid` et `ProductCard`.
- **Unification Chromatique Mindazzle Twilight & Sunset Amber** : Suppression des classes disparates (`bg-slate-50`, `text-emerald-700`, `bg-emerald-700`, `bg-red-600`, `bg-rose-600`, `bg-zinc-200`) au profit des tokens officiels (`#1A1836`, `#42164B`, `#622347`, `#A54055`, `#E99856`, `#E0B4B2`, `#FAF7F6`, `#EFE6E6`).
- **Correction des Incohérences de Ciblage & d'État (`useHomeData` & `Home.tsx`)** : Normalisation bidirectionnelle `isActive` / `is_active` et `orderIndex` / `sort_order` sur les sections dynamiques, et harmonisation du filtrage régional par Wilaya (suppression des préfixes numériques `"16 - Alger"`).

### 🏛️ Studio Vendeur — Refonte Architecturale & Minimaliste du Hero Scénographique
- **5 Styles Architecturaux 100 % Isolés** : Remplacement des anciennes vues surchargées par 5 composants dédiés (`HeroFullBleed`, `HeroSplit`, `HeroArch`, `HeroGallery`, `HeroDiptych`) avec contenu minimaliste strict (1 Titre, 1 Petite phrase explicative, 1 Seul Bouton d'action).
- **Responsive Indépendant par Appareil & Adaptateur Zéro Crash** : Gestion d'états isolés (`heroDesktopConfig`, `heroTabletConfig`, `heroMobileConfig`), bouton de suggestion d'adaptation depuis le PC avec confirmation manuelle, et adaptateur de rétrocompatibilité (`normalizeHeroSettingsAdapter`).

## [1.4.0] - 2026-10-28

### 🚗 Application Olma Auto (Expérience Native & Recherche Directe)
- **Architecture App Shell & Barre de Commande Tactile** : Refonte complète d'Olma Auto (`/auto`) sur le modèle d'une application native moderne (inspirée de Turo et AutoScout24) avec palette dédiée Bleu Cobalt (`#2563EB`) / Ardoise (`#0F172A`) / Émeraude (`#10B981`).
- **Recherche par Marque en 1-Tap (`AutoBrandPickerModal`)** : Sélecteur *Bottom Sheet* des 39 constructeurs automobiles avec logos officiels, recherche instantanée par modèle et barre de *squircles* rapides (`OlmaAutoBrandBar`).
- **Navigation Mobile & Menu Latéral Simplifiés** : Dock inférieur à 5 entrées (`Explorer`, `Par Marque`, bouton central `Ajouter`, `Favoris`, `Dashboard`) et tiroir latéral unifié (`OlmaAutoDrawerMenu`).
- **Dashboard Utilisateur Auto (`/auto/dashboard`)** : Espace personnel regroupant les véhicules favoris, la gestion des annonces publiées et l'accès direct par marque, sans module Argus superflu (plateforme publicitaire directe).
- **Tableaux de Bord Admin, Vendeur & Utilisateur** : Harmonisation ergonomique sur mobile et desktop avec contrôle strict de la limite de 250 lignes par fichier.

## [1.3.0] - 2026-09-07

### 🔒 Sécurité & Durcissement CI/CD
- **Isolation Stricte des Variables d'Environnement** : Confinement des variables simulées `olmart-ci-demo` au sein des seuls jobs de tests CI (`build-and-test` et `e2e`), éliminant tout risque de fuite vers les artefacts de build de staging et production.
- **Normalisation de l'Identifiant de Base Firestore** : Note historique (corrigée depuis) — l'environnement de staging (`olmart-staging-e2e`) et les tests émulateur utilisent `(default)`, tandis que la base Firestore de **production** (`original-micron-7sjh2`) est la base nommée `ai-studio-217f6d79-c758-4e14-845d-737228cd3915`, centralisée dans `config/firestore-databases.json`.
- **Protection Anti-CSRF Renforcée** : Validation obligatoire en production d'une clé secrète `CSRF_SECRET` robuste (>= 32 caractères) issue de GCP Secret Manager avec rejet strict au boot en cas de manquement.

### 🚀 DevOps, Build & Pipeline Cloud Run
- **Smoke Tests Automatisés Post-Déploiement** : Ajout d'une validation HTTP synchrone systématique sur `/api/v1/health/live` et `/api/v1/health` avec politique de retries et fail-fast immédiat en cas d'échec sur Cloud Run.
- **Optimisation des Archives de Déploiement (`.gcloudignore`)** : Exclusion rigoureuse des dossiers de couverture (`coverage`), rapports de tests Playwright (`playwright-report`, `test-results`), logs et artefacts TypeScript pour accélérer le transfert Cloud Build.
- **Conteneurisation Docker Fiabilisée** : Résolution déterministe de `VITE_FIREBASE_DATABASE_ID` et `FIREBASE_DATABASE_ID` depuis la source unique `config/firestore-databases.json` selon `APP_ENV` (`production` vs `staging`).

### 🧪 Tests & Résilience
- **Détection Dynamique de l'Émulateur Firebase** : Inspection synchrone des sockets `/proc/net/tcp` dans `src/tests/setup.ts` évitant les timeouts bloquants de 30 secondes en environnement sans émulateur.
- **Harmonisation des Standards de Logging** : Alignement complet des gestionnaires de signaux et d'exceptions sur le standard unifié `[Olmart Gateway]`.

## [1.2.0] - 2026-08-27

### ♿ Accessibilité (A11y) & Expérience Utilisateur (UX)
- **Résolution de Collision d'UI Mobile** : Amélioration ergonomique majeure masquant la barre globale de navigation mobile (`MobileBottomNav`) lors de l'activation de la barre d'achat collante (`ProductBuyBox`), évitant ainsi tout blocage de l'entonnoir d'achat.
- **Support iOS Safe-Area** : Prise en charge universelle du CSS `calc(env(safe-area-inset-bottom) + 12px)` sur la barre d'achat collante pour un calage automatique sur les écrans d'iPhones récents.
- **Sémantique Mobile Accessible** : Enrichissement de l'arbre d'accessibilité de la navigation mobile avec l'ajout des attributs `aria-label`, `aria-current="page"`, et d'une vocalisation dynamique du nombre d'articles du panier/favoris pour les lecteurs d'écrans.
- **Surcouche Dialogue Accessible (Search Overlay)** : Refonte de la recherche globale en véritable fenêtre modale accessible (`role="dialog"`, `aria-modal="true"`, interception clavier et piège de focus (Focus Trap), restauration du focus au bouton déclencheur, et annonces en temps réel `aria-live="polite"` pour les résultats de recherche).
- **Réduction de Mouvement Universelle** : Ajout de la règle média `@media (prefers-reduced-motion: reduce)` dans les styles de base pour désactiver les transitions, défilements fluides et boucles d'animation pour les utilisateurs souffrant de troubles vestibulaires.
