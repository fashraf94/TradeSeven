# Beta task 5.3, the fact sheet: what code knows about a stock on a night (build record)

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/fact-sheet`, cut from `main` at `cd752dfe3`. The review record is
`docs/audits/20261223_FACT_SHEET_REVIEW.md`. The build is `a3240b265`, accepted by the
plan thread on 22 Dec 2026 with six rulings. Three of them changed the code, at `63ffcea23` (§11). The sections below describe the sheet as it is now.

The fact sheet is one small record for one stock on one completed night: every fact code holds about it, each with its date
and where it came from, and "not known" with a reason where code holds nothing. It is a library only. Nothing calls it yet.
It writes nothing, and it has no job, flag, route, collection or rule.

| Check | Result |
|---|---|
| Built as the prompt says | Yes. What differs is in §4, all of it small. The six questions of §10 are ruled (§11) |
| Full suite, Linux, 8 workers | One run, exit code 1: 49,129 passed, 1 failed, 231 skipped. The one is a Film Room screen row this change cannot reach (§5) |
| Lint gate, production build | Both clean. `vite build` of `main` and of the branch give the same 129 files, byte for byte |
| Planted bugs | 154 planted one at a time on the final code, 154 caught; then 2 more, for a row made stricter at the end, both caught |
| Review | Four rounds by eight fresh sessions on Sonnet 5.6; the last, on the final code, found nothing serious. Two more were told to refute every finding: 78 of 85 stood, 7 fell, and nothing serious was new |
| Practice run, offline | 2,485 sheets for 18 Dec 2026 (2,469 stocks and 16 funds), about 2 ms each, 4,628 bytes at the middle, and about 7 KB with the risk facts (§6) |
| Nothing reads it | A test holds it. With the folder, its practice script and its guard lines taken out, the tree is `main`'s, hash for hash (§5) |
| The game untouched | No fenced file is edited, and no fenced function is called or imported. No product file outside the new folder is changed. Four guard tests change, by named additions (§5) |
| Allowlist and rules diffs | None: no `vercel.json`, no `firestore.rules`, no flag |

**No model call, no search, no vendor call, no read or write of the live database and no request to the live site was made.**

## 1. What was built

Five files in `api/_utils/factSheet/`.

| File | What it does |
|---|---|
| `model.js` | The shape, the version, the fixed reasons, the empty slots and who may read each fact. It imports nothing |
| `source.js` | The one door for the pure files to what they use of tasks 5.1, 5.2 and 3.1 (the way the setup scan has one). Pure functions and constants only; the import guard pins their names |
| `build.js` | Stored documents in, one sheet out. Pure |
| `reader.js` | The only file that takes a database. It gathers the documents through the readers tasks 5.1 and 3.1 already have, and hands them to `build.js` |
| `forReader.js` | A sheet cut down to what one reader may see. Pure |

Six test files and one fixture hold it: 194 rows. The practice run is `scripts/experiments/fact-sheet-practice/practice.mjs`.

## 2. The sheet, field by field

`{ version, symbol, night, read, stock, plan }`. `read` holds the versions of what was read, as the documents say them. `plan`
is null when no plan is handed in.

A fact is one of two shapes:

- **Known:** `{ value, asOf, from }`. When there is something to say it also carries `sessionsOld` (how many sessions older than
  the night), `window` (a move's first and last session), `on` (the date of a high or low), `stored` (a risk fact exactly as
  task 5.1 stored it), `since` and `reasons` (an owed check), or `readBy` (which read of the earnings schedule).
- **Not known:** `{ value: null, why }`, and nothing else. `why` is one of 33 fixed reasons (`model.js` `REASONS`).

There are 59 facts. "All" means research, the archetype and the player.

| Path | What it holds | Readers |
|---|---|---|
| `stock.who.symbol`, `.name`, `.sector`, `.sectorFund`, `.inGame` | Who it is. The name carries the day its list was fetched; `inGame` is whether it is one of the 228 | All |
| `stock.price.close`, `.open`, `.high`, `.low`, `.volume` | The night's own bar, raw | All |
| `stock.price.priorClose` | The last close kept before the night, with its own date | All |
| `stock.moves.lastSession`, `.overnight`, `.fiveSessions`, `.twentySessions`, each `.stock`, `.sectorFund`, `.spy` | Three moves over one window, side by side. No difference between them is computed | All |
| `stock.range.highestClose`, `.lowestClose`, `.historyStart` | The highest and lowest close of the kept history with their dates, and the day it starts | All |
| `stock.risk.swing`, `.swingRank`, `.move`, `.moveOverSwing`, `.unusualMove`, `.overnightDrops`, `.dollarVolume`, `.sectorFund` | Task 5.1's stored facts for the night, copied. `value` is the fact's headline number; `stored` is the rest of it, but for two lists of 120 past moves, which stay in the document `from` names | All |
| `stock.risk.liquidityTier` | The ninth, copied the same way: the tier's word | None: for code, on the whole sheet |
| `stock.notTrusted.splits`, `.splitAnswersUnknown`, `.datesNotTrusted`, `.sessionsMissing` | What could not be trusted in the kept history. An empty list is an answer: there is none. A listed span that runs on past the night is shown up to the night | All |
| `plan.followed.day`, `.session`, `.close` | The New York day the plan was followed, its session, and the close on that session | All |
| `plan.moves.stock`, `.sectorFund`, `.spy` | The same three moves from that session to the night | All |
| `plan.health.state` | As stored on the plan | All |
| `plan.nextCheck.date`, `.rule`, `.waitsOn` | As stored on the plan | Research, player |
| `plan.check.owed` | Whether the wake job held an open wake for the plan on the night, since which night, and for which reasons | All |
| `plan.report.nextDate` | The next report date a stored read of the schedule holds | All |

The eight empty slots, each `null` with `not_built_yet`, are in §9. They have no readers yet, so they are on no cut sheet.

**One real example:** Mastercard on 18 Dec 2026, from the practice run (prices only, so the risk facts say
`risk_facts_not_stored`). One fact a line; the slots are left out.

```text
read               prices null · list b30e8feb106b (the night's: the same) · notTrusted not-trusted/1 · riskFacts null
who.symbol         MA                  2026-12-18  code:api/_utils/dailyBars/list.js
who.name           Mastercard Inc      2026-11-26  code:api/_utils/sharedResearch/gameCompanyNames.js   sessionsOld 16
who.sector         Financials          2026-12-18  code:api/_utils/dailyBars/list.js, code:api/_utils/rankingConfig.js
who.sectorFund     XLF                 2026-12-18  code:api/_utils/dailyBars/list.js
who.inGame         true                2026-12-18  code:api/_utils/rankingConfig.js
price.close        654.8               2026-12-18  dailyBars/MA_2026
price.open         648.92              2026-12-18  dailyBars/MA_2026
price.high         661                 2026-12-18  dailyBars/MA_2026
price.low          648.01              2026-12-18  dailyBars/MA_2026
price.volume       7879100             2026-12-18  dailyBars/MA_2026
price.priorClose   645.77              2026-12-17  dailyBars/MA_2026   sessionsOld 1
moves.lastSession     stock  0.013983306750081193   fund  0.012165898617511495   SPY  0.011472036043051359   from 2026-12-17
moves.overnight       stock  0.004877897703516654   fund  0.003133640552995365   SPY -0.003017493116778347   from 2026-12-17
moves.fiveSessions    stock -0.00987404170383932    fund  0.011047689191677312   SPY  0.03133462830892264    from 2026-12-11
moves.twentySessions  stock  0.04517158818834788    fund -0.012054695933789161   SPY  0.016092307262491667   from 2026-11-19
range.highestClose 677.43              2026-12-18  dailyBars/MA_2026   on 2026-12-08
range.lowestClose  471.55              2026-12-18  dailyBars/MA_2026   on 2026-06-03
range.historyStart 2026-01-02          2026-12-18  dailyBars/MA_2026
risk.*             null, risk_facts_not_stored (all nine)
notTrusted.*       splits [], splitAnswersUnknown [], datesNotTrusted [], sessionsMissing []
```

As stored, one of those facts is
`{"asOf":"2026-12-18","from":["dailyBars/MA_2026"],"value":0.013983306750081193,"window":{"from":"2026-12-17","to":"2026-12-18"}}`.

## 3. The rules, as built

1. **Facts only.** The sheet holds numbers, dates, symbols, names, yes or no, and codes from fixed lists. A test looks for words of
   judgement in the paths, the reasons and a whole sheet. Task 5.1's own tier words are the one thing near the line, and no reader is shown them (§11).
2. **Dated and sourced.** `known` in `build.js` throws on a fact with no value, no date or no source, and `notKnown` throws on a
   reason off the list. Every reason is made to happen by a test, but one: `symbol_with_dot` cannot happen on the list as it
   stands, since it writes every share class with a dash. "No split", "no open wake" and "not one of the 228" are known answers,
   not nulls.
3. **Nothing after the night.** `known` throws on a date after the night. The tests plant a later bar, a later split, a later night
   with its split answer, later risk facts, later runs of the wake job, a check closed later, a stop, a run cut off half way and
   report dates that came, went and came back. The sheet's bytes do not change. The practice run does it on the real list (§6), and
   a random run does it on the wake job (the end of this section).
4. **Same input, same sheet.** Keys are in one order, and the sheet is frozen. A test turns every map of every document round and
   gets the same bytes. No clock and no chance is read; the guard looks for them.
5. **It writes nothing.** The guard looks for every way to write, and for `marketFacts`. A test holds that no document changes.
6. **Stale is said.** `sessionsOld` is on every fact dated before the night, and on none of the night's own.
7. **Prices are raw.** A window that crosses a split or a listed date is null for that reason, even when something else is missing in
   it too. Then come a missing price and a split answer that was never given. The split answers are task 5.1's own. One it
   stores on a day with no session counts as well.
8. **Who may read what.** `FACT_READERS` in `model.js` has one line for each fact but the empty slots, and a test holds it against the prompt's tables and
   the rulings. A fact with no line reaches no reader, and one that is no named slot either cannot be built: the builder throws. `forReader` leaves out a fact a reader may not see with its
   name, so not even its reason is shown.
9. **No other player's data.** The plan part is built only from the plan handed in. No player's id is on any sheet, and none of
   research's words. The stock part is the same bytes with any plan and with none.

**The plan's dates.** On `main` a plan's next check and health are written when it is followed, and the only later write is the
player's stop. So they are dated by the day it was followed. A plan written again in some other way is dated by that write; for a
night before it they are `changed_after_the_night`.

**A check owed** is judged by the nights each wake carries, not by what the wake is now. So a wake a later check closed was
still open on the night. The job for a night runs the next morning, so a player can stop a plan after the night and before the
run; a check owed since an earlier night was owed on the night all the same. (One that first fell due on the night is not: the run finds
the plan stopped and opens no wake, and the fact is what the wake job holds.) A wake that is this plan's and cannot be read makes the answer "not
known", never "no".

**A plan's wakes are found by their ids,** because the wakes' reader finds them only while they are open. An id is worked out from the
plan, the reason and the date or symbol, so the sheet asks for every one a run through the night can have made: a check date's
and a report's, for each day since the plan was followed; and the form's own check date, which can be older than that. A plan written
again with a new check date loses none of them.

**The next report date** is the newest answered read of the schedule by the night. Two kinds are stored: the research form's own
(on the plan), and the wake job's. The sheet reads the job's answers in two places: `datesRead` on a report's own wake, and
the facts a wake was made and opened on, a check date's included. Two more are left out on purpose, because a past night's sheet would
change: the facts a heads-up was made AGAIN on, which the next time writes over; and the answers a half-done run keeps on its
night's document, which are cleared when the night is done. The three symbols whose dates
are marked unknown say `vendor_code_unknown` whatever is stored.

**The random run.** 320 made-up histories of the wake job, through its own decision: dates that come, go and come back, failed reads, missed and
cut-off nights, requests, checks that close wakes and move the check date, and stops. Each of 5,395 nights' sheets, as built that night,
was compared with the same night built again at the end. No report date changed. The owed check changed only where the night's own check
had closed the wake (§10, question 2). The next check and the health became "changed after the night" where the plan was written again.
In half of the histories every wake was also looked for by its id: 1,330 wakes, none that the sheet would not look for.

## 4. What differs from the prompt, and why

1. **A fifth file, `source.js`.** The prompt names four. It is the scan's pattern: the other tasks' import guards name one file of
   this folder, not three.
2. **`stock.notTrusted.splitAnswersUnknown` is one more fact than the table asks for.** Without it an empty list of splits would
   read as "there was none" on a night the split file never came, which rule 2 forbids.
3. **A risk fact whose own window touches a "not trusted" date is null, not copied.** Task 5.1 measured it before that list was made,
   and the setup scan withholds the same ones. On 18 Dec that is three stocks. One that task 5.1 restated across a split is
   copied as it is, with its `restated` (§10, question 3).
4. **A wake is named by its collection (`ideaWakes`), never by its id.** The id is a hash of the plan, the reason and the date or peer.
   The archetype may not see whose report a plan waits on, and code could work it out from the id.
5. **`inGame` is not known for a night before 25 Oct 2026.** Eleven stocks left the 228 that day, and what the list was before is not
   kept. A test holds the list, so the next change to it must move the date.
6. **Two stored places that hold report dates are not read:** the market data cache and the game's earnings queue. No reader of tasks 5.1,
   2.1 or 3.1 reaches them, and both are written over in place, so they cannot say what was known on a past night. The reason
   `not_kept_yet` says it plainly: no stored document *the sheet reads* holds the date.
7. **The reader asks for all of that player's open wakes,** not only this plan's, because that is the reader task 3.1 has. It keeps this plan's, and
   those too broken to say whose they are. Rule 9 says no player data beyond the plan handed in: none of it is on the sheet, but for the broken
   wake that §8 names.
8. **`read` leaves out two numbers:** the plan's own `rev`, because a later write raises it and a past night's sheet would change; and the rule
   version each wake was made under. It carries the version of the plan's shape, and the wake night's shape and rule versions. Rule 4 asks for the versions of what was read.
9. **`gameCompanyNames.js` says it is "for four uses only"; this is a fifth** (showing the name). The file is not changed.

## 5. The guard edits, whole, and the proof that nothing reads it

Named additions only. The scan's list of who reads the "not trusted" list was empty; it now names this folder's one door.

| File | Added |
|---|---|
| `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, `ALLOWED_OUTSIDE` | `api/_utils/factSheet/source.js`, `reader.js`, `__fixtures__/stored.js`, `stock.test.js` |
| The same file, the exact list of `list.js`'s importers | `api/_utils/factSheet/source.js` |
| `api/_utils/researchUniverse.boundary.test.js`, `ALLOWED` | `api/_utils/factSheet/source.js`, `factSheetImportGuard.test.js` |
| The same file, `DAILY_LIST_NAMERS` | `api/_utils/factSheet/source.js` |
| `api/_utils/planWakes/planWakes.census.test.js`, who imports the wakes' modules | `store.js` and `reader.js`: `api/_utils/factSheet/reader.js`. `model.js`, `rules.js`, `requests.js` and `earnings.js`: `api/_utils/factSheet/source.js` |
| The same file, who names the three collections | `api/_utils/factSheet/build.js` (it reads none of them: it names them as a fact's source) |
| `api/_utils/setupScan/setupScanImportGuard.test.js`, who reads the "not trusted" list | `api/_utils/factSheet/source.js`, and the row's title says so |

The same edits, line for line:

```diff
+++ b/api/_utils/dailyBars/dailyBarsImportGuard.test.js
@@ -54,0 +55,5 @@
+  // Beta task 5.3 (the fact sheet): its one door for the pure files, its one reader, its stored fixture and its stock rows.
+  'api/_utils/factSheet/source.js',
+  'api/_utils/factSheet/reader.js',
+  'api/_utils/factSheet/__fixtures__/stored.js',
+  'api/_utils/factSheet/stock.test.js',
@@ -104,0 +110 @@
+      'api/_utils/factSheet/source.js',
+++ b/api/_utils/planWakes/planWakes.census.test.js
@@ -44 +44,2 @@
-    ['store.js', ['scripts/plan-wake-night.mjs']],
+    // beta task 5.3: the fact sheet reads a plan's wakes (its reader.js: by id, and a night's record); its source.js passes on pure rules
+    ['store.js', ['api/_utils/factSheet/reader.js', 'scripts/plan-wake-night.mjs']],
@@ -46 +47 @@
-    ['reader.js', []],
+    ['reader.js', ['api/_utils/factSheet/reader.js']],
@@ -49,2 +50,2 @@
-    ['model.js', ['api/_utils/playerRemoval/model.js', 'scripts/plan-wake-night.mjs']],
-    ['rules.js', []], ['requests.js', []], ['peers.js', []], ['earnings.js', []], ['intervals.js', []],
+    ['model.js', ['api/_utils/factSheet/source.js', 'api/_utils/playerRemoval/model.js', 'scripts/plan-wake-night.mjs']],
+    ['rules.js', ['api/_utils/factSheet/source.js']], ['requests.js', ['api/_utils/factSheet/source.js']], ['peers.js', []], ['earnings.js', ['api/_utils/factSheet/source.js']], ['intervals.js', []],
@@ -97 +98,2 @@
-    expect(namersOf(TEXT)).toEqual(['api/_utils/planWakes/model.js', 'api/_utils/planWakes/reader.js', 'api/_utils/planWakes/requestStore.js', 'api/_utils/planWakes/store.js', 'api/_utils/playerRemoval/model.js']);
+    // factSheet/build.js reads neither: a fact it takes from a wake names that document as its source
+    expect(namersOf(TEXT)).toEqual(['api/_utils/factSheet/build.js', 'api/_utils/planWakes/model.js', 'api/_utils/planWakes/reader.js', 'api/_utils/planWakes/requestStore.js', 'api/_utils/planWakes/store.js', 'api/_utils/playerRemoval/model.js']);
+++ b/api/_utils/researchUniverse.boundary.test.js
@@ -74,0 +75,3 @@
+  // Beta task 5.3 (the fact sheet): its one door reads a listed company's name; its import guard names that door's modules.
+  'api/_utils/factSheet/source.js',
+  'api/_utils/factSheet/factSheetImportGuard.test.js',
@@ -152,0 +156 @@
+  'api/_utils/factSheet/source.js', // beta task 5.3: the fact sheet's one door (what is listed, each stock's sector fund, the list's version)
+++ b/api/_utils/setupScan/setupScanImportGuard.test.js
@@ -66 +66 @@
-  it('the "not trusted" list imports nothing and only the scan reads it', () => {
+  it('the "not trusted" list imports nothing, and only the scan and the fact sheet (beta task 5.3) read it', () => {
@@ -69 +69 @@
-    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path)).toEqual([]);
+    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path)).toEqual(['api/_utils/factSheet/source.js']);
```

**Nothing reads it yet.** `factSheetImportGuard.test.js` parses every file under `api`, `src`, `scripts` and `test`: only the
practice script imports the folder.

**With it deleted the suite still passes.** Taking out the folder, its practice script, these two records and the guard lines above
leaves `main`'s own tree, hash for hash (`3f3cee5b4`). That tree is also the head of the last branch merged, `27b506201`, whose checks on GitHub were
all green: the four unit shards, the guards and the rules suites. The guard lines have to go with the folder: they
are exact lists, and one that names a missing file is meant to fail.

**The full run** was on `20e8cb571`. After it came these two records, which no test reads, and one row of this folder's `stock.test.js` made stricter (`c70a3f42b`).
The folder's 188 rows were run again with it and pass.

**The one row that failed in it:** `src/screens/filmRoomV2/FilmRoomFlow.words.reads.jsdom.test.jsx:76`, the first row of its file: it
found no words on the screen yet. The row gives the screen a fixed 60 ms or so to load, and the machine was busy: the suite took 9.4 minutes, where
4.5 is usual. So it is most likely timing under load; it was not made to fail again, so that is not proved. This branch changes no file under `src`, and
that test loads no file the branch changes. Run by itself on the same commit, the file passed five times out of five. The suite was not run a second time, because the prompt asks for one run. All 188 of this folder's rows passed in it.

## 6. The practice run

`scripts/experiments/fact-sheet-practice/practice.mjs`, on the founder's PC, from the read-only copy of the kept prices
(`snapshot.ndjson`, prices only, through 18 Dec 2026). It reads that one file and refuses to write beside it. Nothing from it is
committed but the numbers, the one example of §2 and the few prices of §7.

- **2,485 sheets** for 18 Dec 2026: 2,469 stocks and 16 funds.
- **Time:** what every sheet of a night shares is read once, in about 20 ms; then about 2 ms a sheet, from memory. The database's own
  time is not in that.
- **Size:** 3,999 bytes the smallest, 4,628 the middle, 9,479 the largest. With task 5.1's risk facts on it: 4,235, 7,093 and 10,677. (Before
  the two lists of 120 moves were left out: 4,235, 12,177 and 12,827.)
- **Same bytes** with every map and the list in the opposite order.
- **The fence, on the real list:** 27 Oct 2026 built from the whole file and from the file cut after that night gives the same bytes on
  all 2,485. So does 18 Dec with a later bar and a later split planted on every symbol. As a control, the same bar and split planted on
  18 Dec itself change all 2,485, so the plant does land where the sheet reads.

**The 2,469 stocks, fact by fact.** Every fact not named here is known on all of them.

| Fact | Known | Null, by reason |
|---|---|---|
| `price.close`, `.open`, `.high`, `.low` | 2,452 | `no_bar_tonight` 17 |
| `price.volume` | 2,450 | `no_bar_tonight` 17, `unusable_volume` 2 |
| `moves.lastSession.stock`, `moves.overnight.stock` | 2,452 | `no_bar_tonight` 17 |
| `moves.fiveSessions.stock` | 2,451 | `no_bar_tonight` 17, `gap_in_window` 1 |
| `moves.twentySessions.stock` | 2,446 | `no_bar_tonight` 17, `gap_in_window` 1, `split_in_window` 4, `not_trusted` 1 |
| `range.highestClose`, `.lowestClose` | 2,405 | `split_in_window` 52, `splits_unknown` 11, `not_trusted` 1 |
| the nine `risk` facts | 0 | `risk_facts_not_stored` 2,469 (the file holds prices only) |
| the seven `later` slots | 0 | `not_built_yet` 2,469 |

**The 16 funds:** all prices, moves and ranges are known. The name is `no_name_held`; the sector, the sector fund, its moves, the
swing rank and the fund fact are `not_a_stock`; the other seven risk facts are `risk_facts_not_stored`.

**A second pass, kept apart,** put task 5.1's own calculation of the night's risk facts in the place of the stored ones, to see the
copy at full size. 2,414 stocks have every risk fact. Task 5.1 itself counts 2,417: the three between are the ones withheld for a listed date.
No other fact changed on any sheet. It is a stand-in: the stored documents themselves were not read.

## 7. Five stocks to check by hand

The five whose symbols sort first after "M". Each move is the last number over the first, less 1. The last session is 18 Dec over
17 Dec; overnight is 18 Dec's open over 17 Dec's close; five sessions is 18 Dec over 11 Dec; twenty is 18 Dec over 19 Nov.

| Symbol | 19 Nov close | 11 Dec close | 17 Dec close | 18 Dec open | 18 Dec close |
|---|---|---|---|---|---|
| MA | 626.5 | 661.33 | 645.77 | 648.92 | 654.8 |
| MAA | 113.4 | 115.14 | 117.86 | 118.3 | 117 |
| MAAS | 9.2 | 15.17 | 20.64 | 20.91 | 20.23 |
| MAC | 23.61 | 23.21 | 23.3 | 23.02 | 23.36 |
| MAIN | 55.66 | 55.93 | 56.8 | 56.66 | 57.45 |
| XLF | 55.58 | 54.31 | 54.25 | 54.42 | 54.91 |
| XLK | 160.69 | 156.07 | 165.48 | 164.92 | 168.27 |
| XLRE | 42.88 | 43.57 | 44.21 | 44.25 | 44.3 |
| SPY | 715.87 | 705.29 | 719.14 | 716.97 | 727.39 |

| Symbol | Sector fund | Last session | Overnight | Five sessions | Twenty sessions |
|---|---|---|---|---|---|
| MA | XLF | 0.013983 | 0.004878 | −0.009874 | 0.045172 |
| MAA | XLRE | −0.007297 | 0.003733 | 0.016154 | 0.031746 |
| MAAS | XLK | −0.019864 | 0.013081 | 0.333553 | 1.198913 |
| MAC | XLRE | 0.002575 | −0.012017 | 0.006463 | −0.010589 |
| MAIN | XLF | 0.011444 | −0.002465 | 0.027177 | 0.032160 |
| XLF | | 0.012166 | 0.003134 | 0.011048 | −0.012055 |
| XLK | | 0.016860 | −0.003384 | 0.078170 | 0.047172 |
| XLRE | | 0.002036 | 0.000905 | 0.016755 | 0.033116 |
| SPY | | 0.011472 | −0.003017 | 0.031335 | 0.016092 |

The sheet keeps every digit; the table rounds to six places.

## 8. Known limits

- **The stored risk facts and real wakes were not read.** The practice run has prices only. The plan part is proved on plans made by
  the form's and the plan's own functions, and on wakes made by the wake job's own decision, never on live documents.
- **A plan that another task rewrites** (task 3.2 will) loses its earlier next check: only the latest is on the plan. For a night before
  the rewrite, the next check and the health are `changed_after_the_night`. If such a plan is stopped later, the same is said of
  the nights between the rewrite and the stop, because the stop overwrites the write's date. §9 says what task 3.2 can store.
- **A check closed for the night itself reads as not owed** on that night's sheet, while the sheet the check acted on said it was (§10,
  question 2).
