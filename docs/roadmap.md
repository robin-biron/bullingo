# Roadmap

Each line becomes a plan in `docs/plans/` before any code. A line leaves once it is in `prod`.

## Repository

| Change | Done when |
|---|---|
| English names inside the code | Functions, variables, comments and test messages are in English; players see no difference |
| Split `src/app.js` (2,800 lines) | Saves, lessons, screens and sync are separate files; every test passes unchanged |
| One folder per language in `src/courses/` | `src/courses/english/a1.js` and so on, same content |
| Build `tools/voices/texts.json` from the courses | No text is written twice |

## Game

| No. | Change | Done when |
|---|---|---|
| 0 | Five languages: English, German, Spanish, Italian, Thai | See `docs/plans/languages.md` |
| 1 | Matching pairs: a mistake costs a life, like elsewhere | A wrong pair removes a heart; at zero the lesson stops as in other exercises |
| 2 | The header stays visible everywhere without taking too much room | Present on every screen at 320, 390, 844, 768 and 1440 pixels, even after scrolling |
| 3 | Two separate settings: "My character" and "My languages" | Changing the animal or colour never goes through languages or level, and the reverse; nothing is lost |
| 4 | Appearance: system, light or dark | The choice is kept on the device and followed by every screen; "system" follows the phone |
| 5a | "My current lesson" visible everywhere on the path | The button is there even when the lesson is very close |
| 5b | Leaving a lesson keeps you where you were | Replaying lesson 4 of theme 4 then leaving brings you back to theme 4, not to the current theme 16 |
| 6 | Understand the header symbols | Tapping each symbol explains it in one sentence; the coin no longer shows the "B" of the old name |
| 7 | 100 themes per level, 8 lessons each: 2 reading, 2 listening, 2 speaking, 2 writing | 2,500 themes (5 languages × 5 levels), against 737 today without Swedish and Turkish; no duplicate, proofread, with voices |
| 8 | Voice speeds | Normal and slow speeds chosen by Robin by ear, set sentence by sentence; no "slow" faster than normal |
| 9 | Finishing a lesson on one device ends another lesson in progress on a second device | The second device keeps its lesson and its answers; the shared "finished" signal says which lesson it is about |
