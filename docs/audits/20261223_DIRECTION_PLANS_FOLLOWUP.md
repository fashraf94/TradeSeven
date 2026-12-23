# Plans from a direction (server), the follow-up to session 2: the founder's rulings of Dec 23. Build and review record

Dec 23, 2026. Branch `claude/direction-plans-followup`, cut from `main` at `1400330f1`, the merge of pull request 1224
(session 2). The merged flag was read on GitHub before any work, and `main` stood on that merge commit. `main` moved
three times during the work: pull request 1225 (the price-move wake) is merged in at `fce8c9cfa`, 1226 (the plan
picture) at `2ad574f64` and 1222 (the Plans tab's screens, session 2) at `975a4c76c`. None touches a file of this
branch. The code this record describes is `975a4c76c`; the commits after it add this record only. Draft pull request on
Hold: fashraf94/TradeSeven#1227. Nothing is merged, deployed or switched on. No request went to the live site or a preview; no vendor or model
call was made outside tests with fakes; $0.

The letter this build answers: the page "Plans from a direction (server), session 2: accepted. Rulings on the twelve
questions, and the go for one small follow-up" (the plan thread, Dec 23, 2026). Its section 4 is the whole scope: six
changes. Everything stays dark behind `SHARED_RESEARCH_FORM_MODE`.

Every claim below is marked VERIFIED (read in the code at the line given, or run) or ASSUMED (not checked, with why).

## 1. What changed, by the ruling's number

| Ruling | What it asked | What is built | Evidence |
|---|---|---|---|
| 10 | An ended run is sent until a newer run starts or 24 hours after it ended; a run nobody advanced for a week counts its 24 hours from the moment the week ran out | Built | `api/_utils/directionPlans/tab.js:53`, `api/_utils/directionPlans/tab.js:101`, `api/_utils/directionPlans/tab.js:238`. VERIFIED |
| 2 | When the month stops a run and no plan of it finished, the run says "This month's research is used up, so your agents stopped before a plan was made." With a plan finished it keeps the Dec 22 line | Built | `api/_utils/directionPlans/run.js:311`, `api/_utils/directionPlans/lines.js:62`. VERIFIED |
| 9 | The planted figure of task 2.4's leak scan long enough that a random id cannot hold it | Built: the four planted whole numbers are thirteen digits long | `api/forge/shared-research.invitedPlayers.route.test.js:137`, `api/forge/shared-research.invitedPlayers.route.test.js:1149`. Section 6.1. VERIFIED |
| 7 | A step whose result could not be saved does not run again until 35 seconds after the failed save, if it is one condition where the tries are counted | Built as one rule asked in one place. Whether that is within the letter's "one condition" is question 1 | `api/_utils/directionPlans/run.js:182`, `api/_utils/directionPlans/advance.js:144`. Section 4. VERIFIED |
| 1 | The DRAFT marks off the nine lines and the year rule | Built: no line is marked, and a test holds that. No word of a line changed | `api/_utils/directionPlans/lines.js:7`, `api/_utils/directionPlans/rules.test.js:801`. VERIFIED |
| 11 | For the research route only, an address's reads and writes each keep their own count; ten writes and thirty reads a minute | Built, by section 3 of the letter | `api/_utils/rateLimit.js:88`, `api/_utils/sharedResearch/gate.js:63`, `api/_utils/sharedResearch/gate.js:219`. Section 5. VERIFIED |

Not touched, as told: `leaves`; the per-player limiter; session 3 (the job). No other product file is changed. The
branch's whole difference from `main` is thirteen files: six product files under `api/_utils/` (`directionPlans/`
`advance.js`, `lines.js`, `run.js`, `tab.js`; `rateLimit.js`; `sharedResearch/gate.js`) and seven test files, of which
`api/_utils/rateLimit.test.js` and `api/_utils/sharedResearch/gate.addressLimit.test.js` are new. VERIFIED
(`git diff --name-only` against `main`).

## 2. Ruling 10: how long an ended run is sent

`readPlansTab` sends the run in flight always, and an ended run while fewer than 24 hours have passed since it ended
(`api/_utils/directionPlans/tab.js:101`, used at `api/_utils/directionPlans/tab.js:238`). A newer run takes its place at once, as before. A run nobody advanced for a week reads as stopped from the
moment the week ran out (`api/_utils/directionPlans/run.js:227`), so its 24 hours count from that moment although the store closes it only at the
player's next start. The rows of its plans are read by their own rule and are not changed.

