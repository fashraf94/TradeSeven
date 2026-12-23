# Pilot build S3, the plan page's picture data (build record)

Date: Wednesday 23 Dec 2026, US Central. Branch `claude/plan-picture`, cut from `main` at `c267a74da`. The review record is
`docs/audits/20261224_PLAN_PICTURE_REVIEW.md`. The prompt is the build prompt of 22 Dec with its addition of 23 Dec; the
founder's lines file of 23 Dec says APPROVED, so the lines part is built too.

**Accepted by the plan thread on 23 Dec 2026 at `e671cd686`, with one change, made since: §10.** The table below is of that
accepted commit; §10 has the checks made after it.

The picture is everything "Play the pattern" draws on a plan's page, for the plan's stock on one finished night: the
candles, the lines, the levels, the steps with their sentences, and the plan's own marks. The screen counts nothing. It is
a library only: nothing calls it, it ships off, and it writes nothing.

| Check | Result |
|---|---|
| Built as the prompt and its addition say | Rules 1 to 12 and the seven rulings, yes. The case block, which could be cut first, is built |
| Start condition | Met: the archetype's read (pull request 1221) and the Diversifier's rows are on `main` |
| Every state, reason and step from a fixture | Yes: 36 stored worlds, each sentence held letter for letter against one typed by hand |
| Practice run, offline | 2,469 stocks on 18 Dec 2026, both families. No drawn line's last value differs from its row; 7,341 numbers in sentences and 4,738 steps compared with their rows and none apart; the same answers in any order (§6) |
| Dark | Nothing the app runs imports the folder. With the switch off no database is taken |
| Planted bugs | 161 planted one at a time: 155 caught. The 6 that got through were gaps in the tests; rows were added and all 6 are caught now |
| Review | Five fresh reviewers on Sonnet 5.6 found all 10 defects planted in their copies. A sixth tried to refute the 15 findings about the code: 5 confirmed, 9 notes, 1 refuted in part. All 5 are fixed |
| Full suite, Linux, 8 workers | One run, exit code 0: 1,963 test files and 50,781 tests passed, 231 skipped, none failed (Node 20.20.2, `TZ=UTC`, 562 s), at `28e4be75d`. Only documents changed after it. The folder's 309 rows are among them |
| Lint gate, production build | Both pass. All 129 files of the production build are identical to `main`'s |
| The game untouched | No fenced file is edited, imported or called |
| Allowlist and rules diffs | None: no `vercel.json`, no `firestore.rules`, no index, no flag in `src/` |

**No model call, no search, no vendor call, no read or write of the live database, no request to the live site and no rules
or index deploy was made. Cost: $0.**

## 1. What was built

Ten files in `api/_utils/planPicture/`, and one practice script.

| File | What it does |
|---|---|
| `reader.js` | The one file that takes a database. Checks whose plan it is, gathers the documents, hands them on |
| `picture.js` | The answer, pure: its state, its one night, its parts, and the comparison with the stored row |
| `steps.js` | The steps, pure: which stored check each reads, which numbers its sentence takes, what follows a step that does not hold |
| `window.js` | The window of 109 sessions, its splits, the candles, both averages, the levels, the two counts, the sector fund |
| `bands.js` | The background bands, from the older level detector |
| `plan.js` | The plan's own marks: the wrong-if's level and date, the next check, the next report |
| `format.js` | The two formats the step lines need: a percent with a sign, and a day |
| `model.js` | Every name: the version, the sizes, each reason |
| `mode.js` | The switch, `PLAN_PICTURE_MODE = 'off'` |
| `source.js` | The one door for the pure functions taken from other folders |

The first commit applies the approved lines: `LINES_VERSION` is `archetype-read-lines/2`. In `lines.js` and the docs copy
together, T9, D8 and the seven "not judged" reasons are no longer marked as waiting, D4 and D5 say "at or under", and two
lines are added ("Not set. Tonight's numbers give no stop and target." and "No read yet for this stock."). No rule version
moved. The archetype read's practice run was made again on the new lines: the same counts for each line code, and no number
apart from its row.

## 2. Each rule, as built

