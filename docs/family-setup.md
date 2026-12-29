# Set up your family

Keskidi works without a database: progress then stays on the device. A database lets you **find your profile on several devices** and **play as a family with a ranking**.

Everyone uses their own. This guide uses Firebase, whose free plan is more than enough for a family. Allow 20 minutes.

## 1. On Firebase

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project.
2. **Realtime Database**: create a database, pick a region close to you, then "locked mode".
3. **Authentication**: turn on "Email/Password" (and Google if you like). This is what lets a player protect a profile with a password.
4. **Hosting**: click "Get started". This gives you the address of your site.
5. **Project settings**: add a web app, and write down the API key and the project id.

## 2. On your computer

You need [Git](https://git-scm.com), [Node.js](https://nodejs.org) and [Python 3.12 or newer](https://www.python.org).

```bash
git clone --single-branch https://github.com/robin-biron/keskidi.git
cd keskidi
npm ci
python3 tools/create_family.py
```

Answer the questions. The tool creates a secret code and a key, then shows **the link to send to your family**.

Then copy the content of `firebase/rules.json` into **Realtime Database > Rules**, and publish.

## 3. Put your site online

```bash
python3 tools/build.py
python3 tools/fetch_voices.py dist/web/public/voix2
cd dist/web
npx firebase-tools login
npx firebase-tools deploy --only hosting --project my-project
```

You are ready: open your family link and create the first profile.

## 4. The Android app of your family (optional)

You need the [Android SDK](https://developer.android.com/studio) (platform 34 and build-tools 34 or newer) and Java 17 or newer. On Windows, run these commands in WSL, with `zip` and `openssl`. `ANDROID_HOME` is the folder of the SDK, for example `~/Library/Android/sdk` on a Mac.

```bash
export ANDROID_HOME=~/Library/Android/sdk
python3 tools/build.py --android
bash tools/build_apk.sh
```

The file `dist/Keskidi.apk` contains your family key: **send it only to your family**.

Also keep `dist/key/test.p12` and `dist/key/test.txt` safe: without them, you can no longer update the installed app.

## What each member receives

- **On a computer**: only the family link.
- **On Android**: the `Keskidi.apk` file, which already contains the link.

Nobody but you needs a Firebase account, Git or Python. You cannot remove access for a single person: if the link leaks, create a new family.

## What protects your family

- Profiles are **encrypted on the device** before they leave. Firebase only sees unreadable text.
- The key is in your family link. Whoever has the link can read and change the profiles: never publish it.
- `config.local.json` and `firebase/rules.json` are never sent to GitHub.

## Using something other than Firebase

It is possible, with some programming. Keskidi only needs to read and write JSON at `…/profils.json`, live if possible. Adapt `famUrl`, `push`, `pull` and `live` in `src/app.js`, and the allowed addresses in `tools/build.py` and `MainActivity.java`.