One decision the letter did not spell out. The lookup of ended runs reads today and the two Eastern days before it
(`api/_utils/directionPlans/tab.js:59`, used at `api/_utils/directionPlans/tab.js:191`), not today and yesterday: 24 hours back from ten past midnight, on the day after the clocks went forward,
is ten past eleven at night two calendar days earlier. With two days the tab would drop such a run for its last hour.

## 3. Ruling 2: the month's line

`api/_utils/directionPlans/run.js:311`: with no plan finished the run says the new line, and with at least one finished the line of Dec 22. Both
lines were already approved; the code only picks the true one. The first look stopped by the month is the case with
no plan.

## 4. Ruling 7: the 35-second wait after a failed save

**The founder's condition** was "if it is one condition where the tries are counted", and otherwise "change nothing,
say so in one line, and it goes into session 3". What is built is one rule (`heldAfterLostSave`, `api/_utils/directionPlans/run.js:182`) asked in
one place: where the advance asks each form for its step (`api/_utils/directionPlans/advance.js:144`), just before the run's tries are settled. It is not
inside the code that counts the tries (`settleRun`): that count is made after a step ran, and a wait has to be decided
before it. Whether this is within the letter is the founder's to say: question 1 in section 12, with how it comes out
if it is not.

**The rule.** A form is held when its last step is written down as failed, less than 35 seconds ago, and either of two
things is so:

- the failure was written with the lost-save reason, `persist_failed`. Every save of the form's step that the store
  loses is written so: the read (`api/forge/shared-research.js:1559`),
  the first look and a plan's own step (`api/forge/shared-research.js:1486`).
  VERIFIED by reading, and by rows that go through the real step. A plan's step, and the first look's, is noted on its
  form when its save is lost, so the form stands at its next try: that try is the one held;
- or the form still stands at the step that failed, whatever reason was written. This second part is a safeguard: the
  very same step would run again. No state of this kind is known to be left by the real step today (the fresh reader
  looked for one and found none), so its rows make the state themselves and say so.

**Where it is asked.** A held form is not asked for its step; its ending in that advance is `busy`. So the run's other
forms take their steps in the same advance; the steps of a run with a held form cannot stop it for the month (ruling
3.5: the stop needs every form that can move refused by the month); and when the held form is the only one that can
move, the request answers `busy`, charges nothing and writes nothing. `busy` is a word the screens already read: the
Plans tab waits five seconds and asks again (`src/hooks/hubPlansRun.js:188`;
VERIFIED by reading, not by running the screen). So while a plan waits and nothing else can move, the screen asks
every five seconds, and each ask counts toward the screen's own eight "next step" requests a minute
(`src/hooks/hubPlansRun.js:36`): the run can pause some seconds longer than the 35,
until that minute has room. With one screen open the server refuses none of those asks: eight is under its ten writes
a minute. Read in the code, not run.

**What it means for a player.** A plan's step whose save is lost is paid twice at most, 35 seconds apart, and then the
plan ends as "failed twice". A read whose save is lost is run three times at most, 35 seconds apart, and then the first
look is given up. Before, each could run again, and be paid again, at every advance inside those 35 seconds.

**Not held, as before:** a step that failed on the model's answer. Its next try comes at the next advance.

**Known limits that stay** (questions 2 and 3):

1. *A lost pick on the older screen.* The rule is asked where each form's step is asked for, and a run's forms are
   opened without asking it. After a player's own pick on the older form's screen whose save was lost, the next advance
   opens the forms at once; the first plan takes over the first session, and that session's last step with it, so it
   waits out the 35 seconds though it lost nothing. The other plans take their steps. A row holds this as it is today.
2. *The save and the failure note both lost.* The step stays written as running and is taken again 35 seconds after it
   started, by ruling 3.7. That can be sooner than 35 seconds after the failed save.
3. *Three tries can cost four payments.* The wait counts from the moment the failure was written; a try's own 35
   seconds count from the moment the run was settled, a little later. If the store is slow between the two, a paid
   retake can go uncounted. The fresh reader forced a six-second gap and got four paid reads for three tries.