- **A moved report date can be missed.** The wake job keeps what it read only on a wake. While a plan has none (no check due, no report within
  three sessions), a newer date it read is kept nowhere, and the sheet shows the form's older one, with its day and its age. This is
  the ordinary state between checks. The same happens in one rarer case with a wake there: a heads-up made, withdrawn and made again keeps its
  newest read in the place the sheet leaves out (§3), so that very night's sheet can show the older date. The report dates for the
  whole list, a later task, would end both.
- **A request record keeps ten answers.** A plan with more than ten answered requests can lose an old one's wake. A sheet built again for a night
  before the oldest one kept says `changed_after_the_night` for the owed check and the report date. For a later night, if the lost wake
  was still open, `since` can be too late or the answer "not owed", and a report date only it held is missed.
- **An owed check on a night whose run is half done** is true, from the wakes already there, but its `reasons` may not be all of them. With no
  document for the night, `read.plan.wakeNight` is null and says so. With a half-done one it looks like a finished night's.
- **A broken open wake that names no plan** makes the owed check "not known", as it should, but a report date it holds for the stock can still be
  shown. No job writes such a wake.
- **A report before the open on the night itself** is still given as the next report on that night's sheet, though it has come. Two of the
  three places that hold report dates keep no time of day.
- **A bar or a split answer that came late** for a session on or before the night changes the sheet when it is built again. The store does
  not say when each was first known.
