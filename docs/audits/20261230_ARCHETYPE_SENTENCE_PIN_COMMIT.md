# Build record: the archetype sentence's pin commit, the last commit before its exam

**Date:** Wed Dec 30, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence-pin`, cut from `main` `cb2ccb85b`. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call by the runner, no request to OpenRouter, no paid command.

The go: the plan thread's page of Wed Dec 30, 2026, 11:21 PM Central. The record before this one is `docs/audits/20261230_ARCHETYPE_SENTENCE_NO_CONCLUSION_BUILD.md`.

`R/` stands for `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `205528189`, the last commit that changes a file of code.

## 1. In plain words

The exam's runner refuses every real sitting while its pin table is empty. The table is now filled with the page's values, so a sitting is held to exactly these packs, these prompts, this model and this judge.

- **Every value is the page's**, character for character, by a script.
- **Every value of the sitting's pin is also the code's own** on this commit, and the runner's own check names nothing.
- **Four test rows moved, and no other.** They held the table empty, and now they hold it filled.
- **Nothing else changed.** No letter of `api/_utils/archetypeSentence`, no other file of the runner, no word a player reads, no switch.
- **The packs were not looked at.** Their sizes and hashes are the exam owner's, and only the exam's owner can check them against the files.

The table no longer stops a real sitting. What still does: the founder's typed go, the two keys, and the exact pack file.

## 2. The table as it stands in `R/pins.mjs`

`SITTING_PIN` (`R/pins.mjs:45`):

| Field | Value | The code's own value |
|---|---|---|
| `packet` | `archetype-sentence-packet/2` | the same |
| `checks` | `archetype-sentence-checks/6` | the same |
| `prompts.tf1` | `archetype-sentence/1:c8cc14edbed9` | the same |
| `prompts.dv1` | `archetype-sentence/1:c8970251306f` | the same |
| `sentenceModel` | `claude-sonnet-5-5` | the same |
| `judge` | `second` | the same: the row's own name in `JUDGES` |
| `judgeModel` | `openai/gpt-6.2-sol` | the same: that row's `id` |
| `judgeWords` | `archetype-sentence-judge/1:7b90a7729d94` | the same |
| `sentenceFolder` | `3b52fc7d5e99551c4de5c3b6cc738497e2caed256afc8801b05ab2fae412bf28` | the same |

`PACKS` (`R/pins.mjs:31`), `calls` 112 for each:

| File | `bytes` | `sha256` |
|---|---|---|
| `cases.archetype-sentence-tf1-a.json` | 600669 | `cfc2c20436c71f94864d64da334cc9282ab101726a8553bd61e8d5c66b37f7b6` |
| `cases.archetype-sentence-dv1-a.json` | 441715 | `d9c3fb5cdd4ff89028fde448350c98633e9b2a3e6f67bd16a686a0642055dbda` |
| `cases.archetype-sentence-tf1-b.json` | 600500 | `b5c7ebb302a34a573fee079cf89afda5f7ebcaa02e8d05069a69aae1e038940e` |
| `cases.archetype-sentence-dv1-b.json` | 441580 | `998d2036065449808ee156dd3da7cebae36be0f3f66f80ae26d7b5dd88274b6a` |

The stamp of the code as run is not pinned and refuses nothing, but it moved, because it covers the runner's tests too:

| | Before (`cb2ccb85b`) | After (`205528189`) |
|---|---|---|
| Runner folder's files | `20aa67b7fcf70e5843cbd2ba27d170530e0e19dc68899a98326a32e2acaa1719` | `10a0edd477cb1ea4a197c557703d772e738332bee19e0a25631bb4428fb03759` |
| `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` | the same |

## 3. What changed