| Rule | As built | Held by |
|---|---|---|
| 1. Code only, writes nothing | No model package is reachable from the folder. One file takes a database, and the scan's three doors get a wrapper that can only read | The import guard follows every module loaded; a row draws every world with `fetch` refused; writes are counted |
| 2. Never classify twice | The state, the pattern and how far are the archetype read's. Each step reads one stored check. The one comparison made here is the 20-day against the 50-day, which the lines file (section 12) gives to this read | `steps.test.js`; the practice run finds the first step that does not hold is where the archetype's read stops |
| 3. Never copy a rule | Every number is the evaluator's, the scan's or the nightly prices' own function, called. The last value of each drawn line is compared with the row in every answer; if one differs there is no picture, by name | One row for each of the 18 readings compared; the practice run |
| 4. Every number is beside its line | Each step carries `numbers`: value, text, and whether it is the row's or counted here | The numbers are read off the sentence and compared with the row |
| 5. A split is never drawn as a move | An exact stored split restates the bars before it, and `candles.restated` says so. No exact ratio, a "not trusted" day or too little history ends the picture by name. The two counts are withheld across a split | A world for each; 17 real stocks in the practice run |
| 6. "Not computed yet" is its own state | Its sentence is "No read yet for this stock." for all three causes. The night is named, or is empty when no night has ever been finished | Three worlds, one a cause |
| 7. Look only | "Look only" on every answer, and "No finished cases yet" for the Diversifier | A row reads every world for a banned word |
| 8. Only the owner | A plan the caller follows, or a finished form of theirs that no plan was made from. Anything else is refused by name: 14 cases before a database is taken, and a form already followed after one read | One row for each |
| 9. Explicit fields | Every field of the answer is in §5's table. Nothing is passed on whole | A row holds every world's fields to a typed list |
| 10. Off by default | Off answers `off` before `getDb` is called and before the arguments are looked at | `mode.test.js`, with nothing mocked |
| 11. Reads are counted | 8 for a Trend Follower's plan, 9 for a Diversifier's (§3, question 1) | A row holds the exact list of documents |
| 12. Families register | The Trend Follower's two patterns and the Diversifier's are built. The Contrarian's is not: its family is not on `main` | A row says so |

The addition's rulings:

| Ruling | As built |
|---|---|
| 1. The lines | Applied, as above |
| 2. A sector that could not be read | The answer stays "Not judged". The pattern plays as far as the sector step, which is not known and says no sentence (§9, question 2) |
| 3. Not computed yet | The one approved line, for all three causes |
| 4. T9, D8, D3, T6 with both | As ruled, one world each |
| 5. The sector fund's split | Unchanged |
| 6. The levels rule is pinned | On any other rule the last step is not available, reason `levels_rule_not_known`, and no stop or target is drawn |
| 7. One night | The row, both split checks and the cases must be of the archetype's own night, or there is no picture (`two_nights`). The scan's state is read once, so a night that finishes in the middle changes nothing |

## 3. The prompt's six questions

**1. How many documents one answer reads.** Counted on the test database, which counts as Firestore bills.

| Answer | Documents |
|---|---|
| Trend Follower's plan | **8**: the player's agent, the scan's state, the row, one year of bars for the stock and for the fund, the night's stored split check for each, and the cases query (billed as one when it finds none) |
| Diversifier with one plan | **9**: the same and the plan itself, which the join asks for |
| A finished form not followed yet | 1 more: the plan it would have become, to be sure there is none |
| Diversifier, for each other followed plan | 2 more: the plan and its stock's row. With one other plan it is 11, which is over ten |
| Each case the stock has had, after the first | 1 more |
| From January to early June, when the stock's 109 sessions reach into the last year | 1 more, and 1 more for the fund in the year's first 21 sessions |
| On the last night of a year, for a split just after it | 1 more |
| A wrong-if set in an earlier year than the window, or in the year after the night | 1 more for each year |
| Not computed yet | 3 |
| An archetype with no pattern of its own | 1 |

The doors: `archetypeRead/reader.js`, `setupScan/reader.js`, `dailyBars/reader.js` and `dailyBars/factsReader.js`. One read
goes through no door: for a form, `reader.js` asks for `ideaPlans/{the form's id}` itself, only to learn whether a plan is
there. The plans' own store (`ideaPlans/store.js`) also holds the calls that follow and stop a plan, and this folder's guard
keeps every file that writes out of it. The archetype's read asks for the plans itself for the same reason.

The nightly job already asks each of 122 nights whether the stock split, and stores what it found in one document. That one
document is read here in place of 109 nightly ones; the practice run shows the two agree for all 2,479 symbols it covers. The
guard entries are in §4.