4. *The older screen's own step* (the form's `step` operation called directly) is not held: it is in
   `api/forge/shared-research.js`, outside this follow-up.

**How the build got here.** The first cut held a lost read only: it asked that the form still stood at the failed
step. The reviewer showed that a plan's own step was then never held (finding FU-1). The fix reads the reason the
failure was written with, and moved the hold from the list of steps to each step's ending, which also answers FU-4.
For one commit the fix read the reason alone; I then added the first cut's condition back beside it, on a belief the
second fresh reader showed to be unfounded (that the store can refuse a read's save in a way that is paid again). That
part is kept as a safeguard and is called one; the claim is withdrawn in commit `b505f3bfb`.

## 5. Ruling 11: the address limit

`api/_utils/rateLimit.js` takes one new option, `bucket`: the name of a count of its own (`api/_utils/rateLimit.js:56`). It is absent by
default. A request is always counted in the shared count first, by `main`'s own statements, untouched; a caller that
names a count is then answered from that named count (`api/_utils/rateLimit.js:20`, `api/_utils/rateLimit.js:88`). The research route's gate names two,
`shared-research-writes` and `shared-research-reads` (`api/_utils/sharedResearch/gate.js:63`, `api/_utils/sharedResearch/gate.js:219`), with the figures unchanged: ten writes and thirty
reads a minute. `api/_utils/security.js` is not changed: it already hands its options on.

What follows from the ruling, said plainly:

- An address can now make 40 research requests a minute (30 reads and 10 writes), where it could make 30 before.
- A research request still adds to the shared count, exactly as on `main`, so every other route that an address also
  uses is refused no later and no sooner than today. My first cut kept research requests out of the shared count; that
  would have changed other routes' answers, so it was rebuilt before the review.
- The limiter is kept in memory by each running copy of a function, as on `main`. ASSUMED (not checked): each API file
  is its own function on the host (`vercel.json`), so the research route's counts were never shared with another
  route's in practice.

Held by tests: a route that does not pass the option gets `main`'s answers (a copy of `main`'s function, statement for
statement, is compared over 1,000 and 1,500 requests, with refusals reached); the screen's rhythm (a read every five
seconds and eight "next step" requests a minute for three minutes) meets no refusal; the eleventh write in a minute
and the thirty-first read are refused; reads never use up writes, nor writes reads; the per-player limiter answers as
before.

**The search the letter asked for, before editing either file.** No test or script pins the text of `rateLimit.js` or
takes a hash of it, and no census names it; its only importer is `security.js`. `security.js` is named by two guards
(`api/_utils/cronSecretAuth.census.test.js`, as a trusted import; `api/_utils/sharedResearch/peerMap.test.js`, in a
list of files that ask no host) and is mocked by many route tests. It is not changed, so none of them had to change.
VERIFIED by search, and by the full suite.

## 6. Guard and census changes, whole

Two files that guard something are changed. Both diffs are whole, against `main`.

### 6.1 Task 2.4's leak scan (`api/forge/shared-research.invitedPlayers.route.test.js`), ruling 9

What changed, in words:

- The four planted whole numbers are thirteen digits long. A version-4 id is groups of 8, 4, 4, 4 and 12 hexadecimal
  characters, so no group can hold thirteen digits; none starts with 1, so none can be a time in milliseconds. The
  letter names "the planted figure" (the one that failed by chance was `9177`). I lengthened all four whole numbers,
  because each of the other three could fail the same way. The three figures with a point in them are unchanged: an
  id holds no point.
- The scan itself is not changed.
- One new row holds the length (a figure made short again reddens it).
- One new row answers the review's finding FU-3. Token counts of thirteen digits are too large for the spend ledger
  to price, so it charges every call of this file its attempt's maximum, where on `main` each call was priced from its
  counts. The row runs the same step with the counts `main` planted, checks that the ledger priced it, and looks for
  those counts in the answers as values (a whole number, or a string that is exactly the number), which an id can
  never be.

Two checks made in scratch copies, for this file. With the old figures and with the new, all its tests pass and the
store holds each planted figure after the same number of tests, so the longer figures changed nothing in what the
store keeps. And with the product's cut taken out, the scan still finds the step's cost in four tests, as on `main`
(what it does not find, on `main` either, is in section 13).

