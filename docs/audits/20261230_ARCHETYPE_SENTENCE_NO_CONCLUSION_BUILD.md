# Build record: the Trend Follower's sentence draws no conclusion, and practice round 4 for it alone

**Date:** Wed Dec 30, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/trend-follower-no-conclusion`, cut from `main` `d3a6c804a`. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call by the runner, no request to OpenRouter's chat endpoint, no paid command.

The go: the plan thread's page of Wed Dec 30, 2026, 7:31 PM Central, after practice round 3. The record before this one is `docs/audits/20261229_ARCHETYPE_SENTENCE_LAST_TWO_POINTS_BUILD.md`. Where they differ (the Trend Follower's prompt, a thirteenth check, the checks' version, a fourth practice round), this record is the later one.

`S/` stands for `api/_utils/archetypeSentence/` and `R/` for `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `aded206f1`, the last commit that changes a file of code. Every row, packet and sentence here is made up. What a round wrote was not opened.

## 1. In plain words

In practice round 3 the Diversifier passed and the Trend Follower did not: 2 of its 21 sentences ended in a conclusion of the model's own, drawn from facts that were right.

- **The Trend Follower gets two things.** Seven lines that only its prompt holds, on how its sentence ends. And a check that runs on its sentences alone and refuses 103 written-out words of a conclusion ("so", "means", "too", "just", and so on).
- **Nothing changed for the Diversifier.** Its prompt is the same to the letter, its version is still `archetype-sentence/1:c8970251306f`, and the new check does not run on its sentences. 15,555 answers on its packets, under the old checks and the new ones, came out the same in every field.
- **The exam's runner gets practice round 4**, for the Trend Follower alone: 26 sentences, read by the second judge alone, with no planted-fault trial. Rounds 1 to 3 deal exactly as they ran.
- No player sees anything. No switch moved.

## 2. What changed

| Asked (section of the page) | Result |
|---|---|
| 3. The block | **Done, to the character.** `HOW_IT_ENDS` holds it for the Trend Follower alone (`S/prompt.js:119`), and it stands after `YOUR VOICE` (`S/prompt.js:148`). `SYSTEM_LINES`, both approved texts and `approved: true` are as they were. A script compared the block with the page |
| 4. The check | **Done.** Check 13, last, on the folded sentence, for the families of a short list of its own (`S/checks.js:300`, `S/model.js:278`). For any other family it is not run. Reason `own_conclusion`, categories `follows` (52 forms) and `judges` (51), written out in `S/words.js:62`. The two lists were compared with the page, form by form and in order. None of the 14 words kept off the list is on it |
| 4. The version | `archetype-sentence-checks/6` (`S/model.js:44`), with the reason beside it |
| 5.1 Go and judge | `practice-4` (`R/pins.mjs:141`), the second judge alone (`R/pins.mjs:118`) |
| 5.2 The Trend Follower only | No Diversifier row, no call for it, no fixture packet (`R/main.mjs:367`, `R/main.mjs:507`) |
| 5.3 The counts | A table of their own beside the go (`R/pins.mjs:153`): T1 3, T2 1, T3 0, T4 6, T5 4, T6 6, T7 3, T8 3, T9 0. A round that is not in it takes three a code of both families (`R/practice.mjs:45`) |
| 5.4 A short group | Refused before the first call, with the go and without it, by name and by how many it holds (`R/main.mjs:506`) |
| 5.5 No trial | None, and the page says so in one line (`R/counts.mjs:326`). `trial.mjs` and `judge.mjs` are untouched |
| 5. The free check | Ends "Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-4". **It needs `--round 4`**: with no round named the command checks round 1, as it did for rounds 2 and 3 |
| 6. What stays | The packet, the judge's words, the trial, the packs and the sitting's empty pin table are as they were. Nothing else under `scripts/experiments` was touched |

Seven older test rows held a word that is now on the list. Five say the same thing in another word, and two, whose very word is "thus", stand on a Diversifier's packet.

## 3. Versions and hashes

| | Before (`d3a6c804a`) | After (`aded206f1`) |
|---|---|---|
| The checks | `archetype-sentence-checks/5` | `archetype-sentence-checks/6` |
| Prompt, Trend Follower | `archetype-sentence/1:37212a14843c` | `archetype-sentence/1:c8cc14edbed9` |
| Prompt, Diversifier | `archetype-sentence/1:c8970251306f` | the same |
| Packet | `archetype-sentence-packet/2` | the same |
| Judge's words | `archetype-sentence-judge/1:7b90a7729d94` | the same |
| Sentence folder's files | `1f2b154c3a874883914fcf09a341d9e3148fcc846dd7aebf979ab07f607006f9` | `3b52fc7d5e99551c4de5c3b6cc738497e2caed256afc8801b05ab2fae412bf28` |
| Runner folder's files | `e08ec7adb7846d208050b28c67efe67de7e493df8606daf5e184452af2fcfdc0` | `20aa67b7fcf70e5843cbd2ba27d170530e0e19dc68899a98326a32e2acaa1719` |
| `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` | the same |

