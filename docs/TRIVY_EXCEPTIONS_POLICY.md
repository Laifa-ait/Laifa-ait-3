# Politique d'Exceptions Trivy — OLMART

## 1. Principe directeur (Fail-Closed)
La CI exécute deux scans Trivy bloquants (`exit-code: 1`) sur les sévérités **`HIGH`** et **`CRITICAL`** :
1. **Scan système de fichiers (`fs`)** sur le dépôt et ses manifests de dépendances.
2. **Scan de l'image Docker construite (`image`)** couvrant la couche OS Alpine (`node:22-alpine@sha256:…`) et les dépendances runtime.

Toute vulnérabilité `HIGH` ou `CRITICAL` disposant d'un correctif disponible doit être corrigée (mise à jour du digest Docker via Dependabot ou mise à jour de dépendance) et **ne peut jamais faire l'objet d'une exception permanente**.

## 2. Conditions strictes d'exception temporaire (`.trivyignore.yaml`)
Une entrée dans `.trivyignore.yaml` n'est autorisée que dans deux cas :
- **Faux positif démontré** (composant ou chemin de code non présent/non exécutable en production).
- **CVE sans correctif amont (`will_not_fix` / aucun patch disponible)** avec mesure compensatoire documentée.

Chaque exception ajoutée dans `.trivyignore.yaml` **DOIT** comporter :
1. `id` : identifiant exact de la CVE (ex. `CVE-2026-XXXXX`).
2. `expired_at` : date d'expiration obligatoire **<= 30 jours** (format ISO `YYYY-MM-DD`). Une fois expirée, Trivy échoue à nouveau automatiquement.
3. `statement` : justification technique, composant affecté, mesure compensatoire et propriétaire responsable.

### Exemple de format obligatoire
```yaml
vulnerabilities:
  - id: CVE-2026-00000
    expired_at: 2027-01-03
    statement: "Faux positif / aucun correctif amont — impact limité au build, propriétaire @Laifa-ait"
```

## 3. Gouvernance, dérive dans le temps et revue
- **Découplage CI :** Les scans Trivy et la génération SBOM tournent dans le job dédié non-bloquant pour la protection de branche `Security Scan (Trivy FS/Image & SBOM)` (`docker-trivy-sbom`), séparé du job obligatoire `Docker Build & Runtime Smoke Verification` (`docker-runtime-smoke`). Aucun job obligatoire ne dépend de `docker-trivy-sbom` via `needs:`.
- **Détection de dérive planifiée :** Le workflow `.github/workflows/trivy-scheduled-scan.yml` exécute quotidiennement (06:00 UTC) les mêmes scans Trivy `fs` et `image` (`HIGH,CRITICAL`, `exit-code: 1`) ainsi que `scripts/check-trivyignore-expiry.mjs --warn-days=7 --fail-on-warn`, déclenchant une alerte GitHub 7 jours avant l'expiration de toute exception de `.trivyignore.yaml`.
- Toute modification de `.trivyignore.yaml` passe obligatoirement par une Pull Request dédiée avec revue.
- Aucun `continue-on-error: true`, aucun abaissement de seuil vers `CRITICAL` seul et aucun `--ignore-unfixed` global n'est autorisé.
- Les SBOM CycloneDX générés (`sbom-cyclonedx` / `sbom-cyclonedx-scheduled`) sont conservés en artefact CI pendant 30 jours pour traçabilité et réponse à incident.
