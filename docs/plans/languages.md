# Five languages: English, German, Spanish, Italian, Thai

Status: approved

**Need**: focus on five languages. Swedish and Turkish leave, Spanish arrives.

**Done when**:
- [ ] the game offers exactly these five languages, and hides one whose courses are not complete (`test_content.py`)
- [x] a profile that was learning Swedish or Turkish opens without error and keeps its coins, streak and other languages (`test_saves.py`)
- [x] its Swedish or Turkish progress stays saved, hidden, and survives syncing with an older device (`test_saves.py`)
- [x] a player who only had those languages picks a new one, instead of being moved to English (`test_ui_player.py`)
- [ ] Swedish and Turkish courses, speech rules, tests and texts are gone from the code; their voices leave with the new voice set of step 2
- [ ] Spanish has its five levels, its voices and its speech correction, all proofread

**Out of scope**: the 100 themes per level of the four other languages.

**Steps**: two separate pull requests.
1. (Done, in `dev`.) Remove Swedish and Turkish: `src/app.js` (`LA`, `TAG`, `clean`, language choice), `src/speech_judge.js`, `src/sound.js`, `src/courses/`, `tools/voices/`, tests, README. Any language a version does not know stays saved, so Spanish will also survive a device that is late. The voice files stay as they are: a second tag now would add 180 MB to every clone, and Spanish needs a new set anyway (agreed by Robin on 29 December 2026).
2. Add Spanish (from Spain) and the new voice set, without Swedish and Turkish: first level A1 with its voices, read and heard by Robin, then A2 to C1. The language shows up in the game once its five levels are ready.

**Main risk**: `clean()` drops unknown languages today and puts the player back in English. Removing Swedish without changing it would lose progress, so the test comes before the code.
