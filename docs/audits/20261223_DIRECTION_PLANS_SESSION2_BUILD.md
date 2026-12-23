# Plans from a direction (server), session 2: the stored row, the evidence level and the Plans tab's one read. Build record

Dec 23, 2026. Branch `claude/direction-plans-2`, cut from `main` at `6ccb7a14e` (session 1, #1220, is in it). `main`
moved during the checks (#1221, the archetype read, which touches no file of this branch) and is merged in at
`4c1c4d4b2`. The code this record describes is `5d460593c`; the commits after it add this record and the review
record only. Draft pull request on Hold. Nothing is merged, deployed or switched on. No request went to the live site;
no vendor or model call was made outside tests with fakes; $0.

The letter this build answers: the build prompt of Dec 22 (rulings 1 to 14), the founder's rulings on Phase 0 of Dec 22
(section 7 is the scope), the screens' contract v1.1, the rulings and go of Dec 23, the screens' addition of Dec 23, and
the screens' page of names of the same afternoon, which came when the read was built and asks for no change.

Every claim below is marked VERIFIED (read in the code at the line given, or run) or ASSUMED (not checked, with why).

## 1. Verdict

| What | Verdict | Evidence |
|---|---|---|
| The row stored when a form finishes | Built | `api/_utils/sharedResearch/store.js:757`, `api/_utils/directionPlans/row.js:137`. VERIFIED |
| The evidence level, rule D | Built, version `evidence-level/v0.1-provisional` | `api/_utils/directionPlans/evidence.js:144`. VERIFIED |
| Span, risk, the line under the test | Built | `api/_utils/directionPlans/row.js:72`, `api/_utils/directionPlans/row.js:118`, `api/_utils/directionPlans/row.js:80`. VERIFIED |
| The tab's one read, `GET ?list=plans` | Built | `api/_utils/directionPlans/tab.js:151`, `api/forge/shared-research.js:278`. VERIFIED |
| The notice's words | Built: sent only when the notice may be shown | `api/_utils/invitedPlayers/notice.js:58`. VERIFIED |
| The invited player's view, by name | Built: every contract field is named, and a test reddens when one is missing | `api/_utils/invitedPlayers/playerView.js:175`, section 9. VERIFIED |
| `path` | Cut, as told. No row carries it | `api/_utils/directionPlans/row.js:221` has no such field. VERIFIED |
| The offers | An empty list: the offered directions build is not on `main` | `api/_utils/directionPlans/run.js:64`. Not on `main` at the start (`6ccb7a14e`), nor on the `main` merged in before the push (`c267a74da`). VERIFIED |
| The plan's picture data | Not built, as told | |
| `forms_opened` (answer 10) | Written by code in the fan-out's own transaction | `api/_utils/directionPlans/store.js:228`. VERIFIED |
| The typed ticker's fixed line | Built | `api/_utils/directionPlans/lines.js:47`. VERIFIED |
| The lines of Dec 23, section 3 | Word for word | `api/_utils/directionPlans/lines.js:61`, `api/_utils/directionPlans/lines.js:81`. VERIFIED |
| The six examined files | Byte for byte `main`'s | Section 15. VERIFIED |
| The 304 saved forms' replay | The same stored result as on `main` once the row is taken out | Section 9. VERIFIED |
| The fresh review | Six fresh readers, where the founder asked for three. Every finding is changed in the code, held by a new test, or named in the stop report with a question | The review record |
| Planted bugs on the final code | 364 planted, all caught on the final commit. One survived its first run and got the test row it lacked | The review record, section 6 |
| The full suite, once, in WSL | One test failed, by chance, in an older leak scan that is not this build's; 50,822 passed. The file passes alone | Section 15 |

## 2. What was built

New, under `api/_utils/directionPlans/`:

| File | What it is |
|---|---|
| `evidence.js` | Rule D: the counted sources of a finished form and its level. Pure |
| `row.js` | The stored row (`planRowOf`) and the row as the screen reads it (`rowViewOf`, `chooseRowOf`, `followedRowOf`). Pure |
| `source.js` | The row's one door to the nightly prices: the last stored night's facts for one stock, with a deadline |
| `tab.js` | The tab's one read |
| `evidence.test.js`, `row.test.js`, `tab.test.js` | Their tests |
| `__fixtures__/maskedFirestore.js` | A store double that honours field masks, charges reads as Firestore does and can refuse a query for want of an index |

Changed:

| File | What changed |
|---|---|
| `api/forge/shared-research.js` | The tab's read is mounted; a finishing step reads the night and hands the row to the store; a failure of the tab's read or a run's operation is answered with the run's own line; the run's log line gains `busy` |
| `api/_utils/sharedResearch/store.js` | `recordStep` stores `planRow` in the finishing step's own transaction, once |
| `api/_utils/sharedResearch/gate.js` | The limiter's refusal on the tab's read or a run's operation carries the run's line |
| `api/_utils/directionPlans/lines.js` | The lines of Dec 23; the tab's and a row's words; the failure-line picker |
| `api/_utils/directionPlans/run.js`, `store.js`, `advance.js`, `fanOut.js` | A run's `day`, set when it is closed; `forms_opened`; the give-up rule reads the form (section 7); the month's new line; another form no longer inherits the first session's `eventGaps` |
| `api/_utils/ideaEvents/model.js` | The record's new kind `forms_opened` and the research's own choice |
| `api/_utils/invitedPlayers/notice.js`, `playerView.js` | The notice's view; the tab's fields named one by one |
| Tests and guards | Section 8 shows every guard and census change whole |

## 3. The scope, point by point

### The Dec 22 page, section 7

| The page says | What is built | Evidence |
|---|---|---|
| "the row stored when a form finishes" | Stored on the form's session as `planRow`, in the same transaction as the finishing step, and never written again | `api/_utils/sharedResearch/store.js:757`, `api/_utils/sharedResearch/store.js:784`. VERIFIED |
| "the evidence level (rule D)" | `evidence.js`. Thin: two counted sources or fewer, or the premise is not shown or stale, or the link is not supported. Well: premise shown or not applicable, link supported or not applicable, four sources, two within 90 days, one within 30. Else supported | `api/_utils/directionPlans/evidence.js:126`. VERIFIED |
| "span" (answer 12) | To the date in the test, else to the stock's own next report, else `none` | `api/_utils/directionPlans/row.js:74`. VERIFIED |
| "risk": "the word by thirds of the rank and the usual daily move from the last stored night. The night is stored on the row" | `riskOf`; the night is `risk.night` | `api/_utils/directionPlans/row.js:126`. VERIFIED |
| "the tab's one read" | `tab.js` | `api/_utils/directionPlans/tab.js:151`. VERIFIED |
| "the notice's words" | `noticeViewOf` | `api/_utils/invitedPlayers/notice.js:62`. VERIFIED |
| "the player's view by name" | `PLAYER_ANSWER` names every field of the tab | `api/_utils/invitedPlayers/playerView.js:176`. VERIFIED |
| "`path` last (cut it first)" | Cut | VERIFIED |
| "ask the store for the row's own fields only, not whole sessions" | Every read of a session or a plan in `tab.js` names its fields; a test holds that none is whole | `api/_utils/directionPlans/tab.js:46`, `api/_utils/directionPlans/tab.js:48`, `api/_utils/directionPlans/tab.js:50`. VERIFIED |
| "A followed row takes its evidence, span, risk, idea and direction from its form's stored row, read by id, also after seven days" | The plan's id is its form session's id; rows the first query did not bring are read by id | `api/_utils/directionPlans/tab.js:179`. VERIFIED |
| "An ended plan stays in `rows` for seven days after it ended" | `planLeavesMsOf` | `api/_utils/directionPlans/row.js:251`, `api/_utils/directionPlans/tab.js:175`. VERIFIED |
| ""Next report" is the chosen stock's own entry in `earningsWithin15`, never the next check's date" | `ownReportsOf` keeps the chosen stock's entries only | `api/_utils/directionPlans/row.js:63`. VERIFIED |
| Answer 7: "The tab's `usedToday` leaves out a run that was given back" | `dayStandingOf` | `api/_utils/directionPlans/tab.js:120`. VERIFIED. Before the note is accepted the day's count alone is read, with no give-back (`api/_utils/directionPlans/tab.js:142`): an accepted limit, named in the stop report |
| Answer 8: liquidity "on the stored row for code, name it nowhere in the player's view" | `liquidityTier` on the stored row; no view field | `api/_utils/directionPlans/row.js:160`. VERIFIED |
| Answer 9: "`api/_utils/directionPlans/source.js`, one commented line" in the import guard | Section 8 | VERIFIED |
| Answer 10: `forms_opened`, by code; the research's own choice for an idea | Written in the fan-out's own transaction; an idea a run moved gets the research's own line | `api/_utils/directionPlans/store.js:228`, `api/_utils/directionPlans/lines.js:137`. VERIFIED |
| Answer 14: the idea is the `sells` line, else the form's question | `ideaOf` | `api/_utils/directionPlans/row.js:107`. VERIFIED |
| Section 4: "The tab's `blocked` says it before the tap" | `blockedOf` | `api/_utils/directionPlans/tab.js:132`. VERIFIED |

### The rulings and go of Dec 23

| The page says | What is built | Evidence |
|---|---|---|
| Section 2, point 1: "Give up after three tries: keep three" | Three | `api/_utils/directionPlans/run.js:45`. VERIFIED |
| Section 2, point 5: the fixed line for a typed ticker | `RUN_OFF_LIST`, picked by the refusal's code and reason; the word typed is never read | `api/_utils/directionPlans/lines.js:239`. VERIFIED |
| Section 3: the month's new line, "for a month that covers no plan when the plans would open" | Only the stop at the opening of the plans says it | `api/_utils/directionPlans/run.js:287`. VERIFIED |
| Section 3: the three form lines that say "I", for a run only; `formWords.js` untouched | Mapped in `lines.js` | `api/_utils/directionPlans/lines.js:81`. `formWords.js` is byte for byte `main`'s (section 15). VERIFIED |
| Section 3: "drop the DRAFT marks in `lines.js`" | Dropped on the lines the founder approved. The marks that remain are on lines this session wrote | VERIFIED |
| Section 4, point 3: the offers | Empty: not on `main` | VERIFIED |
| Section 4, point 4: the picture data | Not built | |
| Section 4, point 5: one fresh reader for session 1's late fixes | Done; the review record, section 2 | |
| Section 4, point 6: the note on the Vercel log | The stop report, section (e) | |

### The screens' addition of Dec 23

| Point | What is built | Evidence |
|---|---|---|
| 1. `GET /api/forge/shared-research?list=plans`; the older lists and `?runId=` stay | Mounted behind the form's switch | `api/forge/shared-research.js:278`. VERIFIED |
| 2. The code words | `thin`, `supported`, `well`; `short`, `medium`, `longer`, `none`; `choose`, `followed`; `research` | `api/_utils/directionPlans/evidence.js:28`, `api/_utils/directionPlans/row.js:33`, `api/_utils/directionPlans/row.js:25`. VERIFIED |
| 3. The note: `version`, `accepted`, `ready`, and `title`, `paragraphs`, `button` only when ready | `noticeViewOf` | `api/_utils/invitedPlayers/notice.js:61`. VERIFIED |
| 4. Before the note is accepted: `plansTab`, `pilot`, `notice`, `runs` only. After it `counts` always holds its three | The route answers early with the four; the tab always sends the three counts | `api/forge/shared-research.js:1711`, `api/_utils/directionPlans/tab.js:223`. VERIFIED |
| 5. Failure lines without "Try again" | `runFailureLineOf`: the run's own line for the code, else the server's line, and the plain server-error line where that would end with "Try again" | `api/_utils/directionPlans/lines.js:255`, `api/forge/shared-research.js:1642`. VERIFIED |
| 6. What each read costs | Section 5 | |

### The screens' page of names (Dec 23, afternoon)

The page came when the read was built, tested and through its planted bugs. It says for that case: "change nothing for
this page: list each difference in your stop report, name by name". Nothing is changed. The stop report, section (a),
lists the differences. The client's own file is on the screens' branch and was not read; the comparison is with the
page. Its four points:

| Point | As built | Evidence |
|---|---|---|
| 1. An ended run is sent "until a newer run starts or 24 hours after it ended" | Another rule is built: until a newer run starts, or through the eighth Eastern day after the day it ended (section 4, "The run"). Named in the stop report for the founder to settle | `api/_utils/directionPlans/tab.js:88`. VERIFIED |
| 2. "A step's parts are saved before the run is dated": say that this order is kept | Kept. An advance runs each step and waits for it, and the step saves its own session, parts included (`api/_utils/directionPlans/advance.js:129`); only then does the advance settle the run, which is where `movedAt` is written (`api/_utils/directionPlans/advance.js:139`, `api/_utils/directionPlans/store.js:282`). So a read between the two carries the new parts with the old `movedAt` | VERIFIED by reading; no row pins the order |
| 3. The ticker line carries no ticker | The fixed line | `api/_utils/directionPlans/lines.js:47`. VERIFIED |
| 4. Do the light reads of a run and the tab's read count toward a player's ten requests a minute | By player, no: writes and reads have their own counts, ten and thirty (`api/_utils/sharedResearch/gate.js:51`, `api/_utils/sharedResearch/gate.js:70`), held by `api/_utils/sharedResearch/gate.test.js:119`. By internet address, yes: the site's older limiter, called first with the same two figures (`api/_utils/sharedResearch/gate.js:209`), keeps one count for an address, whatever the method (`api/_utils/rateLimit.js:33`), and compares it with the figure of the request at hand (`api/_utils/rateLimit.js:50`). The real limiter, run with a read every five seconds and a write every seven and a half: 4 of 8 writes in a minute refused, 0 of 12 reads | VERIFIED by a scratch test (not committed). The route tests replace the security middleware with a stand-in, so no committed test runs the address limiter. Not changed: it is a security limit on `main`, outside this task; a question in the stop report |

## 4. The tab's one read

`readPlansTab` makes its reads side by side, but for the two lookups for runs, which go one after the other (below),
and never writes (`api/_utils/directionPlans/tab.js:156`). VERIFIED.

| Field | Where it comes from |
|---|---|
| `plansTab`, `pilot`, `notice` | The route (`api/forge/shared-research.js:1710`) |
| `runs` | The player's day and today's runs that ended with no finished plan (`api/_utils/directionPlans/tab.js:119`) |
| `directionMax` | `OBSERVATION_MAX`, 500 |
| `offers` | `api/_utils/directionPlans/run.js:68`: empty |
| `run` | The newest of the runs the two lookups for runs bring; the open one is always the newest (`api/_utils/directionPlans/tab.js:206`). Shown as the run's own read shows it (`runViewOf`) |
| `rows` | To choose: the player's sessions whose stored row finished today or in the eight Eastern days before, kept while seven times 24 hours have not passed, less the ones followed. Followed: the player's plans, each with its form's stored row |
| `counts` | `api/_utils/directionPlans/tab.js:223` |
| `blocked` | `api/_utils/directionPlans/tab.js:132`: `research_paused`, `month_limit`, `daily_limit`, then `budget_paused` and `step_limit` |

**Nine days, not eight.** A row is kept seven times 24 hours. In the week the clocks go forward that reaches the
eighth calendar day back for a row that finished late in the evening, so the store is asked for today and the eight
days before (`api/_utils/directionPlans/tab.js:44`). VERIFIED by a row in `tab.test.js` that reads the tab
in that half hour.

**The run.** Two lookups, one after the other (`api/_utils/directionPlans/tab.js:88`): first the run whose `run.open` is
true, whatever day it began, then the runs whose `run.day` is one of those nine days. A run's `day` is null while it is
open and, once it is closed, the Eastern day it ended (`api/_utils/directionPlans/run.js:217`),
so the last run that ended is found on that day and for eight days after, however long the run took. They go one
after the other because a close moves a run from the first lookup to the second in one write: side by side, a close
landing between the two could hide the run from both (reader F's finding). No more documents are read for it. A run
nobody advanced for a week is never closed by a write of its own; it reads as stopped and stays the tab's run until
the player's next start closes it. VERIFIED by rows in the run's route test: an open run older than the days asked for,
a long run at the moment it ends, the eighth and the ninth day, and a close landing just before each lookup.

**The index.** The three lookups on sessions filter by the owner and one more field. ASSUMED: Firestore answers them from the
single-field indexes it keeps by itself; no emulator and no live store ran in this session. Should the store ask for an
index all the same, that query falls back to the player's sessions by owner alone, with the same fields, and one line
in the log says so (`api/_utils/directionPlans/tab.js:75`). VERIFIED against the store double.

**A ledger that cannot be read.** The tab says research is paused and still answers
(`api/_utils/directionPlans/tab.js:163`); a start sent then answers the server's error line and opens
nothing. VERIFIED by a route row.

## 5. What a read costs

Measured against the store double, which charges one read for each document returned and one for a query that returns
none. ASSUMED: that is how Firestore bills; it was not measured on a live store. No read of the tab writes.

| Read | Documents |
|---|---|
| The tab, empty board, the founder's account | 8 |
| The tab, empty board, an invited player after the note | 9 |
| The tab, an invited player before the note | 2 |
| The tab once a start is answered (a run in flight, no plan yet) | 8 |
| The tab when a run ends with three plans to choose | 12 |
| The tab, a full board (one to choose, one followed, one stopped, an ended run of three) | 13 |
| The run alone, one plan | 1 |
| The run alone, three plans | 3 |

The first two, the read once a start is answered and the full board are pinned by route rows; the others were printed
by a scratch test built from the route test's own harness (not committed).

Not bounded by time: the query for every plan the player ever followed, and the fallback's read of every session of
the player. The run's own read takes its sessions whole (session 1's read, unchanged).

## 6. The evidence level over the 350 saved forms

| | Thin | Supported | Well supported |
|---|---|---|---|
| The game list | 76 | 156 | 33 |
| The research-only list | 11 | 64 | 10 |
| All | 87 | 220 | 43 |

The Phase 0 script gave 87, 227 and 36. Seven forms moved from supported to well supported: the founder's answer 6
makes a ticker form's missing premise "not applicable", and the Phase 0 script never let a form with no premise be well
supported. The same counts come out on the UTC day and on the Eastern day of the finish. All 87 thin forms are thin for
the count alone. By document for a site that only carries others' papers: 87, 219 and 44; 32 forms cite such a site;
one would change. Nothing is changed for it. VERIFIED by a scratch script over the saved sittings (not committed).

What is counted is as Phase 0 counted it and the founder accepted: the findings the finished form cites by id
(`api/_utils/directionPlans/evidence.js:55`), told apart by site, less a finding whose kept sentence says its source leaves the
thing out (`api/_utils/directionPlans/evidence.js:37`). A source's date is the search result's own published date for that link,
else the finding's.

## 7. The give-up rule after the review

The founder asked for one fresh reader of session 1's late fixes, with the give-up rule and the busy rule as its two
questions. The busy rule stands. The give-up rule had three ways to leave a plan neither moving nor given up, so its
run stayed open and refused a new start until the week ran out:

1. a step that answered as failed while its failure note was never written: the answer read as "it ran", which set
   the count back each time;
2. a paid read whose save was lost: the same;
3. a dead step counted once, whose retakes were then refused before they began: the count stayed at one.

The count now belongs to the step the form stands at (`api/_utils/directionPlans/run.js:151`,
`api/_utils/directionPlans/store.js:302`). A form that stands at another step has moved and starts again,
whoever moved it. A form that still stands at the step this request asked for did not move, whatever the answer said,
and that is a try. Still three tries (`api/_utils/directionPlans/run.js:45`), still at least 35 seconds apart
(`api/_utils/directionPlans/run.js:47`). A dead step is counted once, also when the form is moved with no step taken
while it is still the session's last step (`api/_utils/directionPlans/store.js:295`).
VERIFIED by the rows under "the count is read from the form, not from the answer" in the run's route test, and by a
route-level row that drives a lost save and a lost failure note through the real step.

Known limits, left as they are and named in the stop report: a count written before counts named their step is set
back only by the request that moved the form; a step whose save is lost is run, and paid, on every advance inside the
35 seconds of one try; any `invalid_intent` reads as busy; a step that begins right after a refused try and then dies
is counted when it is found dead, so two attempts a second apart can be two tries (reader F's note).

## 8. Guard and census changes, whole

**1. `api/_utils/dailyBars/dailyBarsImportGuard.test.js`**

The nightly prices' import guard: one new reader.

Why: Your answer 9 of Dec 22: "Yes, `api/_utils/directionPlans/source.js`, one commented line".

```diff
@@ -63,2 +63,4 @@ const ALLOWED_OUTSIDE = new Set([
   'api/_utils/setupScan/store.js',
+  // Plans from a direction, session 2: a board row's one door to the nightly facts (the founder's answer 9, 22 Dec 2026).
+  'api/_utils/directionPlans/source.js',
 ]);
```

**2. `api/_utils/ideaEvents/store.test.js`**

The record of events: the census of who writes it, and the count of the model file's throws.

Why: Your answer 10: one new kind, `forms_opened`, written by code in the fan-out.

```diff
@@ -652,10 +652,14 @@ describe('the censuses', () => {
   });
-  it('the six writers each call it once, on their own transaction, and nothing else does', { timeout: 30_000 }, () => {
+  // plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): a seventh writer, the run's fan-out
+  // (directionPlans/store.js openRunForms), which writes `forms_opened` for a direction and the research's own choice
+  // for an idea, inside its one transaction
+  it('the seven writers each call it once, on their own transaction, and nothing else does', { timeout: 30_000 }, () => {
     const sr = callsIn(sourceOf('api/_utils/sharedResearch/store.js'), 'appendEventsIn');
     const plans = callsIn(sourceOf('api/_utils/ideaPlans/store.js'), 'appendEventsIn');
-    expect([...sr, ...plans].map((c) => c.fn).sort()).toEqual(['failStep', 'openOwnWords', 'recordRead', 'recordStep', 'savePlan', 'stopPlan']);
-    expect([...sr, ...plans].map((c) => c.first)).toEqual(Array(6).fill('tx'));
+    const runs = callsIn(sourceOf('api/_utils/directionPlans/store.js'), 'appendEventsIn');
+    expect([...sr, ...plans, ...runs].map((c) => c.fn).sort()).toEqual(['failStep', 'openOwnWords', 'openRunForms', 'recordRead', 'recordStep', 'savePlan', 'stopPlan']);
+    expect([...sr, ...plans, ...runs].map((c) => c.first)).toEqual(Array(7).fill('tx'));
     // no other module under api/ calls it (a file that only names it in a comment is not a caller)
     const callers = execGrep('appendEventsIn').filter((f) => callsIn(sourceOf(f), 'appendEventsIn').length > 0);
-    expect(callers).toEqual(['api/_utils/ideaEvents/store.test.js', 'api/_utils/ideaPlans/store.js', 'api/_utils/sharedResearch/store.js']);
+    expect(callers).toEqual(['api/_utils/directionPlans/store.js', 'api/_utils/ideaEvents/store.test.js', 'api/_utils/ideaPlans/store.js', 'api/_utils/sharedResearch/store.js']);
     // the walk is alive
@@ -724,3 +728,3 @@ describe('the censuses', () => {
     // the walk is alive: it finds each module's throws (the gap line prints store.js's own; every other is a builder's)
-    expect(Object.fromEntries(found.map(([f, list]) => [f, list.length]))).toEqual({ 'model.js': 30, 'words.js': 0, 'read.js': 2, 'store.js': 3 });
+    expect(Object.fromEntries(found.map(([f, list]) => [f, list.length]))).toEqual({ 'model.js': 33, 'words.js': 0, 'read.js': 2, 'store.js': 3 });
     // and the names a message may carry are codes, each one named here: an entry's kind, a step kind, a choice's by, a
```

**3. `api/_utils/ideaEvents/model.test.js`**

The record of events: the pinned list of kinds (seven become eight). The rest of this file's change is new rows for the new kind and is not shown.

Why: The same answer 10.

```diff
@@ -259,4 +268,5 @@ describe('the order: time × 10 + rank, the entry id breaking a tie (ruling Q-G)
 describe('the kinds this task writes, and the kinds it reserves (ruling Q-H)', () => {
-  it('seven kinds, each with its detail shape; three makers, two more reserved', () => {
-    expect(EVENT_KINDS).toEqual(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped']);
+  // plans from a direction, session 2 (the founder's answer 10 of 22 Dec 2026): one new kind, `forms_opened`, by code
+  it('eight kinds, each with its detail shape; three makers, two more reserved', () => {
+    expect(EVENT_KINDS).toEqual(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped', 'forms_opened']);
     expect(Object.keys(EVENT_DETAIL_SHAPES)).toEqual([...EVENT_KINDS]);
```

**4. `api/_utils/invitedPlayers/playerView.test.js`**

The invited player's view: the pins of what the view names, with the tab's fields added, and one place passed over (`rows.risk.word`).

Why: The Dec 22 page, section 7: "the player's view by name" and "a field missing from `PLAYER_ANSWER` must redden a test". The screens' addition names the field `risk.word`.

```diff
@@ -78,5 +78,10 @@ describe('a field added later never reaches a player until it is named', () => {
   it('no name in the view is one of ours', () => {
-    const names = [];
-    const walk = (shape) => { if (shape === true) return; if (Array.isArray(shape)) { walk(shape[0]); return; } for (const [k, v] of Object.entries(shape)) { names.push(k); walk(v); } };
+    const named = [];
+    const walk = (shape, at = '') => { if (shape === true) return; if (Array.isArray(shape)) { walk(shape[0], at); return; } for (const [k, v] of Object.entries(shape)) { named.push([k, `${at}${k}`]); walk(v, `${at}${k}.`); } };
     walk(PLAYER_ANSWER);
+    // Plans from a direction, session 2: the screens' contract v1.1 names one field `word`, a board row's risk word
+    // ("Calm", "Jumpy": a line of ours, drawn as sent). It is the only `word` in the view, held here by its place: the
+    // word a player typed is still named nowhere (the ruling of 18 Dec 2026: no `word`, no `reason`).
+    expect(named.filter(([k]) => k === 'word').map(([, at]) => at)).toEqual(['rows.risk.word']);
+    const names = named.filter(([, at]) => at !== 'rows.risk.word').map(([k]) => k);
     expect(names.filter((k) => /cost|usd|dollar|token|usage|elapsed|^calls$|^searched$|^searches$|model|said$|overrode|^failed$|userId|researchWorkId|findingId|linkId|spend|eventGaps|attribution|requestId|^query$|method|retrieval|telemetry|schema|wordsVersion|marks|sellsRemoved|forcedBy|recordId|recordKind|statusReason|^word$/i.test(k))).toEqual([]);
@@ -99,3 +104,4 @@ describe('a field added later never reaches a player until it is named', () => {
       message: '',
-      notice: '{version,accepted}',
+      // session 2: the notice's words, sent by the Plans tab's read only, and only when the notice may be shown
+      notice: '{version,accepted,ready,title,paragraphs[],button}',
       session: '{sessionId,status,lastError{code,at},exchanges[{who,kind,text,at,stepId}],stepsUsed,stepBudget,lastStep{stepId,status,error},createdAt,updatedAt,universe,question{text,by,at}}',
@@ -117,2 +123,13 @@ describe('a field added later never reaches a player until it is named', () => {
       busy: '',
+      // plans from a direction, session 2: the Plans tab's one read, the screens' contract v1.1 sections 1 and 3, field
+      // by field (`path` is cut from this build, so it is not named)
+      plansTab: '',
+      pilot: '',
+      runs: '{usedToday,perDay}',
+      directionMax: '',
+      offers: '[{id,text,why}]',
+      rows: '[{kind,lead,sessionId,planId,rev,symbol,name,idea,direction,evidence{level,words,counts},span{group,words},risk{word,usualMove},test{line,percent},answerBy,'
+        + 'archetype{name,words},leaves,isNew,health{state,words},lastLine{day,text},ended}]',
+      counts: '{toChoose,following,max}',
+      blocked: '{code,message}',
     });
@@ -121,2 +138,56 @@ describe('a field added later never reaches a player until it is named', () => {
 
+// Plans from a direction, session 2 (the rulings of 22 Dec 2026, section 7): "every contract field present in an invited
+// player's answer (a field missing from `PLAYER_ANSWER` must redden a test)". The answer below holds every field the
+// contract v1.1 names for the tab's read (sections 1 and 3, with the screens' addition of 23 Dec 2026), each with a
+// value; the view must hand back every one of them. (The route's own answer is held the same way in the invited
+// players' route test.)
+describe('the Plans tab\'s read, through the view', () => {
+  const choose = {
+    kind: 'choose', lead: 'research', sessionId: 's-1', symbol: 'ETN', name: 'Eaton', idea: 'Eaton sells switchgear to data center builders.', direction: 'Data centers are short of power.',
+    evidence: { level: 'well', words: 'Well supported', counts: '4 sources, 2 from the last 30 days, 1 peer' },
+    span: { group: 'none', words: 'No end date yet. The next check is Dec 30.' },
+    risk: { word: 'Jumpy', usualMove: 'Usually moves 1.8 percent in a day' },
+    test: { line: 'The close falls 12 percent below the last close.', percent: 12 },
+    answerBy: 'Next check Wed Dec 30', archetype: { name: 'Value', words: 'Reads the plan as a value investor would.' },
+    leaves: 'Dec 30', isNew: true, ended: 'It ended on Dec 22',
+  };
+  const followed = {
+    ...choose, kind: 'followed', planId: 's-2', rev: 3, sessionId: undefined,
+    health: { state: 'not_checked', words: 'Not checked yet' }, lastLine: { day: 'Dec 21', text: 'You started following Eaton (ETN).' },
+  };
+  delete followed.sessionId;
+  const tab = {
+    plansTab: true, pilot: true,
+    notice: { version: 1, accepted: true, ready: true, title: 'Before you start', paragraphs: ['One.', 'Two.'], button: 'I understand' },
+    runs: { usedToday: 1, perDay: 2 }, directionMax: 500, offers: [{ id: 'o-1', text: 'An offered direction.', why: 'Why it is offered.' }],
+    run: { runId: 'r-1', direction: 'Data centers are short of power.', state: 'done', startedAt: 'a', endedAt: 'b', movedAt: 'c', finishesAlone: false, forms: [], leftOut: [], finished: 0, message: null },
+    rows: [choose, followed], counts: { toChoose: 1, following: 1, max: 5 }, blocked: { code: 'daily_limit', message: 'A line.' },
+  };
+  it('every field the contract names for the tab is handed back, at every depth', () => {
+    expect(playerAnswerOf(tab)).toEqual(tab);
+    // the answer above holds every name the view keeps for the tab: none is named and never sent
+    const keysAt = (v) => (Array.isArray(v) ? [...new Set(v.flatMap(keysAt))] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysAt(x).map((y) => `${k}.${y}`)]) : []);
+    const shapeAt = (s) => (s === true ? [] : Array.isArray(s) ? shapeAt(s[0]) : Object.entries(s).flatMap(([k, x]) => [k, ...shapeAt(x).map((y) => `${k}.${y}`)]));
+    for (const top of ['plansTab', 'pilot', 'notice', 'runs', 'directionMax', 'offers', 'rows', 'counts', 'blocked']) {
+      expect(keysAt({ [top]: tab[top] }).sort(), top).toEqual(shapeAt({ [top]: PLAYER_ANSWER[top] }).sort());
+    }
+  });
+  it('before the notice is accepted: the four fields, the notice with its words', () => {
+    const early = { plansTab: true, pilot: true, notice: tab.notice, runs: tab.runs };
+    expect(playerAnswerOf(early)).toEqual(early);
+  });
+  it('a stored row\'s own facts never reach a player: its counts, its night, its liquidity, why it is thin', () => {
+    const planted = { liquidityTier: 'deep', night: '2026-12-22', reasons: ['few_sources'], sources: 4, within90: 2, version: 'x', rank: 71.4, swing: 0.0184, userId: 'u', planRow: {}, costUsd: 0.2 };
+    const out = playerAnswerOf({
+      ...tab, ...planted,
+      rows: [{ ...choose, ...planted, evidence: { ...choose.evidence, ...planted }, risk: { ...choose.risk, ...planted }, span: { ...choose.span, end: '2027-01-12', days: 20 }, test: { ...choose.test, check: 'price' } }],
+      counts: { ...tab.counts, ...planted }, runs: { ...tab.runs, opened: 3 }, blocked: { ...tab.blocked, reason: 'x' },
+    });
+    expect(out).toEqual({ ...tab, rows: [choose] });
+  });
+  it('`path` is not named: this build sends none', () => {
+    expect(playerAnswerOf({ rows: [{ kind: 'choose', path: [1, 2, 3] }] })).toEqual({ rows: [{ kind: 'choose' }] });
+  });
+});
+
 describe('the response', () => {
```

**5. `api/forge/shared-research.invitedPlayers.route.test.js`**

The invited players' leak scan (task 2.4's): two things it passes over. A board row's `risk.word` is not read as "a word the player typed"; and the scan for a model's name reads the answer without the notice's approved paragraphs, after checking they are the approved ones word for word (they name the two providers, by ruling R6). The rest of this file's change is new rows and is not shown.

Why: The screens' addition: "`risk.word` is the word a player reads", and the note's `paragraphs` in the tab's read.

```diff
@@ -197,9 +200,25 @@ function unnamedPaths(value, shape, path = '') {
   return Object.entries(value).flatMap(([k, v]) => (Object.hasOwn(shape, k) ? unnamedPaths(v, shape[k], `${path}.${k}`) : [`${path}.${k}`]));
 }
-function keysOf(value, out = []) {
-  if (Array.isArray(value)) for (const x of value) keysOf(x, out);
-  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { out.push(k); keysOf(v, out); }
+function keysOf(value, out = [], at = '') {
+  if (Array.isArray(value)) for (const x of value) keysOf(x, out, at);
+  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { if (`${at}${k}` !== RISK_WORD) out.push(k); keysOf(v, out, `${at}${k}.`); }
   return out;
 }
+/**
+ * Plans from a direction, session 2: the screens' contract v1.1 names one field `word`, a board row's risk word ("Calm",
+ * "Jumpy": a line of ours). It is passed over here by its place alone; a `word` anywhere else is still one of our keys
+ * (the word a player typed never comes back: the ruling of 18 Dec 2026).
+ */
+const RISK_WORD = 'rows.risk.word';
+/**
+ * The same build: the Plans tab's read carries the notice's approved words, and they name the two providers (ruling R6:
+ * "(Anthropic)", "(Exa)"). The scan reads the answer for a model name with those paragraphs taken out, and only after
+ * holding that they are the approved paragraphs, word for word.
+ */
+function lessNoticeWords(body) {
+  if (!Array.isArray(body?.notice?.paragraphs)) return body;
+  expect(body.notice.paragraphs, 'the notice\'s paragraphs are the approved ones').toEqual([...noticeParagraphsOf(state.contact)]);
+  return { ...body, notice: { ...body.notice, paragraphs: [] } };
+}
 /** Every check of the deep scan, on one invited answer. */
 function scan(status, body) {
@@ -208,5 +227,5 @@ function scan(status, body) {
   expect(keysOf(body).filter((k) => OUR_KEY.test(k)), 'our keys').toEqual([]);
   expect(Object.hasOwn(body, 'reason'), 'a reason code at the top').toBe(false);
-  expect(text, 'a model name').not.toMatch(/claude|sonnet|opus|haiku|fable|anthropic|gpt/i);
+  expect(JSON.stringify(lessNoticeWords(body)), 'a model name').not.toMatch(/claude|sonnet|opus|haiku|fable|anthropic|gpt/i);
   for (const t of PLANTED_TEXT) expect(text, `a planted figure ${t}`).not.toContain(t);
   expect(text, 'a dollar sign').not.toContain('$');
```

**6. `api/_utils/sharedResearch/copy.guard.test.js`**

The server copy's guard of banned claims, which also reads the run's lines file: it now reads a set of lines by code line by line, passes over the two pickers and the board row's labels in its first row, and has a new row that holds the board row's words to the same banned list.

Why: The three run-only "your agents" lines are a set by code, and the row's words are new.

```diff
@@ -69,4 +69,13 @@ describe('the run\'s lines (plans from a direction)', () => {
   ];
+  // a frozen set of lines by code (RUN_NONE_LINES) is read line by line; a board row's words (ROW) are labels and
+  // dates, not sentences, and have their own row below
   const lines = Object.entries(RUN_LINES).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]]
-    : k === 'runRefusalLineOf' ? [] : ARGS.map((a) => [k, v(a)])));
+    : k === 'runRefusalLineOf' || k === 'runFailureLineOf' || k === 'ROW' ? []
+      : typeof v === 'function' ? ARGS.map((a) => [k, v(a)])
+        : Object.entries(v).map(([kk, s]) => [`${k}.${kk}`, s])));
+  const ROW_ARGS = { sources: 4, within30: 2, peers: 1, nextCheck: 'Dec 30', percent: '1.8', day: 'Wed Dec 30' };
+  const rowWords = Object.entries(RUN_LINES.ROW).flatMap(([k, v]) => (typeof v === 'function'
+    ? [[`ROW.${k}`, /^(day|weekday)Of$/.test(k) ? v('2026-12-30', '2026-12-23') : v(ROW_ARGS)]]
+    : typeof v === 'string' ? [[`ROW.${k}`, v]]
+      : Object.entries(v).map(([kk, s]) => [`ROW.${k}.${kk}`, s])));
   it('there are lines to read, each a sentence', () => {
@@ -79,2 +88,10 @@ describe('the run\'s lines (plans from a direction)', () => {
   });
+  // session 2: the words on a row of the Plans tab's board, under the same banned list (so the usual daily move spells
+  // "percent" out, and no word calls the evidence level a confidence or the liquidity a tier)
+  it('a board row\'s words: each is text, and none matches a banned claim', () => {
+    expect(rowWords.length).toBeGreaterThan(20);
+    for (const [k, s] of rowWords) expect(typeof s === 'string' && s.length > 2, k).toBe(true);
+    const hits = rowWords.flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
+    expect(hits).toEqual([]);
+  });
 });
```

**7. `api/_utils/directionPlans/rules.test.js`**

The run's own lines guard: three lists. Which names are not single lines (the board row's labels and the two pickers), which lines belong to the day, and which files may hold no line of their own (the four new files are added). The rest of this file's change is new rows and is not shown.

Why: The house rule: every line a player can read is in one file.

```diff
@@ -529,3 +573,7 @@ describe('the lines: one file, every line a player can read', () => {
       if (typeof v === 'string') out.push([name, v]);
-      else if (name === 'runRefusalLineOf') continue;
+      // a board row's words (ROW) are labels and dates, not sentences: row.test.js holds them
+      // (the two pickers by code hand back lines listed here by name; their own rows hold them)
+      else if (name === 'runRefusalLineOf' || name === 'runFailureLineOf' || name === 'ROW') continue;
+      // lines by code (RUN_NONE_LINES)
+      else if (typeof v === 'object') for (const [code, line] of Object.entries(v)) out.push([`${name}.${code}`, line]);
       else if (typeof v === 'function') {
@@ -583,3 +642,4 @@ describe('the lines: one file, every line a player can read', () => {
     // day and the give-back are worked out at each read (run.js runViewOf, store.js runAnswerOf; held at the route)
-    const OF_THE_DAY = ['RUN_DAY_USED', 'RUN_DAY_GIVEN_BACK', 'RUN_PAUSED_TODAY', 'RUN_NONE_FINISHED_GIVEN_BACK'];
+    // TAB_PAUSED_TODAY (session 2) is the tab's `blocked` line for the day, worked out at each read of the tab
+    const OF_THE_DAY = ['RUN_DAY_USED', 'RUN_DAY_GIVEN_BACK', 'RUN_PAUSED_TODAY', 'RUN_NONE_FINISHED_GIVEN_BACK', 'TAB_PAUSED_TODAY'];
     const relative = [...new Set(everyLine().filter(([, line]) => FORM_RELATIVE_DATE.test(line)).map(([name]) => name))];
@@ -590,3 +650,3 @@ describe('the lines: one file, every line a player can read', () => {
     const here = fileURLToPath(new URL('.', import.meta.url));
-    for (const file of ['run.js', 'fanOut.js', 'store.js', 'advance.js', 'money.js']) {
+    for (const file of ['run.js', 'fanOut.js', 'store.js', 'advance.js', 'money.js', 'tab.js', 'row.js', 'evidence.js', 'source.js']) {
       const code = readFileSync(`${here}${file}`, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
```

**8. `api/forge/shared-research.planOff.golden.test.js`**

The "plan switch off" golden test: the stored row is held apart and taken out of each session before the comparison. The golden file itself is not changed.

Why: The test's setup finishes two forms with the form's switch on, and a finished form now stores a row. New rows hold that the requests under test neither write nor change a row, and read no nightly fact.

```diff
@@ -99,2 +99,11 @@ const isSpendKey = (key) => key.startsWith('playerSpend');
 const isGoldenKey = (key) => !isEventKey(key) && !isSpendKey(key);
+/**
+ * A finished form's stored row (plans from a direction, session 2: `planRow` on the form's session), which the setup's
+ * two forms each write with the switch on. Left out of the golden's `docs` the same way: held apart (`rows`), then
+ * taken out of each session before the comparison. The golden file stays main's.
+ */
+const storedRowsOf = (env) => Object.fromEntries([...env.store.keys()].sort()
+  .filter((k) => k.startsWith('sharedResearchSessions/') && Object.hasOwn(env.doc(k) ?? {}, 'planRow')).map((k) => [k, env.doc(k).planRow]));
+const lessStoredRow = (doc) => { if (!doc || !Object.hasOwn(doc, 'planRow')) return doc; const rest = { ...doc }; delete rest.planRow; return rest; };
+const isNightKey = (key) => key.startsWith('dailyRiskFacts');
 
@@ -221,2 +230,3 @@ async function runAll({ form = 'off', allowlisted = true } = {}) {
   const spendDocsAtSetup = JSON.stringify(spendAtSetup.map((k) => env.doc(k)));
+  const rowsAtSetup = JSON.parse(JSON.stringify(storedRowsOf(env)));
   const reads0 = env.reads.length;
@@ -228,3 +238,9 @@ async function runAll({ form = 'off', allowlisted = true } = {}) {
   for (const [name, query] of GETS(a)) answers[name] = await send(name, 'get', query);
-  const docs = Object.fromEntries([...env.store.keys()].filter(isGoldenKey).sort().map((k) => [k, env.doc(k)]));
+  const docs = Object.fromEntries([...env.store.keys()].filter(isGoldenKey).sort().map((k) => [k, lessStoredRow(env.doc(k))]));
+  // the stored rows, apart from the golden: what the setup wrote, and what the requests and reads did to them
+  const rows = {
+    atSetup: rowsAtSetup, atEnd: JSON.parse(JSON.stringify(storedRowsOf(env))),
+    nightsTouched: [...env.reads.slice(reads0), ...env.writes.slice(writes0)].filter(([, path]) => typeof path === 'string' && isNightKey(path)),
+    sessions: [a, b].map((id) => `sharedResearchSessions/${id}`).sort(),
+  };
   const eventsAtEnd = [...env.store.keys()].filter(isEventKey).sort();
@@ -242,3 +258,3 @@ async function runAll({ form = 'off', allowlisted = true } = {}) {
   };
-  return { ...JSON.parse(JSON.stringify({ ids: { a, b }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs })), events, spend };
+  return { ...JSON.parse(JSON.stringify({ ids: { a, b }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs })), events, spend, rows };
 }
@@ -260,3 +276,4 @@ describe('the switch off (rule 4): the plan action answers as an unknown action,
   it('the golden is a real run: two forms completed, a plan stored, every request refused as unknown, nothing read or written', async () => {
-    const { events, spend, ...now } = await runAll(); // the event record (ruling Q-E) and the ledger are not the golden's
+    const { events, spend, rows, ...now } = await runAll(); // the event record (ruling Q-E), the ledger and the stored rows are not the golden's
+    expect(Object.keys(rows.atSetup)).toEqual(rows.sessions);
     expect(spend.atSetup.length).toBeGreaterThan(0);
@@ -321,2 +338,13 @@ describe('the switch off (rule 4): the plan action answers as an unknown action,
   });
+  it.each([
+    ['off', true],
+    ['allowlist', false],
+  ])("a finished form's stored row (plans from a direction, session 2): the setup's two forms each wrote one; with the switch '%s' (on the allowlist: %s) none was written or changed, and no nightly fact was read", async (form, allowlisted) => {
+    const { rows } = await runAll({ form, allowlisted });
+    // the setup's two ticker forms, finished with the switch on: one row each (not vacuous)
+    expect(Object.keys(rows.atSetup)).toEqual(rows.sessions);
+    for (const row of Object.values(rows.atSetup)) expect(row).toMatchObject({ schema: 'plan-row/v1', lead: 'research', symbol: 'DE', day: '2026-12-16' });
+    expect(rows.atEnd).toEqual(rows.atSetup);
+    expect(rows.nightsTouched).toEqual([]);
+  });
   it('on a database that throws when touched, every plan and form request answers as on the golden: no read was made', async () => {
```

**9. `api/forge/shared-research.invitedOff.golden.test.js`**

The "invited players off" golden test: the same, for its one form. The golden file itself is not changed.

Why: The same.

```diff
@@ -220,2 +220,3 @@ async function runAll({ form = 'off', invited = undefined, players = PLAYERS } =
   env.store.set(`ideaPlanIndex/${FOUNDER}`, { userId: FOUNDER, following: [a], updatedAt: NOW });
+  const rowsAtSetup = { [`sharedResearchSessions/${a}`]: env.doc(`sharedResearchSessions/${a}`).planRow };
   state.form = form;
@@ -231,4 +232,14 @@ async function runAll({ form = 'off', invited = undefined, players = PLAYERS } =
   const actionWrites = env.writes.slice(writes0);
-  const docs = Object.fromEntries([...env.store.keys()].sort().map((k) => [k, env.doc(k)]));
-  return JSON.parse(JSON.stringify({ ids: { a }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs }));
+  // A finished form's stored row (plans from a direction, session 2: `planRow` on the form's session), which the
+  // setup's form writes with the switch on, is not the golden's: held apart (`rows`), then taken out of its session
+  // before the comparison. The golden file stays main's.
+  const rowsAtEnd = Object.fromEntries([...env.store.keys()].sort()
+    .filter((k) => k.startsWith('sharedResearchSessions/') && Object.hasOwn(env.doc(k) ?? {}, 'planRow')).map((k) => [k, env.doc(k).planRow]));
+  const lessStoredRow = (doc) => { if (!doc || !Object.hasOwn(doc, 'planRow')) return doc; const rest = { ...doc }; delete rest.planRow; return rest; };
+  const docs = Object.fromEntries([...env.store.keys()].sort().map((k) => [k, lessStoredRow(env.doc(k))]));
+  const rows = {
+    atSetup: rowsAtSetup, atEnd: rowsAtEnd,
+    nightsTouched: [...actionReads, ...actionWrites].filter(([, path]) => typeof path === 'string' && path.startsWith('dailyRiskFacts')),
+  };
+  return JSON.parse(JSON.stringify({ ids: { a }, answers, headers: seen.headers, logs: seen.logs, actionReads, actionWrites, docs, rows }));
 }
@@ -240,3 +251,7 @@ describe('the invited list with the switch off (rule 3): every answer, read, wri
   it('the golden is a real run: a form completed, a plan stored, the invited player refused before any read', async () => {
-    const now = await runAll();
+    const { rows, ...now } = await runAll(); // the stored row is not the golden's
+    // the setup's form, finished with the switch on, wrote its row; the requests neither changed it nor read a nightly fact
+    expect(rows.atSetup[`sharedResearchSessions/${now.ids.a}`]).toMatchObject({ schema: 'plan-row/v1', lead: 'research', symbol: 'DE' });
+    expect(rows.atEnd).toEqual(rows.atSetup);
+    expect(rows.nightsTouched).toEqual([]);
     if (process.env.GENERATE_INVITED_OFF_GOLDEN === '1') writeFileSync(GOLDEN, `${JSON.stringify(now, null, 2)}\n`);
@@ -262,3 +277,8 @@ describe('the invited list with the switch off (rule 3): every answer, read, wri
   ])("the switch 'off', the invited list %s: equal to the golden, key by key and in key order", async (_, invited) => {
-    expectGolden(await runAll({ form: 'off', invited }), JSON.parse(readFileSync(GOLDEN, 'utf8')));
+    const now = await runAll({ form: 'off', invited });
+    expectGolden(now, JSON.parse(readFileSync(GOLDEN, 'utf8')));
+    // the stored row, apart from the golden: as the setup wrote it, and no nightly fact read
+    expect(Object.keys(now.rows.atSetup)).toEqual([`sharedResearchSessions/${now.ids.a}`]);
+    expect(now.rows.atEnd).toEqual(now.rows.atSetup);
+    expect(now.rows.nightsTouched).toEqual([]);
   });
```

**10. `api/forge/shared-research.plan.route.test.js`**

The plan route's row "no GET reads a plan" becomes "no GET reads a plan whole": with the switch on, `?list=plans` is now the tab's read, so it is held apart there: it reads the plans once, by their light fields only (the list is pinned, `nextCheck` included), and writes nothing. With the switch off it is checked as before.

Why: The screens' addition, point 1: the address `GET /api/forge/shared-research?list=plans`.

```diff
@@ -14,2 +14,3 @@ import { describe, it, expect, vi, beforeEach } from 'vitest';
 import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
+import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';
 
@@ -315,3 +316,7 @@ describe('a malformed request, and a player off the allowlist', () => {
   });
-  it.each([['allowlist'], ['off']])("the switch '%s': no GET reads a plan (a GET naming one answers, reads and writes as a bare GET does)", async (form) => {
+  // Plans from a direction, session 2 (the screens' addition of 23 Dec 2026, point 1: "Address `GET
+  // /api/forge/shared-research?list=plans`"): with the switch admitting the player, `?list=plans` is now the Plans tab's
+  // one read, so it is held apart below. It still reads no plan whole: the plans' light fields by name, never the copy
+  // of the research. With the switch off it answers as a bare GET does, as before.
+  it.each([['allowlist'], ['off']])("the switch '%s': no GET reads a plan whole (a GET naming one answers, reads and writes as a bare GET does; the Plans tab's own list apart)", async (form) => {
     const { sessionId } = await completedForm();
@@ -322,3 +327,3 @@ describe('a malformed request, and a player off the allowlist', () => {
     expect(bare.out).toEqual({ status: 400, body: { error: 'invalid_request', message: SR_SERVER_COPY.invalid_request } });
-    for (const query of [{ planId: sessionId }, { list: 'plans' }, { plan: sessionId }, { op: 'read', planId: sessionId }]) {
+    for (const query of [{ planId: sessionId }, ...(form === 'off' ? [{ list: 'plans' }] : []), { plan: sessionId }, { op: 'read', planId: sessionId }]) {
       const t = await touched(() => get(query));
@@ -327,2 +332,17 @@ describe('a malformed request, and a player off the allowlist', () => {
     expect(JSON.stringify(await get({ sessionId }))).not.toContain('fantasytrades.plan/1');
+    if (form === 'allowlist') {
+      const masked = makeMaskedDb(env.db);
+      state.db = masked.db;
+      const t = await touched(() => get({ list: 'plans' }));
+      state.db = env.db;
+      expect(t.out.status, JSON.stringify(t.out.body)).toBe(200);
+      expect(t.out.body.rows.map((r) => [r.kind, r.planId])).toEqual([['followed', sessionId]]);
+      expect(t.writes).toEqual([]);
+      expect(JSON.stringify(t.out.body)).not.toContain('fantasytrades.plan/1');
+      // the plans are read once, by a query that names its fields: never `research`, never `known`
+      const planReads = masked.costs.filter((c) => c.path.includes('ideaPlans'));
+      expect(planReads.map((c) => c.kind)).toEqual(['query']);
+      expect(planReads[0].fields).toEqual(['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'nextCheck', 'createdAt', 'updatedAt']);
+      expect(Object.keys(env.doc(`ideaPlans/${sessionId}`))).toEqual(expect.arrayContaining(['research', 'known']));
+    }
   });
```

## 9. The proofs

The Dec 22 page's "Proves", and the build prompt's list.

| To prove | How | Result |
|---|---|---|
| The prompt's list for the run (twice is once; one, two, three candidates; one not finished beside two; all three not finished and the count given back; the month covering two of three; every check on an agent's choice for candidates two and three; dark with the switch off; the older flow's counters untouched) | Session 1's rows, all still in the run's route test, and its 131 planted bugs run again on this code | The rows pass, and the 131 planted bugs are caught again on this code (one of them by a row that runs out of time: the review record, section 6) |
| The 350 saved forms' split under rule D | Section 6 | 87, 220, 43 |
| A form with a missing input is thin with the reason, never an error | `evidence.test.js` | VERIFIED |
| Every contract field present in an invited player's answer; a field missing from `PLAYER_ANSWER` reddens a test | `playerView.test.js` "every field the contract names for the tab is handed back, at every depth", and the invited players' route test | VERIFIED; planted bugs that drop a name are killed |
| 200 before the notice is accepted, with no rows | The invited players' route test | VERIFIED |
| 404 for a player who is not admitted | The invited players' route test and `gate.test.js` | VERIFIED |
| The documents one tab read costs, empty and full | Section 5 | 8 and 13 |
| The examined files byte for byte | Section 15 | VERIFIED |
| An idea and a ticker run exactly as before: the saved forms replay clean | The 304 saved forms through the route of `main` and of this build, dry: every model reply and search result is the saved one | 304 of 304 the same once the row is taken out; 155 rows stored, 155 equal to the module's own count. VERIFIED |

## 10. The lines

All in `api/_utils/directionPlans/lines.js`. The stop report lists every line built from the founder's pages and every
line marked DRAFT. A test pins each word for word (`rules.test.js`, `row.test.js`), and the server copy's guard reads
the file (section 8).

## 11. Built beyond the letter

Named in the stop report, each with what to say if it should be otherwise: the give-up rule reads the form (section
7); a next check or next report that has passed is not said (`api/_utils/directionPlans/row.js:180`); an ended plan
names no next check (`api/_utils/directionPlans/row.js:265`); a date that is not ahead on the day the
form finishes is no end date (`api/_utils/directionPlans/row.js:57`); `blocked` also says the two pauses for the
day; a form finished through the older form also gets a row; the year is written only when the day is far from the day
of the read (`api/_utils/directionPlans/lines.js:176`).

## 12. Not in session 2

`path`; the offers; the plan's picture data; the job (session 3: it starts on its own word). Nothing is stored for the
job that session 1 did not already store.

## 13. For the founder to rule

The stop report asks each with a default.

## 14. Seen outside the task, not fixed

- **The limiter by internet address counts reads and writes together** (`api/_utils/rateLimit.js`, called by the
  research route's gate with ten for a write and thirty for a read). On `main` long before this work. With the screen's
  rhythm it refuses about half of a run's "next step" requests. The stop report, section (a) and question 11.
- **A chance failure in the invited players' route test, and it cost the one suite run its green**
  (`api/forge/shared-research.invitedPlayers.route.test.js`, task 2.4's leak scan, on `main`). The scan plants the
  figure 9177 as a token count and fails if those four digits appear anywhere in an invited player's answer. The
  route's ids are random, and a random id can hold "9177". It happened twice today: once on Windows, and once in the
  full suite, where it is the only failure. The scan is right and the answer leaked nothing. Alone, the file passed
  every time it was run (three times on Windows, three times on Linux). This build adds ten tests to that file, so it
  meets the chance a little more often. Another task's planted figure was not changed. A longer one ends it
  (the stop report, question 9).
- **Plain `eslint` (not the gate) reports five errors that are on `main` already**, all unused names in two test
  files: `api/_utils/ideaEvents/store.test.js` (`formOf`) and `api/forge/shared-research.planOff.golden.test.js`
  (`events`, `spend`, at two places each). The lint gate, which is what CI runs, is clean.
- **Windows-only failures in guard and census tests.** They fail on this Windows checkout and pass in the Linux suite
  (line endings): `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, `mandateMoneyRounding.scan`,
  `scripts/census-film-room-section`, `scripts/census-setup-menu-labels`, `scripts/ci/tf-setup-golden-guard`,
  `src/services/agentReadCensus.guard`, and, new with #1221, `scripts/experiments/archetype-read-practice/linesFile.test.js`,
  which does not load on Windows. Known, and none is from this branch.

## 15. Checks run

The final code is `5d460593c`. It is `b2c0aca7d` plus one test row; every code file is the same in both. The head of the
pull request adds the two records and nothing else.

| Check | Result |
|---|---|
| The full suite, once, in WSL (Node 20, `TZ=UTC`, 8 workers, under the machine's suite lock), on `5d460593c` | **One test failed, by chance; everything else passed.** 50,822 tests passed, 1 failed and 231 were skipped; 1,958 test files passed, 1 failed and 16 were skipped. The one failure is the chance failure of task 2.4's leak scan in `api/forge/shared-research.invitedPlayers.route.test.js` ("Seen outside the task"): a random id in an answer held the four digits the scan plants. That file alone, on the same commit, three times: 99 of 99 each time. The suite was not run a second time |
| The lint gate (what CI runs), in WSL, whole repo, on `5d460593c` | Exit 0 |
| The six examined files (`form.js`, `formRoute.js`, `formWords.js`, `formSchema.js`, `formPrompt.js`, `formSchedule.js`) | Each the same blob as on `main` |
| The 304 saved forms, replayed through `main` (`c267a74da`) and through the final code. Every model reply and search result is the saved one: no model call, no search | 304 of 304 stored forms the same once the new row is taken out. 155 forms finished; each has its row and `main` stores none; each row's evidence is equal to the module's own count on the same stored record (155 of 155) |
| Rule D over the 350 saved forms, on the final code | 87, 220, 43: the same as on the first commit |
| Planted bugs | 364, all caught on the final commit: 361 by a failed assertion, 3 by a test that runs out of time (each run alone twice). One survived its first run; a test row was added for it |
| `main` | Moved once during the session (#1221). Merged in; it shares no file with this branch. Before the push: still `c267a74da`, and the offers build is not on it |
| The area's own tests on Windows (the run's, the row's, the tab's and the evidence's files) | 414 of 414 |
| Stray characters in the changed files (carriage returns, broken escapes) | None |
| Every `file:line` in the two records | Resolved by script against the committed code, then swept again against the pushed head |
| `npm run test:rules` | Not run: no rules file and no index file is changed |
