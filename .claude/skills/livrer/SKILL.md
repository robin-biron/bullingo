---
name: livrer
description: Fait avancer une version de Keskidi de dev vers preprod puis prod, ou revient en arrière. À utiliser pour « passe en preprod », « mets en prod », « publie », « fais la mise à jour », « reviens à la version d'avant ».
---

1. Demande l'accord de Robin pour l'étape précise. Un accord pour `preprod` ne vaut pas pour `prod`.
2. **Vers `preprod`** : proposition de `dev` vers `preprod`. Attends « Parcours complet », puis fusionne (*merge commit*).
3. **Vers `prod`** : `VERSION` doit être un numéro jamais publié. Correction = 3e chiffre, nouveauté = 2e, sauvegardes incompatibles = 1er. Change-le par `dev`.
4. Propose `preprod` vers `prod`, attends les contrôles, fusionne. Donne à Robin le lien de l'exécution : lui seul approuve.
5. Vérifie le résultat : l'exécution est verte, l'étiquette `vX.Y.Z` existe, le site affiche ce numéro.
6. Après une urgence (`urgence/…` vers `prod`), propose tout de suite la même correction vers `dev`.

Retour arrière : voir `docs/MISE-EN-LIGNE.md`.