- **Looking for a plan's wakes costs reads.** One for each day since the plan was followed, for its check date, its stock and each peer: 30 days
  and 5 peers is about 250 reads. A reader of one plan's wakes in `planWakes` will make it one query (§9).
- **A stored document that is broken inside** (a bar with no low, a risk fact with no window) is an error, and that stock has no sheet. The
  jobs that write them never do. Only a broken wake becomes one "not known", because the wake job itself says such a wake can exist.
- **A fund's or stock's volume of 0** is `unusable_volume`, task 5.1's own rule for it.
- **Before the wake job has run for the night,** the only read of the schedule may be the form's, which begins the day after it was
  made. So a report on the very day the form was read is not on that night's sheet.
- **A name is not known for a night before 26 Nov 2026,** the day both name lists were fetched.
- **A night kept under another version of the list** says nothing of a stock's sector and fund, unless task 5.1's facts for that night name the fund.

## 9. For the tasks that will read this

**The call:**

```js
import { readNightShared, readFactSheet } from '../factSheet/reader.js';
import { forReader } from '../factSheet/forReader.js';

const shared = await readNightShared(db, night);            // once a night; { ok: false, code } when the night is not complete
const r = await readFactSheet(db, { symbol, night, plan, shared }); // plan: the stored ideaPlans document, or left out
if (r.ok) use(forReader(r.sheet, 'archetype'));             // 'research', 'archetype' or 'player'
```

