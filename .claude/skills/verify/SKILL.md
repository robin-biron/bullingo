---
name: verify
description: Checks a Keskidi change before saying it is done, before a pull request, or when asked "test it", "check it", "does it work" ("vérifie", "teste", "est-ce que ça marche"). Runs the checks, reads the diff and gives a verdict with evidence.
---

1. `git fetch origin && git diff origin/dev...HEAD` and `git status`. Read the whole diff, not only your last files.
2. `npm run lint`, then `python3 tests/run_all.py quick`.
3. If `src/` changed, also run the matching journey: `test_ui_player.py` (game), `test_ui_screens.py 390` (display), `test_ui_family.py` (sync, with the Firebase emulators).
4. If the display changed, open the game at 320 and 1440 pixels, in light and dark, and look at the screenshots.
5. Ask the `reviewer` agent, which has not seen your work. Give it only the branch and the plan, not your opinion.
6. Fix what it proves, commit, and ask it again until the verdict is good. Paste its last report in the pull request. A commit made after the review needs a new one.

Report:

- **Plan**: each "done when" item with its evidence (test, output or screenshot).
- **Checks**: the command and its last line.
- **Not checked**: what you could not try (real phone, microphone, sound by ear).
- **Verdict**: ready, or to fix.