```diff
diff --git a/api/forge/shared-research.invitedPlayers.route.test.js b/api/forge/shared-research.invitedPlayers.route.test.js
index ea5d69cfc..f1a3af09c 100644
--- a/api/forge/shared-research.invitedPlayers.route.test.js
+++ b/api/forge/shared-research.invitedPlayers.route.test.js
@@ -121,13 +121,22 @@ const SEED = {
 };
 
 // ── planted figures the deep scan looks for (none may reach an invited player) ──
+//
+// The four whole numbers are thirteen digits long (the founder's ruling of 23 Dec 2026, question 9). The scan fails when
+// a planted figure appears ANYWHERE in an answer, and an answer carries random ids: a version-4 id is groups of 8, 4, 4,
+// 4 and 12 hexadecimal characters, and digits are hexadecimal characters, so a short figure can turn up inside one by
+// chance ("9177" did, in a session id, on 23 Dec 2026). No group of such an id is longer than twelve characters, so no
+// id can hold a figure of thirteen. None starts with 1, so none can be a time in milliseconds either.
+// What the length costs: the spend ledger cannot price token counts this large, so it charges each call of this file
+// its attempt's maximum, as usage it could not read. A call priced from its counts, as every call here was on `main`,
+// is kept in one row near the end ("the long planted token counts and the ledger").
 const COST = 0.0271828;
 const SEARCH_COST = 0.0031415;
 const STEP_COST = '0.030324'; // the two together, as the form's step stores it (rounded to the millionth)
-const TOKENS_IN = 81_233;
-const TOKENS_OUT = 9_177;
-const ELAPSED = 98_765;
-const SEARCH_ELAPSED = 43_210;
+const TOKENS_IN = 8_123_340_562_917;
+const TOKENS_OUT = 9_177_402_655_318;
+const ELAPSED = 9_876_512_340_671;
+const SEARCH_ELAPSED = 4_321_098_765_123;
 const MODEL = 'claude-sonnet-5-5';
 const PLANTED_TEXT = ['0.0271828', '0.0031415', STEP_COST, String(TOKENS_IN), String(TOKENS_OUT), String(ELAPSED), String(SEARCH_ELAPSED)];
 /** A key that is ours wherever it stands (a reason code at the top level is checked apart: `reason` is a plain line below it). */
@@ -1083,6 +1092,73 @@ describe('the Plans tab\'s read, for an invited player', () => {
   });
 });
 
+// The fresh review of the follow-up (FU-3). The planted token counts are now thirteen digits long, and the spend ledger
+// cannot price counts that large: it charges such a call its attempt's maximum, as usage it could not read
+// (playerSpend/ledger.js attemptChargeOf). So every call the rows above settle is settled that way, where on `main` each
+// was priced from its counts. This row keeps the priced settlement in this file: the same step with the counts `main`
+// planted. They are not planted here, so no id can make the scan fail on them by chance; the row looks for them as
+// values instead (a whole number, or a string that is exactly the number), which an id can never be.
+describe('the long planted token counts and the ledger (the review of the follow-up, FU-3)', () => {
+  const COUNTS_ON_MAIN = { input: 81_233, output: 9_177 };
+  const docs = () => [...state.env.store.keys()].map((path) => [path, state.env.doc(path)]);
+  const settledOf = (uid) => docs().filter(([path, d]) => path.startsWith(`playerSpend/${uid}/ops/`) && d.state === 'settled').map(([, d]) => d);
+  const leavesOf = (v, out = []) => {
+    if (Array.isArray(v)) for (const x of v) leavesOf(x, out);
+    else if (v && typeof v === 'object') for (const x of Object.values(v)) leavesOf(x, out);
+    else out.push(v);
+    return out;
+  };
+  /** One invited player opens a form, takes its step, saves the plan and reads the tab: every answer, and the calls settled. */
+  const walk = async (uid, usage) => {
+    accept(uid);
+    const id = await openTicker(uid);
+    searched();
+    state.turnQueue.push({ ...FILL(), ...(usage ? { usage } : {}) });
+    const answers = [
+      await post(uid, { action: 'form', op: 'step', sessionId: id, stepId: uuid(1) }),
+      await post(uid, { action: 'plan', op: 'save', sessionId: id }),
+      await get(uid, { list: 'plans' }),
+    ];
+    expect(answers.map((r) => r.status), JSON.stringify(answers.map((r) => r.body?.error ?? null))).toEqual([200, 200, 200]);
+    return { id, answers, settled: settledOf(uid) };
+  };
+
+  it('a step with the planted counts is settled as a call the ledger could not price; the same step with the counts `main` planted is priced, its counts are in the store, and no answer to the invited player holds them', async () => {
+    const before = state.scanned.length;
+    const planted = await walk(A, null);
+    const priced = await walk(B, COUNTS_ON_MAIN);
+    // every answer of both players went through the scan (send() scans each answer to an invited player)
+    expect(state.scanned.length - before).toBe(4 + 4);
+    // the planted counts: one model call, not priced. The counts of `main`: the same call, priced
+    expect(planted.settled.map((o) => [o.purpose, o.attemptsMade, o.unknownParts])).toEqual([['form_fill', 1, 1]]);
+    expect(priced.settled.map((o) => [o.purpose, o.attemptsMade, o.unknownParts])).toEqual([['form_fill', 1, 0]]);
+    expect(priced.settled[0].modelChargeUsd).not.toBe(planted.settled[0].modelChargeUsd);
+    // the priced call's counts are in the store, so there is something the cut must keep back
+    const held = docs().filter(([path]) => path.includes(priced.id) || path.startsWith(`playerSpend/${B}`) || path.startsWith('ideaEvents/')).map(([, d]) => leavesOf(d));
+    for (const n of Object.values(COUNTS_ON_MAIN)) expect(held.some((leaves) => leaves.includes(n)), String(n)).toBe(true);
+    // and no answer holds them, as a number or as a string that is the number
+    for (const r of priced.answers) {
+      const leaves = leavesOf(r.body);
+      for (const n of Object.values(COUNTS_ON_MAIN)) expect(leaves.filter((x) => x === n || x === String(n)), String(n)).toEqual([]);
+    }
+    // the two players are answered with the same fields: what the ledger charged changes nothing an invited player reads
+    expect(priced.answers.map((r) => keysOf(r.body).sort())).toEqual(planted.answers.map((r) => keysOf(r.body).sort()));
+  });
+});
+
+describe('the planted figures cannot turn up by chance (the founder\'s ruling of 23 Dec 2026, question 9)', () => {
+  it('each planted whole number has thirteen digits, one more than the longest run of digits a random id can hold, and none can be a time in milliseconds', () => {
+    for (const n of [TOKENS_IN, TOKENS_OUT, ELAPSED, SEARCH_ELAPSED]) {
+      expect(Number.isSafeInteger(n), String(n)).toBe(true);
+      expect(String(n), String(n)).toMatch(/^[2-9]\d{12}$/);
+      expect(PLANTED_TEXT, String(n)).toContain(String(n));
+    }
+    // the three with a point in them cannot sit inside an id either: an id holds no point
+    for (const text of PLANTED_TEXT.filter((x) => !/^\d+$/.test(x))) expect(text).toMatch(/^0\.\d{6,7}$/);
+    expect(PLANTED_TEXT.length).toBe(7);
+  });
+});
+
 describe('the deep scan saw every status and code (the last row of this file)', () => {
   it('statuses 200, 400, 403, 404, 409, 429 and 503, and every refusal named in the go', () => {
     const statuses = new Set(state.scanned.map(([s]) => s));
```

