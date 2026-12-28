<div align="center">
<img src="src/icone.svg" width="110" alt="Bulli, la petite vache Highland de Keskidi">

# Keskidi ?

*« Qu'est-ce qu'il dit ? »*

**Apprends une langue en jouant, seul ou en famille. Gratuit, sans publicité.**

[**Essayer dans le navigateur**](https://robin-biron.github.io/keskidi/) · [**Télécharger pour Android**](https://github.com/robin-biron/keskidi/releases/latest) · [Créer sa base familiale](docs/CREER-SA-BASE.md)

<img src="docs/images/animaux.png" width="30%" alt="On choisit son animal et sa couleur"> <img src="docs/images/lecon.png" width="30%" alt="Une leçon où il faut parler"> <img src="docs/images/oral.png" width="30%" alt="L’oral corrigé mot par mot">
</div>

## Ce que tu peux faire

- Apprendre l'**anglais, l'allemand, le suédois, l'italien, le turc ou le thaï**, du niveau A1 au niveau C1.
- **Lire, écouter, parler et écrire** : 8 petites leçons par thème, au moins 30 thèmes par niveau.
- Écouter chaque phrase avec l'**accent natif**, lentement, ou avec un léger accent français pour t'aider.
- **Parler et être corrigé** mot par mot.
- Gagner des pièces, ouvrir des coffres et passer un test pour changer de niveau.

## Commencer

**Sur ordinateur** : ouvre [la page de Keskidi](https://robin-biron.github.io/keskidi/) dans Chrome ou Edge, les plus sûrs pour les leçons où l'on parle.

**Sur Android** :

1. Télécharge `Keskidi-demo.apk` dans [la dernière version](https://github.com/robin-biron/keskidi/releases/latest).
2. Ouvre le fichier. Android demande d'autoriser l'installation : c'est normal pour une application hors Play Store.

**Puis crée ton profil** :

1. Touche **C’est parti ! Je crée mon profil** et écris ton prénom.
2. Choisis ton animal (cheval, vache Highland, poule, dindon, mouton ou cochon) et sa couleur.
3. Choisis une ou plusieurs langues, et ton niveau.
4. Touche la bulle entourée de jaune : c'est ta première leçon.

Tu peux t'arrêter quand tu veux. Keskidi reprend exactement où tu en étais.

## Où va ma progression ?

**Nulle part : elle reste sur ton appareil.** Cette version n'a ni compte ni base de données. Si tu désinstalles l'application ou effaces les données du navigateur, elle est perdue.

Pour retrouver ton profil sur plusieurs appareils ou jouer en famille, crée **ta propre base de données**. Le guide utilise Firebase, dont l'offre gratuite suffit pour une famille : [créer ta base en 20 minutes](docs/CREER-SA-BASE.md). Tes données y sont chiffrées avant de quitter ton appareil.

## Questions fréquentes

**Le micro ne marche pas.** Autorise-le quand on te le demande, et utilise Chrome ou Edge sur ordinateur. Sinon, touche « Pas maintenant » : tu écriras la réponse.

**La correction de l'oral est-elle parfaite ?** Non. Le micro reconnaît les mots, il ne note pas ton accent. Et il peut se tromper : un lien permet alors de passer la phrase.

**Qui parle ?** Personne : toutes les voix sont synthétiques.

**Et sur iPhone ?** Il n'y a pas d'application, et le site n'y a pas été testé.

## Pour les développeurs

HTML, CSS et JavaScript sans framework, une petite application Android en Java, et Python pour fabriquer le tout.

```bash
npm ci
python3 outils/construire.py      # fabrique le site dans dist/web
pip install playwright && playwright install chromium
python3 tests/tout.py             # lance tous les contrôles
```

| Dossier | Contenu |
|---|---|
| `src` | l'application et les cours |
| `android` | l'enveloppe Android |
| `outils` | fabrication, voix, mise en ligne |
| `tests` | contrôles automatiques |

Chaque changement passe par `dev`, puis `preprod`, puis `prod`, avec des tests à chaque étape et un retour arrière possible : [comment ça marche](docs/MISE-EN-LIGNE.md).

Une idée ou un bug ? Ouvre une [*issue*](https://github.com/robin-biron/keskidi/issues).

## Licence

Code et cours sous licence [MIT](LICENSE). Voix, musiques et polices : [crédits](CREDITS.md).

Projet personnel, sans lien avec Duolingo.