Held by a test at today's value: both prompt versions (`S/prompt.test.js:384`), both approved texts, `SYSTEM_LINES`, and the judge's version (`R/sitting.test.js:110`).

## 4. The page's table, as it came out

Each sentence whole, on all 14 made-up Trend Follower packets and all 8 of the Diversifier.

| Sentence ends | Page says | Trend Follower | Diversifier |
|---|---|---|---|
| "…above its 20-day average, so the dip is over." | `follows` | refused on 14 of 14, `follows` | check not run, 0 of 8 |
| "…times its usual, which means the move has help." | `follows` | refused on 14 of 14, `follows` | check not run, 0 of 8 |
| "…on volume too light for a breakout." | `judges` | refused on 14 of 14, `judges` | check not run, 0 of 8 |
| "…just above my limit." | `judges` | refused on 14 of 14, `judges` | check not run, 0 of 8 |
| "…times its usual, short of what a breakout needs at least." | passes | not refused for it, 0 of 14 | 0 of 8 |
| "…above its 20-day average, though only its 50-day average is rising." | passes | not refused for it, 0 of 14 | 0 of 8 |
| "also", "showroom", "justify", "toolkit" | passes | not refused for it, 0 of 14 | 0 of 8 |

On the Trend Follower's pullback packet the last three pass whole. A Diversifier's packet refuses some of these sentences for a number that is not in it, as it did before.

Old checks against new ones, over 1,037 sentences:

| Family | Packets | Answers compared | Moved | How |
|---|---|---|---|---|
| Diversifier | 15 | 15,555 | 0 | the whole result, every field |
| Trend Follower | 22 | 22,814 | 3,410 | each only gained `own_conclusion`, last; no earlier refusal changed |

## 5. Round 4's deal, on made-up rows

On the made-up night of 15 stocks a row:

| Code | Rows of the night | Taken by round 4 |
|---|---|---|
| T1 | 15 | 3 |
| T2 | 30 | 1 |
| T3 | 30 | 0 |
| T4 | 15 | 6 |
| T5 | 45 | 4 |
| T6 | 30 | 6 |
| T7 | 15 | 3 |
| T8 | 15 | 3 |
| T9 | 15 | 0 |

- 26 sentence calls, all the Trend Follower's, on 26 stocks, none of them a stock of rounds 1 to 3.
- With 14 stocks a row `T4` can give 5 of its 6, and the run stops before a call: "practice round 4 cannot be dealt whole: tf1 T4 holds 14 rows and can give 5 of the 6 asked (a stock an earlier round took is passed over)".
- Rounds 1 to 3: the deals of eight made-up nights, the trials and the fixtures are byte for byte those of `main`. One hash over 951 dealt cases of nine nights, taken on `main`'s code, is held by a test (`R/practice.test.js:175`). A reader compared 4,092 more deals over 341 nights, with no difference.
- The trial's thirty sentences are filled on each of rounds 1 to 3, and the checks refuse none of them (`R/practice.test.js:187`).

**Not known:** whether the real practice night holds enough rows for round 4. The saved prices were not opened. The free check says so before anything is spent.

## 6. The review

The branch touches 14 files, so the review of `docs/BUILD_RULES.md` applied in place of the one reader's look: once, with one round of mends. Four fresh Sonnet 5.6 readers (the letter, the runner, the tests, what must not have moved), each on a `git archive` copy of its own, then two fresh refuters on two more copies. None used the built-in advisor.

**15 findings, 14 CONFIRMED, 1 REFUTED. No blocker.** Two readers found the first one.

| # | Finding | Graded | Verdict | What was done |
|---|---|---|---|---|
| A1, C1 | No test held the judge's version at today's value, which section 7 asks for | should fix | CONFIRMED | A row in `R/sitting.test.js:110` (`judge.test.js` is not a file the page allows) |
| B1 | With a round 4 page already there, the refusal pointed at a next round's trial | minor | CONFIRMED | Said only where the next round has a trial (`R/main.mjs:462`), with a row |
| B2 | `facts` says both texts must be approved, and round 4 needs one | minor | REFUTED | None. Both texts share one flag, so the line cannot be false |
| B3 | A stopped practice page speaks of finishing a "sitting" | minor | CONFIRMED | Left: it was there before this build. See section 8 |
| B4, D1 | `run.mjs` and `where.mjs` still name rounds 1 to 3 | note | CONFIRMED | Left: the page does not allow those files. See section 8 |
| B5 | One judge: if it cannot be reached the round goes almost unread | note | CONFIRMED | Left as a limit. One comment put right |
| C2 | No row held that the checks refuse no sentence of the trial in rounds 1 to 3 | minor | CONFIRMED | A row (`R/practice.test.js:187`) |
| C3 | A cost pattern was widened further than it had to be | minor; refuter: note | CONFIRMED | Tight again |
| C4 | No row held round 4's words on the `facts` line | minor | CONFIRMED | The line is written out in the `facts` row |
| C5 | A row named the folding and passed without it | minor; refuter: note | CONFIRMED | The row now needs it |
| C6 | A header miscounted the older rows that changed | note | CONFIRMED | Put right |
| C7 | A row on word forms was looser than its title | note | CONFIRMED | The endings are written out |
| D2, D3, D4 | Three comments said less or more than the code does | note | CONFIRMED | Put right |