### 6.2 The gate's own test (`api/_utils/sharedResearch/gate.test.js`), ruling 11

One row: the options the gate hands the address limiter now carry the name of the count.

```diff
diff --git a/api/_utils/sharedResearch/gate.test.js b/api/_utils/sharedResearch/gate.test.js
index 7dfab0c7f..07b88a63a 100644
--- a/api/_utils/sharedResearch/gate.test.js
+++ b/api/_utils/sharedResearch/gate.test.js
@@ -99,7 +99,8 @@ describe('the gate order (spec §6.2)', () => {
   it('the rate limit: 10 POST, 30 GET a minute', async () => {
     await gateSharedResearchRoute({ method: 'GET' }, res());
     await gateSharedResearchRoute({ method: 'POST' }, res());
-    expect(state.calls.filter((c) => c[0] === 'middleware').map((c) => c[1])).toEqual([RATE_LIMITS.GET, RATE_LIMITS.POST]);
+    // each with the address limiter's own count for it (the follow-up of 23 Dec 2026: gate.addressLimit.test.js)
+    expect(state.calls.filter((c) => c[0] === 'middleware').map((c) => c[1])).toEqual([{ ...RATE_LIMITS.GET, bucket: 'shared-research-reads' }, { ...RATE_LIMITS.POST, bucket: 'shared-research-writes' }]);
     expect(RATE_LIMITS).toEqual({ GET: { limit: 30, windowMs: 60_000 }, POST: { limit: 10, windowMs: 60_000 } });
   });
 });
```