**2. The older level detector runs on the server unchanged.** `src/services/levelDetection.js` imports nothing and touches
no page and no network. It is loaded by a test with nothing mocked, on 109 bars. Its bands are handed on as `{ low, high }`
pairs with no score and no word. It is given no averages, so a band never repeats one of the two lines drawn beside it. On
the practice night 22 stocks have no band, and say so.

**3. How far back.** 60 drawn days and the 49 before them: 109 sessions, about 22 weeks. The stored split check covers 122.
In January a stock's bars are in two yearly documents, and both are read; a test draws a window across the year.

**4. A stock that joined the list lately.** Under 109 sessions: no picture, `too_little_history`. From 109 to 121: no
picture, `split_check_too_short`, because the stored split check needs 122 and has said nothing yet. Six stocks were in that
state on the practice night. It ends by itself. The same reason is given when the check stopped on a missing bar or a split
older than the 109 sessions: nothing is wrong with the picture's own days, and nothing stored says so.

**5. How the route's owner calls it.** See §7.

**6. Every field the screen receives.** See §5.

## 4. The guard entries, whole

Three import guards name the folder. Each entry is commented. The archetype read's guard takes four entries and not one:
it lists who names the folder, who imports it, and who uses the step lines, in products and in tests.

**The archetype's read** (`api/_utils/archetypeRead/archetypeReadImportGuard.test.js`):

