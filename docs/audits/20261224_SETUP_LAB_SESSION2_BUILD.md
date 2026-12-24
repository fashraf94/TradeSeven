# The offline setup lab, session 2: build record

Date: 23 December 2026 (the prompt names this file for the 24th; the work was done on the 23rd). Branch `claude/setup-lab`, with `origin/main` merged in after PR #1227 landed there (the merge changes no file of the lab). Session 1's record: `docs/audits/20261223_SETUP_LAB_SESSION1_BUILD.md`. Review record: `docs/audits/20261224_SETUP_LAB_SESSION2_REVIEW.md`.

## Verdict

| Question | Answer |
|---|---|
| Built as the prompt writes it? | Yes. Three questions for the founder, below; none stopped the build |
| A variant | A card with **one field changed**, saved as a new version that names its parent. Anything else is refused |
| The variant sheet | Counts only: the parent's fires, the variant's, gained, lost, nights and stocks moved |
| The three worked examples | Run on the real prices; their sheets are below |
| The suggestion form | Validated, run as a variant, and **never a rule change**: nothing in the lab writes to the product's rule sets, and a test holds it |
| The memory of what was tried | One small file in the lab, `tried.json`: 3 entries, each with its sheet's counts and its date |
| Outcomes (returns, endings, wins) | None, anywhere |
| Product files changed | None in this session. Session 1 added the lab's one door to two guard test lists outside the lab; that question for the founder is still open (session 1's record, question 1) |
| Session 1's parity numbers on the final code | Unchanged. Both checks were run again after the review's fixes and their result files are the same as session 1's, byte for byte. Against the scan's rows: 0 differences (breakout 681 = 681, pullback 44,998 = 44,998). Against Astra's count: 1,574 card-nights differ, each explained; unexplained: 0. Independence: 8,157 = 8,157 |
| Cost | $0 |
| Review | One fresh read-only session on Sonnet 5.6, with planted bugs: no blocker; 21 findings, all dealt with (18 fixed, 2 part fixed with the rest written down as a limit, 1 a question for the founder). One more fault was found after the review by the lab's own tests on Linux, and fixed |
| Full suite, in WSL | **Green** on the merged commit `a7d8cf327`, on a quiet machine: 2,004 files, 52,644 rows, 52,413 passed, 231 skipped, 0 failed. It ran twice in this session: the first run, while another chat's mutation jobs loaded the machine, had 3 rows time out in files this branch does not touch; each of those files then passed alone three times |

## Questions for the founder

**1. "Hold for two closes above its level": which level, and what must the first close be?**
I built it with the level fixed where it stood before the first of the two closes: last night's close and tonight's close are both at or above the 20-session high as it stood before last night. The other reading is a moving level: each of the two nights is a breakout close in its own right, against the high as it stood that night. The second is stricter (the first close raises the high the second has to clear). Both can be written in the form; the sheet below is the first. "At or above" follows the parent card, which fires on a close at or above its level.

One consequence of "one field", which the review also raised: the trend, the stretch and the volume tests stay on the night the card fires, which is now the second close. So the first of the two closes need not have been a night the parent card fires on (its volume may have been ordinary). That is why the sheet below gains 231 fires as well as losing 618. Asking the first close to be a full breakout night is a second change, so a second variant.

**2. "Close above a long average": how long?**
I used 200 sessions. The file holds 243 nights, so a 200-session average is known only on about the last 44; on every earlier night the variant "could not be judged", and the sheet says so: of the 37,754 fires lost, the variant said "no" on 1,194 and could not be judged on 36,560. A shorter "long" average (100 or 150 sessions) can be tried as a further variant in one command each.

**3. "The sector fund among the top three of the 11": funds level with each other share the better place.**
So "top three" can hold four funds on a night when two are exactly level. Exact ties on a 20-session move are rare. Say if the worse place should be used instead.

## What was built

All under `scripts/experiments/setup-lab/`.

| File | What it is |
|---|---|
| `variants.mjs` | Makes a variant from a parent card and one change; makes the variant sheet; says what idea a change is |
| `suggestion.mjs` | The suggestion form and its validator |
| `tried.mjs` | The memory of what was tried, and the terminal command that runs a variant or a suggestion |
| `tried.json` | The memory itself: every variant run on the whole input, with its sheet's counts and its date |
| `cards/variants.json` | The variants themselves, each naming its parent |
| `examples/*.json` | The three worked examples and one example suggestion, as a person would write them |
| `variants.test.js`, `suggestion.test.js`, `memory.test.js` | 180 test rows |

