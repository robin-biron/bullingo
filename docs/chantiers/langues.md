# Cinq langues : anglais, allemand, espagnol, italien, thaï

**Besoin** : se concentrer sur cinq langues. Le suédois et le turc partent, l'espagnol arrive.

**Fini quand** :
- [ ] le jeu propose exactement ces cinq langues, et celles sans cours complet n'apparaissent pas (`test_contenu.py`)
- [ ] un profil qui apprenait le suédois ou le turc s'ouvre sans erreur, garde ses pièces, sa série et ses autres langues (`test_sauvegarde.py`)
- [ ] sa progression en suédois ou en turc reste enregistrée, cachée, et survit à la synchronisation avec un vieil appareil (`test_sauvegarde.py`)
- [ ] un joueur qui n'avait que ces langues choisit une nouvelle langue au lieu d'être mis d'office en anglais (`test_ui_utilisateur.py`)
- [ ] cours, voix, corrections de l'oral, tests et textes du suédois et du turc sont retirés du dépôt
- [ ] l'espagnol a ses cinq niveaux, ses voix et sa correction de l'oral, relus

**Hors sujet** : les 100 thèmes par niveau des quatre autres langues.

**Plan** : deux propositions séparées.
1. Retirer le suédois et le turc : `src/app.js` (`LA`, `TAG`, `clean`, choix des langues), `src/juge.js`, `src/son.js`, `src/cours/`, `outils/voix/`, tests, README. Nouvelle étiquette de voix, plus légère d'environ un tiers.
2. Ajouter l'espagnol (d'Espagne) : d'abord le niveau A1 avec ses voix, relu et écouté par Robin, puis A2 à C1. La langue apparaît dans le jeu quand ses cinq niveaux sont prêts.

**Risque principal** : `clean()` jette aujourd'hui les langues inconnues et remet le joueur en anglais. Retirer le suédois sans changer cette fonction ferait perdre une progression. Le test s'écrit donc avant le code.