```diff
@@ -5,8 +5,8 @@
 //            file of this repository or `node:crypto`. No package at all: no model's, no vendor's, no database's
 //   rule 2   it writes nothing: one file takes a database, its calls on it are two queries, and no file names a call that
 //            writes. No rule, index, route or job names the folder
-//   rule 5   Part 2 of the lines (the steps of "Play the pattern") is used by nothing yet
-//   dark     nothing the app runs imports the folder: outside it, only the practice run's two scripts do. The census
+//   rule 5   Part 2 of the lines (the steps of "Play the pattern") is used by the plan page's picture alone (pilot build S3)
+//   dark     nothing the app runs imports the folder: outside it, only that picture, dark itself, and the practice run do. The census
 //            walks every top folder of the repository that holds code, and the files at its root
 // The task that wires the read to the plan's page adds its own file to the two lists it then breaks, in one line each.

@@ -25,6 +25,8 @@ const ROOT = join(HERE, '..', '..', '..');
 const LIB = 'api/_utils/archetypeRead/';
 const PRACTICE = 'scripts/experiments/archetype-read-practice/';
 const slash = (p) => p.replaceAll('\\', '/');
+/** The files of the plan page's picture (pilot build S3) that name this folder, in code or in a comment. */
+const PICTURE = ['__fixtures__/worlds.js', 'model.js', 'picture.js', 'picture.test.js', 'planPictureImportGuard.test.js', 'reader.js', 'reader.test.js', 'source.js'].map((n) => `api/_utils/planPicture/${n}`);

 /** Every top folder that can hold code the app or a job runs: all of them but the installed packages, the documents and what a build writes. */
 const TOPS = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.') && !['node_modules', 'docs', 'dist', 'coverage'].includes(d.name)).map((d) => d.name).sort();
@@ -242,8 +244,11 @@ describe('rule 2: it writes nothing', () => {
     const served = readdirSync(join(ROOT, 'public'), { recursive: true }).map((f) => slash(join('public', String(f)))).filter((f) => statSync(join(ROOT, f)).isFile() && /\.(?:js|mjs|json|html|txt|webmanifest)$/.test(f));
     expect(served.filter((f) => names(readFileSync(join(ROOT, f), 'utf8')))).toEqual([]);
     expect(['<script type="module">import "/api/_utils/archetypeRead/lines.js"</script>', "import('./api/_utils/archetype-read/x.js')", '{ "path": "/api/archetype_read" }'].map(names)).toEqual([true, true, true]);
-    // and no file under api/ or src/ outside the folder names it at all, but the scan's guard, which lists who uses the scan
+    // and no file under api/ or src/ outside the folder names it at all, but the scan's guard, which lists who uses the scan, and
+    // the plan page's picture
     expect(FILES.filter((f) => /^(?:api|src)\//.test(f.path) && !f.path.startsWith(LIB) && /archetype-?_?read(?![a-z])/i.test(f.text)).map((f) => f.path).sort()).toEqual([
+      // Pilot build S3 (the plan page's picture): its reader, its one door for the pure files, their tests and its fixture. Nothing in the app imports it.
+      ...PICTURE,
       'api/_utils/setupScan/setupScanImportGuard.test.js',
     ]);
   });
@@ -255,9 +260,11 @@ describe('dark: nothing the app runs imports the folder', () => {
   /** Only a file that names the folder can import it by a written path; only those are parsed. */
   const importersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('archetyperead') && importsOf(f).some(isTheFolder)).map((f) => f.path).sort();

-  it('outside the folder, only the practice run\'s two scripts import it', () => {
-    expect(importersIn(FILES)).toEqual([`${PRACTICE}linesFile.mjs`, `${PRACTICE}practice.mjs`]);
-    expect(importersIn(FILES).filter((p) => /^(?:api|src)\//.test(p))).toEqual([]);
+  it('outside the folder, only the plan page\'s picture, which is off, and the two practice runs\' scripts import it', () => {
+    // Pilot build S3 (the plan page's picture): its reader calls readArchetypeRead; its one door takes the lines, the view and the value rules.
+    const picture = ['__fixtures__/worlds.js', 'reader.js', 'reader.test.js', 'source.js'].map((n) => `api/_utils/planPicture/${n}`);
+    expect(importersIn(FILES)).toEqual([...picture, `${PRACTICE}linesFile.mjs`, `${PRACTICE}practice.mjs`, 'scripts/experiments/plan-picture-practice/practice.mjs']);
+    expect(importersIn(FILES).filter((p) => /^(?:api|src)\//.test(p))).toEqual(picture);
   });
   it.each([
     ['a route importing the reader', 'api/plans/read.js', "import { readArchetypeRead } from '../_utils/archetypeRead/reader.js';"],
@@ -282,12 +289,14 @@ describe('dark: nothing the app runs imports the folder', () => {
   });
 });

-describe('rule 5: Part 2 of the lines is used by nothing yet', () => {
+describe('rule 5: Part 2 of the lines is used by the plan page\'s picture alone', () => {
   const naming = (word) => FILES.filter((f) => f.text.includes(word) && code(f).includes(word)).map((f) => f.path).sort();

-  it('the steps of "Play the pattern" are named by the constants file, its tests and the comparison with the lines file, and by nothing else', () => {
-    expect(naming('PLAY_THE_PATTERN').filter((p) => !isTest(p))).toEqual([`${LIB}lines.js`, `${PRACTICE}linesFile.mjs`]);
-    expect(naming('PLAY_THE_PATTERN').filter(isTest)).toEqual([`${LIB}archetypeReadImportGuard.test.js`, `${LIB}families.test.js`, `${LIB}lines.test.js`, `${PRACTICE}linesFile.test.js`]);
+  it('the steps of "Play the pattern" are named by the constants file, its tests, the comparison with the lines file and the plan page\'s picture, and by nothing else', () => {
+    // Pilot build S3 (the plan page's picture) fills the steps: its one door, its steps and its answer, and the tests that hold them.
+    const picture = (...names) => names.map((n) => `api/_utils/planPicture/${n}`);
+    expect(naming('PLAY_THE_PATTERN').filter((p) => !isTest(p))).toEqual([`${LIB}lines.js`, ...picture('picture.js', 'source.js', 'steps.js'), `${PRACTICE}linesFile.mjs`]);
+    expect(naming('PLAY_THE_PATTERN').filter(isTest)).toEqual([`${LIB}archetypeReadImportGuard.test.js`, `${LIB}families.test.js`, `${LIB}lines.test.js`, ...picture('planPictureImportGuard.test.js', 'steps.test.js'), `${PRACTICE}linesFile.test.js`]);
   });
   it('no file of the folder takes the constants file whole, so none can reach Part 2 by another name', () => {
     const takers = product.filter((f) => importsOf(f).includes(`${LIB}lines.js`));
```

**The setup scan** (`api/_utils/setupScan/setupScanImportGuard.test.js`):