Without a sheet, `code` is one of `night_not_a_session`, `night_not_complete`, `symbol_not_on_the_list`, `plan_unreadable` or
`plan_for_another_symbol`. Each caller adds itself to the list at the end of `factSheetImportGuard.test.js`.

| Task | Call | It fills |
|---|---|---|
| 3.2, the check on a followed plan | `readFactSheet` with the plan, before it writes anything; `forReader(sheet, 'research')`; store the whole sheet in its own record | `plan.later.researchSinceCheck` |
| 6.5, the archetype's read | `readFactSheet` with the plan; `forReader(sheet, 'archetype')` | `stock.later.setupRead`, `stock.later.setupLevels` (with 5.2) |
| 6.1, the archetype's own sentence | `forReader(sheet, 'archetype')` on the sheet 6.5 stored. A fact not marked for the archetype is not on it, not even its name | |
| 3.3, the player's cards | `forReader(sheet, 'player')` on the sheet the check stored | |
| 5.5, the stamps | | `stock.later.marketStamp`, `stock.later.sectorStamp` |
| 6.6, character facts | | `stock.later.character` |
| After the scan runs live | | `stock.later.setupCases` |
| The report dates for the whole list | | `stock.later.reportDates` |

- **To fill a slot:** build the fact in `build.js` where the group `later` is put on the sheet (`buildSheet`), in place of `not_built_yet`, take its line out of `EMPTY_SLOTS`, have its readers
  ruled and write them in `FACT_READERS`, and raise `FACT_SHEET_VERSION`. Until it has that line it reaches no reader. A sheet stored while the slot was
  empty never shows it, even when it is cut after the ruling.
