# Changing Keskidi without breaking the live version

## The path of a change

```mermaid
flowchart LR
  A[your change] -->|checks| D[dev<br>test site]
  D -->|checks| P[preprod<br>dress rehearsal]
  P -->|checks + owner's approval| R[prod<br>the real site]
  R -.->|rollback| V[previous version]
```

Only three branches last: `dev`, `preprod` and `prod`. A work branch is deleted as soon as it is merged.

1. Create a `feature/short-name` branch from `dev`, make your change, open a pull request to `dev`.
2. When you are happy with `dev`, open a pull request from `dev` to `preprod`.
3. When `preprod` is good, raise the number in `VERSION` (for example `5.3.0`), then open `preprod` to `prod`.
4. GitHub waits for the owner: **Actions** tab, **Review deployments** button.

No step can be skipped. In an emergency, a `hotfix/…` branch may go straight to `prod`, but the checks still apply. Then open the same fix to `dev`, or the next version will lose it.

## What is checked

**On every pull request to `dev` (5 minutes)**: an approved plan when the game changes, an independent review for everything except documentation, no secret in the code, complete courses, speech correction on every sentence, a robot that plays lessons in each language, saves and voices, Android build.

**Required to enter `preprod` and `prod` (10 minutes)**:

| Check | What is tested |
|---|---|
| Player journey | profile, 11 kinds of exercise, help, mistakes, hearts, energy, chests, level tests, settings, saves, and 6 ways to leave and resume at the same place |
| Sync and accounts | several devices live, offline, passwords, Google, deletion, with the real Firebase services and rules |
| Screens | every screen at 5 sizes, light and dark: nothing overflows, everything is readable and reachable |
| Firefox and Safari | the essentials in other browsers, including the size of an iPhone |
| Android buttons and updates | return from Google, sharing, forged packages refused |
| Real Android | the app installed in a virtual phone, force-closed, then updated in place |
| Family guide on a Mac | a stranger copies the code, creates a family, a site and an Android app |
| No forgotten button | a new button without a test is refused |

What checks cannot judge: how pleasant a voice is, and a real microphone with a real person. Always try it yourself.

In prod, the new version is first deployed aside and checked. It replaces the real site only if all is well.

## Rolling back

**Actions > Rollback > Run workflow**, write the number (for example `5.2.0`), then approve. The site goes back to that version, voices included, and so do the phones if `PHONE_UPDATES` is on. Players keep their progress.

## Changing the voices

Voices live outside the code, kept by the tag `voix-1-sons`. `voices.json` says where to get them. To change them, follow [tools/voices](../tools/voices/README.md). Never delete an old tag: rollbacks need it.

Devices must also forget the old voices: raise `@2` in `src/voices.js`, and rename the `voix2` folder wherever it appears.

## GitHub settings

Once only, when the repository is public: `bash tools/protect_repo.sh`.

Then in **Settings > Environments > prod**:

| Name | Type | Purpose |
|---|---|---|
| `FIREBASE_PROJECT` | variable | project id. Without it, nothing is deployed |
| `KESKIDI_SITE`, `KESKIDI_DATABASE`, `KESKIDI_CONTACT` | variables | see `config.example.json` |
| `KESKIDI_API_KEY` | secret | Firebase web key |
| `FIREBASE_SERVICE_ACCOUNT` | secret | JSON file of a service account limited to Hosting (and to the database if `PHONE_UPDATES`) |
| `PHONE_UPDATES` | variable `yes` | also sends the update to the phones |
| `KESKIDI_FAMILY_CODE`, `ANDROID_KEY_P12`, `ANDROID_KEY_PASSWORD` | secrets | only with `PHONE_UPDATES` (`base64` of the `.p12` file) |

For test sites, add `FIREBASE_PROJECT` and `FIREBASE_SERVICE_ACCOUNT` to `dev` and `preprod`. **Never put your real database there**: test versions work without one.

In **Settings > Variables**: `DEMO` = `yes` puts the public demo online with GitHub Pages. `DEMO_VOICES` is the address of the `voix2` folder of that demo.

In the **publication** environment: `DEMO_KEY_P12` and `DEMO_KEY_PASSWORD`, an Android key used only for the demo app. Without it, each version is signed with a different test key and cannot be installed over the previous one.