```diff
@@ -68,19 +68,22 @@ describe('the setup scan\'s boundary', () => {
       'COLLECTIONS', 'LIST_VERSION', 'asAdapterRows', 'basisOf', 'historyOf', 'kindOf', 'sectorFundOf', 'sectorIdOf', 'sessionOf', 'sessionsBack', 'splitAnswerAt',
     ]);
   });
-  it('nothing outside the folder uses it but the nightly job, the count line (session 3), the 2026 measurement\'s one door (session 2) and the archetype\'s read (beta task 6.5), however the path is written', () => {
+  it('nothing outside the folder uses it but the nightly job, the count line (session 3), the 2026 measurement\'s one door (session 2), the archetype\'s read (beta task 6.5) and the plan page\'s picture (pilot build S3), however the path is written', () => {
     expect(outsideNaming('setupscan').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path).sort()).toEqual([
       // Beta task 6.5 (the archetype's read on a followed plan): its reader calls the read door, its one door for the pure
       // files takes the scan's constants, and its fixture makes rows with the scan's own functions. Nothing in the app imports it.
       'api/_utils/archetypeRead/__fixtures__/rows.js', 'api/_utils/archetypeRead/reader.js', 'api/_utils/archetypeRead/source.js',
+      // Pilot build S3 (the plan page's picture): its reader calls the read door, its one door for the pure files takes the
+      // scan's own functions for the drawn lines, and its fixture makes rows and cases with them. Nothing in the app imports it.
+      'api/_utils/planPicture/__fixtures__/worlds.js', 'api/_utils/planPicture/reader.js', 'api/_utils/planPicture/source.js',
       'api/cron/setup-scan.js', 'api/cron/setup-scan.test.js', 'scripts/experiments/setup-scan-2026/source.mjs',
       'scripts/setup-scan-night.mjs', 'scripts/setup-scan-night.test.js', 'test/rules/setupScanStore.rules.mjs',
     ]);
   });
-  it('the "not trusted" list imports nothing, and only the scan and the fact sheet (beta task 5.3) read it', () => {
+  it('the "not trusted" list imports nothing, and only the scan, the fact sheet (beta task 5.3) and the plan page\'s picture (pilot build S3) read it', () => {
     expect(importsOf(FILES.find((f) => f.path === LIST))).toEqual([]);
     const stem = LIST.slice(0, -'.js'.length).toLowerCase();
-    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path)).toEqual(['api/_utils/factSheet/source.js']);
+    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path)).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/planPicture/source.js']);
   });
   it('no store, network, clock, model, environment, log or timer in the product files; the store and the read door touch the database they are handed, and nothing else of these', () => {
     const banned = /firebase|firestore|getAdminDb|\bfetch\b|globalThis|https?:|\bprocess\b|import\.meta|Date\.now|new Date\s*\(\s*\)|new Date\b(?!\s*\()|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|anthropic|gemini|\.collection\s*\(|\.doc\s*\(|\.batch\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/i;
```

**The nightly prices** (`api/_utils/dailyBars/dailyBarsImportGuard.test.js`):

```diff
@@ -61,6 +61,10 @@ const ALLOWED_OUTSIDE = new Set([
   'api/_utils/factSheet/stock.test.js',
   // Beta task 5.2, session 3: the scan's store (the nightly job's reads of the stored bars, nights and facts).
   'api/_utils/setupScan/store.js',
+  // Pilot build S3 (the plan page's picture): its one door for the pure files, its one reader, and its stored fixture.
+  'api/_utils/planPicture/source.js',
+  'api/_utils/planPicture/reader.js',
+  'api/_utils/planPicture/__fixtures__/worlds.js',
 ]);
 /** The hand-run scripts: they print to the process's stdout, the library never does. */
 const SCRIPTS = ['scripts/daily-bars-probe.mjs', 'scripts/daily-bars-backfill.mjs', 'scripts/daily-bars-count.mjs'];
```

Seven names in the archetype read are now exported, their values unchanged (`families.js`: `reading`, `level`, `SECTOR`,
`volumeMultiple`, `VOLUME_FLOOR`; `read.js`: `valueOf`, `filled`). They are the rules that fill a sentence's placeholder.
Copying them would have been a second set of rules.

## 5. The answer, field by field

No sentence here is a model's. "Code" is this folder's or the scan's own number or name; "founder" is an approved line from
`lines.js`.