- **Code that needs the liquidity tier** (sizing, the archetype's gates) reads the whole sheet. No cut sheet has it.
- **The call will change once:** task 3.2's job session adds a reader of one plan's wakes to `planWakes`. `reader.js` then asks it in place of looking each
  wake up by its id (`wakeIdsOf`), and the note on reads in §8 goes.
- **Task 3.3 reads a stored sheet** (ruled). `planWakes.census.test.js` forbids any route to load the wakes' reader, `reader.js` loads it, and that guard
  stands. The player's card is about a check, and the check stores the sheet it acted on.
- **Any card that shows a report date shows the day it was read** (ruled): the fact's `asOf`.
- **Task 3.2, when it rewrites a plan:** the check for a night runs the next morning, so its write carries the next day's date. The night's
  sheet, built again after it, then says `changed_after_the_night` for the next check and the health. So store the sheet the check
  acted on; and store on the plan the night each was set for (`health.at` already has the place; the next check has none).
- **The archetype's exam** can rebuild the stock part from stored documents alone. For the plan part, use the sheet the task stored.

## 10. Questions for the plan thread, as asked (the answers are in §11)

1. **Task 5.1's tier words** (`deep`, `liquid`, `thin`, `very_thin`) are on the sheet because section 2 names the liquidity tier. Rule 1 says
   never a word of judgement. As built the word is there, with the dollar volume beside it. Should the archetype see the word, or
   only the number?
2. **A check closed for the night itself.** The night's own check closes the wake, dated that night. The sheet built before it says a check is
   owed; one built after says it is not. As built "check pending" means still pending, which is what a card made after the
   check needs. The other reading is "it was owed when the night ended", whatever the check did since. Which one?
3. **On the night of a split,** the sheet's own moves are null, by rule 7, while task 5.1's stored `risk.move` is a number, because task 5.1
   restates the old price itself. As built it is copied, with `restated` naming the split. Is that right, or should it be null too?
4. **Size.** With the risk facts a sheet is about 12 KB, most of it two lists of 120 past moves that task 5.1 stores. As built they are
   copied whole, as section 2 says. Should the sheet drop the lists and keep the numbers?
5. **The empty slots** are marked for all three readers, since section 2 does not say. The task that fills each should rule on it.
6. **A small reader of one plan's wakes** in `planWakes` (one query by the plan's id) would replace the lookup by id and make it
   cheaper. It is outside this folder, so it was not added. Should task 3.2 add it?

