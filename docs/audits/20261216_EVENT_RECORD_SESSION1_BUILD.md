# Beta task 2.2, the event record: session 1's build record

Dates: Wednesday 16 Dec and Thursday 17 Dec 2026, US Central. Branch `claude/event-record`, cut from main at
`6d0d9822d`, the merge of pull request 1191. The founder's "go" for session 1 came with rulings Q-A to Q-H and
sections 2 to 4 (plan thread, about 8:50 PM on 16 Dec).

The commits:
- `c61b842ff`: the entry model, its lines and readers. `form.js` returns what its checks removed.
- `e65e38dc3`: a row the mutation battery asked for (the removals from a candidate's line on what it sells).
- `f48e1fb92`: the reserved kinds' detail shapes, as build prompt section 3.2 names them.
- `11737b910`: review fix A1 (a refused question that is not text).
- `0573c3c94`: review fix A4 (a link check says `passed`, not `kept`).
- `b614f86ce`: the review's other fixes.
- `f1250040e`: review fix A3 (a removed name as written), and two census rules restored. **The code ends here.** Every
  check below ran on this code.
- The commit that adds this record and the review record. It changes no code.

No model call, no search, no network: $0.

Session 1 writes nothing to any database. It adds no route, no request, no rules change and no allowlist entry. Session 2
does those: the six writes, the route wiring, the allowlist, the rules and its own review.

Each claim is marked VERIFIED (a row, a command or a count shown here checked it) or ASSUMED (read and not run).

**Removed text.** By ruling Q-B, no report, build record, commit, test fixture or exam page prints an entry's removed
text. This record gives counts and sizes only. The test rows use sentences written for the rows (for example
`REMOVED-SENTINEL-1`), never one taken from a sitting or a player.

## The verdict first

| Check | Result |
|---|---|
| `formPrompt.js`, `formPrompt.pin.test.js`, every words constant | Byte for byte main's. VERIFIED |
| What the form keeps, shows or decides | Unchanged. The replay of the six saved sittings: 304 of 304 forms the same on main and the branch. VERIFIED |
| `form.js` | Returned values added only (the whole diff is below) |
| Q-D, the three things to carry | All carried: the refused question, removed names as written with their symbols, and dropped findings with their links. None left out |
| Q-F, the prompt hashes | All 11 equal the pin file's no-partner pins. VERIFIED |
| The lines of section 2 | None changed |
| Planted bugs | 65 planted, 65 caught, each by a row failing on an assertion. VERIFIED |
| `vite build`, main against the head | 129 files each, byte-identical; a control word in a new file changes the CSS. VERIFIED |
| `lint:gate` | Exit 0 on an LF snapshot. VERIFIED |
| The review | 4 lenses and 2 refuters: 31 findings, 3 refuted, 22 fixed. Two questions for the founder; three departures named (review record) |
| The full suite | Runs on the commit that adds this record. A file cannot hold the result of a run on itself, so the result is in the pull request and the report |

## What was built

| File | What it holds |
|---|---|
| `api/_utils/ideaEvents/words.js` | The 21 approved lines, and `SUMMARY_MAX` = 160. |
| `api/_utils/ideaEvents/model.js` | The entry, pure. It holds the schema id and the kinds; the reserved kinds with their `detail` shapes; `eventIdOf`, `seqOf` and `eventOrder`; the run tags (`runOf`, `promptTagOf`) and the internal parts (`removedOf`, `workOf`); `entryOf`, which refuses anything no writer sends; one builder per writer; and `playerViewOf`. No clock, store or network. |
| `api/_utils/ideaEvents/read.js` | The two readers: `readIdeaEvents`, one plan's entries in order, for their owner; and `readIdeaEventsForPlayer`, the same list through `playerViewOf`. Nothing imports them yet, and a census keeps it so. |
| `api/_utils/sharedResearch/form.js` | Returned values only, added (below). |
| `api/_utils/ideaEvents/words.test.js` | 11 rows: the lines word for word, nothing copied, the four word checks. |
| `api/_utils/ideaEvents/model.test.js` | 91 rows: ids, order, kinds, refusals, each builder on real forms, the prompt hashes, the run tags, the player view, no `undefined`. |
| `api/_utils/ideaEvents/read.test.js` | 16 rows: order, owner, the query, the player reader, the import census, the write census. |
| `api/_utils/sharedResearch/form.removed.test.js` | 12 rows: what `checkFormTurn` now returns beside each note. |
| `api/_utils/sharedResearch/form.test.js` | Four expectations in three rows moved (below). Each says so in a comment. |

Untouched, byte for byte main's (`git diff 6d0d9822d f1250040e` is empty for each). VERIFIED
- `formPrompt.js`
- `formPrompt.pin.test.js`
- `src/constants/sharedResearch.js`
- `api/forge/shared-research.js`
- `api/_utils/sharedResearch/store.js`
- `api/_utils/ideaPlans/store.js`
- `firestore.rules`
- `api/_utils/compositionProtectedStoresAllowlist.json`

## The `form.js` change (build prompt rule 3; rulings Q-B, Q-C, Q-D)

The whole diff (`git diff -U1 6d0d9822d f1250040e -- api/_utils/sharedResearch/form.js`):

```diff
diff --git a/api/_utils/sharedResearch/form.js b/api/_utils/sharedResearch/form.js
index 3124dd023..615f29e62 100644
--- a/api/_utils/sharedResearch/form.js
+++ b/api/_utils/sharedResearch/form.js
@@ -421,3 +421,5 @@ export function wordsFailOf(text, { partnerName = null, priceMove = true } = {})
  * at a unit, never inside one.
- * @returns {{ text: string|null, removed: string[] }}
+ * @returns {{ text: string|null, removed: string[], removedText: { code: string, text: string }[] }}  `removedText` (beta
+ *   task 2.2, the event record; ruling Q-C): each removed unit as it was written, with its code, in the order of
+ *   `removed`. It is internal: the form never stores or shows it (ruling Q-B).
  */
@@ -425,2 +427,3 @@ export function keptLinesOf(text, { partnerName = null, scan, held = null, max =
   const removed = [];
+  const removedText = [];
   let out = '';
@@ -435,6 +438,8 @@ export function keptLinesOf(text, { partnerName = null, scan, held = null, max =
     }
-    if (why) removed.push(why);
-    else out = out ? `${out} ${unit}` : unit;
+    if (why) {
+      removed.push(why);
+      removedText.push({ code: why, text: unit });
+    } else out = out ? `${out} ${unit}` : unit;
   }
-  return { text: out || null, removed };
+  return { text: out || null, removed, removedText };
 }
@@ -458,2 +463,9 @@ const nameRemovedNoteOf = (why, field) => ({ code: `name_removed:${why}`, field,
 const notesOfRemoved = (removed, field) => removed.map((code) => ({ code: `sentence_removed:${code}`, field, reason: REMOVED_REASONS[code] }));
+/** Beta task 2.2 (rulings Q-B, Q-C): keptLinesOf's removed units, one entry per note notesOfRemoved writes, in its order. */
+const removedSentencesOf = (removedText, field) => removedText.map(({ code, text }) => ({ kind: 'sentence', field, code, text }));
+/**
+ * Beta task 2.2 (ruling Q-D, "as written"; review EVR-A3): a removed company name as the model wrote it, its symbol beside
+ * it, each null when it is not text. The check read the name cleaned and cut (companyOf); the entry keeps what was written.
+ */
+const writtenNameOf = (raw) => ({ name: typeof raw?.name === 'string' ? raw.name : null, symbol: typeof raw?.symbol === 'string' ? raw.symbol : null });
 
@@ -466,2 +478,4 @@ const notesOfRemoved = (removed, field) => removed.map((code) => ({ code: `sente
  * own shape (support by item index; never a supersedes, a summary, a next action or a reply).
+ * `dropped` (beta task 2.2, ruling Q-D): one entry per note this writes, in order: the reason code and the link of the
+ * search item the finding cited, when it cited one (no text). Internal: the form never stores or shows it.
  */
@@ -469,2 +483,3 @@ function screenedFindingsOf(raw, { items, current, universe, names, partnerName
   const notes = [];
+  const dropped = [];
   const indexes = new Set(items.map((it) => it.index));
@@ -474,3 +489,7 @@ function screenedFindingsOf(raw, { items, current, universe, names, partnerName
     const tempId = clean(rf?.tempId);
-    const drop = (code, reason) => notes.push({ code: `finding_dropped:${code}`, field: 'findings', reason });
+    const cited = Number.isInteger(rf?.item) ? items.find((it) => it.index === rf.item) : null;
+    const drop = (code, reason) => {
+      notes.push({ code: `finding_dropped:${code}`, field: 'findings', reason });
+      dropped.push({ kind: 'finding', field: 'findings', code, url: typeof cited?.url === 'string' && cited.url ? cited.url : null });
+    };
     if (!tempId || seen.has(tempId)) { drop('temp_id', 'A finding with a missing or repeated id was dropped.'); continue; }
@@ -493,3 +512,3 @@ function screenedFindingsOf(raw, { items, current, universe, names, partnerName
   }
-  return { findings: out, notes };
+  return { findings: out, notes, dropped };
 }
@@ -892,2 +911,6 @@ function passOneOf(kind, output, x) {
   const written = [];
+  // beta task 2.2 (the event record; rulings Q-C, Q-D): what a check took out, one entry beside each note that says so,
+  // and each link the step checked. Internal: returned to the route, never stored on the form or shown
+  const removed = [];
+  const linkChecks = [];
   // beta task 1.5: the first pass-1 step is find on an idea, area on a direction; each reads its own answer
@@ -901,2 +924,3 @@ function passOneOf(kind, output, x) {
     notes.push(nameRemovedNoteOf(why, 'candidates'));
+    removed.push({ kind: 'name', field: 'candidates', code: why, ...writtenNameOf(raw) });
     return { name: '', symbol: null };
@@ -906,2 +930,3 @@ function passOneOf(kind, output, x) {
     notes.push(...notesOfRemoved(k.removed, field));
+    removed.push(...removedSentencesOf(k.removedText, field));
     return k.text;
@@ -1040,2 +1065,6 @@ function passOneOf(kind, output, x) {
     const link = first && nullLink ? { ok: false, reason: 'link_missing' } : linkOf(clean(linkRaw?.link), c, { resolveRef, urls, known: linkKnown(), besidePaid: besideF });
+    linkChecks.push({
+      name: c.name, symbol: c.symbol, passed: link.ok, code: link.ok ? null : link.reason,
+      findingId: link.finding?.findingId ?? null, url: typeof link.finding?.source?.url === 'string' && link.finding.source.url ? link.finding.source.url : null,
+    });
     // the sells line becomes a verified finding: its numbers must be in the link's own finding, never only in the
@@ -1044,2 +1073,3 @@ function passOneOf(kind, output, x) {
     notes.push(...notesOfRemoved(kept.removed, 'candidates'));
+    removed.push(...removedSentencesOf(kept.removedText, 'candidates'));
     // a line it wrote and removed whole: the reason codes of its removal, stored (D)
@@ -1127,3 +1157,3 @@ function passOneOf(kind, output, x) {
     },
-    written, notes,
+    written, notes, removed, linkChecks,
     // a pass 1 that ends with no company on the list paid says so in code's own words, first (the honest-no reading); a
@@ -1163,2 +1193,4 @@ function passTwoOf(kind, output, x) {
   const notes = [];
+  // beta task 2.2 (rulings Q-C, Q-D): as in passOneOf, beside each note; and the question a check refused (no note says so)
+  const removed = [];
   const lineOf = (text, field, opts = {}) => {
@@ -1166,2 +1198,3 @@ function passTwoOf(kind, output, x) {
     notes.push(...notesOfRemoved(k.removed, field));
+    removed.push(...removedSentencesOf(k.removedText, field));
     return k.text;
@@ -1189,2 +1222,4 @@ function passTwoOf(kind, output, x) {
       : { ...fields.question, state: 'not_verified', text: null, reason: QUESTION_REASONS[q.rule] ?? 'The question did not pass its checks.', askedShorter: fields.question.askedShorter || tooLong, tooLong };
+    // its text only when the model wrote one: `clean` would throw on some non-strings, and on main nothing reads them here
+    if (!q.ok) removed.push({ kind: 'question', field: 'question', code: typeof q.rule === 'string' && q.rule ? q.rule : null, text: typeof output.question === 'string' ? clean(output.question) : null });
   }
@@ -1267,3 +1302,6 @@ function passTwoOf(kind, output, x) {
         const why = c.symbol ? null : wordsFailOf(name, { partnerName });
-        if (why) notes.push(nameRemovedNoteOf(why, 'peers'));
+        if (why) {
+          notes.push(nameRemovedNoteOf(why, 'peers'));
+          removed.push({ kind: 'name', field: 'peers', code: why, ...writtenNameOf(raw) });
+        }
         dropped.push({ name: why ? null : name, symbol: c.symbol, reason });
@@ -1295,3 +1333,3 @@ function passTwoOf(kind, output, x) {
   const plain = lineOf(output.plain, 'plain');
-  return { form: { ...form, fields }, notes, written: [], words: [plain].filter(Boolean), needsClose: needsClose ? choice.symbol : null };
+  return { form: { ...form, fields }, notes, written: [], words: [plain].filter(Boolean), needsClose: needsClose ? choice.symbol : null, removed, linkChecks: [] };
 }
@@ -1308,4 +1346,16 @@ function passTwoOf(kind, output, x) {
  * @returns {{ ok: true, findings: object[], form: object, text: string, notes: object[], needs: { close: string|null,
- *   earnings: string[]|null, earningsFromMap: string[]|null } } | { ok: false, rule: string }}  `earningsFromMap`: the
- *   symbols at the end of `earnings` that only the map adds; the route reads them apart (earningsWithMapOf)
+ *   earnings: string[]|null, earningsFromMap: string[]|null }, removedSentences: object[], linkChecks: object[] }
+ *   | { ok: false, rule: string }}  `earningsFromMap`: the symbols at the end of `earnings` that only the map adds; the
+ *   route reads them apart (earningsWithMapOf).
+ *   Beta task 2.2 (the event record; rulings Q-B, Q-C, Q-D and section 3), both INTERNAL — never stored on the form,
+ *   never shown, never a step's words: `removedSentences`, what this step's checks took out, one entry per note that
+ *   says so and in the notes' order — a sentence `{ kind: 'sentence', field, code, text }` (keptLinesOf), a company name
+ *   `{ kind: 'name', field, code, name, symbol }` (both as the model wrote them), a finding screenedFindingsOf dropped
+ *   `{ kind: 'finding', field: 'findings', code, url }` (its cited item's link, or null; no text) — and the question a
+ *   check refused, `{ kind: 'question',
+ *   field: 'question', code, text }`, which no note names. A finding validatedOf drops is not in it (the ruling names
+ *   screenedFindingsOf). `linkChecks`, each candidate link a pass-1 step tested, in order: `{ name, symbol, passed, code,
+ *   findingId, url }` — `passed` is the link check's own answer (linkOf), with LINK_REASONS' key as `code` when it is
+ *   refused (null when it passed). A candidate whose link passed can still go to context for another reason (its line on
+ *   what it sells; review EVR-A4): where it ends is the form's own (candidates, pending, context). A pass-2 step tests none.
  */
@@ -1372,2 +1422,4 @@ export function checkFormTurn(kind, output, ctx) {
     },
+    removedSentences: [...screened.dropped, ...r.removed],
+    linkChecks: r.linkChecks,
   };
```

What it adds. All of it is internal: never stored on the form, never shown, never a step's words.
- `keptLinesOf` also returns `removedText`: each removed unit with its code, in the order of `removed` (Q-C).
- `checkFormTurn` also returns `removedSentences`: one entry beside each note that says something was taken out, in the
  notes' order. An entry is one of these (Q-D):
  - a sentence (`kind: 'sentence'`): its field, code and text;
  - a company name (`kind: 'name'`): its code, and the name and symbol as the model wrote them, each null when not text;
  - a finding that `screenedFindingsOf` dropped (`kind: 'finding'`): its code, and the link of the search item it cited
    or null. No text;
  - the question a check refused (`kind: 'question'`): its rule and text. No note names it.
- `checkFormTurn` also returns `linkChecks`: each candidate link a pass-1 step tested, passed or refused, with its
  reason code, finding id and link (rulings section 3, item 1). A pass-2 step tests none.
  - `passed` is the link check's own answer. A candidate whose link passed can still go to context for another reason
    (no line on what it sells). Where it ends is the form's own. Review EVR-A4; a row shows it.
- A refused question that is not text is carried with no text, so the step goes on exactly as on main. The output schema
  allows only a string or null. Review EVR-A1; a row checks an object and a number.
- A removed name is the name as written, not as the check read it (cleaned and cut to 120 characters by `companyOf`).
  The symbol written beside it is carried too, including a valid one that `companyOf` drops because it disagrees with
  the name. Ruling Q-D says "as written"; review EVR-A3.

The one caller outside `form.js` is the route, `api/forge/shared-research.js:1266`. It reads named fields only (`ok`,
`rule`, `needs`, `findings`, `form`, `notes`, `text`). It never spreads the result, and never sends it to a log, a store
or an answer, so the new values go nowhere on this branch. VERIFIED (read)

`keptLinesOf` is called only inside `form.js` (:929, :1072, :1085, :1197), and each call reads named fields.
VERIFIED (read)

**Q-D: all three carried; none left out.** The replay decided it for questions and findings. With them carried, every
kept text, note, state and stored form is the same on main and on the branch (below).

The replay never reached a removed name: 0 of 741 steps. So names were decided two other ways:
- **A row.** A step whose model wrote a name and symbol past what the check reads gives the same form, notes and text as
  a step whose output already holds what the check reads.
- **A scratch differential.** Main's `form.js` (from `git show`) sat beside the branch's for one run, then was deleted.
  Four crafted outputs went through both:
  - a find step with six removed names, three with a written symbol, including a cut long name, a non-text name and a
    disagreeing symbol;
  - a fill step with removed peers;
  - a question that is an object;
  - a question that is a number.

  In all 4, main and the branch returned the same result apart from the two added values, with finding ids numbered by
  first appearance. Main threw on none. VERIFIED

**The moved expectations.** Ruling Q-C says "the three test expectations move". Four expectations in three rows moved,
each by adding `removedText`. Phase 0 missed the fourth:
- `form.test.js` :350: `removedText: []`;
- :707: row A3 (inside a loop over forecast sentences), the one sentence it removes, with its code;
- :806 and :807 to :808: row A10, the two units it removes (too long; points back).

Each now carries a comment saying it moved, and why. No other expectation moved. VERIFIED

**Not carried, and why.**
- A finding that `validatedOf` drops (for example `finding_dropped:findings_full`) is not in `removedSentences`, because
  the ruling names `screenedFindingsOf`. A row pins that it is not carried.
- The fact line's `keptLinesOf` near :1085 writes no note, so it carries nothing either.

## The replay proof (build prompt rule 3; ruling section 4)

The six saved form sittings were replayed dry through the route: no model call, no search, $0. The sittings:
`form-a4`, `form-a4-fresh3`, `form-a4-fresh4`, `form-a4-fresh5`, `form-research-4w` and `form-research-5w`, 304 forms
and 741 steps. The replay reads only each saved record's `type` and stored session (the sealed-file rule).

The comparison canonicalizes each form: keys sorted at every depth, UUIDs the server mints numbered by first appearance.
It prints counts and the first differing path only, never a value.

| Run | Code | Result |
|---|---|---|
| main, twice | `6d0d9822d` | main against main: 304 of 304 the same (the replay is repeatable) |
| the branch | `f1250040e` | main against the branch: **304 of 304 the same, 0 differ** |
| a planted change | main, with one kept-text change | 60 of 64 forms in `form-a4` differ (the comparison bites) |

Some forms diverge from their saved runs, the same on main and on the branch: 2 in `form-a4-fresh5`, 1 in
`form-research-4w` and 2 in `form-research-5w`. They are the saved runs' own: the replay follows the code, not the
saved answer order. VERIFIED

A measuring run on `f1250040e` wrapped `checkFormTurn` in a scratch copy of the replay. It counted only counts and
sizes:
- 741 steps, all checked.
- Removed entries reached: sentence 282, question 9, finding 6, name 0.
- Links tested: 231 passed, 117 refused.
- 288 removal notes, and 288 entries beside them, one each.
- 0 entries or link checks with an `undefined` field.
- **The largest removed text: 322 characters**, a sentence. The largest refused question: 153. The longest dropped
  finding's link: 138.

The scratch copies were removed after the run. VERIFIED

## The prompt hashes (ruling Q-F)

Each kind's system prompt is built with `partnerName: null` (`buildFormSystemPrompt` and `buildFormReadSystemPrompt`,
called). The hash is the SHA-256 of its UTF-8 text, with the words version the entry stores beside it:

| Kind | List | Words version | SHA-256 |
|---|---|---|---|
| read | none | `FORM_READ_WORDS_VERSION` 1 | `7fc3f8a2a14cfb78963a665d6fa512739fca4f7d0f6b2685d616d24e185d761f` |
| find | game | `FORM_WORDS_VERSION` 3 | `df1c950c7e6876e3b77100b352e79bb67e42d845fc454ae5144d7cac4540b26c` |
| find | research | 3 | `e2c58dc2d9f525d243027a50f1d6b676e6eabb38c7794dd6616e8d6b993952d8` |
| area | game | `FORM_AREA_WORDS_VERSION` 1 | `33c5da67d652b507037f16ff7a09724e7cd18a476bbd62f5bd01059ec7bc920f` |
| area | research | 1 | `460c6b621098123e8bceb649d737ec7ca44dca8bec0d0feb7fccfa882f73b29a` |
| link | game | 3 | `acd86dfa4092923cfcee2eeff87616e66736182086d2449ea6216987403dedba` |
| link | research | 3 | `cd1ef3d5c588bd90cf816b59ef5516bf0fecdf0898a840f9c724be715c6d1e2e` |
| fill | game | 3 | `1014535101f294b95c6427e048b3d64ea1aac981fb9fa29853279ff12c3e959c` |
| fill | research | 3 | `11a21e8e77a95cb1498f87923998fa57e4bbf52bfbaa21d55931084678966a5e` |
| retry | game | 3 | `f4d35201061cbe6691add749c3ed100688ff37bb43529d4eaf32393196c2d09d` |
| retry | research | 3 | `9b5e241bc2a18e6c7931359bd642a75cc6957f9c5e6c4eafe36fa0ba5d3d76d9` |

All 11 equal the no-partner pins in `formPrompt.pin.test.js`, which `model.test.js` reads as text and never edits. The
list is part of the prompt: a research-list step runs on different words from a game-list step, so the entry stores
which list it used. VERIFIED

**One words version per prompt** (review EVR-B8): each prompt carries one words version. The read carries the route's,
area its own, and the rest the form's, as Phase 0 accepted. Section 3.1 lists the form's and the route's side by side.
Each entry carries the one its prompt was built with.

## The entry as built (`fantasytrades.event/1`)

One document per entry, `ideaEvents/{entryId}`. Session 2 writes them.

| Field | What it holds |
|---|---|
| `schema` | `'fantasytrades.event/1'` |
| `entryId` | SHA-256 hex of `[schema, sessionId, kind, stepId, attempt]` (`eventIdOf`, model.js:140). Derived, never minted, so a retried transaction writes the same id. `attempt` is the step's start time, because a failed step's id can run again. `entryOf` refuses a step id without its attempt, and an attempt without a step id (model.js:238; review EVR-B2). Both are null where a thing happens once. |
| `userId` | The signed-in player's id. The builders take it from the session the transaction read, through `session.js` `isOwnedSession` (`baseOf`, model.js:334; review EVR-B9), or from the plan (`planBaseOf`). They throw when the two differ. None reads a body. |
| `at` | The server's ISO time of the transaction. |
| `seq` | `Date.parse(at) × 10 + rank` (`seqOf`, model.js:143). The rank, 0 to 9, orders entries inside one transaction (Q-G). The reader orders by `seq`, then by entry id. |
| `sessionId` | The form session's id, which is also the plan's id. |
| `researchWorkId` | The session's research record id, or null. |
| `stepId` | The step's id, or null. |
| `kind` | One of the 7 kinds this task writes. `entryOf` refuses the 5 reserved kinds. |
| `by` | `player`, `research` or `code`. `archetype` and `monitor` are reserved. |
| `detail` | The kind's fixed fields (below), checked by `detailFits`. |
| `summary` | One approved line, 160 characters at most. |
| `run` | Internal (rule 10), on `read_ran` and `step_ran` only. It holds `stepNumber`, `pass`, `model`, `attempts`, `tokens`, `modelCostUsd`, `pricesAsOf`, `modelElapsedMs`, `searches`, `searchCostUsd`, `searchElapsedMs` and `elapsedMs`. It also holds `method` (`methodRefOf(BASELINE)`: id, version, hash, source) and `prompt` (`kind`, `list`, `wordsVersion`, `systemSha256`). |
| `removed` | Internal, on `step_ran` only: `checkFormTurn`'s `removedSentences`, each item by its named fields. A failed step carries them when it failed after its checks (its save lost; review EVR-B10). |
| `work` | Internal, on `step_ran` only (rulings section 3, item 1). `queries` holds the step's search query, or nothing. `links` holds each link checked: name, symbol, passed, code, finding id and link. |

**The form before a change** is the one on the session the transaction read (`formBeforeOf`, model.js:344). No builder
takes it from the caller. The route's own copy can already hold the choice made as the step began, and reading that copy
would lose `stock_chosen` (review EVR-B4).

**The order inside one transaction**, in the order it happened (section 3.5):
- `openOwnWords`: `form_opened`, then `stock_chosen` (for a ticker).
- `recordRead`: `read_ran`, then `stock_chosen` (one company), then `form_ended` (nothing to research).
- `recordStep`: `stock_chosen` first when the step makes the choice, then `step_ran`, then `form_ended`. The choice is
  made as the step begins (`beginStep`'s admit), before the model call. Phase 0's listing had `step_ran` first; the
  review changed it (EVR-B1, a departure named in the review record).
- `failStep`: `step_ran`, then `form_ended` when the failure ended the form. When `failStep` writes no form (a lost read
  with no cost to keep), the form did not change (review EVR-B3).

Each kind's `detail` (`EVENT_DETAIL_SHAPES`, model.js:77):

| Kind | detail | by |
|---|---|---|
| form_opened | `input`: words or ticker | player |
| read_ran | `route`: idea, direction, one_company or none | research |
| step_ran | `kind` (read, find, area, link, fill or retry), `searched`, `failed` (the reason, or null), `blocked` (the form's block code, or null) | research |
| stock_chosen | `symbol`, `by` (player, agent, ticker or sentence), `fromContext` | player; research for a sentence |
| form_ended | `end` (complete, incomplete or stopped), `reason` (null, not_researchable, steps_failed or searches_spent), `open` (the fields not filled) | code |
| plan_followed | `planId` | player |
| plan_stopped | `planId` | player |

The reserved kinds (`RESERVED_EVENT_KINDS`, model.js:102) are named with their `detail` shapes and never built here:

| Kind | detail |
|---|---|
| check_ran | `woke` (what woke the check); `outcome` (quiet, read_through, strained, wrong_if or data_gap); `checkId` (the check's saved inputs and result, so a second reader can replay it) |
| update_shown | `updateId` |
| player_marked | `updateId`; `mark` (useful or not_useful); `outcome` (the update's result); `woke` (what woke its check). Its prompt version is internal; the stage that writes the kind gives it its place |
| known_entry_added | `symbol`; `known` (fact or peer) |
| mark_earned | `mark` |

**What a player may read** (`playerViewOf`, model.js:499) is exactly `kind`, `by`, `at`, `summary`, `detail`, and
`removed` as `{ kind, field, code }` only. It never returns `run`, `work`, `seq`, the schema, the entry's own ids, or
any removed text, name, symbol or link.
- It is built from named fields, so a field a later stage adds is not returned by default. That holds at the top and
  inside a known kind's detail: a known or reserved kind's detail is read by its shape's fields (`detailViewOf`,
  model.js:481).
- A code shows only when it reads as one word (review EVR-C1 and C2). A kind this module does not know keeps its
  detail as stored (section 3.4).
- Today the view shows every entry the model builds with its detail whole, as stored. A row checks that.

**What differs from the Phase 0 shape, and why:**
- `removed` items carry `kind` (sentence, name, finding or question). Where Q-D asks for one, they carry a name and
  symbol, or a link, in place of text. The player view keeps `kind` beside `field` and `code`, so a trail can say "a
  name" or "a sentence" without the words.
- `work` is new (rulings section 3, item 1).
- `run` gained `stepNumber` (Q-G) and `prompt.list` (the list changes the prompt, above). It also gained the model's and
  the searches' own elapsed times beside the step's. The method includes its `source`, as `methodRefOf` returns it.
- The reserved shapes follow build prompt section 3.2 as written:
  - `check_ran` gained `woke` and `checkId`;
  - `player_marked` gained `outcome` and `woke`;
  - the "fact or peer" field is named `known`.
- A step that makes the choice writes `stock_chosen` before `step_ran` (above).

## The lines (ruling Q-H)

The 21 approved lines are in `words.js` word for word, and `words.test.js` pins each.

The reworded line is "You went with the research's first candidate, {label}.", with `by` player. It passed all four
word checks: the form's honesty rules, the relative-date rule, the server copy's banned list, and 160 characters with
the longest label. So **no line of section 2 had to change**.

The three called lines (`NOT_RESEARCHED`, `startedLineOf`, `stoppedLineOf`) are called, never copied. A row checks that
none of their words appear in the new modules. VERIFIED

**What the word checks prove** (review EVR-D6): each line's own words pass, with the two labels the test fills in (Deere
& Company's, and the longest on either list). The label is the stock's own name, which the form already shows, and it
is not checked again. A reviewer scanned every label (228 on the game list, 2,241 on the research list):
- the game list's labels pass;
- one research-list name, a company named for a weekday, trips the relative-date rule;
- two research-list names hold a banned word stem.

A line with one of those labels would trip the same pattern. Nothing checks summaries at run time.

**The ten named-only drafts.** These are not approved as final words. They are kept here only, never as constants in
code:

| Kind | Draft line |
|---|---|
| check_ran, quiet | The nightly check on {label} found nothing new. |
| check_ran, read_through | The nightly check on {label} found news that bears on this idea. |
| check_ran, strained | The nightly check on {label} found news that strains this idea. |
| check_ran, wrong_if | The nightly check on {label} found that this idea's wrong-if was met. |
| check_ran, data_gap | The nightly check on {label} could not read all it needed. |
| update_shown | An update on {label} was shown to you. |
| player_marked, useful | You marked an update on {label} as useful. |
| player_marked, not_useful | You marked an update on {label} as not useful. |
| known_entry_added | A sourced fact about {label} was added to what we know. |
| mark_earned | A mark was added to the research on {label}. |

## Known limits

- **Two servers' clocks can differ by a little** (Q-G). Entries of one transaction are ordered by their rank. Entries
  of two transactions on two servers are ordered by each server's clock, so two steps a few milliseconds apart could
  read in the wrong order. The step's number on the form (`run.stepNumber`) is stored beside it. A row reads one idea's
  history back from reversed and shuffled order, and checks that the order by `seq` agrees with the step numbers.
- **The entry id does not hold the player's id.** Two players' entries on one session id would share ids. That cannot
  happen: the server mints each form session's id (`randomUUID`) and owner-checks it. Session 2's read-before-create
  would refuse a second write rather than overwrite the first, and it may compare the found entry's player as well.
- **`searches_spent` cannot follow from failed steps alone today.** The form ends after 2 failed steps
  (`FORM_FAILED_STEPS_MAX`), before failures can spend 3 searches (`FORM_SEARCHES_MAX`). The row builds that form on
  purpose and says so. The mapping is there for the day the numbers change.
- **The replay never reached a removed name** (0 of 741 steps). A row and the scratch differential decide it (above).
- **One bad link name can be carried twice** (review EVR-A2). On a link step, `links.find` runs the name check once for
  each waiting candidate it scans. So one bad name gets a `name_removed` note per scan, on main as on the branch. The
  entry list follows the notes, one entry beside each, so it counts the same name twice. A reader that counts removals
  should count distinct names.

## Planted bugs

The battery (`mutants.mjs` and `run-mutants.mjs`, scratch) plants one bug at a time in the file, runs that file's
tests, and restores the file byte for byte. A bug counts as caught only when a row fails on an assertion; a file that
fails to load does not count.

All on `f1250040e`. The baseline is 610 of 610 rows passing in the five test files.

| File | Planted | Caught |
|---|---|---|
| `form.js` | 13 | 13 |
| `model.js` | 37 | 37 |
| `read.js` | 6 | 6 |
| `read.test.js`, the census | 7 | 7 |
| `words.js` | 2 | 2 |
| **All** | **65** | **65** |

Three were caught only after work:
- F8 survived the first battery, so a row was added (`e65e38dc3`).
- M24b survived once after the review: no row checked a removed name with no symbol. A row now pins each maker's
  missing field as null.
- F5 and F6 lost their anchors when A3 rewrote their lines. They were pointed at the new lines and caught.

The review's fixes each have one (review record): F10 to F13, M20 to M36, and R6 to R13. VERIFIED

## Build, lint and censuses

All on `f1250040e`:
- **`vite build` of main and of the head in one tree:** 129 files each, byte-identical.
  - Before the base build, the files the head adds are removed from the tree, and the script checks that they are gone.
    An earlier head build had left them there, where their comments could feed Tailwind.
  - A control commit put a utility word on its own line in a new file. Its build added one CSS rule, 31 bytes. A first
    control, with the word against a closing parenthesis, minted nothing, so the word must stand alone.

  VERIFIED
- **`lint:gate`** on an LF snapshot of the commit (`git archive`; the file list compared, 0 extra and 0 missing):
  exit 0. VERIFIED
- **The censuses that read new files**, 8 files and 370 rows, all pass. VERIFIED
  - `compositionProtectedStores.scan`
  - `compositionDerivedWrites.census`
  - `compositionWriterCensus`
  - `researchUniverse.boundary`
  - `copy.guard`
  - `formPrompt.pin`
  - `filmRoom/oneDoor.census`
  - `practiceField/playerList`
- **The event record's own census** (`read.test.js`) reads every module under `api/` and `src/`, about 4,400 of them,
  and follows every chain of imports:
  - no module but this folder's tests reaches the readers;
  - no client module reaches this folder;
  - no module outside the folder spells the store's name.

  Ten planted ways in each fail, and a planted test in the folder passes (review record).

## The full suite

The suite runs once, in WSL, on the commit that adds this record and the review record. It has the same code as
`f1250040e`. Its exit code and its `Test Files` line are in the pull request and the report.

## The review (BUILD_RULES section 2)

The branch changes 9 code and test files, 2,023 lines added and 15 removed. With the two records it is 11 files, so the
review is mandatory on both counts. It is in `docs/audits/20261216_EVENT_RECORD_SESSION1_REVIEW.md`.

## Notes for session 2

- Six writers, each inside its own transaction, through one read-before-create helper:
  - `openOwnWords` (form only);
  - `recordRead`;
  - `recordStep`;
  - `failStep`;
  - `savePlan`, on the path that creates the plan;
  - `stopPlan`, on the path that stops it.

  Each builder takes the session the transaction read (its form is the form before) and the form the writer writes.
  The step builders also take the step's start time as `attempt`.
- **A builder throws on what no writer sends.** Session 2 decides how a throw inside a writer is handled, so that it
  never blocks the player (rule 8).
  - Inside `failStep`, a throw is caught, and it is the failure note that would be lost.
  - Inside `recordStep` or `recordRead`, a throw would fail the player's step (review EVR-B3).
- The plan builders do not call `isOwnedPlan`, because `ideaPlans/store.js` would then import this module and be
  imported by it. The writers run `isOwnedPlan` on the plan before they build. Moving `isOwnedPlan` into
  `ideaPlans/model.js` is an option (review EVR-B9).
- Every write site goes on `compositionProtectedStoresAllowlist.json`. The rules get an explicit deny block and a
  denials test. The golden compares `docs` without `ideaEvents/`, plus a row that switch-off wrote nothing (Q-E).
- `failStep` stays best-effort (rulings section 3, item 3). Session 2's report counts how a lost failure would be seen.
- Two questions wait on the founder (review record): a failed read's entry (B5), and the ids in the reserved shapes
  (C1).

## Left alone

- The cloud-storage log keeps its codes as today (`modelCallRecord` receives `checked.notes` codes only).
- `close` writes no entry (Q-A).
- No screen and no request returns entries to a player (rule 6).