Three of session 1's files changed in this session, all after the review: `cards.mjs` (a card now carries one line saying what it asks, written one way whatever its labels; a factor written as `null` is refused), `run.mjs` (where the commands may write; a stock name the input does not hold is refused) and `lab.guard.test.js` (the fence). No card fires anywhere it did not before: see "Session 1's parity numbers on the final code" below.

**One fault found after the review, by the lab's own tests on Linux, and fixed.** The check that the memory is written only to the lab's own two files looked at a path after resolving it. Windows and Linux resolve a path written with two leading slashes differently, so Linux let through a path that Windows refused. The check now reads the path as written, on both systems (`tried.mjs`, `assertOwn`); the row that found it now also carries two paths that tell the two readings apart on Windows.

**A. A variant.** The one field is named by its path in the card: a place in the conditions, a reading, the levels rule, or the card's own window of sessions. A change may bring new readings under new names (a new condition usually needs one), and a reading the changed card no longer uses is dropped. The variant gets the next version number, names its parent, records the change and is "untested". The record of a change holds the field, its old and new value, the readings added and dropped, and, when a reading was changed, the conditions that read it (so a change that moves three conditions says so). The variant keeps its parent's name; its description says which version it was made from and which field changed, and then gives the parent's own sentence as the parent's.

Refused, each with a line a person can act on:

- the whole list of conditions or readings at once, or a list as the new value;
- a new value equal to the old;
- a change that leaves the card asking exactly what its parent asks (a label, an order inside a group, a default written out): that would be a new version of the same card;
- `null`, except to take a condition out of a list or to clear the levels rule or the window (anywhere else the card form would have read it as "left out" while the record said "null");
- a new reading under a name the parent already uses, or under a name that is no name.

**The variant sheet.** On the same input: the parent's fires and the variant's; fires on both; fires gained (and whether the parent said "no" there or could not be judged) and lost (likewise for the variant); the nights and the stocks on which anything moved; how often each could not be judged; each card's independent fires; and the idea in one line. It ends: "These are counts of where two cards fire. Nothing here says which is the better card."

**C. The suggestion form.** A JSON document: the card and its version, the one field, its old and new value, a reason from a short fixed list, and the plans or cases that prompted it. The fixed reasons: `fired_too_early`, `fired_too_late`, `fired_too_often`, `fired_too_rarely`, `missed_a_condition`, `one_condition_too_many`, `worth_a_look`. What prompted it is a kind (`plan` or `case`) and an id; an id is letters and digits with `-`, `_`, `.` or `:` between them, never a sentence, so no words about what a price did can ride into the memory on it. The validator checks that the old value is what the card really has there (and that it is `null` where the card has nothing written), so a suggestion written against a card that has since changed is refused. A suggestion is run exactly as a variant is. It is never a rule change: the lab's only writes are its own two files (`tried.json`, `cards/variants.json`) and the output folder given on the command line, which must be outside the repository and outside every other checkout of one. A test lists every write call in the lab's code, by file, and fails on one more.

**D. The memory.** One entry per variant run on the whole input: the date (given on the command line; the lab reads no clock, and a day that does not exist is refused), the idea, the parent and variant versions, the change, the reason and what prompted it when it came as a suggestion, the lab version, the input's SHA-256, and the sheet's counts. The counts keep fires lost because the variant said "no" apart from fires lost because it could not be judged, and the same for fires gained.

An **idea** is what the change takes out of what the card asks and what it puts in, written the lab's one way. It does not depend on the path, the labels, the names a card gives its readings, or which version the change was made of. So the same condition suggested again under another label, or against a later version, is seen as the same idea; and one path that names two different conditions in two versions is two ideas. Running an idea that was tried before says so, with the day, the versions, the input and the counts of each earlier run. The same run recorded twice (one day, one input, the same counts) is kept once. A run on a part of the stocks is never recorded. Every entry is checked when the memory is read: its fields, its day, and that its counts add up.

## The three worked examples