## 7. Planted bugs

Each planted bug is one changed line in a scratch copy of the commit, run against the test files that should notice.
A bug is caught when a test fails by its own assertion (a timeout is not counted as a catch; none happened).

87 different bugs were planted in all: 15 for ruling 10 (the 24 hours, the three days, the week that ran out), 7 for
ruling 2 (the month's line), 2 for ruling 1 (the DRAFT marks), 18 in the limiter and 9 in the gate for ruling 11, 13
for ruling 9's figures and the row that keeps a priced call, and 23 for ruling 7 (the 35-second wait).

| Run | On | Planted | Caught | Survived |
|---|---|---|---|---|
| Before the review | `fce8c9cfa` | 71 | 71 | 0 |
| After the review's fixes | `256d60f82` | 85 (the wait's bugs cut again for the new code) | 84 | 1 (P12) |
| On the final commit | `975a4c76c` | 36: every bug of the wait and of the leak scan's file, with two cut after the fresh read (H23, P13) | 35 | 1 (P12) |

The bugs of rulings 10, 2, 1 and 11 were last run on `256d60f82`. Between that commit and the final one, no line of
product code changed (comments only), their tests did not change, and `main` was merged in (no file of this branch).
VERIFIED: the two product files' differences between the two commits are comment lines only.

**The one survivor, P12, is not a gap.** It changes a branch of the spend ledger that the leak scan's file never takes
("usage the ledger cannot read at all"; the long planted counts can be read, and fail later, at the price). It was cut
in the wrong branch for the row it was meant to test. Run against the ledger's own tests it is caught (3 tests fail).
Its right cut, P13 (a price too large to hold, written down as known), is caught by the new row.

