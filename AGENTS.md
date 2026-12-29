# Keskidi : règles pour les agents

Jeu de langues familial. Une page web (`src/`), la même dans une application Android (`android/`). Python fabrique, Playwright teste. Aucun serveur à nous : Firebase est facultatif.

## Méthode

1. Lis le chantier dans `docs/chantiers/`. S'il n'existe pas et que le changement touche plus d'un écran, la sauvegarde ou les cours, écris-le d'abord à partir de `MODELE.md` et attends l'accord de Robin.
2. Pars de `dev` à jour, dans une branche `chantier/nom-court`. Un chantier = une branche = une proposition.
3. Pour un bug, écris d'abord le test qui échoue, puis corrige sans toucher au test.
4. Vérifie avec le skill `verifier` avant de dire « fini », et montre la sortie.
5. Propose vers `dev`. La branche est supprimée après la fusion. Seules `dev`, `preprod` et `prod` durent.

## Commandes

| Besoin | Commande |
|---|---|
| Jouer en local | `python3 jouer.py --leger` |
| Contrôles rapides, 2 minutes | `python3 tests/tout.py rapide` |
| Tous les contrôles | `python3 tests/tout.py` |
| Style et code mort | `npm run lint` |
| Mise en forme | `npx prettier --write src/fichier.js` |

## Règles du code

- Change seulement ce que le chantier demande. Note le reste dans `docs/AMELIORATIONS.md`.
- Cherche une fonction existante avant d'en écrire une. Supprime le code que ton changement rend inutile.
- N'ajoute pas de dépendance, d'option ou de réglage sans demande écrite dans le chantier.
- Un commentaire explique pourquoi, jamais ce que fait la ligne.
- Textes du jeu en français, « tu », phrases courtes, compréhensibles par un enfant.
- Chaque bouton `data-a` a son test : `test_zz_boutons.py` refuse les oubliés.

## À ne pas casser

- **La progression des joueurs.** Un champ enregistré ne change ni de nom ni de sens. Un nouveau champ a une valeur par défaut et survit à la fusion avec un vieil appareil (`test_sauvegarde.py`).
- **Les noms techniques gardés de l'ancien nom** : `fr.tablee.app`, `'bullingo|'`, `bullingo-sons`, `bullingo://`. Les renommer couperait l'accès aux sauvegardes.
- **Les numéros des musiques** dans `src/son.js` : ajoute à la fin, remplace une musique retirée par `null`.
- **Les voix** : `voix.json` pointe vers un commit retenu par une étiquette. Change la voix d'une phrase en même temps que son texte.

## Interdit

- Secret, lien familial, vraie base ou e-mail dans le dépôt : il est public.
- Pousser sur `dev`, `preprod` ou `prod`, forcer une poussée, ou déposer sur Firebase à la main.
- Affaiblir, sauter ou supprimer un test pour le faire passer.
- Approuver une mise en `prod` : c'est toujours Robin.