| Field | What it holds | Whose words |
|---|---|---|
| `state` | `found`, `waiting`, `nothing_yet`, `not_judged`, `not_computed_yet`, `not_available` | code |
| `reason` | Why there is no picture; empty otherwise | code |
| `night` | The one night it all rests on | code |
| `family`, `pattern`, `through` | The family, the pattern that plays, and the last step to show. Empty when none plays | code |
| `sameDayBreakout` | "and a breakout on the same day", when both trend patterns hold on a found night. Else empty | founder |
| `line` | The archetype's sentence, only when its read plays no pattern. Else empty: the steps speak | founder |
| `candles.days[]` | 60 days, oldest first: `date`, `open`, `high`, `low`, `close`, `volume` | code |
| `candles.restated`, `candles.splits[]` | Whether earlier bars were restated, and each split's `date` and `ratio` | code |
| `averages[]` | For the same 60 days: `date`, `sma20`, `sma50` | code |
| `levels.high20`, `levels.low20` | The prior 20-session high and low: `value`, `text`, `day` | code |
| `levels.extensionLimit` | The price above which the Trend Follower does not chase: `value`, `text`, `why` | code |
| `levels.stop`, `levels.target` | `value`, `text`, `why`. A number only when every step before holds. A breakout's `why` is `no_levels_rule_for_breakout` | code |
| `counts.closesUnderSma50` | `count` of the 60 closes under their own day's 50-day average, and `of` | code |
| `counts.low3` | The lowest low of the last three sessions: `value`, `text`, `day`, `why` | code |
| `fund` | `symbol`, `closes[]` (20 days: `date`, `close`), `base` (the close before them), `restated`, `why` | code |
| `fund.moves` | `from`, `to`, the stock's and the fund's move over 20 sessions (`value`, `text`), `why` | code |
| `steps[]` | `number`, `check`, `holds` (true, false, or empty), `why`, `day` | code |
| `steps[].heading`, `steps[].line` | The step's heading and its filled sentence | founder |
| `steps[].numbers` | By name: `value`, `text`, `from` (`row` or `counted_from_the_bars`) | code |
| `plan.wrongIf` | `level`, `text`, `direction` (`falls` or `rises`), `setOn`, `why` | code, from the plan |
| `plan.wrongIfDate`, `plan.nextCheck` | `date`, `why` | code, from the plan |
| `plan.nextReport` | `date`, `symbol`, `why` | code, from the plan |
| `usualRange` | Empty, `why` is `rule_not_set_yet` | code |
| `bands.support[]`, `bands.resistance[]`, `bands.why` | Pairs of `low` and `high`. Background only | code |
| `case` | Empty, or `foundOn`, `filled` (true, or empty while its fill is not checked), `daysRun`. With several open at once, the one that has run longest | code |
| `labels[]` | "Look only", "No finished cases yet" | founder |
| `versions` | This read's, the archetype read's, its lines', the scan's, the setup's, the levels rule's, the "not trusted" list's | code |

`not_available` holds only `state`, `reason`, `night` and `labels`. `not_computed_yet` holds those and `family`, `line` and
`versions`.

## 6. The practice run

`scripts/experiments/plan-picture-practice/practice.mjs`, offline, on the saved prices of the 2026 measurement (read only).
Night 18 Dec 2026, all 2,469 listed stocks, once for each family. The files are in the founder's
`pd-measurements/plan-picture/run` folder.

| State | Trend Follower | Diversifier (no other plan) |
|---|---|---|
| found | 258 | 89 |
| waiting | 165 | 351 |
| nothing yet | 1,991 | 1,975 |
| not judged | 6 | 5 |
| not available | 49 | 49 |

Why 49 have no picture: 17 have no bar that night, 12 have too little history, 8 miss a bar inside the window, 6 are too new
for the split check, 3 are on the "not trusted" list, 3 have a split with no exact ratio.

| Pattern | Stocks | Steps held on average | Stocks by steps held |
|---|---|---|---|
| Pullback and Resume | 382 | 4.73 of 6 | 116 held 2, 10 held 4, 256 held all 6 |
| Breakout | 41 | 3.73 of 6 | 13 held 3, 26 held 4, 2 held 5 (its sixth is never set) |
| First Close Above | 440 | 2.51 of 5 | 21 held none, 330 held 2, 89 held all 5 |

- **Drawn lines against the row: no difference** in 21,774 numbers for the Trend Follower and 24,194 for the Diversifier.
- **The drawn numbers worked out again** by plain arithmetic on the raw bars, for all 2,420 stocks drawn, with the run's own
  restating of the 17 that split: none apart. The evaluator writes its averages to four decimals, on the row and here alike.
- **Whether each step holds,** by the run's own comparison of the row's numbers: 2,538 steps of the Trend Follower's and 2,200
  of the Diversifier's, none apart. The stop and target drawn are the row's own two, or are not there.