**What the wait's 23 bugs cover.** The rule with either part taken out, both required, any failure holding, the 35
seconds one millisecond short or long, counted from the step's start, doubled, or inverted; the hold removed; a held
form read as moved, as refused by the month, or as stuck; held only for plans, or only for the read; a held form left
out of the steps instead of answering `busy` (the first cut's shape: the month can then stop the run around it); a
busy advance written down as one that moved nothing; and the forms not opened while the first session is held, which
is the change the known limit's row turns into a decision.

## 8. The review

### 8.1 The one fresh reviewer

Model: Claude Opus, a different model from the builder's (Claude Fable 5.2). Read-only, on a full snapshot of
`fce8c9cfa`, with the letter's rulings word for word and the follow-up's whole diff. It ran probes of its own in the
snapshot. **No blocker. Five findings**, with the prefix `FU-`.

| Finding | What it said | What was done |
|---|---|---|
| FU-1, should fix | The 35-second wait held a lost read only. Every other step is noted on its form when its save is lost, so the form stands at its next try and was never held. Its probe: three plans, every save lost, three model calls at 0 ms and three more at 1,000 ms. The rows hid it: they wrote by hand a state the real step never leaves a plan in | Fixed, with rows through the real step: section 4 |
| FU-2, minor | When the save and the failure note are both lost, the step stays written as running and is taken again 35 seconds after it STARTED | Not changed. Said in the rule's comment; known limit 2 of section 4; question 3 |
| FU-3, minor | The thirteen-digit token counts make the spend ledger treat every call of task 2.4's file as usage it cannot price | A row keeps a priced call in that file, and the comment at the figures says what the length costs: section 6.1 |
| FU-4, minor | "Takes no step, charges nothing and answers the run as it is" was not quite true: a fully held advance was written down as one that moved nothing | True now: a held advance answers `busy` and writes nothing. A row compares the stored run before and after |
| FU-5, note | The comment in `api/_utils/security.js` names two of the limiter's three options | Not touched: the letter prefers that file unchanged. Section 13 |

It checked and found sound: ruling 10 to the millisecond, the week that ran out, the three Eastern days, and that an
older run does not come back; ruling 2; ruling 1 (no word of a line changed); the limiter (the path with no option
matches `main` statement for statement, research requests still add to the shared count, names come only from code,
the per-player limiter is untouched); ruling 9 (the scan unchanged; the same statuses, codes and keys over 328
requests; no run of thirteen hexadecimal characters in any scanned answer); the scope.

### 8.2 A second fresh reader, for the fixes

The fix for FU-1 changed product code the reviewer had not seen, so the letter's "reads the follow-up's whole diff" was
no longer true of it. A second fresh reader (Claude Opus, read-only, on a full snapshot of `256d60f82`) read the fixes
only, traced the real step for each kind of failed save, and ran two probes. **No blocker. Eight findings**, with the
prefix `FX-`.

| Finding | What it said | What was done |
|---|---|---|
| FX-1, should fix or ask the founder | After a pick on the older screen whose save is lost, the next advance opens the forms without asking the rule; the first plan takes over the first session with the pick's failed step and is held 35 seconds though it lost nothing. And the comment "the month never stops a run while a form is held" is untrue there | Left as it is, and asked: question 2. A new row holds today's behaviour; the comment is corrected. Known limit 1 of section 4 |
| FX-2, question | The build is not literally "one condition where the tries are counted" | Question 1, at the top of the stop report |
| FX-3, note | It found no refused save, on a read or on a plan's step, that the real step could be paid for again; so the rule's second part guards nothing known, and my stated reason for it was too strong | The claim is withdrawn (commit `b505f3bfb`). The second part is kept as a safeguard and called one, in the code and in its rows |
| FX-4, note | The same case as FU-2 | Known limit 2 |
| FX-5, note | Three tries can cost four payments when the store is slow between the failure and the settling of the run | Not changed. Known limit 3; question 3 |
| FX-6, note | The older screen's own step is not held; and the hold is read on the advance's own read of the run | Not changed. Known limit 4; question 3 |
| FX-7, minor | Four comments not quite exact | The three in `advance.js` and `run.js` are corrected. The fourth is in `api/_utils/directionPlans/store.js`, a file this change does not touch: section 13 |
| FX-8, note | Rows that make a state the real step does not produce should say so; a row for FX-1 is missing | They say so now; the row is added |

It checked and found sound: every store error with a numeric code or none is written as `persist_failed`; a save that
landed but reported an error is not held; nothing is stranded (the hold always ends; given-up, closed and finished
forms are left out before it; the in-flight and dead-step rules run first and are unchanged; the week's close is
unaffected); the month and the day; `busy` downstream (the route, its log line, the settling of the run); the clock;
and the row added to task 2.4's file, which it could find no way to fail by chance.

## 9. Checks run

| Check | On | Result |
|---|---|---|
| The full suite, once, in WSL (Node 20.20.2, `TZ=UTC`, 8 workers, under the machine's suite lock) | `975a4c76c` | **1,980 test files passed, 16 skipped; 51,947 tests passed, 231 skipped; none failed.** Exit 0, 539 seconds. VERIFIED |
| The lint gate, in WSL | `975a4c76c` | Exit 0. VERIFIED |
| The two test files of ruling 7, on Windows | the final code | 220 of 220. VERIFIED |
| The area on Windows (`api/_utils/directionPlans`, `sharedResearch`, `invitedPlayers`, `rateLimit.test.js`, `api/forge`) | `22cfd5579` | 111 files, 4,402 passed; one row of a file this change does not touch timed out under load and passes alone (section 13, point 4). VERIFIED |
| eslint on every changed file | the final code | Clean. VERIFIED |
| A scan of every changed file for mangled characters and stray line endings | the final code | Clean. VERIFIED |
| Planted bugs | section 7 | 87 planted; every one caught but P12, which is not a gap. VERIFIED |
| GitHub's checks | the pushed head | In the stop report: they run after the push |

`main` was fetched before the push and is in the branch (`975a4c76c` is the merge). The suite ran on the merged tree.

## 10. Built beyond the letter

1. Ruling 10: the lookup reads three Eastern days, not two (section 2).
2. Ruling 9: four planted figures are lengthened, not one, and two rows are added to that file (section 6.1).
3. Ruling 1: a row holds that no line in the lines file is marked DRAFT, comments included.
4. Ruling 7: while a plan waits the answer says `busy`; the rule has a second part, a safeguard (section 4).
5. Ruling 11: research requests still add to the shared count (section 5).
6. A second fresh reader, for the fixes the first had not seen (section 8).

## 11. Not checked

- The real store: how its transactions contend, and its clock against the server's. No query is added or reshaped:
  the tab's lookup of ended runs is the one `main` makes, over three days where `main` asks for nine.
- Whether each API file is its own function on the host. ASSUMED from `vercel.json`.
- The screens, running. How the Plans tab treats `busy` was read in `src/hooks/hubPlansRun.js`, not run.
- A build of the app, on this machine: no file under `src/` changes, and no added line holds a bracketed string that
  could mint CSS (searched). GitHub's checks build it.
- `test:rules`: no rules or index file changes.
- The suite on Windows. It ran once, in WSL, as told.
- No request to the live site or a preview, and no paid call, as told.

## 12. For the founder to rule

1. **Ruling 7: is this within "one condition where the tries are counted"?** Your letter says to build the wait "if
   it is one condition where the tries are counted", and otherwise to change nothing and leave it for session 3. What
   is built is one rule, asked in one place: where the advance asks each form for its step. It is not inside the code
   that counts the tries, because that count is made after a step ran and a wait has to be decided before it; and the
   rule has two parts (the lost-save reason, and a safeguard). Two fresh readers read it and 23 planted bugs are
   caught. *My recommendation:* keep it. If it is more than you meant, say "take ruling 7 out": it comes out in one
   commit (the two product files back to `main`'s text for that part, and its rows with it), the suite runs again, and
   the wait goes to session 3.

2. **After a lost pick on the older screen** (known limit 1 of section 4), the run's first plan waits up to 35 seconds
   though it lost nothing, while the other plans go on. It needs the older form's screen and costs the player nothing.
   One more condition (the forms are not opened while the first session is held) would make the whole run wait
   instead. *My default:* leave it as it is.

3. **The three limits of the wait that stay** (known limits 2, 3 and 4 of section 4): the save and the failure note
   both lost; three tries that can cost four payments when the store is slow; the older screen's own step. Each needs
   more than this follow-up's scope. *My default:* session 3 takes them, before the form's switch goes on.

4. **Ruling 9: four figures, and two rows.** I lengthened all four planted whole numbers, not only the one that
   failed, and added two rows to task 2.4's file. The diff is whole in section 6.1. *My default:* as built.

5. **Ruling 11: 40 requests a minute from one address.** 30 reads and 10 writes, where the total was 30. It follows
   from the ruling; it is said here so that it is no surprise. Nothing to decide unless you want the total held at 30.

## 13. Seen outside the task, not fixed

1. **Six of the leak scan's seven planted figures are never in any answer the route builds**, cut or uncut: the four
   whole numbers and the two costs with a point. Only the step's cost is. VERIFIED by run, in scratch copies: with the
   product's cut taken out and the scan made to look for one figure first, only the step's cost is found (in four
   tests); the same on `main`'s own copy of the file. (On `main`'s copy, `9177` was found once in one run and not at
   all in three more: an id that held the digits by chance, the very thing ruling 9 is about.) So today those six
   figures prove that the route does not send them, not that the cut removes them. Not changed: the scan is another
   task's guard, and the ruling asked for the length only.
2. `api/_utils/security.js`: the comment on its `rateLimit` option names `{ limit, windowMs }` and not `bucket`
   (FU-5). The file is not changed.
3. `api/_utils/directionPlans/store.js`: the comment on `settleRun`'s `asked` says "the step this request asked for";
   the list now also holds a held form that was not asked. Harmless: a try is counted only for a form that is also in
   the moved or the stuck list (FX-7). And the comment above the advance in `api/forge/shared-research.js` names two
   causes of `busy`, not the third. Neither file is in this change.
4. Rows that timed out under load on this machine, in files this change does not touch, each passing when run alone:
   two rows of `api/_utils/sharedResearch/form.peerMap.test.js` and one of
   `api/forge/researchRecordExtension.routes.test.js` (a census that reads many source files), all in Windows runs of
   the area while other work ran.
