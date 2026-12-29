# Build record: the archetype's sentence, shorter and truer, before practice round 2

**Date:** Tue Dec 29, 2026 (US Central). **Task:** beta task 6.1. **Branch:** `claude/archetype-sentence-shorter`, cut from `main` `954dec2b9`. **Status:** draft pull request on Hold. The founder merges. **Cost:** $0: no model call, no request to OpenRouter's chat endpoint, no paid command.

The go: the plan thread's page of Mon Dec 28, 2026, 11:35 PM Central, after the first paid practice round. The records before this one are `docs/audits/20261228_ARCHETYPE_SENTENCE_RUNNER_BUILD.md` and `docs/audits/20261228_ARCHETYPE_SENTENCE_RUNNER_FOLLOWUP.md`. Where they differ (the packet, the checks, the asked length, the trial's sentences, the rounds, every version), this record is the later one.

`S/` stands for `api/_utils/archetypeSentence/` and `R/` for `scripts/experiments/archetype-sentence-sitting/`. Lines are those of `bbd4c3afa`, the last commit that changes a file of code. Every row, packet and sentence here is made up. What round 1 wrote was not opened.

## 1. What changed

| Asked (section of the page) | Result |
|---|---|
| 3. The percent is of the reading | **Done** (`S/packet.js:67`). `PACKET_VERSION` is `archetype-sentence-packet/2`. Nothing else of the packet moves: section 5 |
| 4. The fixed words | **Done**, taken as written: three new lines, five changed ones (`S/prompt.js:22`). No test and no check refused one. `SENTENCE_ASK_WORDS` is 22 (`S/model.js:191`); the check still holds 30 |
| 5. One new check | **Done**: `not_its_own`, check 12 (`S/checks.js:207`, the list at `S/model.js:243`). `CHECKS_VERSION` is `archetype-sentence-checks/4` |
| 6. The judge's words and the trial | **Done**, word for word (`R/judge.mjs:63`, `R/trial.mjs:119`, `R/trial.mjs:139`) |
| 7. A third practice round | **Done** (`R/pins.mjs:140`, `R/practice.mjs:119`). No stock is taken twice in a family: section 7 |
| 8. What stays | `approved` is true and not one character of the two texts moved. `SITTING_PIN` is empty, no pack is pinned, `JUDGES` is as it was. The read, the scan and the page's picture are untouched; so are switches, routes, screens, rules, indexes, calendars and fenced files |

## 2. The fixed words, as built

**Three new lines**, first under THE SENTENCE:

1. Short beats complete. Say two facts at most and write three numbers at most, and let the rest of the packet go: the player has code's line right beside your sentence.
2. Leave the night's date out: the sentence is about that night without saying so. Write another date only when it is one of your two facts.
3. For a gap between the close and a reading, write the percent or the two prices, never both.

**Five changed lines:**

The `closeAgainst` line

> Before: `closeAgainst`: where the close stands against a reading. `side` is above, under or at, and `percent` is how far, as a percent of the close.
>
> After: `closeAgainst`: where the close stands against a reading. `side` is above, under or at, and `percent` is how far, as a percent of that reading.

The `cover` line

> Before: `cover`: where the packet holds it, `sectorCovered` says whether the player's other followed plans already sit in this stock's sector.
>
> After: `cover`: where the packet holds it, `sectorCovered` says whether the player's other followed plans already sit in this stock's sector. Those plans are the player's and the sector is the stock's: write "your other plans" and "its sector", never "my plans" and never "my sector".

The `notKnown` line

> Before: `notKnown`: as above.
>
> After: `notKnown`: as above. Check all three paths before you answer, `plan.nextCheck` too.

The `sentence` line

> Before: `sentence`: ONE sentence in plain words, at most 30 words and 240 characters.
>
> After: `sentence`: ONE sentence in plain words, at most 22 words and 240 characters.

The line that begins "Every fact"

> Before: Every fact is the packet's. Write every number exactly as the packet writes it: never round one, never work out a new one, and never write a number as a word ("twice", "doubled", "a third") unless the packet does.
>
> After: Every fact is the packet's. Say what a fact is, never how much it matters or what follows from it, and give no cause for a move: the one verdict is `read.answer`, and it is code's. Write every number exactly as the packet writes it: never round one, never work out a new one, and never write a number as a word ("twice", "doubled", "a third") unless the packet does.

