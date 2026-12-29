<div align="center">
<img src="src/icon.svg" width="110" alt="Bulli, the little Highland cow of Keskidi">

# Keskidi ?

*French slang for "What's he saying?"*

**Learn a language by playing, alone or with your family. Free, no ads.**

[**Play on your computer**](#get-started) · [Set up your family](docs/family-setup.md) · [Lire en français](README.fr.md)

<img src="docs/images/animals.png" width="30%" alt="Choosing an animal and its colour"> <img src="docs/images/lesson.png" width="30%" alt="A speaking lesson"> <img src="docs/images/speaking.png" width="30%" alt="Speech corrected word by word">
</div>

> [!NOTE]
> **What you run here is a demo.** The code is free and open (MIT licence), and everyone installs their own version.
>
> **To play as a family**, ask the biggest geek of the tribe, the one you call when the Wi-Fi is down. Their mission: clone this repository, then [create your database and build your Android app](docs/family-setup.md). Everything stays between you. The others simply get a link or the app. Suggested salary: a large slice of cake.
>
> They are also the customer service.

The game is **for French speakers**: its menus, hints and translations are in French.

## What you can do

- Learn **English, German, Swedish, Italian, Turkish or Thai**, from level A1 to C1.
- **Read, listen, speak and write**: 8 short lessons per theme, at least 30 themes per level.
- Hear every sentence with a **native accent**, slowly, or with a light French accent to help you.
- **Speak and be corrected**, word by word.
- Earn coins, open chests and take a test to change level.

## Get started

With Git and Python 3.12 or newer, run these three commands in a terminal.

```bash
git clone https://github.com/robin-biron/keskidi.git
cd keskidi
python3 play.py
```

On Windows, use `py` instead of `python3`. Open [the local game](http://127.0.0.1:8765/) and keep the terminal open. No account, settings file or npm package needed.

The standard clone includes the voices (276 MB). To use only the voices of your browser, run `python3 play.py --light`. If a voice is missing, listening exercises become written ones.

**Then create your profile**: tap **C'est parti !**, write your first name, choose your animal, your languages and your level. The bubble with a yellow ring is your first lesson. Stop whenever you like: Keskidi resumes exactly where you were.

## Where does my progress go?

**Nowhere: it stays on your device.** This version has no account and no database. If you clear your browser data, it is lost.

To find your profile on several devices or to play as a family, create **your own database**. The guide uses Firebase, whose free plan is enough for a family: [set up your family in 20 minutes](docs/family-setup.md). Your data is encrypted before it leaves your device.

## Common questions

**The microphone does not work.** Allow it when asked, and use Chrome or Edge on a computer. Otherwise tap « Pas maintenant » and write the answer.

**Is speech correction perfect?** No. The microphone recognises words, it does not grade your accent. It can be wrong, so a link lets you skip the sentence.

**Who is speaking?** Nobody: every voice is synthetic.

**What about iPhone?** There is no app, and the site has not been tested there.

## For developers

HTML, CSS and JavaScript with no framework, a small Android app in Java, and Python to build it all.

```bash
npm ci
pip install playwright && playwright install chromium
python3 tools/build.py          # builds the site in dist/web
python3 tests/run_all.py quick  # runs the quick checks
```

| Folder | Content |
|---|---|
| `src` | the game and the courses |
| `android` | the Android wrapper |
| `tools` | build, voices, release |
| `tests` | automatic checks |
| `docs` | guides, roadmap and plans |

Every change goes through `dev`, then `preprod`, then `prod`, with checks at each step and a possible rollback: [how it works](docs/releasing.md). Working with an AI agent? It must follow [AGENTS.md](AGENTS.md).

An idea or a bug? Open an [issue](https://github.com/robin-biron/keskidi/issues).

## Licence

Code and courses under the [MIT](LICENSE) licence. Voices and fonts: [credits](CREDITS.md).

Personal project, not affiliated with Duolingo.
