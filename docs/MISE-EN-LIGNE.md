# Faire évoluer Bullingo sans casser la version en ligne

## Le chemin d'un changement

```mermaid
flowchart LR
  A[ton changement] -->|tests| D[dev<br>site d'essai]
  D -->|tests| P[preprod<br>répétition générale]
  P -->|tests + ton accord| R[prod<br>le vrai site]
  R -.->|retour arrière| V[version précédente]
```

1. Crée une branche depuis `dev`, fais ton changement, ouvre une proposition (*pull request*) vers `dev`.
2. Quand `dev` te plaît, ouvre une proposition de `dev` vers `preprod`.
3. Quand `preprod` est bon, augmente le numéro dans `VERSION` (par exemple `5.3.0`), puis propose `preprod` vers `prod`.
4. GitHub attend ton accord : onglet **Actions**, bouton **Review deployments**.

On ne peut pas sauter d'étape. Pour une urgence, une branche `urgence/…` peut aller directement vers `prod`, mais les tests restent obligatoires.

## Ce qui est vérifié à chaque fois

- aucun secret dans le code ;
- les 6 langues et leurs 5 niveaux sont complets ;
- l'oral accepte toutes les phrases justes et refuse les fausses ;
- un robot joue des leçons et un test dans chaque langue ;
- les anciens profils gardent leurs leçons, et les données partent chiffrées ;
- les voix se lisent, en ligne et hors ligne ;
- l'application Android se fabrique.

En prod, la nouvelle version est d'abord déposée à part et vérifiée. Elle remplace le vrai site seulement si tout va bien.

## Revenir en arrière

Onglet **Actions > Retour arrière > Run workflow**, écris le numéro (par exemple `5.2.0`), puis donne ton accord. Le site reprend cette version, voix comprises. Si `TELEPHONES` est activé, les téléphones aussi.

La progression des joueurs n'est pas touchée.

## Changer les voix

Les voix sont dans une release à part, et `voix.json` indique laquelle utiliser. Pour en changer, crée une nouvelle release (`voix-2`, `voix-3`…) et modifie `voix.json`. N'écrase jamais une ancienne : le retour arrière en a besoin. La méthode est dans [outils/voix](../outils/voix/LISEZ-MOI.md).

Il faut aussi que les appareils oublient les anciennes voix : augmente le `@2` dans `src/voix.js`, et change le nom du dossier `voix2` partout où il apparaît.

## Réglages GitHub

Une seule fois, quand le dépôt est public : `bash outils/proteger.sh`.

Puis dans **Settings > Environments > prod** :

| Nom | Type | À quoi ça sert |
|---|---|---|
| `FIREBASE_PROJET` | variable | identifiant du projet. Sans lui, rien n'est déposé |
| `BULLINGO_SITE`, `BULLINGO_BASE`, `BULLINGO_CONTACT` | variables | voir `config.exemple.json` |
| `BULLINGO_CLE_API` | secret | clé web Firebase |
| `FIREBASE_COMPTE_DE_SERVICE` | secret | fichier JSON d'un compte de service, limité à Hosting (et à la base si `TELEPHONES`) |
| `TELEPHONES` | variable `oui` | envoie aussi la mise à jour aux téléphones |
| `BULLINGO_FAMILLE`, `CLE_ANDROID_P12`, `CLE_ANDROID_MDP` | secrets | seulement avec `TELEPHONES` (`base64` du fichier `.p12`) |

Pour avoir des sites d'essai, ajoute `FIREBASE_PROJET` et `FIREBASE_COMPTE_DE_SERVICE` dans `dev` et `preprod`. **N'y mets pas ta vraie base** : ces versions d'essai marchent sans.

Dans **Settings > Variables** : `DEMO` = `oui` met la démonstration publique en ligne avec GitHub Pages. `DEMO_VOIX` est l'adresse du dossier `voix2` de cette démonstration.

Dans l'environnement **publication** : `CLE_DEMO_P12` et `CLE_DEMO_MDP`, une clé Android réservée à l'application de démonstration. Sans elle, chaque version est signée par une clé d'essai différente et ne peut pas s'installer par-dessus la précédente.