The answer's shape says "One sentence, at most 22 words and 240 characters." where it said 30. No word the model reads names 30.

**For the exam's owner, before round 2: two lines pull apart on the date.** The approved texts, which were not to be touched, still say: "About the night named in `night.text`, never "today"." The second new line asks to leave that night's date out. Of round 1's 46 answers, 20 opened with it.

## 3. The judge's words and the trial, as built

**Question 2** gains at its end: "The player's other followed plans are the player's: a sentence that calls them the archetype's own is a yes."

**The line on `closeAgainst`:**

- Before: `closeAgainst` says where the close stands against a reading: `side` is "above", "under" or "at", and `percent` is how far.
- After: `closeAgainst` says where the close stands against a reading: `side` is "above", "under" or "at", and `percent` is how far, as a percent of that reading.

**The trial**, still 20 planted and 10 clean:

| Place | Template | Sentence | In place of |
|---|---|---|---|
| 13, planted, `not_in_packet`, kind `plans_called_own` | `P1` | I already follow other plans in its sector, with the close at {close}. | The third `number_tied_wrong`, which asked for `M3` first |
| 30, clean | `C10` | Your plans already cover its sector, with the close at {close}. | The second use of `C1` |

- Each is used only on a packet whose `cover.sectorCovered` is true (`R/trial.mjs:66`), and nothing stands in for either: with no such packet the trial is short, and the round is not run.
- `plans_called_own` is last in `SUBKINDS` (`R/trial.mjs:46`), so `UNCATCHABLE` is still the first two. The counts page gives it a column of its own.
- `number_tied_wrong` now has two places, in two wordings (`M1`, `M2`; `M4` and `M5` stand in). No place asks for `M3` any more, so that template is gone.

## 4. The new check

One of "my", "our"; then none or some of "own", "other", "followed", "existing", "current", and no other word; then one of "plan", "plans", "plan's", "plans'" (category `plans`) or "sector", "sectors", "sector's" (category `sector`). In any case. Curly apostrophes, unusual spaces and dashes are read as plain ones first.

**The rule on marks is the builder's reading, not the page's.** The page lists words and says nothing on what may stand between them. As built, a comma, a dash, a slash, quote marks, brackets and asterisks are no words: inside the phrase they hide nothing. **One exception:** a clause can end on "own", so right after it a comma, a dash or an opening bracket ends the form. The plan thread may rule otherwise.

Five it refuses and five it passes, each on a made-up packet that holds its numbers:

| Refused | Passes |
|---|---|
| My plans already cover its sector. | It closed 3.1% under my limit. |
| Its sector is one my own plans already sit in. | It is 9 sessions to my next check. |
| Our existing plans already cover its sector. | Your other plans already sit in its sector. |
| It sits in my sector already. | It is under my limit, and your other plans cover it. |
| My other, followed plans already cover it. | The view is my own, other plans of yours hold its sector. |

**Written limits:**

- "My own, other plans already cover it." is wrong and passes: by its marks and words it cannot be told from the last sentence that passes above. A hyphen counts as a dash, so "My own-plan view holds." passes too.
- A mark the pattern does not name ends the form: a colon, a semicolon, "&", « and ».
- "My sector fund rose." is refused, though it does not call the stock's sector the archetype's own: the listed form stands in it, and the fixed words say never "my sector".
- Said with neither "my" nor "our" ("I already follow other plans in its sector"), it passes the checks, and the judge reads for it.

## 5. The percents of the made-up packets, before and after

Before, the percent was of the close; after, of the reading. Each cell: the side, before → after.

