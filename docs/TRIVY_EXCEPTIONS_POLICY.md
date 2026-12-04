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

## 3. Gouvernance et revue
- Toute modification de `.trivyignore.yaml` passe obligatoirement par une Pull Request dédiée avec revue.
- Aucun `continue-on-error: true`, aucun abaissement de seuil vers `CRITICAL` seul et aucun `--ignore-unfixed` global n'est autorisé.
- Les SBOM CycloneDX générés (`sbom-cyclonedx`) sont conservés en artefact CI pendant 30 jours pour traçabilité et réponse à incident.