- **The run can tell:** 12 wrong things were put in by hand (a candle moved, a verdict turned, a split left raw, and so on),
  and each was noticed.
- **17 stocks are drawn restated across a split** (for example IP on 7 Dec, 1.118 for 1, and SNDK on 20 Nov, 8 for 1).
- **The Diversifier's join** (made again on 23 Dec, after §10's change), by the archetype read's own function from made-up
  plans, for all 89 found stocks, each asked as a followed plan and as a form not followed yet. No other plan: the sector is
  not covered, and it plays through to the row's own stop and target. Another plan on a stock of its sector, or on the same
  stock: it stops at step 4. Another plan whose stock has no row: not judged. The first three steps never change. A copy of
  the run with a form's join left out ends with exit code 1.
- **Sameness:** made twice, and with every list the other way round, the answers are the same byte for byte.
- Two stocks have the same printed move as their fund to two decimals, so step 2 reads as a tie there. The step goes by the
  full numbers.
- Nine stocks moved more than half in one day with no split stored (for example KOD, up 178% on 28 Sep). They are drawn as
  they are stored. They look like real news days, but nothing here can tell one from a split the price vendor never sent.

## 7. For the route's owner

```js
import { planPictureIsOn } from '../_utils/planPicture/mode.js';
import { readPlanPicture } from '../_utils/planPicture/reader.js';

const answer = await readPlanPicture(getDb, { uid, plan });            // a plan the player follows
const answer = await readPlanPicture(getDb, { uid, session });         // a finished form not followed yet
// { ok: true, picture } or { ok: false, code }
```

1. **`uid` is the signed-in player's, from the verified token.** Never from the request's body.
2. **Hand in the function that gives the database,** not the database. It is not called while the switch is off.
3. **Load the plan or the form session by its id yourself,** and hand in the stored document. The owner is checked again
   here. Never send a symbol: a symbol beside the plan is not read.
4. **If a plan was already made from the form, hand in the plan.** The form is then refused (`form_already_followed`), also
   when the plan has ended.
5. A refusal's `code`: `off`, `plan_unreadable`, `plan_not_the_players`, `plan_not_followed`, `form_unreadable`,
   `form_not_the_players`, `form_not_finished`, `form_already_followed`. An ended plan is refused. Answer "not the player's" and "not found" alike.
6. **An invited player's answer goes through the allowlist** in `api/_utils/invitedPlayers/playerView.js`, which names no
   picture field today. Add §5's fields there, or the picture arrives empty.
7. A database failure is thrown, never turned into an answer. The route decides what to say.
8. Add the route to `planPictureImportGuard.test.js`'s last list, one line, and turn the switch on in a change of its own.

## 8. For the screen

1. Draw what is there. When a value is empty its `why` says the reason. Work nothing out.
2. Play the steps from 1 to `through`. All of the pattern's steps are in `steps`; the ones after `through` say "Comes after
   the step before it."
3. The Diversifier's `through` can be past the first step that does not hold: on 21 of 351 waiting stocks step 1 already does
   not hold, and the archetype's own read still names step 3.
4. When `pattern` is empty, show `line` and the chart. When `state` is `not_computed_yet`, there is no chart to draw.
5. A step's `line` can be empty in two cases only: `cover_not_known` and `levels_rule_not_known`. No words are approved for
   either.
6. **A found breakout's last step is empty in `holds`,** though every step before it holds: that pattern has no stop and
   target rule. Its line says so. Do not draw it as a step that failed.
7. `bands` are background. Never name one, and never call one a level of the plan.
8. `candles.restated` true means earlier prices were restated for a split. Say so on the chart.
9. The labels are always shown.
10. **A finished form not followed yet plays exactly as the plan it would make.** Changed on 23 Dec 2026 by the plan thread. A
    Diversifier's sector step is judged on a form too, because the archetype's read makes its join with the player's other
    followed plans for both (`archetypeRead/reader.js`, the read called at `planPicture/reader.js`). A found form shows its stop
    and target; one whose sector another plan covers stops at the sector step, with that step's ordinary line; one where another
    plan's sector could not be read is not judged there. The picture no longer says "Not known until you follow this plan.": the
    line stays in `lines.js` for a read with no join behind it, and there is none today. `LINES_VERSION` did not move. The
    reason `plan_not_followed_yet` is gone from the answer.