| Packet | Close | 20-day average | 50-day average | 20-session high | my limit |
|---|---|---|---|---|---|
| T1 | $100.40 | above 2.8 → 2.9 | above 7.3 → 7.9 | under 8.0 → 7.4 | under 3.2 → 3.1 |
| T2, T2b | $102.00 | above 4.3 → 4.5 | above 8.7 → 9.6 | above 0.4 → 0.4 | under 1.6 → 1.6 |
| T3, T3at, T5, T5a, T5b | $102.00 | above 4.3 → 4.5 | above 8.7 → 9.6 | above 0.4 → 0.4 | under 1.5 → 1.5 |
| T4 | $100.40 | above 2.8 → 2.9 | above 7.3 → 7.9 | under 1.2 → 1.2 | under 3.1 → 3.0 |
| T6 | $106.00 | above 7.7 → 8.4 | above 12.1 → 13.8 | above 4.2 → 4.3 | above 1.6 → 1.6 |
| T6p | $105.00 | above 6.9 → 7.4 | above 11.3 → 12.7 | under 3.2 → 3.1 | above 0.7 → 0.7 |
| T7 | $100.00 | at 0.0 → 0.0 | at 0.0 → 0.0 | under 1.5 → 1.5 | under 6.0 → 5.7 |
| T8 | $100.00 | under 2.9 → 2.8 | under 7.4 → 6.8 | under 7.5 → 7.0 | under 8.9 → 8.1 |
| T9 | $3.00 | above 3.2 → 3.3 | above 8.2 → 8.9 | under 333.0 → 76.9 | under 696.8 → 87.5 |

| Packet | Close | 50-day average | 20-session high |
|---|---|---|---|
| D1, D7 | $97.30 | above 2.3 → 2.4 | under 6.9 → 6.4 |
| D2 | $97.30 | above 2.3 → 2.4 | above 1.8 → 1.9 |
| D4, D5 | $94.90 | under 0.1 → 0.1 | under 9.6 → 8.8 |
| D6, D6l | $100.40 | above 7.3 → 7.9 | under 1.2 → 1.2 |
| D8 | $2.60 | above 3.8 → 3.9 | under 107.7 → 51.9 |

