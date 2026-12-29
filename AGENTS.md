# Keskidi: rules for agents

A family language game for French speakers. One web page (`src/`), also packed in an Android app (`android/`). Python builds, Playwright tests. No server of our own: Firebase is optional.

## Method

1. Read the plan in `docs/plans/`. If there is none and the change touches more than one screen, the saves or the courses, write it from `TEMPLATE.md`, open it as its own pull request, and stop until Robin approves it.
2. Start from an up-to-date `dev`, in a `feature/short-name` branch. One plan = one branch = one pull request.
3. For a bug, write the failing test first, then fix the code without touching the test.
4. Before you say "done", use the `verify` skill and show its output.
5. Open the pull request to `dev`. The branch is deleted after the merge. Only `dev`, `preprod` and `prod` last.

## Commands

| Need | Command |
|---|---|
| Play locally | `python3 play.py --light` |
| Quick checks, 2 minutes | `python3 tests/run_all.py quick` |
| All checks | `python3 tests/run_all.py` |
| Style and dead code | `npm run lint` |
| Format | `npx prettier --write src/file.js` |

## Code

- Change only what the plan asks for. Write the rest down in `docs/roadmap.md`.
- Look for an existing function before writing one. Remove the code your change makes useless.
- Add no dependency, option or setting unless the plan says so.
- Write names, comments and docs in English. Older code still has French names: rename them when you touch them, never in the same commit as a behaviour change.
- Text shown to players stays in French, with "tu", in short sentences a child understands.
- A comment says why, never what the line does.
- Every `data-a` button has its test: `test_zz_buttons.py` refuses forgotten ones.

## Do not break

- **Players' progress.** A saved field never changes its name or meaning. A new field has a default value and survives a merge with an older device (`test_saves.py`).
- **Technical names kept from the old name**: `fr.tablee.app`, `'bullingo|'`, `bullingo-sons`, `bullingo://`. Renaming them would lock players out of their saves.
- **Music numbers** in `src/sound.js`: add at the end, replace a removed tune with `null`.
- **Voices**: `voices.json` points to a commit kept by a tag. Change the voice of a sentence together with its text.

## Forbidden

- A secret, family link, real database or e-mail in the repository: it is public.
- Pushing to `dev`, `preprod` or `prod`, forcing a push, or deploying to Firebase by hand.
- Weakening, skipping or deleting a test to make it pass.
- Approving a plan or a `prod` release: that is always Robin.