Input: `snapshot.ndjson`, SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`, 2,469 stocks, 243 nights. Run on commit `9a5ff4264`, dated 2026-12-23. Every card and variant is untested, and these sheets say only where each fires. The examples were recorded twice: once when session 2 was built, and again from an empty memory after the review's fixes (the record of a change gained detail). Every count came out the same both times. A third run, on the merged commit `a7d8cf327` and without `--record`, wrote all six sheet files again, byte for byte the same as the recorded ones; the command answered for each example that the idea had been tried once before, on 2026-12-23.

| Example | Parent fires | Variant fires | On both | Gained | Lost | Nights moved | Stocks moved |
|---|---|---|---|---|---|---|---|
| The breakout, asked to hold for two closes at or above its level (`tf1-breakout` version 2) | 681 | 294 | 63 | 231 | 618 | 174 | 655 |
| The pullback, also asking for a close above its 200-session average (`tf1-pullback-resume` version 2) | 44,998 | 7,244 | 7,244 | 0 | 37,754 | 189 | 2,395 |
| The pullback, also asking for the sector fund among the top three of the 11 by its 20-session move (`tf1-pullback-resume` version 3) | 44,998 | 16,367 | 16,367 | 0 | 28,631 | 189 | 2,337 |

Of the fires lost, by why:

| Example | Lost | The variant said "no" | The variant could not be judged |
|---|---|---|---|
| The breakout, asked to hold for two closes at or above its level | 618 | 618 | 0 |
| The pullback, also asking for a close above its 200-session average | 37,754 | 1,194 | 36,560 |
| The pullback, also asking for the sector fund among the top three of the 11 by its 20-session move | 28,631 | 28,631 | 0 |

### 1. The breakout, asked to hold for two closes at or above its level

The change file: `scripts/experiments/setup-lab/examples/breakout-holds-two-closes.json`. The sheet, as the lab wrote it:

#### tf1-breakout, version 2: a variant of version 1

untested. One field changed: `/conditions/all/3`, from `{"label":"breakout_close","left":"close","op":">=","right":"high20"}` to `{"label":"held_two_closes","all":[{"label":"first_close_at_or_above_level","left":"close_before","op":">=","right":"high20_before"},{"label":"second_close_at_or_above_level","left":"close","op":">=","right":"high20_before"}]}`. Readings brought with it: close_before = `{"id":"close","params":{"ago":1}}`, high20_before = `{"id":"highest","params":{"of":"high","n":20,"ago":1}}`. Readings no longer used: high20.
The idea, however it is written: tf1-breakout: no longer asks stock:close() >= 1 x stock:highest(include_night=false,n=20,of=high()); asks stock:close() >= 1 x stock:highest(include_night=false,n=20,of=high())@1 | stock:close()@1 >= 1 x stock:highest(include_night=false,n=20,of=high())@1.
Input SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`. Lab `setup-lab/1`. 2469 stocks on 243 nights: 599967 stock-nights.

| | Parent | Variant |
| --- | --- | --- |
| Fires | 681 | 294 |
| Nights with a fire | 166 | 122 |
| Stocks with a fire | 545 | 265 |
| Independent fires | 637 | 281 |
| Could not be judged | 144972 | 144972 |

- Fires on both: 63.
- Fires gained (the variant fires, the parent does not): 231. The parent said no on 231 and could not be judged on 0.
- Fires lost (the parent fires, the variant does not): 618. The variant says no on 618 and could not be judged on 0.
- Nights that moved: 174 of 243 (108 gained a fire, 162 lost one).
- Stocks that moved: 655 of 2469 (214 gained a fire, 520 lost one).
- Why the variant could not be judged: too_few_sessions 132970, no_bar_tonight 7562, split_in_window 1920, gap_in_window 1103, unusable_volume 1015, not_trusted 204, split_unverified 198.

These are counts of where two cards fire. Nothing here says which is the better card.

### 2. The pullback, also asking for a close above its 200-session average

The change file: `scripts/experiments/setup-lab/examples/pullback-above-long-average.json`. The sheet, as the lab wrote it:

#### tf1-pullback-resume, version 2: a variant of version 1