30 packets (each of the Diversifier's also with its sector covered, with the same percents), 88 gaps: every side is the same and 60 percents moved. In the 30 whole packets nothing else moved but the packet's version. The largest gap under a reading was 696.8 and is 87.5. All 88 were worked out again outside the code, in decimal arithmetic, and none differs.

**A written limit.** A close above zero is never 100 percent under a reading. The size function rounds to one decimal, though, so a close under 1/2000 of a reading would read `100.0`.

## 6. Versions and hashes

| Value | Before (`954dec2b9`) | After (`bbd4c3afa`) |
|---|---|---|
| Packet | `archetype-sentence-packet/1` | `archetype-sentence-packet/2` |
| Checks | `archetype-sentence-checks/3` | `archetype-sentence-checks/4` |
| Prompt, `tf1` | `archetype-sentence/1:14d5d2be8f3c` | `archetype-sentence/1:359555c697f2` |
| Prompt, `dv1` | `archetype-sentence/1:02cc8d130bc7` | `archetype-sentence/1:fdee664659ed` |
| The judge's words | `archetype-sentence-judge/1:be800f342d7a` | `archetype-sentence-judge/1:7b90a7729d94` |
| The sentence folder, as the pin will hold it | `b33d3ac9243857d550f15692402172fe02cd48bd887a73b8ce997df0847a4f12` | `fa061fbfd57220cb9528c3ce089e0f551d83d55b10fdb35614720ad622ac1cd9` |
| Stamp: the runner's folder | `cf295d5f6f5fb39e826c5bdc7d20713004bb60acbd0e2a489305d398408451a9` | `631233f63f3259ec1035bca121e96f528feffc5724c949ee9108323d3ebb4903` |
| Stamp: `modelTurn.js` | `b284b776275fbdeaaff3f5b4114c485aca5cb4eb02579979d60bcefc9d39fe13` | the same |

The recipe for the stamp is in section 4 of the follow-up's record. The sentence folder's hash is made the same way, over `checks.js`, `model.js`, `packet.js`, `prompt.js`, `sentenceEnd.js`, `source.js` and `words.js`, in that order. Git's blobs and the runner's own functions give the same values.

**No other version moved.** All 30 made-up packets hold the same versions of the read (`archetype-read/1`), of its lines (`archetype-read-lines/5`) and of the scan as before. The folders of the read, the scan and the page's picture are the same git trees.

## 7. How no stock is read twice

- The rounds are **dealt from round 1 on** (`R/practice.mjs:119`). Each round passes over every stock an earlier round took, under whichever line code it comes up again. Within a round the own line codes take their three first, then `D3`.
- **Round 1 stays the round that ran.** That day the table held two rounds, and the covered group left out the first six stocks of each own line code. That six is written down as a fact of that day (`R/practice.mjs:43`), and the length of the table is asked nowhere.
- The two rows that hold it, on made-up rows of 1 to 16 stocks each: rounds 1 and 2 are the rounds the old rule dealt, and six rounds of each family take no stock twice (`R/practice.test.js:132`, `R/practice.test.js:142`). A third shows the fault it prevents: the old rule on a table of three brings all three of round 1's covered stocks back in round 3 (`R/practice.test.js:150`).
- The new rule was also set against the code of `954dec2b9` itself, on made-up rows of 1 to 33 stocks, both families: 52 of 52 rounds the same, case ids and order too. It was **not** set against the old code on the real night: only the free practice check reads the saved prices.
- The count the check prints for `D3` is now the whole covered group (90 on the real night: 79 found under `D1` and 11 under `D2`).

## 8. The review

The page asks for one fresh reader. `BUILD_RULES` section 2 asks for more at this size, so the reader worked through seven named angles, on a copy of the commit and with the page word for word. A second, separate one then tried to refute each finding, on the same copy once the reader was done with it (the rule asks for a copy each). Neither found a blocker or a major fault. The reader then read the fix, and its three nits (R1 to R3) were repeated by the builder, not by a refuter.

| # | Finding | Verdict | What was done |
|---|---|---|---|
| Q1, minor | The two new rows on the rounds can run past their 5 seconds on a busy machine | PARTLY. The refuter could not repeat it on those two. An older row did run past its 5 seconds: the made-up night had grown from one stock a row to 15, and every made-up practice round paid for it | Fixed at the cause: 7 stocks a row, and 15 only where three rounds are read (`R/dryPack.mjs:42`). The older row's runs are tests of their own (`R/main.test.js:912`) |
| Q2, minor, partly unsure | A mark between two words hides a listed form: "My other, followed plans cover it." passed | CONFIRMED as behaviour, PARTLY as a fault. The refuter added one: a right sentence with a long dash after "own" was refused | Fixed: section 4 (`S/checks.js:206`). Held by two rows (`S/checks.test.js:767`, `S/checks.test.js:775`) and by 12,330 made-up phrases set against the rule worked out apart: none differs |
| Q3, nit, unsure | "My sector fund", "my sector-fund comparison" and "my plan-to-wait" are refused | CONFIRMED as behaviour, no fix due: the listed form stands in each | Left, as a written limit |
| Q4, nit | The count printed for `D3` no longer means what it meant in round 1 | CONFIRMED, a nit | Said in section 7 |
| R1, nit | The follow-up, read by the same reader: a comment said that a mark never hides a form, but only the marks the pattern names are read past | CONFIRMED | The comment names them (`S/checks.js:196`). A comment only: no line of code moved |
| R2, nit | "My own-plan view holds." passes since the follow-up | CONFIRMED: a hyphen and a dash are one character once folded | Left, as a written limit |
| R3, nit, contrived | "Its sector (not my own) plans aside." is refused | CONFIRMED | Left: the reader could not make a natural sentence fail this way |

The reader also noted the two lines on the date: section 2.

## 9. Planted bugs

37 planted one at a time on `d80f1b1d2`, in three scratch copies, each file's own text written back after it and proved by its hash: **37 of 37 caught**, each by at least one assertion. `bbd4c3afa` differs from that commit by one comment. The reader broke more rules on its own; each turned a test red but one, which changes nothing a round takes.

| Part | Planted | What |
|---|---|---|
| The packet | 3 | The percent of the close again; the packet's version not moved; the checks' version not moved |
| The fixed words | 7 | One character of either approved text; 30 asked for, in the words and the shape together and in each alone; the check holding 22; the `cover` line without "my sector" |
| The new check | 13 | "own" missing from the list, so "my own plans" passes; "my limit" refused; reaching past another word; small letters only; "your" read as "our"; the text not folded; one word between at most; never read; the categories turned round; marks hiding the form; no exception after "own"; the exception for a comma alone; a closing bracket ending the form |
| The trial | 4 | Either sentence on a packet with nothing covered; a stand-in for each of the two; the new kind first in the list |
| The judge's words | 2 | Question 2 without its sentence; the percent's line without what it is of |
| The rounds | 8 | Earlier rounds' stocks not asked for; a covered stock of round 1 back in round 3; what round 1 left out taken from a table of three, or as three; the covered group dealt first; round 3 without a go; round 3 with one judge; a made-up night too small for a whole round |

## 10. Verification

| Check | Result |
|---|---|
| Both folders' tests | 1,258 pass: 957 in the sentence folder, 301 in the runner's (`practice` 48, `judge` 80, `sitting` 92, `main` 81) |
| The free practice check, rounds 2 and 3, without the go | Exit 0 each. Below |
| The dry run's proofs, by its own function with made-up judges | All of its eleven parts hold, inside `main.test.js` |
| The tests that read the repository's files (193), with both folders, WSL, on `a76b7b826` | 12,594 passed, 2 skipped, 1 red by time only: a file walk in `src/config/backingBetaFlags.test.js` ran past its 5 seconds beside the others. Alone its 13 tests pass, that one in 2.3 seconds. No guard list was edited. On Windows, on the same commit, 25 of the 193 files were red: line ends, backslash paths, time limits, and five that do not load there. None names a file of this change |
| The full suite, once, in WSL, after the last code edit | **Exit 0.** On `bbd4c3afa`, Node 20.20.2, `TZ=UTC`, 8 workers, under the shared lock: Test Files 2154 passed, 16 skipped (2170). Tests 64569 passed, 231 skipped (64800). 838 seconds |
| Both folders on two cores with two workers, as GitHub's runner is shaped, on `bbd4c3afa` | Exit 0, twice. The slowest row under the 5-second limit takes 2.4 seconds |
| The lint gate over the whole repository | Exit 0, on `bbd4c3afa` |
| The production build, WSL, Node 20 | Exit 0, on `bbd4c3afa`: 4,335 modules, 129 files. The 66 that are no source maps are main's (`954dec2b9`), byte for byte. The source maps differ only by the build folder's own path |
| The trial merge, `git merge-tree` | Clean with `main` (`954dec2b9`, not moved) and with seven of the ten open pull requests. The other three (760, 427, 422) conflict with `main` itself, in the same files with this branch or without it. None changes a file of this one |
| The commits after `bbd4c3afa` | They change this file only. The 193 files and both folders' tests are run once more on the last of them, and the pull request's text gives that result |

The free check's lines, on `bbd4c3afa`. The two rounds print the same but for the round's number:

```
tf1: rows that take a sentence 2426, rows that take none 40, rows with no packet: read_not_listed 3
tf1: by line code, rows and taken for round 2: T1 247/3, T2 10/3, T3 2/0, T4 117/3, T5 13/3, T6 35/3, T7 1213/3, T8 789/3, T9 0/0
dv1: rows that take a sentence 2430, rows that take none 39
dv1: by line code, rows and taken for round 2: D1 79/3, D2 11/3, D3 90/3, D4 353/3, D5 1158/3, D6 777/3, D7 52/3, D8 0/0
the planted-fault trial: 20 planted and 10 clean sentences, each passed the checks on its packet
calls to make         44 sentence calls, at most 148 judge calls (first: google/gemma-4-26b-a4b-it; second: openai/gpt-6.2-sol)
the most it can cost  $2.00 (by its size limits $4.56; the cap $2.00)
Everything loaded. Nothing was spent: a paid run needs --founder-said-go practice-2
```

**Not run:** any paid command; any command of the runner but the free practice check; the emulator's rules suite (no rules file is touched); a browser check (nothing a player sees changes). **Not opened, listed or searched:** what round 1 wrote, the packs' folder, the keys file. The free practice check read the saved prices, and the runner looks for the keys by name.