## 11. The rulings of 22 Dec 2026, and what they changed

The plan thread accepted the build at `a3240b265` and ruled on the six questions. GitHub ran the whole suite green on that commit, so the one row that failed
in the local run is not held against it.

| Question | Ruling | Changed |
|---|---|---|
| 1. The tier words | On the whole sheet, for code. On no cut sheet, for any reader. The dollar volume stays for all three | Yes |
| 2. A check closed the same night | Keep: "check pending" means still pending. The check stores the sheet it acted on | No |
| 3. The night of a split | Keep: task 5.1's restated move is copied with `restated`, and the sheet's own moves are null | No |
| 4. Size | The two lists of 120 past moves go. Every number made from them stays, and `from` names the document that holds the lists | Yes |
| 5. Empty slots | On no cut sheet, not even by name. The task that fills one rules on its readers. A fact with no ruling reaches no reader | Yes |
| 6. A plan's wakes | Task 3.2's job session adds the reader to `planWakes`. The lookup stays as built until then | No |

Two limits were ruled as well: task 3.3 reads a stored sheet, and a report date that moved between checks is accepted as a named limit (§8, §9).

**The changes,** at `63ffcea23`. The rows came first: 12 failed on the code as it was.

1. **The tier** has a line in `FACT_READERS` with no reader in it. Leaving out the fact alone was not enough: `read` carries task 5.1's limits, which spell the four words with
   the dollar volume each starts at. `forReader` leaves those limits out too. The whole sheet keeps them.