untested. One field changed: `/conditions/all/-`, from `null` to `{"label":"above_long_average","left":"close","op":">","right":"sma200"}`. Readings brought with it: sma200 = `{"id":"sma","params":{"n":200}}`.
The idea, however it is written: tf1-pullback-resume: asks stock:close() > 1 x stock:sma(n=200).
Input SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`. Lab `setup-lab/1`. 2469 stocks on 243 nights: 599967 stock-nights.

| | Parent | Variant |
| --- | --- | --- |
| Fires | 44998 | 7244 |
| Nights with a fire | 189 | 44 |
| Stocks with a fire | 2403 | 1134 |
| Independent fires | 8157 | 1374 |
| Could not be judged | 143957 | 496705 |

- Fires on both: 7244.
- Fires gained (the variant fires, the parent does not): 0. The parent said no on 0 and could not be judged on 0.
- Fires lost (the parent fires, the variant does not): 37754. The variant says no on 1194 and could not be judged on 36560.
- Nights that moved: 189 of 243 (0 gained a fire, 189 lost one).
- Stocks that moved: 2395 of 2469 (0 gained a fire, 2395 lost one).
- Why the variant could not be judged: too_few_sessions 484217, no_bar_tonight 7562, split_in_window 3230, gap_in_window 1116, not_trusted 294, split_unverified 286.

These are counts of where two cards fire. Nothing here says which is the better card.

### 3. The pullback, also asking for the sector fund among the top three of the 11 by its 20-session move

The change file: `scripts/experiments/setup-lab/examples/pullback-sector-fund-top-three.json`. The sheet, as the lab wrote it:

#### tf1-pullback-resume, version 3: a variant of version 1

untested. One field changed: `/conditions/all/-`, from `null` to `{"label":"sector_fund_in_top_three","left":"fund_place20","op":"<=","value":3}`. Readings brought with it: fund_place20 = `{"id":"sector_fund_place","params":{"n":20}}`.
The idea, however it is written: tf1-pullback-resume: asks sector_fund:sector_fund_place(n=20) <= 3.
Input SHA-256 `b28da14d1fc5ed3cedb25f0ad1d70ac9a74e82c0202950e8fba062534738355c`. Lab `setup-lab/1`. 2469 stocks on 243 nights: 599967 stock-nights.

| | Parent | Variant |
| --- | --- | --- |
| Fires | 44998 | 16367 |
| Nights with a fire | 189 | 189 |
| Stocks with a fire | 2403 | 2081 |
| Independent fires | 8157 | 3585 |
| Could not be judged | 143957 | 143957 |

- Fires on both: 16367.
- Fires gained (the variant fires, the parent does not): 0. The parent said no on 0 and could not be judged on 0.
- Fires lost (the parent fires, the variant does not): 28631. The variant says no on 28631 and could not be judged on 0.
- Nights that moved: 189 of 243 (0 gained a fire, 189 lost one).
- Stocks that moved: 2337 of 2469 (0 gained a fire, 2337 lost one).
- Why the variant could not be judged: too_few_sessions 132970, no_bar_tonight 7562, split_in_window 1920, gap_in_window 1103, not_trusted 204, split_unverified 198.

These are counts of where two cards fire. Nothing here says which is the better card.

## Session 1's parity numbers on the final code

Session 1 checked the lab against the scan's rows and against Astra's count. Three of session 1's files changed in this session (`cards.mjs`, `run.mjs`, the fence test), so both checks were run again on the real prices after the review's fixes, on commit `9a5ff4264`, into a folder of their own. The two result files are the same as session 1's, byte for byte (`scan-parity.json` f61272633d70…, `astra-parity.json` bbde7005bf6f…). The one commit after that changes the own-files check in `tried.mjs` and its test row, and the parity commands do not load `tried.mjs`.

| Check | Result |
|---|---|
| The Trend Follower's two patterns as data cards, against the scan's rows | 599,967 rows for 599,967 stock-nights. Breakout: 681 = 681, 0 differences. Pullback: 44,998 = 44,998, 0 differences |
| The scan's 17 readings against the lab's | Equal everywhere both exist |
| Independence count against the scan | 8,157 = 8,157; 44,998 of 44,998 fires counted the same way |
| Astra's count, 34 cards | The lab fires on 294,061 card-nights, Astra's count on 295,475, both on 293,981. 1,574 differ, each explained: 1,494 where the lab withholds across a stock split, 80 exact ties that floating point breaks. Unexplained: 0 |
| Astra's cards the form cannot express | 7 |

## The full suite

The prompt says the full suite runs once at the end of each session. In session 2 it ran twice. Both runs are written here. Times are UTC.

**Run 1: red, by load.** On `2ffe3e466` (the last change to the lab's code, before `origin/main` was merged in). Started 2026-12-24T01:58:39Z, ended 02:14:02Z. 2,002 files: 1,983 passed, 16 skipped, 3 failed. 52,587 rows: 52,353 passed, 231 skipped, 3 failed. Each failure reads `Test timed out in 5000ms`, in a file this branch does not touch:

| File | Row | It took |
|---|---|---|
| `src/screens/AgentBattleScreen.quoteAvailability.jsdom.test.jsx` | ON-F5a | 7.1 s |
| `api/_utils/filmTape/tapeAstraReview.test.js` | F4 R06 | 7.5 s |
| `src/components/CommandCenter/CommandCenterHub.bookSheets.jsdom.test.jsx` | PH-52, on a phone | 6.3 s |

The run took 921 seconds; the green run below took 492. Another chat's two mutation jobs and its test runs were using the machine at the time, and I had not looked before starting. Every file of the lab and both guard files passed in that run.

**The three files, each alone.** Once the machine was quiet, each of the three files was run alone three times on the merged commit `a7d8cf327`: nine runs, all green (277, 50 and 146 rows).

**Run 2: green.** On the merged commit `a7d8cf327` (`origin/main` at `260ed4637` merged in), on a quiet machine. Started 2026-12-24T04:29:05Z, ended 04:37:18Z. 2,004 files: 1,988 passed, 16 skipped, 0 failed. 52,644 rows: 52,413 passed, 231 skipped, 0 failed.

The commit that adds this record and the review record changes no code, so the full suite was not run again after it.

## What the form cannot express yet

Unchanged from session 1 (the quality score, who is in the game, swing pivots and retracement levels, a fund-bound reading inside another reading), plus:

- **A variant changes one field.** Two changes are two variants, one after the other, each with its own sheet. "Hold for two closes, and the first close must be a full breakout night" is two changes.
- **A variant cannot be given a sentence of its own.** Its description is made for it: which version, which field, and the parent's sentence quoted as the parent's. Its name is the parent's.
- **"The same idea" is exact.** A label, an order, a reading's name or a factor of 1 written out do not make a new idea. But one comparison turned around does: "the close is above the average" and "the average is below the close" count as two ideas. The lab never counts two different ideas as one.

## What is not checked

- **The counts in `tried.json` are not counted again by any test.** The saved prices are not in the repository. The tests hold every entry to its own arithmetic (fires add up, the two kinds of lost add up, the fires that moved fit in the nights and stocks that moved), so one count edited alone is caught; counts edited in step with each other are not. Two planted edits of that kind survive, as expected. The sheets themselves are counted again from prices on the made-up market.
- **The examples' counts against an independent count.** No second implementation exists to compare a variant with. The parent's fires in each sheet are the same numbers session 1's parity checked against the scan.
- **The two saved files are written whole, one after the other.** A crash between the two leaves the variant saved and the run not recorded; the reviewer retried that case and it recovers. A file cut short is refused by name on the next run.
- **The terminal command on the real file was run for the three examples only.** The command is tested whole on the made-up market.
- Session 1's "not checked" list still holds.

## How to run it

```
node scripts/experiments/setup-lab/tried.mjs --input <snapshot.ndjson> --variant <a change file> --date <YYYY-MM-DD> [--out <a folder outside the repository>] [--record]
node scripts/experiments/setup-lab/tried.mjs --input <snapshot.ndjson> --suggestion <a suggestion file> --date <YYYY-MM-DD> [--record]
```

Without `--record` it prints the sheet and whether the idea was tried before, and writes nothing in the repository.

## Checks run on the final code

| Check | Result |
|---|---|
| The lab's tests on Windows | 8 files, 466 rows, all passed, on the merged commit `a7d8cf327` |
| The lab's tests and the two guard files, Linux, Node 20, `TZ=UTC` | 10 files, 509 rows, all passed, on `2ffe3e466` (the last change to the lab's code) and again on the merged commit `a7d8cf327` |
| Lint, default rules and the gate | Exit 0 for both, on `2ffe3e466` and again on the merged commit `a7d8cf327` |
| Planted bugs | 113 changes, one at a time, on `2ffe3e466`: 106 are bugs and all 106 turned a test red. The other 7 pass, as they should: 3 controls, 1 ordinary use, 1 that changes no answer, 2 that cannot be told apart without the prices (written under "What is not checked"). The list is in the review record |
| The three examples, a third time, on the final commit | On the merged commit `a7d8cf327`, without `--record`: all six sheet files byte-identical to the recorded ones; the input's SHA-256 unchanged; no file in the repository changed |
| Full suite, WSL, Node 20, `TZ=UTC`, 8 workers | **Green** on the merged commit `a7d8cf327`, on a quiet machine: 2,004 files, 52,644 rows, 52,413 passed, 231 skipped, 0 failed. It ran twice in this session: the first run, while another chat's mutation jobs loaded the machine, had 3 rows time out in files this branch does not touch; each of those files then passed alone three times |
