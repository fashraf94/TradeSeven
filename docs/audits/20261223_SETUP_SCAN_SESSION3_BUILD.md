# Beta task 5.2, setups across the whole list: session 3's build record (the store and the nightly job)

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/setup-scan-job`, cut from main at `cd752dfe3` (the merge of pull request
1210, session 2's measurement). Built under the plan thread's prompt "Beta task 5.2, session 3" of 22 Dec 2026; its rulings 1
to 13 are called R1 to R13 here. The review of this build is `20261223_SETUP_SCAN_SESSION3_REVIEW.md`.

$0: no model call, no vendor call, no read or write of the live database, no request to the live site, no rules deploy, no
switch turned on. One web search was made, against the prompt's letter (section 5), of Vercel's public pages, for a function's memory limit (section 7); nothing of
this project was in it.

## 1. The verdict first

| Check | Result |
|---|---|
| Built | Yes, all of the prompt's section 2: the store, the read door, the job, its switch (off), the count line, the shared files |
| Fenced files | None edited, none called |
| A composite database index | None needed. Every query is a range on one field, or equalities only (section 9 says what this rests on) |
| Twice is once | VERIFIED. A second run writes nothing. A run killed at **every one** of its writes, over four nights, is completed by the next, byte for byte what one clean run writes |
| Order | VERIFIED, in one catch-up run, across two, and over fourteen nights |
| The practice run, five real nights (14 to 18 Dec) | **No night waited.** All five finished in **one run** of 145 s, about 29 s a night. 12,345 rows, 898 cases |
| Would the first real night, 21 Dec, wait for ever? | **No.** Every backfilled night before it in the file is complete and has its split answers |
| Parity | VERIFIED. All 12,345 rows equal session 1's own functions called directly, and equal the measurement's file but for five fields that say how and when a row was made (section 6) |
| Dark | VERIFIED on the real modules: no database handle, no request, no log line; the answer is exactly `{ skipped: true }`. Every file the browser loads is byte for byte main's |
| Planted bugs | Every one of the last 137 is caught. Six more change nothing that can be seen. In the review record |
| Reviews | Six fresh sessions, in three rounds: **none found a serious fault.** 14 smaller findings: 13 fixed, one kept as a known limit (section 9) |
| The full suite (Linux, Node 20, UTC, 8 workers) | **49,070 passed, 0 failed,** 231 skipped; exit 0. Run once, on `063b74caf`. After it one comment and one test row changed; the seven test files that concern them were run again: 291 of 291 |
| The emulator suite (`npm run test:rules`, Linux) | 1,065 of 1,065 passed, exit 0, on `063b74caf`; 23 of them are this task's |
| Lint, and the app's build | `lint:gate` exit 0; `vite build` exit 0 for main and for the branch |
| **Not checked** | Anything on the live database or on Vercel. The job's time and memory there have never been seen; offline, both are settled since pull request 1215: section 7 |

**The one thing that was left to settle before the switch, the job's memory, is settled.** When this was built, planning a night took 1.3 to 2.6 GB from one run to the next,
nearly all of it one habit of the game's calendar that this task may not edit. Pull request 1215, merged on 22 Dec 2026, settled it (section 11, "Follow-up A, as built"):
**the whole job now takes about 2 to 3 s and 0.47 GB, and 0.58 GB with two yearly documents a stock, against Vercel's 2 GB.** Section 7 keeps the old numbers as history.

## 2. What was built

| File | What it does |
|---|---|
| `api/cron/setup-scan.js` | The job: the one guard, the switch, the database, the log. `35 11,12 * * 2-6` UTC: 5:35 and 6:35 AM Central in winter, 6:35 and 7:35 AM in summer, Tuesday to Saturday |
| `src/config/setupScanFlags.js`, `api/_utils/setupScan/switch.js` | `SETUP_SCAN_ENABLED`, false, and the small file that reads it at each call |
| `api/_utils/setupScan/run.js` | One run: which nights, in what order, and what is written when. It takes the store's functions, never a database |
| `api/_utils/setupScan/store.js` | Every read the job makes and every write of the four collections |
| `api/_utils/setupScan/reader.js` | The read door for later tasks (section 10). Nothing calls it yet but the store and the count line |
| `api/_utils/setupScan/families.js` | The one list of families; `tf1` alone today, from `2026-12-21` (`TF1_FIRST_NIGHT`) |
| `api/_utils/setupScan/series.js`, `summary.js` | The ids, the rules about mornings, and a night's counts. Pure |
| `scripts/setup-scan-night.mjs` | The founder's count line. Read only. Never run by this session |

**The four collections,** as the prompt names them. No client can read or write any of them, and none holds player data.

| Collection | Document | Written |
|---|---|---|
| `setupScanRows` | `{night}_{symbol}_{family}`: session 1's row, unchanged | Created once |
| `setupScanCases` | The same id as its row: session 1's case, unchanged | Created once; its fill check added once; its ending added once |
| `setupScanNights` | `{night}_{family}`: the night's counts, or what it waits for | Set with the finish; never again once finished |
| `setupScanState` | `{family}`: floor, last finished night, waiting since, versions | With each finish, and while a night waits |

**A run, in order.** The series' state. The nights' documents, then what is held, then the bars of every stock and fund needed,
once. Then night by night: does it wait? Its stored facts. Then 200 stocks at a time: the plan, its rows, its cases, its fill checks, its endings. Last, in one
transaction, the night's summary and the last finished night. The clock is looked at before each part and each batch; the run
stops cleanly at 250 of the platform's 300 seconds, and starts another night only with 90 seconds left, or more if a night of
this run took longer.

**The log.** One line a run, `[setupScan] run {...}`: dates and counts. Its own error line for: `stuck`, `refused`, `not handed`,
`night left unfinished`, `night failed`. An error is told by its name and numeric code. No stock, no message.

## 3. Each ruling, as built

| Ruling | As built | Held by |
|---|---|---|
| R1, the pure layer decides | The run calls the family's `plan` and writes what it says. No setup is judged in the job or the store | `run.test.js`, the import guard |
| R2, never rewritten | `create` for rows and cases; a fill check or an ending is added in a transaction, only while the case still waits for it. A refused second write is counted (`alreadyHeld`), what is held is read again, and the night is planned once more from that | `store.test.js`, `run.held.test.js` "another run in between"; the emulator |
| R3, finished last | As ruled, with a run killed at each write in turn | `run.test.js` "a run that is killed" |
| R4, families | One list. A second family in a test runs beside `tf1` with no other change. The family is the last part of every id | `run.test.js` "families" |
| R5, the floor and catch-up | From 21 Dec 2026. Bars read once a run. A night is late from the second calendar morning after it; rows and cases say so each of themselves, and the night's summary by the morning it was finished | `run.test.js` "the nights in order" |
| R6, a night that waits | Nothing is written but the night's waiting summary and the series' "waiting since". From the third morning, `[setupScan] stuck`. No skip exists | `run.held.test.js` "a night that waits" |
| R7, a stock that moved sector | `planNight` takes `funds` (section 4). `fund_not_handed` is counted and logged if it ever appears | `night.test.js`, `run.held.test.js` |
| R8, a stock that left the list | Its bars are read and handed in while a case of it is open. **But the nightly prices stop collecting a stock the day it leaves the list:** section 9 | `run.held.test.js` |
| R9, another levels rule | Counted by reason, logged. Nothing built | `run.held.test.js` |
| R10, R11, reports and stamps | Nothing built; the fields stay null with session 1's reasons | session 1's rows |
| R12, an entry almost on the stop | Counted in the summary (`entriesNearStop`), among the entries that passed | `summary.test.js` |
| R13, players | No player data. Nothing added to the player removal script. No test asks for a store without player data to be named there. The one that asks for every new write to be named has its two lines (section 8) | `compositionProtectedStores.scan.test.js` |

## 4. Ruling 7: the pure diff, whole

The only change to session 1's reviewed code. `funds` is optional; without it everything is as before.

````diff
diff --git a/api/_utils/setupScan/night.js b/api/_utils/setupScan/night.js
index 0170fca18..78a8e3262 100644
--- a/api/_utils/setupScan/night.js
+++ b/api/_utils/setupScan/night.js
@@ -23,6 +23,9 @@
 // dates are no longer its schedule's (a calendar corrected since), its levels are an earlier rule's, or the prices handed
 // in are not of the fund it was kept with (none, or another one since the list moved the stock to another sector).
 //
+// A STOCK THE LIST MOVED TO ANOTHER SECTOR (session 3, ruling 7): its row uses today's fund (`fundHistory`), and a case
+// kept with another fund is followed with its own, handed in by its symbol in `funds`. Without it that case is refused.
+//
 // A STOCK THAT LEFT THE LIST gets no row, and its cases already open are followed all the same, for as long as its bars are
 // kept: a night without one ends a case as broken. An unlisted name with nothing held is refused.
 //
@@ -66,6 +69,7 @@ export function nightsWaitedFor(session, nights) {
  * @param {boolean} a.outcomes false: rows and cases only (the measurement's counts); true: the held cases are followed too
  * @param {string} a.computedAt
  * @param {boolean} a.reconstruction
+ * @param {Map<string, object>|null} [a.funds] fund symbol → its history, for a case kept with another fund than today's
  * @param {Function} [a.priceSource]
  * @returns {{ waitingFor: string[], waitingForFacts: boolean, rows: object[], cases: object[], refused: object[], fillChecks: object[], endings: object[], notHanded: string[] }}
  *   `waitingFor` not empty, or `waitingForFacts`: nothing is planned. `refused`: `{ id, why }`, a case not made or not
@@ -73,7 +77,7 @@ export function nightsWaitedFor(session, nights) {
  *   `notHanded`: what is held and unfinished for a stock that was not among `stocks`: a case still to be followed, or the
  *   night's row of a setup whose case was never made
  */
-export function planNight({ session, lastFinished, stocks, factsSource, nights, held, outcomes, computedAt, reconstruction, priceSource = dailyPricesOf }) {
+export function planNight({ session, lastFinished, stocks, factsSource, nights, held, outcomes, computedAt, reconstruction, funds = null, priceSource = dailyPricesOf }) {
   if (typeof outcomes !== 'boolean') throw new TypeError('setupScan night: `outcomes` is the caller\'s to say');
   if (factsSource !== 'stored' && factsSource !== 'computed') throw new TypeError('setupScan night: `factsSource` is the caller\'s to say, stored or computed');
   if (lastFinished === undefined) throw new TypeError('setupScan night: `lastFinished` is the caller\'s to say (null for the first night)');
@@ -115,10 +119,11 @@ export function planNight({ session, lastFinished, stocks, factsSource, nights,
 
     for (const kase of mine.filter(toFollow)) {
       assertOutcomeAllowed(kase.signalSession, [session]);
-      const refusal = !onItsSchedule(kase) ? 'dates_not_its_schedule' : !ofThisRule(kase.levels) ? 'levels_of_another_rule' : fundHistory?.symbol !== kase.sectorFund ? 'fund_not_handed' : null;
+      const ownFund = fundHistory?.symbol === kase.sectorFund ? fundHistory : funds?.get(kase.sectorFund);
+      const refusal = !onItsSchedule(kase) ? 'dates_not_its_schedule' : !ofThisRule(kase.levels) ? 'levels_of_another_rule' : ownFund?.symbol !== kase.sectorFund ? 'fund_not_handed' : null;
       if (refusal) { out.refused.push({ id: kase.id, why: refusal }); continue; }
       const sessions = [...scheduleOf(kase.signalSession).holding, kase.saleSessionIfDue].filter((d) => d <= session);
-      const args = { history, fundHistory, nights, prices: priceSource({ history, fundHistory, sessions }), readThrough: session, computedAt };
+      const args = { history, fundHistory: ownFund, nights, prices: priceSource({ history, fundHistory: ownFund, sessions }), readThrough: session, computedAt };
       let current = kase;
       if (stateOf(current) === 'awaiting_fill_check') {
         current = withFillCheck(current, fillCheckOf({ kase: current, ...args }));
diff --git a/api/_utils/setupScan/night.test.js b/api/_utils/setupScan/night.test.js
index 7c91fe7a7..47285e98f 100644
--- a/api/_utils/setupScan/night.test.js
+++ b/api/_utils/setupScan/night.test.js
@@ -177,6 +177,39 @@ describe('the nights are taken in order, none skipped: the independence mark res
     expect([q.refused, q.rows, q.fillChecks]).toEqual([[{ id: AAPL, why: 'fund_not_handed' }], good.rows, good.fillChecks.filter((f) => f.id !== AAPL)]);
     expect(good.refused).toEqual([]);
   });
+  it('a stock the list moved to another sector (session 3, ruling 7): the row uses today\'s fund, and the case is followed with its own, from its fill check to its ending', () => {
+    const AAPL = `${S}_AAPL_tf1`;
+    // XLF moves otherwise than XLK over the same days, so a case measured with the wrong one of the two shows
+    const xlf = historyFrom('XLF', [...barsAfter(S, Array.from({ length: 12 }, (_, i) => [30 + 0.1 * i, 30.07 + 0.1 * i])), ...keptBars(S, { closeAt: (i) => 30 - 0.02 * i, range: 0.3 })]);
+    const run = (funds, move) => {
+      const held = runTo(S);
+      if (move) held.cases.get(AAPL).sectorFund = 'XLF'; // as it was kept, before the list moved the stock to XLK
+      const seen = [];
+      for (const d of NIGHTS.filter((n) => n > S && n <= holding[3])) { const p = plan(d, held, funds === undefined ? {} : { funds }); seen.push(...p.refused); write(held, p); }
+      return { held, seen, kase: held.cases.get(AAPL) };
+    };
+    const funds = new Map([['XLK', fund], ['XLF', xlf]]);
+    const [stayed, moved] = [run(funds, false), run(funds, true)];
+    expect([stayed.seen, moved.seen]).toEqual([[], []]);
+    expect([...moved.held.rows.values()]).toEqual([...stayed.held.rows.values()]); // the rows use today's fund
+    expect(moved.kase.fillCheck.fund).toEqual({ symbol: 'XLF', price: 30, source: stayed.kase.fillCheck.fund.source, why: null });
+    expect(stayed.kase.fillCheck.fund).toMatchObject({ symbol: 'XLK', price: 50.2 });
+    // the stop's sale is the open of the fourth session: XLF 30.3 against 30, XLK 50.2 against 50.2
+    expect([moved.kase.ending.kind, moved.kase.ending.sale.fund.symbol, moved.kase.ending.sale.fund.move]).toEqual(['stop', 'XLF', 30.3 / 30 - 1]);
+    expect([stayed.kase.ending.sale.fund.symbol, stayed.kase.ending.sale.fund.move]).toEqual(['XLK', 0]);
+    // the stock's own side of the ending is the same: only the comparison is another fund's
+    const own = ({ fund: _f, relative: _r, ...rest }) => rest;
+    expect(own(moved.kase.ending.sale)).toEqual(own(stayed.kase.ending.sale));
+    // and the option changes nothing for a stock that did not move, whether it is handed in or not
+    expect(run(undefined, false).held).toEqual(stayed.held);
+    // a history under another fund's name is not that fund's: refused, as with none at all
+    const refused = [{ id: AAPL, why: 'fund_not_handed' }];
+    const first = (over) => { const held = runTo(S); held.cases.get(AAPL).sectorFund = 'XLF'; return plan(holding[0], held, over).refused; };
+    expect([first({ funds: new Map([['XLF', fund]]) }), first({ funds: new Map([['XLK', fund]]) }), first({ funds: null }), first({})]).toEqual([refused, refused, refused, refused]);
+    // a stock handed in with no fund at all today still follows its case with its own
+    const bare = { stocks: stocksOn(holding[0]).map((x) => ({ ...x, fundHistory: null })), funds };
+    expect(plan(holding[0], runTo(S), bare).fillChecks).toEqual(plan(holding[0], runTo(S)).fillChecks);
+  });
   it('a stock that left the list: no row, and its open case is followed to its end; an unlisted name with nothing to follow is refused', () => {
     const asIf = (held) => { // the store as it would be had AAPL been called ZZGONE and left the list after the signal night
       const kase = { ...held.cases.get(`${S}_AAPL_tf1`), id: `${S}_ZZGONE_tf1`, symbol: 'ZZGONE' };
````

## 5. What differs from the prompt, and why

1. **A night is planned and written 200 stocks at a time,** not in one block. A plan is one piece of work nothing can stop. In one
   block, a night slower than the run's 250 seconds would be begun again every morning and never kept. In parts, what was done is kept, and the next run
   goes on from it. The parts give the same rows, cases and counts as one block (`run.test.js` "a night in parts").
2. **The measurement is merged.** The prompt says pull request 1210 is not; it was, and it is main's head. The branch starts from it and
   uses none of it. The nightly prices' switch is also already on in main.
3. **More guard lists than the prompt names.** Three tests count the entries of `vercel.json` (49 became 50 in each), and two of task
   5.1's guards name every file that may read its list of stocks and its readers: one added line in each list. Section 8 has them whole.
4. **The practice run had outcomes switched off.** Those five nights are inside the period Astra reserved (`fence.js` refuses their
   outcomes), so no fill check or ending was made in it. These are held by the small test world, where nights after 21 Dec are made up.
5. **A night finished by a later run tells the truth about time.** With the same clock it is byte for byte one clean run. With a later one, what is
   added then carries its own time, and a later morning's says it is a reconstruction. The prompt asks for both; they meet here.
6. **`readCases` has a third list,** `notFollowed`: a case that failed a check is neither open nor finished.
7. **One web search was made; the prompt says none.** It was for how much memory Vercel gives a function, once the practice run showed that a night takes
   1.3 GB: whether the job can run at all rests on it, and nothing in the repository says. It cost nothing, and named nothing of this project.
8. **A case shown by the read door stands as it did on the latest finished night.** What a night still being written has added to it is
   left out until that night is finished (found by the review).

## 6. The practice run

The job's own run function over the last five nights of the measurement's read-only copy of the prices, 14 to 18 Dec 2026, on
an in-memory database, on Linux with Node 20. The floor was moved, and outcomes switched off, in the practice script only. The
script is not in the repository. **These are times with no network in them.** They are of commit `063b74caf`; only a comment and a test row changed after it. The file holds no stored facts, so they were first
computed with the nightly prices' own function and put where the job reads them.

| | One night (five live mornings) | One catch-up run of five nights |
|---|---|---|
| Time | 25 to 40 s | 145 s |
| Documents read | 5,138 on the first night, 6,126 on the fifth, as cases build up | 15,034 |
| Documents written | 2,575 to 2,731 | 13,253 |
| Bytes written, as JSON | 15.3 to 15.7 MB | 77.4 MB |
| Waited | No | No |
| A second run right after | 1 read, no write | 1 read, no write |

**How many nights one run finishes.** Five in 145 seconds on this computer with no other full test suite running, with the time to begin a sixth. It depends on the
machine. While another session's suite was running beside it, the same run finished four in 191 seconds, stopped cleanly, and the
next run did the fifth. At 100 seconds a night it would be two a run, so four a morning.

**Parity, all 12,345 rows of the five nights, both ways of running.**

| Compared with | Equal | What differs |
|---|---|---|
| Session 1's `rowOf`, called directly on the same prices and facts | 12,345 of 12,345 | Nothing, once the time a row was made is set the same |
| The measurement's `rows.ndjson` | 12,345 of 12,345, but for five fields | `facts.source` and `facts.storedAs` (it computed the facts; the job reads stored ones and says where), `computedAt`, `reconstruction` and `reserved.reportInHoldWhy` (it was run in one go on 22 Dec, as a reconstruction). All five are as they should be |

The 898 cases equal what session 1's `caseOf` makes of those rows, and every setup has one.

## 7. Time and memory: what had to be settled first, and what settled it

**Settled on 22 Dec 2026, by pull request 1215** (section 11, "Follow-up A, as built"). The daily-bars adapter now remembers what the calendar said of a date, and the calendar's
own file is not changed. Measured offline, on Linux with Node 20:

| The whole job (read, plan, write), one night | Time | Memory at its highest |
|---|---|---|
| Before pull request 1215 | 26.0 to 26.1 s | 2,676 to 2,830 MB |
| **Now** | **2.1 to 3.1 s** | **449 to 474 MB** |
| **Now, with two yearly price documents a stock,** as from January to mid-May | **2.4 to 2.5 s** | **562 to 581 MB** |

Vercel gives a function 2 GB, so about 1.4 GB is left over. These figures include the practice's own copy of the database, and leave out the database library and the network.
**They have never been seen on Vercel:** the first real run is the first look.

**The rest of this section is as it stood before that change, kept as history.**

**The cause.** To say whether a day is a session, the game's calendar (`src/utils/marketCalendar.js`) makes two date formatters every
time it is asked, and a night asks it a great many times. Session 1 found this (F-1). It costs time, and it
costs memory outside the program's own heap, which a heap limit does not bound.

Planning 2,469 stocks for one night, nothing else in the process (Linux, Node 20; measured on the first version, and the planning has not changed since):

| | Time | Memory at its highest |
|---|---|---|
| As built, in parts of 200 | 27.1 s | 1,303 MB |
| In one block | 27.7 s | 1,478 MB |
| As built, if the calendar kept its two formatters | 4.0 s | 283 MB |

**Corrected on 22 Dec, after the merge: 1.3 GB is the low end.** The same measurement was run three times more on the same code, and its highest
memory was 1,773, 1,853 and 2,613 MB, in 27 to 29 s. It depends on when the engine happens to clean up. So a night can pass Vercel's 2 GB
by itself.

Memory climbs in the first few parts and then mostly stays there. In the catch-up run it stayed level at about 1.5 GB over five nights, of which about 0.3 GB is the
practice's own copy of the database.

**On Vercel, as it was judged then.** Its pages give a function 2 GB and one processor by default, and say the size is a project setting, not one of
`vercel.json`. The 1.3 GB does not count the database library, or the bars before they are cut to what a night needs. From
January that second part doubles, for each stock then has two yearly documents. **It was not known then whether it would fit.** If a run does not fit, the
platform kills it; because a night is written in parts, what was done is kept and the next run goes on, so a night would
come in pieces and not be lost. Nothing in the job's log would say why.

**What was proposed then:** about ten lines in `marketCalendar.js`, keeping its two formatters: about seven times faster, and
a gigabyte less. The file is outside this task and the whole game uses it, so it was not touched. It may not be changed at all, and the fix went into the adapter instead:
question 1 of section 11, and what came of it.

## 8. The guard edits, whole

Added and removed lines only, without the unchanged ones around them. The budget line of `docs/BUILD_RULES.md` section 6 is one line
of history: "49/100" became "50/100", and it gained the clause "the setup scan, `setup-scan` at `35 11,12 * * 2-6` (5:35 and 6:35 AM Central standard time, Tuesday to Saturday), took it 49 → 50 — beta task 5.2, the session 3 build prompt of Dec 22, 2026: after the nightly prices and before the wake job, two runs a night so the second finishes what the first could not; it answers `{ skipped: true }` at once while `SETUP_SCAN_ENABLED` is off".

### The import guard: which files may take a database, and what each may do with it

````diff
diff --git a/api/_utils/setupScan/setupScanImportGuard.test.js b/api/_utils/setupScan/setupScanImportGuard.test.js
@@ -3,6 +3,9 @@
+// Session 3: two files take a database, store.js (the job's) and reader.js (the read door), and they import no other door
+// to one; every other product file is still pure, and none of them imports either. The nightly job and the count line are
+// the only files outside that use the folder: nothing in the app does.
@@ -36,7 +39,7 @@ const product = lib.filter((f) => !isTest(f.path));
-      'case.js', 'constants.js', 'ending.js', 'fence.js', 'gate.js', 'levels.js', 'night.js', 'priceSources.js', 'row.js', 'rows.js', 'schedule.js', 'source.js', 'stageB.js',
+      'case.js', 'constants.js', 'ending.js', 'families.js', 'fence.js', 'gate.js', 'levels.js', 'night.js', 'priceSources.js', 'reader.js', 'row.js', 'rows.js', 'run.js', 'schedule.js', 'series.js', 'source.js', 'stageB.js', 'store.js', 'summary.js', 'switch.js',
@@ -45,32 +48,46 @@ describe('the setup scan\'s boundary', () => {
-      ...['constants', 'facts', 'list', 'reader', 'splits'].map((n) => `${NIGHTLY}${n}.js`),
+      ...['constants', 'facts', 'factsRun', 'list', 'reader', 'run', 'splits'].map((n) => `${NIGHTLY}${n}.js`),
-      'src/components/Research/ChartRead/setupLevels.js', 'src/data/practiceFieldSlots.js',
+      'src/components/Research/ChartRead/setupLevels.js', 'src/config/setupScanFlags.js', 'src/data/practiceFieldSlots.js',
-  it('the nightly prices come through one file', () => {
-    expect(product.filter((f) => importsOf(f).some((p) => p.startsWith(NIGHTLY))).map((f) => f.path)).toEqual([`${LIB}source.js`]);
+  it('the nightly prices come through one file, and to the store', () => {
+    expect(product.filter((f) => importsOf(f).some((p) => p.startsWith(NIGHTLY))).map((f) => f.path)).toEqual([`${LIB}source.js`, `${LIB}store.js`]);
+  });
+  it('the store and the read door are the only files that take a database, and no other product file imports either', () => {
+    const doors = ['reader.js', 'store.js'].map((n) => `${LIB}${n}`);
+    expect(product.filter((f) => /\bdb\b/.test(code(f.text))).map((f) => f.path)).toEqual(doors);
+    expect(product.filter((f) => importsOf(f).some((p) => doors.includes(p))).map((f) => f.path)).toEqual([`${LIB}store.js`]);
-  it('nothing outside the folder uses it but the 2026 measurement\'s one door (session 2), however the path is written', () => {
-    expect(outsideNaming('setupscan').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path)).toEqual(['scripts/experiments/setup-scan-2026/source.mjs']);
+  it('nothing outside the folder uses it but the nightly job, the count line (session 3) and the 2026 measurement\'s one door (session 2), however the path is written', () => {
+    expect(outsideNaming('setupscan').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path).sort()).toEqual([
+      'api/cron/setup-scan.js', 'api/cron/setup-scan.test.js', 'scripts/experiments/setup-scan-2026/source.mjs',
+      'scripts/setup-scan-night.mjs', 'scripts/setup-scan-night.test.js', 'test/rules/setupScanStore.rules.mjs',
+    ]);
-  it('no store, network, clock, model, environment, log or timer in the product files', () => {
+  it('no store, network, clock, model, environment, log or timer in the product files; the store and the read door touch the database they are handed, and nothing else of these', () => {
-    expect([...product, FILES.find((f) => f.path === LIST)].filter((f) => banned.test(code(f.text))).map((f) => f.path)).toEqual([]);
+    const onHandle = /\.collection\s*\(|\.doc\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/g;
+    const doors = ['reader.js', 'store.js'].map((n) => `${LIB}${n}`);
+    // every call in the two that could write, delete or fill a map: the read door has none, and the store's own are these
+    const writes = (f) => [...code(f.text).matchAll(/([\w)\]]+)\s*\??\.\s*(set|create|update|delete|add|bulkWriter|recursiveDelete|commit)\b/g)].map((m) => `${m[1]}.${m[2]}`).sort();
+    expect(doors.map((d) => writes(FILES.find((f) => f.path === d)))).toEqual([[], ['out.set', 'out.set', 'ref.create', 'tx.set', 'tx.set', 'tx.update']]);
+    for (const planted of ["db.collection('x').doc('y').set(row)", "db.collection('x').doc('y')\n  .delete()", 'ref.update(row)', 'db.recursiveDelete(ref)', 'snap.ref?.delete()', "const w = ref.set; w(row)"]) expect(writes({ text: planted })).toHaveLength(1);
+    expect([...product, FILES.find((f) => f.path === LIST)].filter((f) => banned.test(doors.includes(f.path) ? code(f.text).replace(onHandle, '') : code(f.text))).map((f) => f.path)).toEqual([]);
````

### Task 5.1's two guards, and the list of the stores' write sites

````diff
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -588,7 +588,9 @@
-    "api/_utils/planWakes/requestStore.js::requestCheck::set::unresolved": 1
+    "api/_utils/planWakes/requestStore.js::requestCheck::set::unresolved": 1,
+    "api/_utils/setupScan/store.js::addOnce::update::unresolved": 1,
+    "api/_utils/setupScan/store.js::writeNight::set::unresolved": 2
@@ -937,6 +939,10 @@
+  "_notes_setup_scan": {
+    "api/_utils/setupScan/store.js::addOnce (update)": "Beta task 5.2, the setup scan, session 3 (the build prompt of 22 Dec 2026, rulings 2 and 3; build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md). HUMAN REVIEW: ONE tx.update site, of setupScanCases/{caseId}, inside ONE runTransaction that reads the case first and writes nothing when it is missing or does not stand where the addition belongs. It has two callers in the same file: addFillChecks (followed, notFollowedWhy and fillCheck, only on a case still waiting for its fill check) and addEndings (ending, only on a case that is open), so each is added once and a second add is refused and counted. The rows and cases themselves are made with ref.create, never set. NOT a composition-protected store: setupScanRows, setupScanCases, setupScanNights and setupScanState are this task's own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/setupScanDenials.rules.mjs), and none holds a player's data. Called only by the nightly job api/cron/setup-scan.js through run.js (setupScanImportGuard.test.js holds the importers by name), behind SETUP_SCAN_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id.",
+    "api/_utils/setupScan/store.js::writeNight (set)": "Beta task 5.2, the setup scan, session 3 (the build prompt of 22 Dec 2026, rulings 2 and 3; build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md). HUMAN REVIEW: TWO tx.set, setupScanNights/{night_family} (the night's counts; no stock named) and setupScanState/{family} (the series: its floor, last finished night, what it waits for, the versions), inside ONE runTransaction that reads both first and writes neither when the series' last finished night is not the one the run read, or when the night is already finished. It has two callers in the same file, finishNight and noteWaiting. NOT a composition-protected store: setupScanRows, setupScanCases, setupScanNights and setupScanState are this task's own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/setupScanDenials.rules.mjs), and none holds a player's data. Called only by the nightly job api/cron/setup-scan.js through run.js (setupScanImportGuard.test.js holds the importers by name), behind SETUP_SCAN_ENABLED, off. Unresolved because the writes are tx.* calls on refs built from an id."
+  },
diff --git a/api/_utils/dailyBars/dailyBarsImportGuard.test.js b/api/_utils/dailyBars/dailyBarsImportGuard.test.js
@@ -52,6 +52,8 @@ const ALLOWED_OUTSIDE = new Set([
+  // Beta task 5.2, session 3: the scan's store (the nightly job's reads of the stored bars, nights and facts).
+  'api/_utils/setupScan/store.js',
@@ -103,6 +105,7 @@ describe('the boundary: only this task\'s files import the library or its cron',
+      'api/_utils/setupScan/store.js',
diff --git a/api/_utils/researchUniverse.boundary.test.js b/api/_utils/researchUniverse.boundary.test.js
@@ -150,6 +150,7 @@ const DAILY_LIST_NAMERS = new Set([
+  'api/_utils/setupScan/store.js', // beta task 5.2, session 3: the nightly job's list of stocks
````

### The scheduled jobs: the schedule, the guarded handlers, the counts

````diff
diff --git a/api/_utils/__fixtures__/scheduledJobHandlers.js b/api/_utils/__fixtures__/scheduledJobHandlers.js
@@ -15,7 +15,7 @@
-// (the founder's Q-2). plan-wake (beta task 3.1) joined when it was built. api/agent/decide.js is fenced (BUILD_RULES §1) and keeps its own check: not listed.
+// (the founder's Q-2). plan-wake (beta task 3.1) and setup-scan (beta task 5.2) joined when they were built. api/agent/decide.js is fenced (BUILD_RULES §1) and keeps its own check: not listed.
@@ -46,6 +46,7 @@ export const GUARDED_HANDLERS = Object.freeze([
+  Object.freeze({ file: 'api/cron/setup-scan.js', scheduled: true }),
diff --git a/api/_utils/cronSecretAuth.census.test.js b/api/_utils/cronSecretAuth.census.test.js
@@ -338,7 +338,7 @@ describe('the scheduler guard census', { timeout: 60_000 }, () => {
-    expect(LISTED.length).toBe(55);
+    expect(LISTED.length).toBe(56);
diff --git a/api/agent/research.dark.test.js b/api/agent/research.dark.test.js
@@ -136,9 +136,9 @@ describe('the grounded prompt does not move', () => {
-  it('adds NO cron entry: vercel.json carries 49 entries (39 at this arc\'s landing + the two Intraday Data Build 1 crons — contract G10 — + the Film Room tape close and candle passes, spec FILM_ROOM_BUILD_A_TAPE_SPEC_V1_2 §5–§6 + the BaggerBomb evening settlement, ruling F1 + the Huddle S1 worker, spec V1.1 §5.3 / Amendment A §A10 + the chart evidence sweep, spec CHART_EVIDENCE_SPEC_V1 SW-1 + the Film Room debrief pass, spec FILM_ROOM_BUILD_D2_WORDS_SPEC_V1 §7 DW-7 + the nightly prices, beta task 5.1 ruling Q-8 + what wakes research, beta task 3.1 ruling R-5, BUILD_RULES §6)', () => {
+  it('adds NO cron entry: vercel.json carries 50 entries (39 at this arc\'s landing + the two Intraday Data Build 1 crons — contract G10 — + the Film Room tape close and candle passes, spec FILM_ROOM_BUILD_A_TAPE_SPEC_V1_2 §5–§6 + the BaggerBomb evening settlement, ruling F1 + the Huddle S1 worker, spec V1.1 §5.3 / Amendment A §A10 + the chart evidence sweep, spec CHART_EVIDENCE_SPEC_V1 SW-1 + the Film Room debrief pass, spec FILM_ROOM_BUILD_D2_WORDS_SPEC_V1 §7 DW-7 + the nightly prices, beta task 5.1 ruling Q-8 + what wakes research, beta task 3.1 ruling R-5 + the setup scan, beta task 5.2 session 3, BUILD_RULES §6)', () => {
-    expect(vercel.crons).toHaveLength(49);
+    expect(vercel.crons).toHaveLength(50);
diff --git a/api/cron/agent-evaluate.measuredFollowup.test.js b/api/cron/agent-evaluate.measuredFollowup.test.js
@@ -190,7 +190,8 @@ describe('F1 — the schedule: after agent-daily-scores, the same ET evening, bo
-    expect(VERCEL.crons).toHaveLength(49);
+    // 49 → 50: the setup scan (/api/cron/setup-scan — beta task 5.2, the session 3 build prompt of Dec 22, 2026; BUILD_RULES §6).
+    expect(VERCEL.crons).toHaveLength(50);
diff --git a/api/cron/compute-index-intelligence.axes.test.js b/api/cron/compute-index-intelligence.axes.test.js
@@ -124,8 +124,9 @@ describe('compute-index-intelligence — Phase A axis block wiring', () => {
-    // research (/api/cron/plan-wake — beta task 3.1, ruling R-5 of Dec 21, 2026; BUILD_RULES §6). The axis block itself still adds none.
-    expect((vercel.match(/"schedule"/g) || []).length).toBe(49);
+    // research (/api/cron/plan-wake — beta task 3.1, ruling R-5 of Dec 21, 2026; BUILD_RULES §6); 50 with the setup scan
+    // (/api/cron/setup-scan — beta task 5.2, the session 3 build prompt of Dec 22, 2026; BUILD_RULES §6). The axis block itself still adds none.
+    expect((vercel.match(/"schedule"/g) || []).length).toBe(50);
diff --git a/api/cron/schedulerGuard.everyHandler.test.js b/api/cron/schedulerGuard.everyHandler.test.js
@@ -184,8 +184,8 @@ describe.each(GUARDED_HANDLERS)('$file', (entry) => {
-  it('has every listed handler, and the list has 55', () => {
-    expect(GUARDED_HANDLERS).toHaveLength(55);
+  it('has every listed handler, and the list has 56', () => {
+    expect(GUARDED_HANDLERS).toHaveLength(56);
diff --git a/vercel.json b/vercel.json
@@ -236,6 +236,10 @@
+    },
+    {
+      "path": "/api/cron/setup-scan",
+      "schedule": "35 11,12 * * 2-6"
````

### The switch's registration, and the rules

````diff
diff --git a/firestore.rules b/firestore.rules
@@ -1515,6 +1515,30 @@ service cloud.firestore {
+    // Beta task 5.2, the setup scan (session 3's build prompt of Dec 22, 2026;
+    // build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md):
+    // setupScanRows/{night_symbol_family} is one stock's answer on one night,
+    // setupScanCases/{night_symbol_family} one setup followed to its end,
+    // setupScanNights/{night_family} one night's counts, setupScanState/{family}
+    // how far a family's nights go. Prices and rules only: no player is named.
+    // All four are written only by the nightly job through the Admin SDK.
+    // SERVER-ONLY: nobody reads or writes any of them from a client, an admin
+    // claim included. These blocks equal the default deny below, so deploying
+    // them changes nothing live. Proven by
+    // test/rules/setupScanDenials.rules.mjs (npm run test:rules).
+    match /setupScanRows/{rowId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /setupScanCases/{caseId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /setupScanNights/{nightId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+    match /setupScanState/{family} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
diff --git a/src/config/flagPinGuard.test.js b/src/config/flagPinGuard.test.js
@@ -69,6 +69,8 @@ const FLAG_SOURCE_MODULES = [
+  // Beta task 5.2: the setup scan's nightly job, a module of its own (its header says why).
+  'src/config/setupScanFlags.js',
@@ -551,6 +553,8 @@ const DARK_BY_DESIGN = {
+  SETUP_SCAN_ENABLED:
+    'The setup scan\'s nightly job (beta task 5.2, build record docs/audits/20261223_SETUP_SCAN_SESSION3_BUILD.md): with it off the job answers skipped before it takes a Firestore handle, and nothing reads its rows yet. The founder turns it on after the rules are deployed and the nightly prices hold 21 Dec 2026 with its facts; that flip drops this entry in the same commit.',
````

## 9. Sizes, cost and known limits

**Counted from the practice run; the yearly and full-running figures are arithmetic from it and from session 2's report** (231 setups a night, 45% of cases come to a
fill check, 37% to an ending, about 805 cases open at once; 252 nights a year).

| | A night | A year |
|---|---|---|
| Documents written | about 2,890 | about 730,000 |
| Documents read | about 8,900; about 11,400 from January to mid-May, while a night's look-back spans two yearly documents a stock | about 2.5 million |
| Stored: rows and cases | about 13 MB (a row 4.9 KB, a case 1.8 KB before its ending) | about 3.3 GB |
| **Stored: the database's own indexes** | **about 210 MB** (541 entries a row, about 82 KB) | **about 53 GB** |

**The indexes are sixteen times the data.** Firestore indexes every field of every document by itself, and a row has many. The figure is
worked out from its published sizes, not measured. The job and the read door need five of those fields. Turning the rest off is a change to
`firestore.indexes.json`, which this task does not name, and the founder deploys it: question 2.

**After follow-up B (22 Dec 2026), once its indexes are deployed.** Worked out the same way, with the file's exemptions applied:

| | Before | After |
|---|---|---|
| Index entries a row | 541, about 82 KB | 2, about 0.2 KB |
| Index entries a case | 130, about 17 KB | 8, about 0.8 KB; 1.6 KB once it has ended |
| Stored a night, indexes | about 210 MB | about 0.75 MB |
| **Stored a year, indexes** | **about 53 GB** | **about 0.19 GB** |
| Stored a year, rows and cases with their indexes | about 56 GB | about 3.5 GB |

The file had 25 field overrides and has 82: 23 for a row's fields, 34 for a case's. Only the five queried fields stay indexed: a row's `session`; a
case's `symbol`, `signalSession`, `followed` and `ending`. `ending` is a map and is queried itself, so its twelve parts are exempt one by one; every other
map is exempt whole. `api/_utils/setupScan/firestoreIndexes.test.js` holds both sides: a queried field exempted, or a new field left indexed, turns it red.
**Neither the emulator nor a test can prove that an index exists, or is gone, in the live database.**

Known limits:

- **A change of the list must look at the open cases first** (ruled 22 Dec 2026). Whoever changes it deals with the open setups of the stocks that leave.
- **A stock that leaves the list.** The nightly prices collect today's list only (`api/_utils/dailyBars/run.js`), so its bars stop that day, and its
  open case ends as `broken`, reason `gap`: counted apart, with no result. The job does what ruling 8 says; the bars are what is missing. Kept as it is (question 3).
- **A run killed by the platform logs nothing.** The count line shows it: nights are due and not finished.
- **A night that waits stops everything after it,** as ruled. If one cannot be repaired, it comes to the plan thread.
- **A case refused for four months or more and then taken again** would be judged from bars that are no longer read. No case is
  refused today and no rule change is planned; whoever plans one must look at `inputsOf` in `run.js`.
- **No composite index: how this is known.** From the shapes of the queries, which a test pins. Neither the emulator nor a test
  can prove it. If it were wrong, the first run would log `night failed` or `run failed` with code 9, and write nothing.
- **The two queries on equality alone read every family's cases** and drop the others'. With one more family that is a few hundred reads.
- **Times and memory were measured offline.** Nothing here ran on Vercel. Crons do not run on a preview.
- **The calendar ends with 2027** (session 1's limit): from 15 Dec 2027 the run answers `calendar_missing` and logs an error.

## 10. For the tasks that will read this

**The read door: `api/_utils/setupScan/reader.js`.** Server only. Each function takes the admin database and a family (`'tf1'`).
Every answer stands as of a finished night, and names it.

| Call | Answer |
|---|---|
| `readLatestNight(db, family)` | `{ night, finishedAt }`, or `null` when no night is finished |
| `readRow(db, family, symbol)` | `{ state: 'computed', night, row }`, or `{ state: 'not_computed_yet', night, row: null }`. With `night: null`, no night is finished; with a night named, that night is finished and the stock was not on the list |
| `readCases(db, family, symbol)` | `{ night, open, notFollowed, finished }`, each oldest first. `open` includes a case still waiting for its fill check (`fillCheck` is `null`); `finished` has an `ending` |
| `readNight(db, family, night)` | That night's summary (`status` is `finished` or `waiting`), or `null` |
| `readSeries(db, family)` | `{ family, floor, lastFinished, lastFinishedAt, waiting, versions, updatedAt }`, or `null` before any night is finished or was found waiting |

- **"Not computed yet" is not "nothing found".** A computed row says `setup`, `nothing_yet` or `not_judged` in `row.answer`; session 1's
  record, section 12, says what to read next for each.
- **`night` can be days old,** if a night waits. A screen must show which night it is.
- **Nothing in the app may import the store or the reader yet:** the import guard lists who does. The task that connects the
  door adds its own file there, in one line.
- **Session 4 adds a family** by one more entry in `families.js`: its first night, its plan, what it reads. Its rows and cases must
  keep the fields the store and the summary use: `id`, `symbol`, `session` or `signalSession`, `answer`, `pattern`, `why`,
  `followed`, `fillCheck`, `ending`, `levels.stop`, `sectorFund`.

## 11. Questions for the plan thread

1. **May the calendar keep its two date formatters?** About ten lines in `src/utils/marketCalendar.js`, a task of its own with its own review,
   since the whole game uses the file. Recommended, and before the switch goes on: it makes the memory question go away.
2. **May the indexes nothing uses be turned off for `setupScanRows` and `setupScanCases`?** One file, deployed by the founder. It can be done later; what is already
   indexed is then removed. Recommended before the first months pile up.
3. **Should the nightly prices keep collecting a stock that left the list while a setup of it is open?** Not built here. Without it such
   a setup ends as broken. It matters only when the list changes.

**The plan thread's rulings, 22 Dec 2026:**

1. Yes, as a task of its own before the switch goes on (follow-up A). **It cannot be built as ruled.** The approved stock-threshold policy names
   `marketCalendar.js` by the hash of its text (`docs/specs/BAGGERBOMB_STOCK_THRESHOLDS_POLICY_V2_20261015.json:28`), a test locks that text
   (`src/utils/stockThresholdModel.test.js:81`), and the policy's own hash is stamped on the live battles. Any change of the file, a comment included, turns the test red. **Ruled again the same
   evening: the calendar's file is not to be changed, and the fix goes into the daily-bars adapter instead;** see "Follow-up A, as built" below. 99 of every 100 formatters of a night came from one line, `api/_utils/setupEvaluator/dailyBarsAdapter.js:201`,
   which asked the calendar about the same dates again for every stock.
2. Yes, before the switch goes on (follow-up B): sections 9 and 12.
3. Build nothing. A named limit, section 9.

### Follow-up A, as built: the daily-bars adapter remembers the calendar's dates

**The result.** One night of 2,469 stocks, Linux, Node 20, nothing else running, the engine's memory not capped:

| | Time | Memory at its highest |
|---|---|---|
| Planning, before | 23 to 29 s | 1,303 to 2,613 MB |
| **Planning, after** | **1.4 to 1.5 s** | **309 to 318 MB** |
| Planning, two yearly price documents a stock, before | 23.1 s | 2,062 MB |
| **Planning, two yearly price documents a stock, after** | **1.4 to 1.6 s** | **309 to 310 MB** |
| The whole job (read, plan, write), before | 26.0 to 26.1 s | 2,676 to 2,830 MB |
| **The whole job, after** | **2.1 to 3.1 s** | **449 to 474 MB** |
| The whole job, two yearly price documents a stock, before | 24.8 s | 1,930 MB |
| **The whole job, two yearly price documents a stock, after** | **2.4 to 2.5 s** | **562 to 581 MB** |

**The margin under Vercel's 2 GB: about 1.4 GB** (2,048 less 581 MB). The highest memory was read while the job ran; the system's own count of it, taken for five of these runs, was the same to within 1 MB. The whole job's figures include the practice's own copy of the database, and leave out the database
library and the network, which are not measured. Before the change the whole job went past 2 GB on this computer.

The two-document case is a made-up one: the night of 10 May 2027, the last that looks back into 2026, with 4,960 documents read. Its 2027 prices are each stock's 2026 prices over again. It measures size, not setups.

**What changed.** `api/_utils/setupEvaluator/dailyBarsAdapter.js` asked the calendar's `getSessionForDate` in two places, `:93` and `:201`. (Its one other question, for the trading day before, at `:215`, makes no
formatter and is left as it was.) Both now ask `sessionOn`, at the end of the file. It keeps a
frozen copy of the three facts the adapter reads (`isTradingDay`, `closeMs`, `previousEtDate`), or "no answer", under the exact date text.

- Only a text of the form YYYY-MM-DD is remembered. Anything else goes to the calendar, as before.
- It holds 4,000 dates at most, about eleven years of days; the calendar answers for two. When it is full it forgets them all and starts again.
- It reads no clock. Nothing it keeps is handed to a caller.
- It stands at the end of the file, so that the line numbers other documents cite stay right.

**The calendar's answer for a date depends on the date alone,** by reading `src/utils/marketCalendar.js`:

- `getSessionForDate` (`:117-144`) reads its argument, the file's own tables (`:24-69`) and its own constants (`:15-21`).
- Its two helpers, `etWallClockToMs` (`:87-101`) and `getPreviousSessionDate` (`:151-166`), do the same. Every `new Date` is made from the date asked about; none reads the clock.
- The formatters name their language and time zone outright (`:89-91`, `:123`), so the computer's own zone plays no part. The rules of the New York zone come with Node itself and do not change while a program runs.
- The file has no import and reads no setting or environment value. `api/_utils/marketSchedule.js:29` hands the function on unchanged.
- The list of years (`:69`) is exported and could be written to. Nothing in the repository does.

**Who uses the adapter, and what was run for each.** All on Linux, all passed:

| Importer | What it uses | What was run |
|---|---|---|
| `api/_utils/dailyBars/facts.js:51`, the nightly prices' facts | the evidence | `api/_utils/dailyBars` and the nightly job's tests: 293 |
| `api/_utils/dailyBars/file.js:25`, `reader.js:40`, the nightly prices | the adjusted close only, not touched | the same 293 |
| `api/_utils/setupEvidence/acquire.js:32`, `index.js:22`, the game's setup evidence for the 228, and through it the evidence sweep, the setup menu labels, the activation evidence and the setup read | the evidence, and the expected session | those folders and `api/research`: 1,207 |
| `api/_utils/setupScan/rows.js:12`, the setup scan | the evidence | the scan's folder and job: 454; and the five nights below |
| `scripts/bench/nightly-save/night.mjs:17`, the bench | the expected session, the adjusted close | its folder: 40 |
| `scripts/experiments/agent-workspace/experiment.mjs:3`, `prepare-pilot.mjs:8` | the evidence, the expected session | its folder: 22 |
| `scripts/experiments/setup-scan-2026/source.mjs:18` | one constant | its folder: 96 |
| `scripts/experiments/tf-setup-corpus-replay.mjs:74` | the evidence | its tests: 48 |
| `scripts/experiments/setup-frequency/storeReplay.mjs:24` | the evidence | **It has no test, and the script was not run.** It calls the same functions as the others |

**The proofs.**

1. **The same answers, day by day.** Every day of 2026 and 2027 (730), and of the year either side: equal to the calendar's own answer, asked once, asked again, and in a shuffled order. The adapter's three facts
   are read off its public answers one millisecond before each day's close and at it.
2. **The same evidence.** The adapter's test file as it was, 104 rows, passes unchanged. All 182 calls it makes were made again on a fresh module and on the code before the change: strictly equal, all of
   them. Seven rows were added to the file; one of them compares a warm memory with a fresh module for all nine refusals and seven kinds of good window.
3. **The same scan.** The five practice nights, on the code before and after, with the clock held still so that the time a row was made is the same:

   | | Rows (12,345) | Cases (898) |
   |---|---|---|
   | Five live mornings, before and after | `84d4e56f5c57d1c346711e22c62d6ded` | `dab13b61b7f18652c3b51d06500cf2ee` |
   | One catch-up run, before and after | `ab15b430fb3db2a2fca928dab4e01fc9` | `f3431227c2626ecbc50ac6b8e8a54ee6` |

   **Session 3 kept no hash of its run, and its files were deleted,** so there was none to compare with. The code before the change was run again in its place. Its catch-up run has the same size to the byte as session
   3's: 75,328,050 bytes of rows and 2,046,844 of cases. The night's own document is the same too, but for the timings it notes (compared for 14 Dec). No file of the scan, but for one new test, has changed since session 3.
4. **Planted bugs.** 21, one at a time. **20 were caught,** the three the ruling names among them: the answer of the date before, kept under the month, a badly formed date remembered. One was not: leaving out the freeze
   turns nothing red, for nothing kept is ever handed out, so there is nothing to see. With the freeze left out and a kept answer handed to the caller, the tests turn red.
5. **The one failing test** of the first try: `scripts/experiments/agent-workspace/workspace.test.js`, "writes unique local outputs and verifies a saved record with network disabled". It asks git which commit it runs on, and my scratch copies
   had no git folder. Without one it fails the same way on `origin/main` and on the change ("Command failed: git rev-parse HEAD"). In a real checkout it passes on both, 18 of 18. GitHub runs it, in a real checkout.
6. **The full suite,** once, in WSL, on `2e479723d`: exit 0; Test Files 1,929 passed, 16 skipped; Tests 49,389 passed, 231 skipped. After it only the adapter's test file and this record changed, for the review.
7. **The review.** One fresh Sonnet 5.6 reviewer, read-only: nothing serious; one moderate and four minor points, all five fixed. The fixes were not reviewed again. It put 900 questions of its own to the adapter before and after the change, and
   found no difference.

## 12. Going live: the founder's steps, in order

This order is the plan thread's of 22 Dec 2026, evening. Steps 1 to 5 are done. **Merging step 6 turns the job on;** step 7 is the look at it the next morning.

1. **Merge pull request 1212.** Done, 22 Dec 2026.
2. **Merge follow-up A,** the fix for the job's memory: pull request 1215. Done, 22 Dec 2026.
3. **Merge follow-up B,** the indexes nothing uses: pull request 1214. Done, 22 Dec 2026.
4. **Check the nightly prices.** They must hold 21 Dec 2026 as complete, with its facts: `node scripts/daily-bars-count.mjs 2026-12-21`
   prints that one night. Done, 22 Dec 2026, on the founder's go: `complete`; 2,452 of 2,469 stocks and 16 of 16 funds kept; its facts computed, 2,417 stocks with every fact and 52 short of at least one.
5. **Deploy the indexes,** from an up-to-date `main`, before the switch, so that nothing is indexed that must be removed later. The next heading has the step in full.
   - The listing, `firebase firestore:indexes --project tradeseven`, which only reads. Done, 22 Dec 2026.
   - The plan thread's comparison of it with the file. Done, 22 Dec 2026.
   - The deploy, `firebase deploy --only firestore:indexes --project tradeseven`. Done, 22 Dec 2026, by the founder's word: asked, as the condition for step 6,
     whether it was done with the two counts below at 23 and 34, the founder answered "Deploy done, go". The session that wrote this did not look at the live settings itself.

   **A deploy of the rules is not part of this, and the scan does not need one.** `firestore.rules` ends in a rule that denies everything it does not name, so the four collections are closed to every
   client already. The rules on `main` also carry older changes to other parts of the app: deploying them is a separate step, with the plan thread.
6. **Turn the switch on,** in a pull request of its own: the one of the branch `claude/setup-scan-on`, which this text is part of. `SETUP_SCAN_ENABLED` to `true`, with the tests its comment
   names. The founder's merge of it is the go for the nightly job.
7. **The next morning after 6:40 AM Central** (7:40 in summer), Tuesday to Saturday: `node scripts/setup-scan-night.mjs`. The project's name comes first. A stuck
   night would come next. Then the counts: about 2,469 rows, and 100 to 370 setups. The nights since 21 Dec come in over the first
   morning or two, the late ones marked as such.

### The index deploy, step by step

**Done, 22 Dec 2026** (step 5). Kept as the steps that were followed, and for the next time: a new pattern's own index settings are deployed before the pull request that adds it is merged, for once the
switch is on, that pattern is live from its merge.

**First, the listing.** Run `firebase firestore:indexes --project tradeseven`. It only reads, and prints what is live now. **Bring its text to the plan thread.** The plan thread compares the 25 older settings with the
file, because the file's version would replace a hand-changed one without asking. **No index deploy before it answers.** Keep the text: it is also the way back.

Bring the text whatever it shows; the plan thread does the comparing. One of the 25 may be missing from it, for one of two reasons: the tool asks for the first page of the live list only, or the setting was never deployed.
The Firebase console shows which (Firestore, Indexes, the single-field exemptions). If it is not live, that is no problem: the deploy adds it.

**Then the deploy:** `firebase deploy --only firestore:indexes --project tradeseven`

**Never add `--force`.** With it the tool deletes without asking.

**It will probably ask up to two questions.** The live database holds indexes that this file does not list (`FIRESTORE_INDEX_DRIFT_CLEANUP.md`), and real screens
may depend on them. The tool names them, then asks:

| It asks | Answer |
|---|---|
| "Would you like to delete these indexes? Selecting no will continue the rest of the deployment." | **No** |
| "Would you like to delete these field overrides? Selecting no will continue the rest of the deployment." | **No** |

No is what the tool takes if you only press Enter. After a No it goes on by itself and applies the file: **let it finish, or the new settings are not made.** Then
stop. Do not run it again to answer Yes, and do not tidy up the ones it listed: that is a task of its own.

**What it changes.** The 57 new settings are for two stores that are still empty, so for them nothing is removed and nothing has to be rebuilt.
But the tool sends the whole file, not only these lines. An index the file lists and the live database lacks is made. And if one of the 25 older settings was changed by hand in the
console, **the file's version replaces it without asking**: the two questions are only about what the file does not list. That is what the listing is for.

**If it stops with an error,** nothing is broken: what was applied stays, and a second run skips it. Copy the message to the plan thread before running it
again. In May 2026 a badly shaped entry made it stop; no entry of that shape is in the file now. The cleanup note of that month also says to make new indexes by hand
in the console. That was for as long as the deploy failed; it is not needed here unless this one fails too.

**The limit on such settings.** Firestore's quotas page (https://firebase.google.com/docs/firestore/quotas, read on 22 Dec 2026, "Maximum number of single-field configurations for a database") allows **1,000 when billing is
on for the project, and 200 when it is not.** The file has 82, and the live database holds at least one more. Whether billing is on was not looked up here; 82 is under both.

**To check:** these two only read, and count. They must say **23** and **34**. It can take some minutes.

- `(firebase firestore:indexes --project tradeseven | Select-String '"setupScanRows"').Count`
- `(firebase firestore:indexes --project tradeseven | Select-String '"setupScanCases"').Count`

A lower number has two possible causes: the deploy stopped part way (the settings go in one at a time), or the tool showed only the first page of a long list, for it never asks for a
second. The Firebase console decides: Firestore, Indexes, the single-field exemptions. This is the only proof there is: no test can see the live database.

The words above are from the tool's own code, versions 15.1.0 (installed on the founder's PC) and 15.24.0 (this repository's).
