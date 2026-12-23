# Beta task 6.5, the archetype's read on a followed plan, look only (build record)

Date: Wednesday 23 Dec 2026, US Central. Branch `claude/archetype-read`, cut from `main` at `6ccb7a14e`. The review record
is `docs/audits/20261223_ARCHETYPE_READ_REVIEW.md`. The practice run's examples and counts are
`docs/audits/20261223_ARCHETYPE_READ_PRACTICE_EXAMPLES.md` and `docs/audits/20261223_ARCHETYPE_READ_PRACTICE_SUMMARY.json`.
The founder's lines file is in the repository as `docs/ARCHETYPE_READ_FIXED_LINES_TF_AND_DIVERSIFIER_V1_DEC22_2026.md`,
byte for byte (17,170 bytes, SHA-256 `92b975c65c2129dd74d14e0b1fc353373a0270ebda8ccba0c42e9127d3881650`).

The archetype's read is what a player's own archetype says about a stock tonight, from the setup scan's stored row and
fixed sentences: found, waiting, nothing yet, not judged, or not computed yet. It is a library only. Nothing calls it yet.
It writes nothing, and it has no job, flag, route, collection or rule. A later small task wires it to the plan's page.

| Check | Result |
|---|---|
| Built as the prompt says | Rules 1 to 12, yes. Rule 13 (the fact sheet's two empty slots) is **not built**: the prompt allows stopping before it, and it needs a ruling first (§5, §10) |
| Start condition | Met: `api/cron/setup-scan.js` and `api/_utils/factSheet/reader.js` are both on `origin/main` |
| Every line code reachable and exact | Yes: one test per code from its fixture row to its sentence, letter for letter (20 codes, 18 from the lines file and 2 waiting for approval) |
| The lines, letter for letter | The constants file and the founder's file compare the same: 18 read lines, 21 step cells, 32 texts outside tables, each held to its own place |
| Practice run, offline | 2,469 stocks on 18 Dec 2026, both families: every row reached a line code, 7,175 numbers compared with their rows and none apart, the same answers in any order (§7) |
| Dark | Nothing imports the folder. Taking out what this branch adds leaves `main`'s tree, hash for hash (§6) |
| Planted bugs | 110 planted one at a time on the reviewed code: 103 caught. The 7 that got through were gaps in the tests, not in the code; rows were added, and all 7 are caught on the final code (the review record) |
| Review | Five fresh sessions on Sonnet 5.6, read-only, each on its own copy with planted defects: 10 of 10 plants found. Three more sessions told to refute: every real finding reproduced, none fell. All fixed or listed (the review record) |
| Full suite, Linux, 8 workers | One run, exit code 0: 1,956 test files and 50,467 tests passed, 231 skipped, none failed (Node 20.20.2, `TZ=UTC`, 739 s beside another chat's tests). The folder's 307 rows are among them |
| Lint gate, production build | Both clean. `vite build` of `main` and of the branch give the same 129 files, byte for byte |
| The game untouched | No fenced file is edited, imported or called. One file outside the new folders changes: the setup scan's guard test, by three named entries (§6) |
| Allowlist and rules diffs | None: no `vercel.json`, no `firestore.rules`, no index, no flag |

**No model call, no search, no vendor call, no read or write of the live database, no request to the live site and no rules
deploy was made. Cost: $0.**

The suite, the lint gate and the two builds ran on commit `f1664cf98`, with `main` at `6ccb7a14e` (the branch's base, so
there was nothing to merge). The one commit after it changes this record only, to write those results in.

## 1. What was built

Eight files in `api/_utils/archetypeRead/`.

| File | What it does |
|---|---|
| `lines.js` | The one constants file (rule 5): every line, label, answer word and placeholder format of the founder's file. Part 1 is the read's lines. Part 2 (`PLAY_THE_PATTERN`, sections 7 to 12) is the step lines, letter for letter, under its own export and used by nothing yet |
| `model.js` | The read's version, the five answers, the reason codes that are this folder's own. It imports nothing |
| `source.js` | The one door of the pure files to what they use of the setup scan and the setup rules: constants and exact arithmetic only |
| `format.js` | How a number is written: a price to the cent, a multiple cut to one decimal. Exact arithmetic, no floating-point rounding |
| `families.js` | The mapping from a stored row to an answer, a line code and what plays (pure). Each family registers here (rule 8): `tf1` and `dv1` |
| `read.js` | The read of one stock and of a plan's stocks, and the join for "covered" (pure). It fills the sentence and builds the structured answer |
| `reader.js` | The only file that takes a database. It finds the player's archetype, reads the rows through the scan's read door, reads the player's followed plans for the join, and hands everything to `read.js` |
| `view.js` | The answer cut down to what is safe to send a player |

One fixture file (`__fixtures__/rows.js`) makes a stored row for every line with the scan's own row builder, so no row is
written by hand. Seven test files hold the folder: 284 rows. The practice run is
`scripts/experiments/archetype-read-practice/practice.mjs`; `linesFile.mjs` beside it compares the constants file with
the founder's file, and its test holds that comparison (23 rows).

## 2. Each rule, as built

1. **Code and fixed lines only.** The same stored row gives the same sentence every time. No model call is reachable: the
   guard test follows every import of every file of the folder to the end and finds only files of this repository and
   `node:crypto`, reads the text of every file reached for a call out of the process (`fetch`, a socket, a written URL),
   and holds the exact list of what the pure files reach (`archetypeReadImportGuard.test.js`).
2. **It writes nothing.** The read is computed when asked. `reader.js` makes two queries (the player's agents, the
   player's plans) and calls the scan's read door; the guard holds that it names no call that writes and that no rule,
   index, route, job or schedule names the folder. No new collection.
3. **Five answers, never merged.** `found`, `waiting`, `nothing_yet`, `not_judged`, `not_computed_yet` (`model.js:19-25`).
   Not judged is never shown as nothing yet: its word and its sentence both say "Not judged", and a test holds it for
   every fixture. "Waiting" is made here (T4, T5, T6 and D4, the lines file's section 6); the scan's row keeps its own
   answer and is not changed.
4. **Every number in a line is a stored number.** Each placeholder is one of the row's readings by its fixed name, or one
   of the row's own levels (`read.js:86-122`). The stop and target in a line are `levels.stop` and `levels.target`, the
   same two the answer hands on for the chart. Two numbers are read off two stored numbers: the volume multiple
   (tonight's volume over the usual volume, cut to one decimal) and the multiple a breakout needs (the rule's 1.5, which
   must equal the row's stored floor over its stored usual volume, or nothing is said). A test compares every number in
   every sentence with the row; the practice run does the same on 2,469 real rows.
5. **One constants file holds every line.** `lines.js`. A wording change is one edit there, raises `LINES_VERSION`, and
   touches no rule and no rule version. Part 2 is there under `PLAY_THE_PATTERN`; the steps are not built. A guard row
   says Part 2 is named by the constants file, its tests and the comparison script, and by nothing else.
6. **Words that appear nowhere.** A test reads every line, label, word and step text for buy, sell, enter, bought, sold,
   usually, tends to, trade, position, portfolio and menu, and for paper money, a size and the stop band. Every read
   carries the label "Look only", the answers with no sentence too.
7. **One player, one archetype.** The archetype is read from the player's own ranked agent, never from the caller
   (`reader.js:35-39`). `momentum_chaser` reads `tf1`, `diversifier` reads `dv1`. Any other archetype, or none, answers
   `no_family` with no line, no label and no stock.
8. **Families register.** `families.js:187-196`: each family's entry holds its archetype, labels, rule set, codes and
   mapping. `tf1` is built in full. The Diversifier's family (`dv1`) is on `origin/main`, so its mapping is built in full
   too. The Contrarian's step texts (section 10) are in `lines.js` Part 2, unused.
9. **"Covered" for the Diversifier.** A sector is covered when another of the player's followed plans is in it, by the
   sector fund on the scan's own row of that plan's stock (`read.js:285-297`). The scan's row holds nothing about any
   player; the join happens here. The plan the read is for never covers its own stocks. Ended plans do not cover.
10. **The plan's health.** Nothing in the folder reads the plan's health or status. An ended plan gets the same plain
    family line for its stock.
11. **The answer is structured, with the sentence beside it.** §4 gives it field by field. It is rebuilt from a stored row
    alone by `readOf` in `read.js` (plus the join's result for the Diversifier).
12. **Which pattern plays, and how far.** `pattern` and `lastStep` on the answer, from the same mapping that picks the
    line (§3).
13. **The fact sheet's two empty slots: not built.** See §5.

## 3. The mapping, as a table

"Plays" is the pattern "Play the pattern" walks and the last step it shows. The row conditions are the scan's own stored
fields; the two that tell a pair of lines apart are the row's failed checks, as the lines file's section 6 asks.

**The Trend Follower's (`tf1`, `families.js:66-114`)**

| Code | The row | Answer | Plays | Numbers in the line |
|---|---|---|---|---|
| T1 | setup, Pullback and Resume held, levels with a target | Found | Pullback and Resume, all 6 | 20-day average, close, the row's stop, the row's target |
| T2 | the same, levels with no target | Found | Pullback and Resume, all 6 | 20-day average, 20-session high |
| T9 | the same, no levels at all | Found | Pullback and Resume, all 6 | 20-day average, close |
| T3 | setup, Breakout held alone | Found | Breakout, all 6 | close, 20-session high, volume multiple |
| T4 | nothing yet, no setup, the breakout close and the pullback touch both failed | Waiting | Pullback and Resume, to step 3 | 20-day average, 20-session high, 1.5 |
| T5 | nothing yet, no setup, the breakout volume failed | Waiting | Breakout, to step 4 | close, 20-session high, volume multiple, 1.5 |
| T6 | nothing yet, stretched | Waiting | the pattern that held, to step 5 | close, the limit |
| T7 | nothing yet, no trend | Nothing yet | nothing | 20-day and 50-day averages |
| T8 | nothing yet, a downtrend | Nothing yet | nothing | none |

When both trend patterns hold on one night, T1, T2 and T9 open "Setup today and a breakout on the same day."

**The Diversifier's (`dv1`, `families.js:146-173`)**

| Code | The row | Answer | Plays | Numbers in the line |
|---|---|---|---|---|
| D1 | setup, levels with a target, sector not covered | Found | First close above, all 5 | close, 50-day average, the row's stop and target, the sector's name |
| D2 | setup, levels with no target, sector not covered | Found | First close above, all 5 | 50-day average, 20-session high |
| D8 | setup, no levels at all, sector not covered | Found | First close above, all 5 | close, 50-day average, the sector's name |
| D3 | setup, sector covered by another followed plan | Nothing yet | First close above, to step 4 | the sector's name |
| N3 | setup, sector not covered by any plan the join could read, and another followed plan's sector could not be read | Not judged | nothing | none |
| D4 | nothing yet, under the average, ahead of its fund | Waiting | First close above, to step 3 | close, 50-day average |
| D5 | nothing yet, under the average, behind its fund | Nothing yet | nothing | 50-day average |
| D6 | nothing yet, above the average for more than a day | Nothing yet | nothing | 50-day average |
| D7 | nothing yet, first close above today, behind its fund | Nothing yet | nothing | 50-day average |

**Not judged, both families (`read.js:152-160`)**

| Code | The row's reason | The line |
|---|---|---|
| N1 | too little history | "Not judged. It has too little price history for this read." |
| N2 | a split in the window, a price basis that changed, or a stock on the "not trusted" list | "Not judged. A stock split falls inside the price window, so tonight's numbers cannot be trusted." |
| N3 | any other missing reading | "Not judged tonight. A reading is missing: {why}." with one of seven fixed reasons (§10) |

**No line at all**

| Answer | When | Reason code |
|---|---|---|
| `not_computed_yet` | the family has no finished night | `no_finished_night` |
| `not_computed_yet` | the night is finished and holds no row for the stock (it is not on the scan's list) | `no_row_that_night` |
| `not_computed_yet` | the row was made by another version of the scan or of the family's rules | `rule_version_unknown` |
| `not_judged`, no code | a stored row this folder does not understand: another stock's or night's, a state no mapping knows, a number its line needs is missing or damaged | `row_not_understood` |

The last one is a defect by definition. The practice run counts it and the count is zero.

## 4. The answer, field by field

`readArchetypeRead` returns `{ ok: true, read }`. `read` is
`{ version, lines, planId, state, why, archetype, family, labels, cover, stocks }`:

| Field | What it holds |
|---|---|
| `version`, `lines` | `archetype-read/1` and `archetype-read-lines/1` |
| `planId` | the plan the read is for |
| `state`, `why` | `read`, or `no_family` with `no_archetype` or `archetype_has_no_family` |
| `archetype`, `family` | the player's archetype id and its family (`tf1`, `dv1`), or null |
| `labels` | what every read of the family carries |
| `cover` | the join's result for the Diversifier, `{ funds, plans, unknown }`; null otherwise |
| `stocks` | one answer for each stock of the plan, in order: the plan's stock, research's other candidates, the peers the form kept. Each carries `as`: `stock`, `candidate` or `peer` |

Each answer, in this order:

| Field | What it holds |
|---|---|
| `family`, `symbol` | whose read it is, and of which stock |
| `night`, `rowId` | the finished night it rests on, and the stored row's id |
| `answer`, `word` | one of the five answers, and its word in the lines file (null for not computed yet) |
| `code`, `reason`, `line` | the line's code, the reason code, and the sentence. Code and line are null where nothing is said |
| `facts` | each placeholder of the line: `{ value, text, from }`. `from` names where on the row it was read; `how` is added for the two numbers read off two stored numbers |
| `checks` | the row's own stored checks, copied: `{ id, holds, lhs, op, rhs }` each. What the row decided on, as the scan stored it. Empty where the row itself was not judged or no row was read |
| `sectorFund` | the row's sector fund, the one the join compares |
| `notKnown` | what could not be said: `{ what, why }` each (no target, no levels, the join, a missing fact) |
| `levels` | `{ rule, stop, target }` for a found setup with levels, the row's own: the two numbers the chart draws. Null otherwise |
| `labels` | "Look only", and "No finished cases yet" for the Diversifier |
| `pattern`, `lastStep` | which pattern plays and how far (rule 12); both null when nothing plays |
| `versions` | `{ read, lines, scan }`: this folder's two versions, and the row's own stamp (the scan's version, the family's rule set, the levels rule, the list, the "not trusted" list) |

`playerViewOf(read)` in `view.js` is what may be sent to a player:
`{ version, state, labels, stocks: [{ symbol, as, answer, word, line, labels, night, levels: { stop, target }, pattern, lastStep }] }`.
It sends no reason code, no fact, no check, no row id and nothing of the join. Each field is sent only as the plain text or
number it is.

## 5. What differs from the prompt or the lines file, and why

1. **Rule 13 is not built.** The prompt says: "If this part would take the session past one session's size, stop before
   it and say so; it then becomes its own small task." It would. It also needs a ruling first: the fact sheet's stock
   part is one record per stock and night, the same for every reader, and this read depends on the player's archetype
   and, for the Diversifier, on the player's other plans. Which read goes in the slot is a question for the plan thread
   (§10, question 8).
2. **A Diversifier setup is "Not judged" when another followed plan's sector cannot be read.** The lines file says a setup
   is found "in a sector the player does not already cover", and its section 12 says of what is not known: "not known,
   never held". When another plan the player follows is on a stock with no row that night, the join cannot say the sector
   is not covered, so D1 and D8 would state "which your plans do not cover" as a fact that is not known. The read answers
   N3 with a new reason, "the sector of another plan you follow". The review found this (A-3). It is the letter's
   stricter reading, and the reason's words are new: both are in §10 as question 1.
3. **Two lines and seven reasons are not in the founder's file.** T9 and D8 (a found setup whose row holds no levels at
   all) are each their family's found line with the last sentence replaced by "Tonight's numbers give no stop and
   target." The file names N3's reasons as "a short plain reason from a fixed list" without the words. `lines.js` lists
   all of these under `NOT_APPROVED_YET`.
4. **"Not computed yet" has no word and no line.** The file gives it none. The answer comes back with `word` and `line`
   null and a reason code.
5. **A row made by other rules answers "not computed yet".** The prompt's words are "no row for the latest night". A row
   stamped with another scan version or another rule set is not one these lines were written for, so it is answered the
   same way, with reason `rule_version_unknown`, and no sentence is said.
6. **A split or listed date in the sector fund's window reads N3**, "its sector fund's prices", and not N2, whose sentence
   says "A stock split".
7. **The join reads the sector fund from the scan's rows, through the read door.** The scan's own sector function sits in
   a file three guard lists fence off, so each other followed plan's fund is taken from the stored row of its stock:
   the same fund the scan uses, as rule 9 asks, at the cost of two document reads for each such stock.
8. **"With it deleted the suite passes"** is shown by the tree, not by a second suite run (the prompt allows one): §6.

## 6. The guard edit, whole, and the proof that nothing reads it

One existing file changes: `api/_utils/setupScan/setupScanImportGuard.test.js`. Its list of who uses the scan from outside
gains three entries, with a comment, and the test's title names the task:

```
'api/_utils/archetypeRead/__fixtures__/rows.js', 'api/_utils/archetypeRead/reader.js', 'api/_utils/archetypeRead/source.js',
```

No other guard list, census or allowlist changes. No archetype table is imported, so the archetype import baseline is
untouched.

**Dark.** The folder's guard holds that outside the folder only the practice run's two scripts import it, across every
top folder of the repository that holds code and the files at its root. And the branch is additions only, apart from the
guard edit above. With the 24 files it adds taken out (the folder's 16, the practice run's 3, the copy of the lines file
and these 4 records) and the guard test put back as `main` has it, the tree is `main`'s, hash for hash
(`1d9c17dbe7a20c3cc605ebd67c1187a57f5cd23c`). So the suite with it deleted is `main`'s suite.

## 7. The practice run

`practice.mjs` on the saved prices at `<home>/pd-measurements/setup-scan-2026/snapshot.ndjson` (read only, prices only).
For each of the 2,469 listed stocks on the last night of the file, 18 Dec 2026, it makes the scan's row with the scan's
own pure functions, for both families, and reads it.

| Trend Follower | Rows | | Diversifier | Rows |
|---|---|---|---|---|
| T1 found | 248 | | D1 found | 79 |
| T2 found, no target | 10 | | D2 found, no target | 11 |
| T3 found, breakout | 2 | | D3 covered | 90 when the row's own sector is covered |
| T4 waiting | 117 | | D4 waiting | 353 |
| T5 waiting | 13 | | D5 nothing yet | 1,158 |
| T6 waiting, stretched | 36 | | D6 nothing yet | 777 |
| T7 nothing yet | 1,214 | | D7 nothing yet | 52 |
| T8 nothing yet | 789 | | D8 found, no levels | 0 |
| T9 found, no levels | 0 | | N1 | 4 |
| N1 | 5 | | N2 | 8 |
| N2 | 8 | | N3 | 27 |
| N3 | 27 | | | |
| **No code** | **0** | | **No code** | **0** |

- **A row that reaches no code is a defect: there are none**, in either family.
- **Numbers:** 7,175 numbers in the sentences were compared with their rows (3,948 and 3,227); none is apart. The run
  reads each number off the sentence and looks it up on the row by its own table. It plants five kinds of wrong number
  as controls (the two about volume apply to the Trend Follower only); every one is found.
- **Sameness:** the rows made a second time with the stocks in the opposite order, and read again with every map's keys
  in the opposite order, give the same answers and sentences, byte for byte.
- **The join:** with nothing covered the Diversifier finds 90 setups. With each one's own sector covered, all 90 read D3
  and no other row changes. With another plan's sector not known, all 90 are not judged and no other row changes.
- **Codes no row reached that night:** T9 and D8. Both need a cheap stock with very wide days; their fixture rows reach
  them.
- **Same-day breakout:** 8 of the 10 T2 rows carry "and a breakout on the same day".
- **One display tie:** INVH reads D4 "It closed at $27.08, under its 50-day average ($27.08)". The stored numbers differ
  below the cent. No D4 or D5 row closed exactly at its average.
- Three example sentences for each code, with the row's numbers beside them, are in
  `docs/audits/20261223_ARCHETYPE_READ_PRACTICE_EXAMPLES.md`.

## 8. Known limits

- **A player who follows a plan on a stock outside the scan's list** gets "Not judged" on every Diversifier setup the join
  cannot place (§5, item 2), every night, until that plan ends. D3 still shows when a readable plan covers the sector.
- **The plan's own stock, candidates and peers never cover**, and a followed plan that names no stock covers nothing and
  is not counted as unknown.
- **Two stocks of one plan can rest on two nights** if the nightly job finishes between two reads. Each answer names its
  night; the join's result carries none.
- **The levels rule is not compared.** The read checks the scan's version and the family's rule set, and carries the
  levels rule in `versions.scan`. A later task whose step lines describe how the stop is made should pin it.
- **Prices of $1,000 and more print with a comma** ("$1,234.50"). A positive stop under half a cent would print "$0.00".
- **"Under" where the rule is "at or under"**: D4 and D5 say "under its 50-day average" and the scan's check is at or
  under. No row of 18 Dec sat exactly at it.
- **N2 says "A stock split"** for a listed date and a changed price basis too, as the file gives N2 for both.
- **T1 with a same-day breakout** cannot happen with today's rules (a breakout close leaves no target, which is T2). The
  words are built for T1 and T9 all the same.
- **A candidate or peer whose symbol no row can be read for** is left out of the read without a note.
- **Cost for the Diversifier:** one query for the player's plans and two document reads for each other followed plan's
  stock, on top of two for each stock of the plan.
- **Windows.** The full suite ran on Linux. On this Windows PC two tests outside this change fail from line endings
  (`dailyBarsImportGuard` and `setupScan2026.test.js`); both pass in the Linux run.

## 9. For the tasks that will read this

**The call.**

```js
import { readArchetypeRead } from '../_utils/archetypeRead/reader.js';
import { playerViewOf } from '../_utils/archetypeRead/view.js';

const result = await readArchetypeRead(db, { uid, plan });
// { ok: true, read }  or  { ok: false, code: 'plan_unreadable' | 'plan_not_the_players' }
const forThePlayer = playerViewOf(result.read);
```

`uid` is the signed-in player's id from the verified token. `plan` is the stored plan document, the player's own. The
archetype is read from the player's own agent; the caller cannot choose it.

**The plan page takes** `playerViewOf(read)`:

- `state: 'no_family'`: leave the archetype's part out.
- For each stock: `word` and `line` to show, `labels` to show with them, `night`.
- `levels` (`stop`, `target`): the two numbers to draw. They are the same stored numbers the sentence says.
- `pattern` and `lastStep`: which pattern "Play the pattern" walks and the last step it shows. The step texts are
  `PLAY_THE_PATTERN` in `lines.js`; the page's task imports them and builds the steps. It never classifies a row itself.
- `answer: 'not_computed_yet'` comes with `word: null` and `line: null`. The page needs its own treatment for it.
- Step 4 of section 9 ("your plans cover this sector") comes from the full read's `cover` and each answer's `sectorFund`.

**The archetype's exam and its later model sentence take** the full answer of §4: `code`, `reason`, `facts` with where
each was read, `checks`, `sectorFund`, `notKnown`, `levels`, `versions`. To rebuild an answer from a stored row alone:

```js
import { readOf } from '../_utils/archetypeRead/read.js';
readOf({ family, symbol, door: { state: 'computed', night, row }, cover });   // cover: { funds, unknown } for dv1, else null
```

**When the wiring task imports the folder**, two guard rows go red by design and each takes one line: the folder's own
"nothing the app runs imports it" list in `archetypeReadImportGuard.test.js`, and the scan guard's list if the new file
also imports the scan. Adding a family is one entry in `families.js` and its lines in `lines.js`.

## 10. Lines waiting for approval, and questions for the plan thread

**Waiting for approval** (in `lines.js` under `NOT_APPROVED_YET`):

- **T9:** "Setup today. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed
  back above at {close}. Tonight's numbers give no stop and target."
- **D8:** "Setup today. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has
  beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. Tonight's
  numbers give no stop and target."
- **The seven reasons N3 gives**, after "Not judged tonight. A reading is missing:"
  - "a session's price"
  - "a price or a volume inside the window"
  - "the ratio of a possible stock split"
  - "the split check for a session"
  - "its sector fund's prices"
  - "the price window"
  - "the sector of another plan you follow"
- **"Not computed yet"** has no word and no line.

**Questions.**

1. **A Diversifier setup when another followed plan's sector cannot be read.** Built: "Not judged tonight. A reading is
   missing: the sector of another plan you follow." The other choices: a variant of D1 and D8 without "which your plans do
   not cover" (a new line), or D1 as written. It only arises for a player who follows another plan on a stock outside the
   scan's list.
2. **T9 and D8:** approve, or reword.
3. **The seven reasons:** approve, or reword.
4. **Not computed yet:** what should the page show, and should a row made by another version of the rules be shown the
   same way?
5. **The sector fund's split or listed date:** N3 "its sector fund's prices" as built, or N2?
6. **N2's words** say "A stock split" for a listed date too. Keep?
7. **D4 and D5** say "under" where the rule is "at or under". Keep?
8. **Rule 13, the fact sheet's two slots:** the sheet is one record per stock for every reader, and this read differs by
   archetype and, for the Diversifier, by player. Which read fills the slot, or does the slot hold both families' plain
   reads with the join left to the page?
9. **What plays where the file is silent:** D3 plays card 5 as far as step 4, T9 and D8 play in full, T6 with both
   patterns plays Pullback and Resume. Keep?
10. **The copy of the lines file in `docs/`:** the comparison test reads it. Keep it in the repository?
