# Faire évoluer Keskidi sans casser la version en ligne

## Le chemin d'un changement

```mermaid
flowchart LR
  A[ton changement] -->|tests| D[dev<br>site d'essai]
  D -->|tests| P[preprod<br>répétition générale]
  P -->|tests + ton accord| R[prod<br>le vrai site]
  R -.->|retour arrière| V[version précédente]
```

Seules trois branches durent : `dev`, `preprod` et `prod`. Une branche de travail est supprimée dès sa fusion.

1. Crée une branche `chantier/nom-court` depuis `dev`, fais ton changement, ouvre une proposition (*pull request*) vers `dev`.
2. Quand `dev` te plaît, ouvre une proposition de `dev` vers `preprod`.
3. Quand `preprod` est bon, augmente le numéro dans `VERSION` (par exemple `5.3.0`), puis propose `preprod` vers `prod`.
4. GitHub attend ton accord : onglet **Actions**, bouton **Review deployments**.

On ne peut pas sauter d'étape. Pour une urgence, une branche `urgence/…` peut aller directement vers `prod`, mais les tests restent obligatoires. Propose ensuite la même correction vers `dev`, sinon la version suivante la perd.

## Ce qui est vérifié

**Partout, même sur `dev` (5 minutes)** : aucun secret dans le code, cours complets, correction de l'oral sur toutes les phrases, un robot qui joue des leçons dans chaque langue, sauvegarde et voix, fabrication de l'application Android.

**Obligatoire pour entrer dans `preprod` et `prod` (« Parcours complet », 10 minutes)** :

| Contrôle | Ce qui est testé |
|---|---|
| Parcours d'un joueur | profil, 11 sortes d'exercices, aide, erreurs, cœurs, énergie, coffres, tests de niveau, réglages, sauvegarde, et 6 façons de quitter puis reprendre au même endroit |
| Synchronisation et comptes | plusieurs appareils en direct, hors ligne, mots de passe, Google, suppression, avec les vrais services Firebase et les vraies règles |
| Écrans | chaque écran sur 5 tailles, en clair et en sombre : rien ne dépasse, tout est lisible et atteignable |
| Firefox et Safari | l'essentiel dans les autres navigateurs, dont la taille d'un iPhone |
| Boutons Android et mises à jour | retour de Google, partage, paquets falsifiés refusés |
| Vrai Android | l'application installée dans un téléphone virtuel, fermée de force, puis mise à jour par-dessus |
| Guide suivi sur un Mac | un inconnu copie le code, crée sa famille, son site et son application Android |
| Aucun bouton oublié | si un nouveau bouton n'a pas son test, c'est refusé |

Ce que les tests ne peuvent pas juger : la beauté d'une voix, et un vrai micro avec une vraie personne. Essaie toujours `preprod` toi-même.

En prod, la nouvelle version est d'abord déposée à part et vérifiée. Elle remplace le vrai site seulement si tout va bien.

## Revenir en arrière

Onglet **Actions > Retour arrière > Run workflow**, écris le numéro (par exemple `5.2.0`), puis donne ton accord. Le site reprend cette version, voix comprises. Si `TELEPHONES` est activé, les téléphones aussi.

La progression des joueurs n'est pas touchée.

## Changer les voix

Les voix sont à part, sous l'étiquette `voix-1-sons`, et `voix.json` indique où les prendre. Pour en changer, dépose les nouveaux morceaux dans une branche temporaire, pose une étiquette dessus (`voix-2-sons`, `voix-3-sons`…), modifie `voix.json`, puis supprime la branche. Ne supprime jamais une ancienne étiquette : le retour arrière en a besoin. La méthode est dans [outils/voix](../outils/voix/LISEZ-MOI.md).

Il faut aussi que les appareils oublient les anciennes voix : augmente le `@2` dans `src/voix.js`, et change le nom du dossier `voix2` partout où il apparaît.

## Réglages GitHub

Une seule fois, quand le dépôt est public : `bash outils/proteger.sh`.

Puis dans **Settings > Environments > prod** :

| Nom | Type | À quoi ça sert |
|---|---|---|
| `FIREBASE_PROJET` | variable | identifiant du projet. Sans lui, rien n'est déposé |
| `KESKIDI_SITE`, `KESKIDI_BASE`, `KESKIDI_CONTACT` | variables | voir `config.exemple.json` |
| `KESKIDI_CLE_API` | secret | clé web Firebase |
| `FIREBASE_COMPTE_DE_SERVICE` | secret | fichier JSON d'un compte de service, limité à Hosting (et à la base si `TELEPHONES`) |
| `TELEPHONES` | variable `oui` | envoie aussi la mise à jour aux téléphones |
| `KESKIDI_FAMILLE`, `CLE_ANDROID_P12`, `CLE_ANDROID_MDP` | secrets | seulement avec `TELEPHONES` (`base64` du fichier `.p12`) |

Pour avoir des sites d'essai, ajoute `FIREBASE_PROJET` et `FIREBASE_COMPTE_DE_SERVICE` dans `dev` et `preprod`. **N'y mets pas ta vraie base** : ces versions d'essai marchent sans.

Dans **Settings > Variables** : `DEMO` = `oui` met la démonstration publique en ligne avec GitHub Pages. `DEMO_VOIX` est l'adresse du dossier `voix2` de cette démonstration.

Dans l'environnement **publication** : `CLE_DEMO_P12` et `CLE_DEMO_MDP`, une clé Android réservée à l'application de démonstration. Sans elle, chaque version est signée par une clé d'essai différente et ne peut pas s'installer par-dessus la précédente.
