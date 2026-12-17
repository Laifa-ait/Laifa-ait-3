# Procédure de Sauvegarde & Restauration Firestore — OLMART

> **RÈGLE DE SÉCURITÉ CRITIQUE :**
> - La base Firestore de **production** (`original-micron-7sjh2`) est **`ai-studio-217f6d79-c758-4e14-845d-737228cd3915`** (source unique : `config/firestore-databases.json`).
> - La base `(default)` du projet de production est orpheline : **ne jamais la purger, la supprimer ni y déployer de règles sans audit dédié**.
> - **Tout test ou exercice de restauration DOIT être exécuté exclusivement sur `staging` (`olmart-staging-e2e`, base `(default)`).** Ne jamais exécuter une commande `gcloud firestore import` de test sur le projet de production.

---

## 1. Architecture des environnements (source unique)

Les identifiants de projet et de base sont centralisés dans `config/firestore-databases.json` :

| Environnement | Projet GCP | Base Firestore | Usage |
| :--- | :--- | :--- | :--- |
| `production` | `original-micron-7sjh2` | `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` | Données réelles clients, commandes, produits, vendeurs |
| `staging` | `olmart-staging-e2e` | `(default)` | Environnement de pré-production et exercices de restauration |
| `test` | `demo-olmart-test` | `(default)` | Émulateurs locaux & CI |

---

## 2. Export manuel (sauvegarde)

Le script `scripts/backup-firestore.ts` lit `config/firestore-databases.json` et transmet explicitement `--database=<databaseId>` à `gcloud firestore export`.

```bash
# Export de la base de production (lecture seule vers GCS)
FIREBASE_PROJECT_ID=original-micron-7sjh2 \
FIRESTORE_ENV=production \
npm run backup:firestore

# Export de la base de staging
FIREBASE_PROJECT_ID=olmart-staging-e2e \
FIRESTORE_ENV=staging \
npm run backup:firestore
```

---

## 3. Procédure de test de restauration (STAGING UNIQUEMENT)

### Prérequis
- Accès IAM `roles/datastore.importExportAdmin` sur `olmart-staging-e2e` et `roles/storage.objectViewer` sur le bucket d'export.
- Un export existant dans Cloud Storage (ex. `gs://olmart-staging-e2e-firestore-backups/firestore/YYYY-MM-DD_HH-mm`).
- **Vérification obligatoire du contexte `gcloud`** avant chaque commande :

```bash
gcloud config get-value project
# DOIT retourner : olmart-staging-e2e (ou spécifier --project=olmart-staging-e2e explicitement)
```

### Étape 1 — Sauvegarde préventive de staging avant import
Avant d'écraser des documents sur staging, créer un instantané de sécurité :

```bash
STAGING_PROJECT="$(node -p "require('./config/firestore-databases.json').staging.projectId")"
STAGING_DB="$(node -p "require('./config/firestore-databases.json').staging.databaseId")"
TS="$(date -u +%Y-%m-%d_%H-%M)"

gcloud firestore export "gs://${STAGING_PROJECT}-firestore-backups/pre-restore/${TS}" \
  --project="${STAGING_PROJECT}" \
  --database="${STAGING_DB}"
```

### Étape 2 — Exécuter la restauration sur staging
```bash
EXPORT_URI="gs://olmart-staging-e2e-firestore-backups/firestore/YYYY-MM-DD_HH-mm"

gcloud firestore import "${EXPORT_URI}" \
  --project="${STAGING_PROJECT}" \
  --database="${STAGING_DB}"
```

> Note : `gcloud firestore import` fonctionne en mode upsert/fusion sur les documents existants et ne supprime pas les documents créés après l'export. Pour un test sur base vierge, restaurer dans une base de test temporaire dédiée dans `olmart-staging-e2e`.

### Étape 3 — Suivre l'opération asynchrone
```bash
gcloud firestore operations list \
  --project="${STAGING_PROJECT}" \
  --database="${STAGING_DB}"
```

Attendre `done: true` sans champ `error`.

### Étape 4 — Vérifications post-restauration sur staging
1. Vérifier la sonde de santé staging :
   ```bash
   curl -fsS https://olmart-staging-207154734313.europe-west2.run.app/api/v1/health/ready
   ```
2. Vérifier la lisibilité des collections critiques (`products`, `users`, `orders`, `settings`) via la console Firebase de `olmart-staging-e2e`.
3. Vérifier l'intégrité des index composites :
   ```bash
   gcloud firestore indexes composite list \
     --project="${STAGING_PROJECT}" \
     --database="${STAGING_DB}"
   ```
4. Consigner la date, la durée de restauration (RTO observé), l'URI d'export utilisée et le résultat dans le journal opérationnel.

---

## 4. Plan de restauration d'urgence en production (incident majeur uniquement)

En cas d'incident critique avéré sur `original-micron-7sjh2` :
1. **Ne jamais restaurer directement sans double validation humaine** et sans geler les écritures (mise en mode maintenance ou révocation temporaire du trafic Cloud Run).
2. Exécuter d'abord un export d'urgence de l'état courant de `ai-studio-217f6d79-c758-4e14-845d-737228cd3915` dans un préfixe `gs://original-micron-7sjh2-firestore-backups/incident-snapshot/<timestamp>`.
3. Valider l'export cible sur `staging` (`olmart-staging-e2e`) si le temps d'incident le permet.
4. Lancer `gcloud firestore import` avec `--project=original-micron-7sjh2` et `--database=ai-studio-217f6d79-c758-4e14-845d-737228cd3915` (jamais sans `--database`).
5. Vérifier les collections financières (`orders`, `withdrawals`, `audit_logs`) et les stocks produits avant de réouvrir le trafic.