2. **The lists** are `unusualMove.priorMoves` and `overnightDrops.moves`. What stays: how many moves there were, how many were smaller, the line and its rank, and the worst drops with
   their dates. `from` already named the document, `dailyRiskFacts/{night}_{symbol}`.
3. **An empty slot** has no line in `FACT_READERS`. A fact with no line used to stop `forReader` with an error; it is now left out, for every reader, and the builder still refuses to
   make a sheet with a fact that has no line and is no named slot. One more case is held: a sheet stored while a slot was empty, and cut after the slot has its ruling, does not show
   "not built yet" either.

**The new figures.** With the risk facts a sheet is 7,093 bytes at the middle, 4,235 the smallest and 10,677 the largest (it was 12,177, 4,235 and 12,827). With prices only it is the same bytes as
before, as it should be, since the lists come with the risk facts: 4,628 at the middle, the same sha-256. A sheet took 0.5 and 0.9 ms in two runs on a quieter machine;
the 2 ms of §6 was measured with other work running. The version stays `fact-sheet/1`: nothing has read a sheet yet.
The folder has 194 rows.

**Held by:** 34 planted bugs, 34 caught, and one fresh reviewer on the diff alone, who found nothing serious (the review record, "The rulings' changes"). Its small points are
closed at `9c815a8bb`: rows, one comment and one filter that did nothing. The sheets are the same bytes with it. The full suite was not run again here: GitHub's checks run it on the push.

**Merged after it:** `main` at `55f07672e` (pull request 1212, the setup scan's nightly job). Two guard lists had both sides' lines at one place, and both sets are kept. Nothing the sheet reads changed.
With the folder, its script and its guard lines taken out, what is left is that `main`'s own tree, hash for hash (`4ea95156d`).