## 9. Known limits, and questions for the plan thread

Limits:

- A Diversifier who follows other plans goes over ten documents: 9, and 2 for each other plan.
- A stock needs 122 sessions for a picture and not 109: the stored split check looks back that far, and says nothing sooner.
  Reading 109 nightly documents in its place would say it 13 sessions earlier, at 109 documents a picture.
- When two of the last three sessions share the lowest low, the later day is the one named.
- The wrong-if's level is withheld for any stored split after the day it was set, one after the picture's night included.
- The stored split check names the first kind of problem it meets, a missing bar before a split. When it stopped on one older
  than the picture's days, a second one inside them is not named: the reason is then `split_check_too_short`.
- A Trend Follower's row holds nothing of its sector fund, so the fund's line has no stored number to be compared with there.
  For a Diversifier both its closes and both moves are compared.
- The shared split line cannot be reached through a stored row today: the scan does not judge a stock with a split inside
  its own window, so no pattern plays. It is held on the pure function, for the day a rule changes.
- The level detector has not been examined. Its bands are only as good as it is.
- The market calendar holds 2026 and 2027. On its very last night, 31 Dec 2027, the next session is not known, so a split in
  January 2028 would not withhold the wrong-if's level. It ends when 2028 is put in the calendar, which the scan needs too.
- A followed plan that names no stock is left out of the join (as the archetype's read was built and accepted), so it does not
  make a sector "not known". No such plan can be made today.

The six questions, as the plan thread answered them on 23 Dec 2026:

1. **Whose report the next report is: an invited player may see it.** It is the plan's own stock or a peer the player already
   reads on the plan. Nothing changes here. The task that builds the route adds the picture's fields, this one included, to the
   invited view's list.
2. **The two steps with no approved words stay silent for now,** named by their reason: the sector step when another plan's
   sector could not be read, and the last step on another levels rule. Two lines go to the founder with the plan page's own
   lines and arrive with the route's task.
3. **A form not followed yet is judged as a followed plan is.** This was changed: §8, point 10.
4. **An ended plan stays refused.** Its page shows its research and its story without the picture.
5. **The day is written "December 18"** inside a sentence. That is right.
6. **With several setups open on one stock, the one that has run longest is shown.** It is where the setup began.

## 10. After the acceptance (23 Dec 2026)

**The one change:** the Diversifier's sector step is judged on a finished form as on a followed plan (§8, point 10). In
`steps.js` the branch for a form is gone, and with it the one thing the picture was told about a form: `pictureOf` and
`stepsOf` take no `follows` any more. The reader still knows a form from a plan, to refuse one already followed and to name
its refusals. The docs copy of the lines file has the one dated sentence under section 12, ruling 1; its row still holds the
founder's approved bytes with that sentence taken out. No line's words changed. `plan-picture/1` stays: nothing was ever
answered under it.

| Check | Result |
|---|---|
| The worlds of a form | Found with levels, found without, covered by another stock's plan, covered by a plan on the same stock, another plan's sector unread, covered and unread together. Each through the real reader, each sentence held by hand, and each the same as the plan it would make |
| Practice run, both families | Every comparison holds and every control is noticed. The digest of all 2,469 pictures is the same as before the change, as it must be: they are asked as followed plans. §6 has the join |
| Planted bugs | 14 on the changed step and the form's path, on the final code: all 14 caught |
| Fresh reviewer | One session on Sonnet 5.6, read-only, on this change and on the last two fixes no reviewer had read. No wrong behaviour found. 8 findings: the review record's last section |
| Merge of `main` | `main` at `4dbcb463f`, with pull requests 1224 and 1225, merged at `792bdc38e`. Only the two guard files conflicted (the nightly prices' and the setup scan's). Every build's lines are kept, each with its comment, and the "not trusted" row's title names all four readers |
| Linux, after the merge | At `792bdc38e`, Node 20.20.2: the folder, the archetype's read, the lines file's test and the three import guards, 17 test files, 670 passed, none failed. Beside them the other test files that read the repository's tree, with the price-move wake's and the direction plans' own: 136 files, 8,137 passed, 2 skipped, none failed |
| Production build and lint gate, after the merge | The production build is identical to `main`'s, file for file. The lint gate is clean |

The full suite was not run again, as the plan thread asked. The guards' entries in §4 are this build's own and did not change;
the merge put them beside the other builds' lines.
