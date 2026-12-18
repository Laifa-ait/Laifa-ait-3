# OLMART — Super-App & Marketplace E-Commerce Multi-Vendeurs (69 Wilayas)

[![Olmart CI](https://github.com/Laifa-ait/Laifa-ait-3/actions/workflows/ci.yml/badge.svg)](https://github.com/Laifa-ait/Laifa-ait-3/actions/workflows/ci.yml)
![Vite 8.3](https://img.shields.io/badge/Vite-8.3-646CFF.svg)
![React 19](https://img.shields.io/badge/React-19.0-61DAFB.svg)
![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict_5.8-3178C6.svg)
![Tailwind CSS 4.3](https://img.shields.io/badge/Tailwind_CSS-4.3-38B2AC.svg)
![Tests: Vitest & Playwright](https://img.shields.io/badge/tests-Vitest_4.1_%7C_Playwright-44a833.svg)
![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)

Plateforme e-commerce et Super-App de niveau industriel dédiée au marché algérien, couvrant l'ensemble des **69 wilayas**. Le système intègre :
* **Marketplace E-Commerce & Taxonomie Canonique** : Catalogue unifié avec navigation guidée par tiroir en 3 étapes (`Rayon` ➔ `Sous-catégorie` ➔ `Spécialité`), gouvernance des catégories en temps réel par l'administrateur (`/api/v1/admin/categories`), et paiement à la livraison (COD).
* **Studio Vendeur 3.2 (Moteur Hybride OS 2.0 + Puck Engine `@puckeditor/core`)** : Constructeur de boutique temps réel avec *Setup Launchpad*, identité de marque & aperçu OpenGraph, 14 thèmes signatures, 16 types de sections, 5 modèles architecturaux Hero Banner (`cinema-full`, `editorial-split`, `arch-palace`, `atelier-collage`, `bento-hero`), carrousel promotionnel, rayons synchronisés, pages personnalisées Puck sécurisées (`puckLayoutValidator` / `puckRichTextSanitizer`), auto-save résilient anti-conflit (`CONFLICT_NEWER_VERSION`) & timeouts anti-deadlock, configuration COD/livraison (DZD) et pixels marketing (**Meta Pixel**, **TikTok Pixel**, **GA4**).
* **Design System Unifié (`@google/design.md`)** : Spécification maîtresse `DESIGN.md` et 4 déclinaisons verticales (`design-system/{marketplace,auto,artisan,immo}/DESIGN.md`) compilées via `scripts/design-system.mjs`.
* **Univers Verticaux Dédiés** :
  * **Olma Immo (`/immo` & `/immo/map`)** : Annonces immobilières vérifiées, carte interactive des 69 wilayas/communes, tableau de bord propriétaire & analytique.
  * **Olma Auto (`/auto`)** : Recherche de véhicules par marque (39 marques), annonces automobiles et pièces détachées.
  * **Olma Artisans & Bricolage (`/artisans`)** : Annuaire de professionnels et artisans qualifiés par wilaya.

---

## 🏛️ Architecture & Gouvernance

L'application est structurée selon une approche modulaire guidée par le domaine (**Domain-Driven Design**) avec une limite stricte de **250 lignes maximum par fichier** (`max-lines` imposé par ESLint) :

```text
/
├── app.ts                  # Middlewares globaux Express, Sécurité (Helmet, CORS, CSRF, Rate-limiting) & montage des routes /api/v1/*
├── server.core.ts          # Cœur serveur Express compilé par Esbuild vers dist/server.cjs pour la production
├── server.ts               # Point d'entrée runtime (Serveur HTTP port 3000 + Vite Middleware en dev)
├── vite.config.ts          # Configuration de build Vite 8.3 & Tailwind CSS 4.3
├── vitest.config.ts        # Configuration des tests unitaires, d'intégration & de concurrence ACID
├── playwright.config.ts    # Configuration des parcours End-to-End (E2E) multi-univers
├── e2e/                    # Suites E2E Playwright (Checkout, Studio Vendeur, Immo, Auto & Artisans)
├── config/                 # Sources de vérité déploiement : firestore-databases.json & docker-build-args.json
├── design-system/          # Spécifications verticales DESIGN.md (marketplace, auto, artisan, immo) & tokens générés
├── src/
│   ├── components/         # Composants UI modulaires (< 250 lignes) : Shop Drawer, Store Sections OS 2.0, OlmaImmo, Layout
│   ├── domains/            # Logique métier et contrôleurs isolés par domaine (product, seller, order, admin, etc.)
│   ├── hooks/              # Hooks partagés pour la gestion d'état réactive
│   ├── lib/                # Connecteurs Firebase Client, App Check & utilitaires d'appels API (/api/v1/* avec Bearer Token)
│   ├── pages/              # Vues applicatives (Public, Seller/StoreBuilder Studio 3.2 + Puck, Admin, Immo, Auto, Artisans)
│   ├── security/           # Validateurs de schéma Puck & assainissement HTML riche (puckLayoutValidator, puckRichTextSanitizer)
│   ├── tests/              # Tests unitaires, sécurité RBAC, résilience Studio/Quota et concurrence Firestore (Vitest)
│   ├── types/              # Interfaces et contrats TypeScript stricts (zéro `any`)
│   └── utils/              # Taxonomie canonique, circuit-breaker quota Firestore (firestoreTimeout.ts), deadlines & helpers
```

---

## 🔒 Sécurité & Intégrité (Olmart Core Mandate)

* **Exclusivité des Endpoints `/api/v1/`** : Toutes les routes serveur et appels clients utilisent exclusivement le préfixe `/api/v1/` et renvoient une enveloppe typée `{ success: true, data: T }` ou `{ error: string }`.
* **Transactions Firestore ACID (`db.runTransaction`)** : Toute décrémentation de stock, validation de panier, publication de layout Studio 3.0 ou réservation d'URL (`shopSlug`) s'exécute obligatoirement dans une transaction Firestore atomique.
* **Server-Controlled Authorization (RBAC)** : Les privilèges administrateur sont établis et vérifiés exclusivement côté serveur via Firebase Custom Claims. Aucune liste d'emails administrateur n'est exposée côté client (`VITE_*`).
* **Herméticité aux IDOR & Compatibilité Iframe** : L'authentification transite explicitement par le header `Authorization: Bearer <token>`, avec vérification systématique `req.user.uid === resource.ownerId`.
* **Sanitization Active & App Check** : Assainissement des entrées via `isomorphic-dompurify` et `puckRichTextSanitizer`, validation de schémas via **Zod 4**, politique CSP stricte et attestation Firebase App Check (`X-Firebase-AppCheck`).
* **Résilience Quota Firestore (`8 RESOURCE_EXHAUSTED`)** : Circuit-breaker global dans `src/utils/firestoreTimeout.ts`, cache LRU par produit + requêtes batchées par paquets de 30 sur `GET /api/v1/products?ids=...` (fallback *stale-if-error* et `HTTP 503` avec `Retry-After`) et mise en pause automatique du worker `productPublisher.ts` en cas d'épuisement de quota.

---

## 🛠️ Stack Technique & Compilateurs

* **Frontend** : React 19.0 + TypeScript 5.8 Strict + Tailwind CSS 4.3 + Zustand 5 + TanStack Query 5.
* **Compilateurs de production** :
  * **Vite 8.4 (Oxc & Rolldown en Rust)** pour le bundle client.
  * **Esbuild** pour le bundle serveur autonome (`dist/server.cjs`).
* **Backend** : Node.js 22 (Express 4 + Firebase Admin SDK 13 + Pino Logger).
* **AI Engine** : SDK officiel `@google/genai` exécuté exclusivement côté serveur.

---

## 📋 Prérequis & Environnement Strict

L'infrastructure CI et la production exigent des versions verrouillées pour prévenir toute dérive (`lockfile drift`) :
* **Node.js** : `v22.24.0` (défini dans `.nvmrc` et `package.json`)
* **npm** : `10.9.4` (`packageManager` verrouillé dans `package.json`)
* **Java Runtime (JRE)** : `17+` (requis uniquement pour l'exécution locale de la suite d'émulateurs Firebase)

> **Règle de gouvernance `package.json` :** Toute mise à jour de dépendance doit s'accompagner d'une régénération de `package-lock.json` et d'une vérification `npm ci --dry-run` avant commit.

---

## ⚙️ Configuration & Variables d'Environnement

Le serveur Express écoute sur le port `3000` (`0.0.0.0`) et prend également en charge le port injecté par Cloud Run (`PORT`).

1. Copiez le modèle d'environnement :
   ```bash
   cp .env.example .env
   ```
2. **Secret CSRF (`CSRF_SECRET`)** :
   * En **production** (`NODE_ENV=production`), `CSRF_SECRET` est strictement obligatoire (minimum 32 caractères aléatoires, aucun secret faible toléré sous peine d'arrêt immédiat au démarrage).
   * En **développement et test** (`NODE_ENV=development` / `test`), une clé éphémère est générée si non définie afin de faciliter l'exécution locale et les tests E2E.
   ```bash
   # Générer une clé hexadécimale robuste de 64 caractères :
   openssl rand -hex 32
   ```
3. **Variables Firebase principales (Client & Admin)** :
   * `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`
   * `FIREBASE_PROJECT_ID`, `FIREBASE_DATABASE_ID`, `FIREBASE_STORAGE_BUCKET` — la source unique des identifiants de base Firestore par environnement est `config/firestore-databases.json` (`ai-studio-217f6d79-c758-4e14-845d-737228cd3915` en production `original-micron-7sjh2`, `(default)` en staging `olmart-staging-e2e` et en test)
   * `FIREBASE_SERVICE_ACCOUNT_KEY` (ou identité managée ADC sur Cloud Run)

---

## 🚀 Installation & Démarrage

```bash
# 1. Installation déterministe des dépendances
npm ci

# 2. Démarrage du serveur full-stack en développement (Port 3000)
npm run dev
```

---

## 🧪 Scripts & Commandes de Qualité

| Commande | Description |
|---|---|
| `npm run dev` | Démarre le serveur Express (`tsx server.ts`) avec le middleware Vite sur le port `3000` |
| `npm run build` | Compile le frontend (`vite build`) et le serveur (`esbuild server.core.ts` ➔ `dist/server.cjs`) |
| `npm start` | Démarre le serveur applicatif (`node server.ts`) |
| `npm run lint` | Vérifie l'ensemble du code avec ESLint (incluant la règle `max-lines <= 250` et zéro `any`) |
| `npm run typecheck` | Vérifie le typage TypeScript strict (`tsc --noEmit`) |
| `npm test` | Exécute la suite de tests unitaires et d'intégration via Vitest |
| `npm run test:ci:shards` | Exécute les suites unitaires shardées (utilisé dans GitHub Actions CI) |
| `npm run test:ci:emulator` | Exécute les suites Firestore/Storage sur émulateur Firebase |
| `npm run test:concurrency` | Teste la résistance aux conditions de course sur les stocks Firestore (`db.runTransaction`) |
| `npm run test:e2e` | Lance la suite de tests End-to-End Playwright (Checkout, Studio 3.2, Immo, Auto, Artisans) |
| `npm run audit:ci` | Vérifie les vulnérabilités `HIGH`/`CRITICAL` sur les dépendances de production |
| `npm run check:translations` | Vérifie la parité des clés de traduction vendeur (`fr`, `ar`, `en`) |
| `npm run lint:firestore-rules` | Vérifie la cohérence et la sécurité des règles `firestore.rules` |
| `npm run validate:assets` | Vérifie l'intégrité des images et ressources statiques du projet |
| `npm run validate:cloudbuild` | Valide la cohérence de `cloudbuild.yaml`, `.cloudbuild/staging.yaml` et `config/firestore-databases.json` |
| `npm run design:lint` | Valide les 5 spécifications `DESIGN.md` via `@google/design.md` |
| `npm run format` | Formate les fichiers sources avec Prettier |

---

## 🩺 Endpoints de Supervision (Healthchecks)

* **Liveness Probe** : `GET /api/v1/health/live` ➔ Renvoie `{ status: "alive" }` (`HTTP 200`).
* **Readiness / Health Probe** : `GET /api/v1/health` ➔ Certifie la connectivité Firebase Admin et les métriques mémoire du processus.

---

## 📜 Licence

Ce projet est la propriété exclusive d'**OLMART**. Tous droits réservés. Consultez le fichier [`LICENSE`](./LICENSE) pour plus de détails.
