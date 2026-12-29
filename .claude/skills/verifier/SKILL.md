---
name: verifier
description: Vérifie un changement de Keskidi avant de dire « c'est fini », avant une proposition (pull request), ou quand on demande « teste », « vérifie », « est-ce que ça marche ». Lance les contrôles, relit le diff et rend un verdict avec preuves.
---

1. `git fetch origin && git diff origin/dev...HEAD` et `git status`. Lis tout le diff, pas seulement tes derniers fichiers.
2. `npm run lint`, puis `python3 tests/tout.py rapide`.
3. Si `src/` a changé, lance aussi le parcours concerné : `test_ui_utilisateur.py` (jeu), `test_ui_ecrans.py 390` (affichage), `test_ui_famille.py` (synchronisation, avec les émulateurs Firebase).
4. Si l'affichage a changé, ouvre le jeu à 320 et 1440 pixels, en clair et en sombre, et regarde les captures.
5. Fais relire par le sous-agent `relecteur`, qui n'a pas vu ton travail.

Rends ce verdict :

- **Chantier** : chaque critère « fini » avec sa preuve (test, sortie ou capture).
- **Contrôles** : la commande et sa dernière ligne.
- **Non vérifié** : ce que tu n'as pas pu essayer (vrai téléphone, micro, son à l'oreille).
- **Verdict** : prêt, ou à corriger.
