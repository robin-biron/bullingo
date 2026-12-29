<div align="center">
<img src="src/icon.svg" width="110" alt="Bulli, la petite vache Highland de Keskidi">

# Keskidi ?

*« Qu'est-ce qu'il dit ? »*

**Apprends une langue en jouant, seul ou en famille. Gratuit, sans publicité.**

[**Jouer sur ordinateur**](#commencer) · [Créer sa base familiale](docs/family-setup.md) · [Read in English](README.md)

<img src="docs/images/animals.png" width="30%" alt="On choisit son animal et sa couleur"> <img src="docs/images/lesson.png" width="30%" alt="Une leçon où il faut parler"> <img src="docs/images/speaking.png" width="30%" alt="L’oral corrigé mot par mot">
</div>

> [!NOTE]
> **Ce que tu lances ici est une démo.** Le code est libre et gratuit (licence MIT), et chacun installe sa propre version.
>
> **Pour y jouer en famille**, demande au plus geek de la tribu, celui qu'on appelle quand la box ne marche plus. Sa mission : cloner ce dépôt, [créer votre base de données et fabriquer votre application Android](docs/family-setup.md). Tout reste entre vous. Les autres reçoivent juste un lien ou l'application. Salaire conseillé : une grosse part de gâteau.
>
> Le service après-vente, c'est lui.

## Ce que tu peux faire

- Apprendre l'**anglais, l'allemand, le suédois, l'italien, le turc ou le thaï**, du niveau A1 au niveau C1.
- **Lire, écouter, parler et écrire** : 8 petites leçons par thème, au moins 30 thèmes par niveau.
- Écouter chaque phrase avec l'**accent natif**, lentement, ou avec un léger accent français pour t'aider.
- **Parler et être corrigé** mot par mot.
- Gagner des pièces, ouvrir des coffres et passer un test pour changer de niveau.

## Commencer

Avec Git et Python 3.12 ou plus récent, lance ces trois commandes dans un terminal.

```bash
git clone https://github.com/robin-biron/keskidi.git
cd keskidi
python3 play.py
```

Sous Windows, remplace `python3` par `py`. Ouvre [le jeu local](http://127.0.0.1:8765/) et laisse le terminal ouvert. Pour rejouer, relance la dernière commande dans le même dossier et utilise le même navigateur. Aucun compte, fichier de configuration ou paquet npm nécessaire.

Le clone standard inclut les voix (276 Mo). Le lanceur les vérifie et les prépare automatiquement. Avec un clone limité à une branche, il les télécharge. Pour utiliser uniquement les voix du navigateur, lance `python3 play.py --light`. Dans ce mode, si une voix manque, les exercices d’écoute passent à l’écrit.

**Puis crée ton profil** :

1. Touche **C’est parti ! Je crée mon profil** et écris ton prénom.
2. Choisis ton animal (cheval, vache Highland, poule, dindon, mouton ou cochon) et sa couleur.
3. Choisis une ou plusieurs langues, et ton niveau.
4. Touche la bulle entourée de jaune : c'est ta première leçon.

Tu peux t'arrêter quand tu veux. Keskidi reprend exactement où tu en étais.

## Où va ma progression ?

**Nulle part : elle reste sur ton appareil.** Cette version n'a ni compte ni base de données. Si tu désinstalles l'application ou effaces les données du navigateur, elle est perdue.

Pour retrouver ton profil sur plusieurs appareils ou jouer en famille, crée **ta propre base de données**. Le guide utilise Firebase, dont l'offre gratuite suffit pour une famille : [créer ta base en 20 minutes](docs/family-setup.md). Tes données y sont chiffrées avant de quitter ton appareil.

## Questions fréquentes

**Le micro ne marche pas.** Autorise-le quand on te le demande, et utilise Chrome ou Edge sur ordinateur. Sinon, touche « Pas maintenant » : tu écriras la réponse.

**La correction de l'oral est-elle parfaite ?** Non. Le micro reconnaît les mots, il ne note pas ton accent. Et il peut se tromper : un lien permet alors de passer la phrase.

**Qui parle ?** Personne : toutes les voix sont synthétiques.

**Et sur iPhone ?** Il n'y a pas d'application, et le site n'y a pas été testé.

## Pour les développeurs

HTML, CSS et JavaScript sans framework, une petite application Android en Java, et Python pour fabriquer le tout.

```bash
npm ci
pip install playwright && playwright install chromium
python3 tools/build.py          # fabrique le site dans dist/web
python3 tests/run_all.py quick  # lance les contrôles rapides
```

| Dossier | Contenu |
|---|---|
| `src` | l'application et les cours |
| `android` | l'enveloppe Android |
| `tools` | fabrication, voix, mise en ligne |
| `tests` | contrôles automatiques |
| `docs` | guides, améliorations et plans (en anglais) |

Chaque changement passe par `dev`, puis `preprod`, puis `prod`, avec des tests à chaque étape et un retour arrière possible : [comment ça marche](docs/releasing.md).

Une idée ou un bug ? Ouvre une [*issue*](https://github.com/robin-biron/keskidi/issues).

## Licence

Code et cours sous licence [MIT](LICENSE). Voix et polices : [crédits](CREDITS.md).

Projet personnel, sans lien avec Duolingo.
