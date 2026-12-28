# Créer ta propre base de données

Keskidi marche sans base : la progression reste alors sur l'appareil. Une base sert à **retrouver son profil sur plusieurs appareils** et à **jouer en famille avec un classement**.

Chacun utilise la sienne. Voici comment faire avec Firebase, qui a une offre gratuite largement suffisante pour une famille. Compte 20 minutes.

## 1. Sur Firebase

1. Va sur [console.firebase.google.com](https://console.firebase.google.com) et crée un projet.
2. **Realtime Database** : crée une base, choisis une région proche, puis « mode verrouillé ».
3. **Authentication** : active « Adresse e-mail/Mot de passe » (et Google si tu veux). C'est ce qui permet de protéger un profil par un mot de passe.
4. **Hosting** : clique sur « Commencer ». Cela te donne l'adresse de ton site.
5. **Paramètres du projet** : ajoute une application Web, et note la clé API et l'identifiant du projet.

## 2. Sur ton ordinateur

Il te faut [Git](https://git-scm.com), [Node.js](https://nodejs.org) et [Python 3.12 ou plus](https://www.python.org).

```bash
git clone --single-branch https://github.com/robin-biron/keskidi.git
cd keskidi
npm ci
python3 outils/creer_famille.py
```

Réponds aux questions. L'outil crée un code secret et une clé, puis affiche **le lien à envoyer à ta famille**.

Copie ensuite le contenu de `firebase/regles.json` dans **Realtime Database > Règles**, et publie.

## 3. Mettre ton site en ligne

```bash
python3 outils/construire.py
python3 outils/voix.py dist/web/public/voix2
cd dist/web
npx firebase-tools login
npx firebase-tools deploy --only hosting --project mon-projet
```

C'est prêt : ouvre ton lien familial et crée le premier profil.

## 4. L'application Android de ta famille (facultatif)

Il te faut le [SDK Android](https://developer.android.com/studio) (plateforme 34 et « build-tools » 34 ou plus) et Java 17 ou plus. Sous Windows, lance ces commandes dans WSL, avec `zip` et `openssl`. `ANDROID_HOME` est le dossier du SDK, par exemple `~/Library/Android/sdk` sur Mac.

```bash
export ANDROID_HOME=~/Library/Android/sdk
python3 outils/construire.py --android
bash outils/apk.sh
```

Le fichier `dist/Keskidi.apk` contient ta clé familiale : **ne l'envoie qu'à ta famille**.

Garde aussi `dist/cle/essai.p12` et `dist/cle/essai.txt` en lieu sûr : sans eux, tu ne pourras plus mettre à jour l'application déjà installée.

## Ce que reçoit chaque membre

- **Sur ordinateur** : seulement le lien familial.
- **Sur Android** : le fichier `Keskidi.apk`, qui contient déjà le lien.

Personne d'autre que toi n'a besoin de compte Firebase, de Git ou de Python. On ne peut pas retirer l'accès à une seule personne : si le lien fuit, il faut créer une nouvelle famille.

## Ce qui protège ta famille

- Les profils sont **chiffrés sur l'appareil** avant de partir. Firebase ne voit que du texte illisible.
- La clé est dans ton lien familial. Qui a le lien peut lire et modifier les profils : ne le publie jamais.
- `config.local.json` et `firebase/regles.json` ne sont jamais envoyés sur GitHub.

## Utiliser autre chose que Firebase

C'est possible, mais il faut programmer un peu. Keskidi a seulement besoin de lire et d'écrire du JSON à l'adresse `…/profils.json`, en direct si possible. Les fonctions à adapter sont `famUrl`, `push`, `pull` et `live` dans `src/app.js`, et les adresses autorisées dans `outils/construire.py` et `MainActivity.java`.
