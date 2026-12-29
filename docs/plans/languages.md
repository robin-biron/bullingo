# Five languages: English, German, Spanish, Italian, Thai

Status: proposed

**Need**: focus on five languages. Swedish and Turkish leave, Spanish arrives.

**Done when**:
- [ ] the game offers exactly these five languages, and hides one whose courses are not complete (`test_content.py`)
- [ ] a profile that was learning Swedish or Turkish opens without error and keeps its coins, streak and other languages (`test_saves.py`)
- [ ] its Swedish or Turkish progress stays saved, hidden, and survives syncing with an older device (`test_saves.py`)
- [ ] a player who only had those languages picks a new one, instead of being moved to English (`test_ui_player.py`)
- [ ] Swedish and Turkish courses, voices, speech rules, tests and texts are gone from the repository
- [ ] Spanish has its five levels, its voices and its speech correction, all proofread

**Out of scope**: the 100 themes per level of the four other languages.

**Steps**: two separate pull requests.
1. Remove Swedish and Turkish: `src/app.js` (`LA`, `TAG`, `clean`, language choice), `src/speech_judge.js`, `src/sound.js`, `src/courses/`, `tools/voices/`, tests, README. New voices tag, about a third lighter.
2. Add Spanish (from Spain): first level A1 with its voices, read and heard by Robin, then A2 to C1. The language shows up in the game once its five levels are ready.

**Main risk**: `clean()` drops unknown languages today and puts the player back in English. Removing Swedish without changing it would lose progress, so the test comes before the code.
