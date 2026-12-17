# Audit des `overrides` dans `package.json` (PR6)

- **Date de l'audit :** 2026-12-16 (mise à jour après audit initial du 2026-12-04)
- **Périmètre initial :** 34 overrides présents dans `package.json` (base `cd7055e`).
- **Méthodologie :** Résolution complète d'un `package-lock.json` vierge sans aucun override (`npm install --package-lock-only`), croisée avec :
  1. Le graphe exact des parents et plages semver déclarées (`prod` vs `dev` vs absent).
  2. L'API npm Security Advisories (`POST /-/npm/v1/security/advisories/bulk`) sur l'ensemble des paquets résolus (prod + dev).
  3. Les deux contrôles CI bloquants : `npm run audit:ci` (`npm audit --omit=dev --audit-level=high`) et **Trivy `fs` / `image`** (`severity: HIGH,CRITICAL`, `exit-code: 1`).
- **Résultat :** **31 overrides supprimés sur 34** (-91 %), **4 overrides conservés** (dont `zod@^4.6.7` ajouté pour couvrir l'advisory HIGH `GHSA-mrhx-c7xc-m3w5` dans `@google/design.md@0.4.0`), montée directe de `vite` vers `^8.4.4` (`GHSA-p4f5-76q4-ffq7`, **CRITICAL**), et **0 vulnérabilité HIGH ou CRITICAL** sur l'ensemble du graphe (prod + dev).

---

## 1. Overrides conservés (4) — Justification et date de revue

| Paquet | Override | Portée | Parents impactés (plage déclarée -> version sans override) | Advisory traité | Risque de compatibilité | Condition de retrait & date de revue |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `@grpc/grpc-js` | `^1.14.5` | **PROD** | `@firebase/firestore@4.17.1` (`~1.9.0` -> `1.9.16`) | `GHSA-m9gg-hp2v-232j` (**HIGH**, `<1.13.6`, contournement TLS `getAuthContext`) + `GHSA-f596-whhp-79r4` (LOW) | **Faible** (même majeure `1.x`, `1.9.16 -> 1.14.5`). Requis par `audit:ci`, Trivy `fs` et Trivy `image`. | Retirer dès que `@firebase/firestore` passe à `@grpc/grpc-js >=1.13.6`. **Revue : 2027-01-15.** |
| `qs` | `^6.16.1` | **PROD** | `express@4.22.2` via `@modelcontextprotocol/sdk` (`~6.15.1` -> `6.15.4`) | `GHSA-4mjr-xmp4-gh2g` (**MODERATE**, `<6.16.0`, DoS `isBuffer`) + `GHSA-6pq8-jhm2-2vcw` (**MODERATE**, `<=6.16.0`, DoS `arrayFormat: 'comma'`) | **Faible** (même majeure `6.x`, `6.15.4 -> 6.16.1`). `express@5.2.1` utilise déjà `6.16.1`. Exposition HTTP directe. | Retirer dès que `@modelcontextprotocol/sdk` n'embarque plus `express@4` avec `qs <6.16.1`. **Revue : 2027-01-15.** |
| `tar` | `^8.1.2` | **DEV** | `firebase-tools@15.38.1` (`^7.5.21` -> `7.5.24`), `node-gyp@13.1.0` (`^7.5.7` -> `7.5.24`) | **17 advisories HIGH** (`GHSA-25mm-r35j-6hgm`, `GHSA-wpwg-r92p-fjjh`, `GHSA-rgjp-p5j7-w36x`, `GHSA-qv2w-fc3h-pm27`, `GHSA-mpg7-vg3p-wc3m`, `GHSA-mhqm-9wj8-w7r4`, `GHSA-jmj2-9c5q-vw73`, `GHSA-hqgx-p3r3-2cfg`, `GHSA-gvrf-jx37-rjv5`, `GHSA-6wwr-g865-f46r`, `GHSA-4pf9-5fpx-xmr6`, `GHSA-3wwj-8j6r-q339`, `GHSA-98v3-7xjr-fg83`, `GHSA-ffhw-4r4q-5cwv`, `GHSA-7c32-79xj-j3jp`, `GHSA-72fp-85cc-g945`, `GHSA-xm6h-2993-3ch9`, `GHSA-9hmx-4f52-v64x` ; corrigés en `>=8.0.2`). | **Moyen à élevé** (saut de majeure `7 -> 8` sur l'outillage dev uniquement, jamais embarqué dans l'image Docker de prod). Conservé car Trivy `fs` scanne `package-lock.json` en `HIGH,CRITICAL` bloquant ; validé sur les exécutions émulateurs CI. | Retirer dès que `firebase-tools` et `node-gyp` migrent vers `tar@^8`. **Revue : 2027-01-15.** |
| `zod` | `^4.6.7` | **DEV** | `@google/design.md@0.4.0` (`zod <4.6.6` imbriqué ; la racine utilise déjà `zod@^4.6.7`) | `GHSA-mrhx-c7xc-m3w5` (**HIGH**, `<4.6.6`, épuisement mémoire lors de la validation de collections contraintes surdimensionnées) | **Très faible** (même majeure `4.x`, aligné avec la dépendance racine `zod@^4.6.7` ; `@google/design.md@0.5.0` introduit une rupture sur la règle `broken-ref` hors répertoire). | Retirer dès la migration des références `design-system/*/DESIGN.md` vers `@google/design.md >=0.5.0`. **Revue : 2027-02-15.** |

---

## 2. Overrides supprimés (31) — Analyse complète

### A. Rétrogradations dangereuses (5 supprimés)
Ces overrides forçaient des versions **plus anciennes** que celles exigées par les parents, créant des incompatibilités silencieuses :

| Paquet | Ancien override | Portée | Versions sans override | Advisory sans override | Risque créé par l'ancien override | Décision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `form-data` | `^2.5.6` | PROD + DEV | `2.5.6` (`@types/request`), `4.0.6` (`superagent@10.3.0`, `@types/superagent@8.1.11`, `firebase-tools@15.38.1`) | Aucun | **Rétrogradation majeure `4.x -> 2.5.6`** sous `superagent@10` et `firebase-tools@15` (API incompatible). | **Supprimé** |
| `body-parser` | `^1.20.9` | PROD + DEV | `2.4.0` (`express@5.2.1`), `1.20.9` (`express@4.22.2`, `firebase-tools`) | Aucun | **Rétrogradation majeure `2.x -> 1.20.9`** sous `express@5.2.1` (qui exige `^2.2.1`). | **Supprimé** |
| `postcss` | `^8.5.26` | PROD | `8.5.34` (`vite@8.3.5` exige `^8.5.30`) | Aucun | **Rétrogradation** en dessous du minimum exigé par `vite@8.3.5`. | **Supprimé** |
| `nanoid` | `^3.3.18` | PROD | `3.3.20` (`postcss@8.5.34` exige `^3.3.20`) | Aucun | **Rétrogradation** en dessous du minimum exigé par `postcss`. | **Supprimé** |
| `source-map-js` | `^1.2.2` | PROD | `1.3.0` (`postcss@8.5.34` exige `^1.2.4`) | Aucun | **Rétrogradation** en dessous du minimum exigé par `postcss`. | **Supprimé** |

### B. Sauts de majeures risqués pour advisories MODERATE uniquement ou hors prod (4 supprimés)
Aucun de ces advisories n'est `HIGH` ni `CRITICAL` ; ils ne bloquent ni `audit:ci` ni Trivy `fs`/`image` :

| Paquet | Ancien override | Portée | Versions sans override | Advisory sans override | Risque créé par l'ancien override | Décision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `glob` | `^14.0.7` | DEV | `10.5.0` (`rimraf@5.0.10`, `archiver-utils@5.0.2`, `exegesis@4.3.0`, `firebase-tools@15.38.1`) | `GHSA-3g3m-2fjr-6pw4` (`AbortSignal`), `GHSA-c6wh-w8c3-cv3g` (pattern `ignore` absolu avec accolades) — tous deux MODERATE, DEV uniquement | **Saut de 4 majeures (`10 -> 14`)** cassant les signatures internes de `rimraf@5` et `archiver-utils@5`. | **Supprimé** |
| `minimatch` | `^11.0.10` | DEV | `3.1.5`, `5.1.9`, `6.2.3`, `9.0.9`, `10.2.6`, `11.0.10` (`eslint@9`, plugins ESLint, `rimraf`, `firebase-tools`) | `GHSA-g3hv-75wg-m249`, `GHSA-c859-jr93-m5j4` (MODERATE, DEV uniquement) | **Saut jusqu'à 8 majeures (`3 -> 11`)** sur ESLint et ses plugins (export CJS/ESM et options modifiés). | **Supprimé** |
| `uuid` | `^11.1.1` | PROD + DEV | `9.0.1` (`google-gax@4.6.1`, `gaxios@6.7.1`, `teeny-request`) | `GHSA-w5hq-g745-h8pq` (MODERATE, `<11.1.1`, dépassement buffer `v3/v5/v6` — non utilisé par le SDK GCP qui utilise `v4`) | **Saut de 2 majeures (`9 -> 11`)** avec changement de contrat CJS/ESM. À résoudre proprement par montée de `firebase-admin` vers `^14.5.1` dans un lot dédié. | **Supprimé** |
| `@opentelemetry/core` | `^2.12.0` | PROD + DEV | `2.10.0` / `2.12.0` (PROD, **0 advisory**), `1.30.1` (DEV sous `@google-cloud/pubsub@5.3.1`) | `GHSA-8988-4f7v-96qf` (MODERATE, DEV uniquement sur `1.30.1`) | **Saut de majeure (`1 -> 2`)** sur `@google-cloud/pubsub` (dev) et écrasement de la version exacte `2.10.0` attendue par `@opentelemetry/sdk-trace-base`. | **Supprimé** |

### C. Sauts de majeures sans aucun advisory direct (4 supprimés)

| Paquet | Ancien override | Portée | Versions sans override | Advisory direct | Risque créé par l'ancien override | Décision |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `gaxios` | `^8.3.2` | PROD + DEV | `6.7.1`, `7.1.3`, `7.3.1`, `8.3.2` (25 parents GCP) | Aucun direct (était seulement signalé transitivement via `uuid@9.0.1`) | **Saut de 2 majeures (`6/7 -> 8`)** sur `google-auth-library` et `@google-cloud/storage`. | **Supprimé** |
| `googleapis-common` | `^9.3.1` | PROD + DEV | `9.3.1` (PROD), `8.0.3` (DEV `@googleapis/sqladmin@37`) | Aucun | **Saut de majeure (`8 -> 9`)** en dev sans advisory. | **Supprimé** |
| `fast-uri` | `^4.2.3` | PROD + DEV | `3.1.9` (`ajv@8.20.0` exige `^3.0.1`) | Aucun | **Saut de majeure (`3 -> 4`)** sur `ajv@8` sans advisory. | **Supprimé** |
| `undici` | `^8.12.3` | PROD + DEV | `8.12.3` (PROD `jsdom`), `6.29.1` (DEV `firebase-tools`) | Aucun | **Saut de 2 majeures (`6 -> 8`)** sur `firebase-tools` sans advisory. | **Supprimé** |

### D. Overrides totalement inutilisés — absents du `package-lock.json` (4 supprimés)

| Paquet | Ancien override | Portée | Présence dans le lockfile | Décision |
| :--- | :--- | :--- | :--- | :--- |
| `basic-ftp` | `^6.2.6` | Inutilisé | Absent (0 parent) | **Supprimé** |
| `braces` | `^3.0.3` | Inutilisé | Absent (0 parent) | **Supprimé** |
| `terser` | `^5.51.4` | Inutilisé | Absent (peer optionnel de `vite`, non installé) | **Supprimé** |
| `serialize-javascript` | `^7.1.4` | Inutilisé | Absent (0 parent) | **Supprimé** |

### E. Overrides devenus redondants — résolus nativement à la même version ou plus récente (14 supprimés)

| Paquet | Ancien override | Portée | Version résolue nativement sans override | Advisory | Décision |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `chokidar` | `^4.0.3` | DEV | `4.0.3` | Aucun | **Supprimé** |
| `morgan` | `^1.12.1` | DEV | `1.12.1` | Aucun | **Supprimé** |
| `re2js` | `^2.9.1` | PROD | `2.9.1` | Aucun | **Supprimé** |
| `proxy-addr` | `^2.0.8` | PROD | `2.0.8` | Aucun | **Supprimé** |
| `dompurify` | `^3.5.1` | PROD | `3.5.1` | Aucun | **Supprimé** |
| `esbuild` | `^0.28.2` | PROD | `0.28.2` | Aucun | **Supprimé** |
| `protobufjs` | `^7.6.5` | PROD | `7.6.5` | Aucun | **Supprimé** |
| `websocket-driver` | `^0.8.3` | PROD | `0.8.3` | Aucun | **Supprimé** |
| `ws` | `^8.23.1` | PROD | `8.23.1` | Aucun | **Supprimé** |
| `cross-spawn` | `^7.1.2` | PROD | `7.1.2` | Aucun | **Supprimé** |
| `ip-address` | `^10.7.5` | PROD | `10.7.5` | Aucun | **Supprimé** |
| `js-yaml` | `^4.3.1` | DEV | `4.3.2` (plus récente) | Aucun | **Supprimé** |
| `stream-json` | `^3.7.0` | DEV | `3.7.0` | Aucun | **Supprimé** |
| `csv-parse` | `^7.0.3` | DEV | `7.0.3` | Aucun | **Supprimé** |

---

## 3. Politique de gouvernance des futurs `overrides`

1. **Aucun override sans ticket d'advisory** (`GHSA-*` ou `CVE-*`), portée vérifiée (`prod` vs `dev`) et date de revue maximale à 60 jours.
2. **Interdiction des rétrogradations silencieuses** : avant tout ajout d'override, vérifier que la version ciblée ne rétrograde aucun parent (`npm ls <pkg>`).
3. **Sauts de majeure encadrés** : tout saut de majeure en `overrides` doit être documenté ici avec son risque de compatibilité et retiré dès la mise à jour du parent direct.