| File | Change |
|---|---|
| `R/pins.mjs` | The values; the small helper that makes a pack's row takes a size and a hash (`R/pins.mjs:25`); the comments that called the table empty |
| `R/sitting.test.js:46` | Was "NOTHING IS PINNED YET". Holds the whole table, value by value |
| `R/sitting.test.js:237` | "a pack's pin": its made-up rows are kept. Each real row now refuses a made-up string of bytes on its size (`R/sitting.test.js:246`) |
| `R/main.test.js:205` | Was "TODAY NOTHING IS PINNED". The real pin equals the code's own values and names nothing. Then each of its nine values is changed in turn, and only that one is named. The list of eight "is not pinned" messages is kept, for a pin that is not there |
| `R/main.test.js:248` | "`facts`": NOT PINNED is counted 0 times. The row also holds the pin's own printed lines and each pack's size and hash |

**What was there already and was left:** the made-up pin with one value changed (`R/main.test.js:245`), and the made-up pack whose size or hash differs (inside `R/sitting.test.js:237`). The first never changed the Trend Follower's prompt alone, so the nine changes above stand on the real pin.

No fenced file was edited, and no fenced function is newly called.

## 4. The one look

One fresh Sonnet 5.6 reader, read-only, no advisor, on a `git archive` copy of `56d2c4bbf`.

| What it looked at | What it found |
|---|---|
| Every value against the page, by its own script | 29 comparisons, none differs |
| Files changed | The three named files. The sentence folder's git tree is the same on both commits |
| The comments of `pins.mjs` | None untrue or stale |
| The four rows | One small weakness, below. No other row moved |

**The finding, small, confirmed and mended (`205528189`):** with the table filled, the `facts` row would have passed on a printout that had lost the pin's column, because every value stands elsewhere in the print too. It now holds each value in its own line. Tried on the real printout with that column, the judge's lines and the packs' sizes taken out in turn: the old row passed all three, and the new one fails all three.

In the reader's copy one row of `R/sitting.test.js` failed, the one that reads the commit from `.git`. An archive has no `.git`, and the row passes in the checkout.

## 5. Planted faults

18 planted, 18 caught, each by a failed assertion with all four rows run. They were run again after the mend.

| Fault | Planted | Caught |
|---|---|---|
| One character of a pin value, each of the nine in turn | 9 | 9 |
| The judge set to `first` | 1 | 1 |
| One pack's size changed, each pack in turn | 4 | 4 |
| One character of one pack's hash, each pack in turn | 4 | 4 |

Each was planted in a copy and undone by editing back, and the file's hash was the same after as before. A pack's size and hash are held by one row alone, `R/sitting.test.js:46`: no code can make them again.

## 6. Limits

1. **The packs themselves were not checked.** The exam's owner sets this commit beside its own values.
2. **From this commit until the exam's owner has read the last sitting, nothing in `api/_utils/archetypeSentence` may change**, not even a comment in one of the seven files the hash covers.
3. **"The values the practice rounds ran on" is not exact for the Diversifier.** Its prompt is round 3's to the letter. But checks `/6` and today's folder hash came after round 3, which ran on checks `/5`. The added check does not run on the Diversifier, and the record before this one compared 15,555 answers under both versions with none moved.
4. **Stale words left where they are, as the page asks:** the help text of `R/run.mjs` and `R/where.mjs`, and `R/dryPack.mjs:84`, which says what the pin commit "will write".
5. The practice rounds' counts pages stay uncommitted in the founder's main folder. A records commit after the exam takes them in.

## 7. Verification

| Check | Result |
|---|---|
| `pins.mjs` and the test's own literals against the page, by a script that took the page from the chat's saved message | 63 comparisons, none differs |
| The tests of the two folders, by name, on Windows | 1,395 of 1,395, in 11 files. The runner's made-up sitting is among them (`R/main.test.js:84`) |
| Lint gate | exit 0 |
| Production build, on Linux | exit 0 |
| The full suite once, on `205528189`, on Linux with 8 workers | exit 0: 72,330 passed, 231 skipped, none failed, 2,206 files, in 785 seconds. The two folders' 1,395 rows pass there too |
| Open pull requests that touch either folder | none, on Dec 30, 2026 |

No command of the runner was executed outside its tests. Small scratch scripts loaded `R/main.mjs` and asked it for this checkout's own values, the pin's refusals, the stamp and the lines of `facts`: that reads code files only. Not opened: a pack, a print, a counts page or a keys file.