Two further notes asked for this review and this record, and are met by them.

## 7. Planted faults

27 faults were put into the final code (`aded206f1`) one at a time, on two `git archive` trees of their own, and taken out again by writing the line back. **26 were caught by a test, all of the page's six among them. One was not**, and it is a written limit (section 8, number 8). Afterwards the files the faults touch were the commit's again, by hash.

| The page's six | Rows red |
|---|---|
| The check runs for the Diversifier too | 11 |
| A listed word taken off: "thereby"; then "enough" | 4; 5 |
| "only" put on the list | 9 |
| The block reaches the Diversifier's prompt | 4 |
| Round 4 calls a Diversifier's row: through its table; then through the runner | 6; 2 |
| Round 4 deals a stock an earlier round took: not passed over; then dealt as a first round | 5; 5 |

| Thirteen others | Rows red |
|---|---|
| The check reads the sentence before it is folded | 2 |
| The two categories swapped | 20 |
| The checks' version left at `/5` | 3 |
| One letter of the Diversifier's approved text | 5 |
| The block put before the text it follows | 5 |
| A code round 4 does not name gives three rows | 2 |
| Round 4 takes five of `T4` | 4 |
| Rounds 1 to 3 take four a code | 10 |
| A short group is let through | 1 |
| Round 4 read by both judges | 1 |
| Round 4 calls the made-up fixture packets | 1 |
| The page's line on the trial is gone | 1 |
| A sitting's page says there was no trial | 1 |

Five more, one against each row the review's mends added, and one beside them:

| Fault | Rows red |
|---|---|
| One word of the judge's prompt changes | 1 |
| The check also refuses a sentence of the planted-fault trial | 1 |
| The `facts` line loses its words on round 4's missing packets and trial | 1 |
| Round 4's refusal over a page already there points at a next round | 1 |
| Round 3's refusal over a page already there points at round 4's trial | **0, not caught** |

The second of them was first aimed at a sentence that the made-up rounds fill on a Diversifier's packet, where the check does not run, and nothing went red. Aimed at one that lands on the Trend Follower it was caught. To be sure of the rest, all 33 sentence patterns of the trial were filled on every packet of rounds 1 to 3: 13,288 fillings (some of them the same sentence), none refused by the checks.

One row is left out of the counts of the first 22: the folder's import guard also went red in most runs, over the battery's own result files in the tree, and says nothing on a fault.

## 8. Limits, and what is left

Written limits of the check, as the page asks. They are not to mend:

1. A conclusion in words that are not on the list is not caught.
2. A good sentence that holds a listed word is refused. The round counts it.

Found on the way:

3. **The two words "thereby" and "accordingly" are on the list and not in the prompt's block.** The model is not told of them. Left as the page wrote both.
4. **The block asks for more than the check holds.** That code's verdict is not said again, and that the target is never called "that many times the stop", are asked and not checked.
5. **One judge, and no trial before it.** If the judge fails three calls in a row it is asked no more, and the round still finishes with its other sentences unread. The screen and the page say so.
6. **Stale help text:** `R/run.mjs:12`, `R/run.mjs:16` and `R/where.mjs:193` name rounds 1 to 3 only, and `R/run.mjs:33` says every practice round writes `trial.json`. The command takes `--round 4`.
7. **A stopped practice round's page** says "a stopped sitting" may be finished (`R/counts.mjs:345`). A practice round cannot be. The words are older than this build, and every round's page has them.
8. **No test holds one half of a refusal's wording.** If a round 3 page is already there, the refusal must not point at round 4 for a trial, since round 4 has none. The code does this right (`R/main.mjs:462`), and no test would notice if it stopped. It is words on a screen before anything is spent. Found after the one round of mends, so it is written here and not mended.

Not done, as the page says: the sitting's pin table is empty.

## 9. Verification

All on `aded206f1`, the last commit that changes code. Only this record came after it.

| Check | Result |
|---|---|
| Full suite, Linux, Node 20.20.2, UTC, 8 workers, once | 72,329 passed, **1 failed**, 231 skipped, of 72,561 rows in 2,206 files |
| The one that failed, alone, three times | 24 of 24 each time. It is `api/_utils/gemmaClient.test.js`, "abort DURING BODY READ", a timing row this branch does not touch. Other chats were at work on the machine |
| The two folders' own tests, in that suite | 1,395 passed, 0 failed |
| Lint gate | passes |
| Production build (`vite build`) | passes |
| Merge with `main` | `main` still stands at `d3a6c804a`, the commit this was cut from. No open pull request shares a file with this branch |

Not checked: the real saved prices, the packs, a real model or a real judge. The runner was run only on made-up rows, as its own tests do.
