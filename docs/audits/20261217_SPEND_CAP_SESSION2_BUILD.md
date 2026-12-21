# Beta task 2.3, the $10 monthly limit: session 2's build record (the research form reserves and settles)

Date: Thursday 17 Dec 2026, US Central. Branch `claude/spend-cap-form`, cut from main at `9e4c19213` (pull request
1196, the event record, merged: `api/_utils/ideaEvents/store.js` is on main). The founder's "go" for session 2 is the
brief; with `docs/BUILD_RULES.md`, session 1's build record and the event record's session 2 record. The commits:
`ad591f5fb` (the build), `ceae1dbc1`, `20bbc1ded`, `73e052ac3`, `0f49e07b6` (the builder's own checks), `44e869f68` and
`3990d3a1b` (the review's fixes), `313dd0b2e` and `efb70053f` (rows the battery and the fix check asked for), `ddae84108` (a census fix
in one of those rows), then this record. Code is frozen at `3990d3a1b`: the three commits after it change test files only.

No model call, no search, no network, no request to the live site: $0. `SHARED_RESEARCH_FORM_MODE` is still `'off'`
(`src/config/sharedResearchFlags.js:165`; nothing under `src/` changed), so no player reaches any of this until the
founder turns the form on. `formPrompt.js`, `formPrompt.pin.test.js` and every fixture are not in the branch's diff.
Each claim is marked VERIFIED (a row, a command or a count shown here checked it) or ASSUMED (read and not run).

## The verdict first

| The go asks | Verdict | Where it is shown |
|---|---|---|
| §1.1 refusal counts: one best-effort write outside any transaction, server only, returned by `readPlayerSpendMonth` | **Built as answered** | section 3; `refusals.test.js` (14 rows); rules suite (`playerSpendDenials`) |
| §1.2 replays kept; §1.3 choice A for a late settlement above the maximum | **Kept as built in session 1** | session 1's rows, unchanged and green |
| Item 1: reserve every paid call in `beginStep` on `research_forms`, the maximum per kind | **Built** | section 1 (the maxima: read $0.045, area $0.285, find $0.290, link $0.278, fill $0.285, retry $0.267); plants G1a, G1b |
| Item 2: a 40,000-byte UTF-8 ceiling on the step's request, `prompt_too_large`, one line of lengths | **Built**; since the founder's answer 1 its answer is `form_step_too_large` | sections 2 and 11; plants X5, X6 |
| Item 3: a refusal throws before any write; the two lines word for word; a failed switch read → `research_paused`; a full list → `step_in_flight` | **Built** | section 3; plants G7, X9, X13, X14 |
| Item 4: settle at the real charge; an unknown usage at the maximum | **Built** | section 4; plants X8, X11, X12 |
| Item 5: `failStep` releases, settles the search, settles a known call, or leaves open | **Built**, and the review added the same rule for a request that throws before a writer takes the step | sections 4 and 9; plants G6, T1 to T9, R-M12, R-M13 |
| Item 6: reads → form → `appendEventsIn` → one ledger call → writes → `write()` | **Built** | section 5; plants G3a to G5c, G10a, G10b |
| Item 7: ids from the session, the step and the attempt; `startedAt` once; the verified uid | **Built** | section 6; plants G2a, G2b, G9a to G9c |
| Item 8: dark with the switch off; calls run with no switch document; the daily counts stay | **Built** | section 7; the `planOff` golden's new row; the dark census |
| Item 9: the line the ceiling's refusal shows | **Not true for a form.** A new line was proposed; the founder approved it (answer 1) and it is now built | sections 2 and 11 |
| Replay: 304 forms, main against the branch | **304 of 304 the same; 0 ceiling refusals** | section 8 |
| The margin per kind against 40,000 | **None under 25%.** The smallest is fill: 55.8%, or 46.9% counting the schema | section 8 |
| The ledger's cost | **Held $0.290 at most against a median form's $0.117 (about 2.5×).** $2.40 buys 18 median forms (29 with reads at nothing). The month's edge loses 2 forms at the median (at most 4) | section 8 |
| The strict wrappers | **Five wrappers, each with a row; each caught with its rule removed** | section 8; plants W1 to W5 |
| Ten planted bugs | **All ten caught.** 65 plants in all, 65 caught | section 8 |
| Counts | **The allowlist +1 write site (`playerSpendRefusals`); `CALLS_PINNED` unchanged.** Both diffs shown whole | section 8 |
| `failStep`'s reads, and 1.5 s | **6 reads (4 before); 40 of 40 within 1.5 s on the emulator**, median 19 ms. The deadline is not changed | section 8 |
| Review (BUILD_RULES §2) | **Four lenses, 32 distinct findings, none blocking.** Three code fixes and the test rows, then checked by a fresh reviewer | section 9; the review record |
| Full suite (WSL, Node 20, TZ=UTC, 8 workers) | **Green.** Exit 0 at `ddae84108`: 1,856 files and 47,072 rows passed. One earlier run was red on a census, fixed in a test | section 10 |
| Rules suite; `lint:gate`; the vite build pair | **Green.** Rules: 53 files, 964 rows. `lint:gate`: exit 0. Build: main and the head the same, byte for byte (129 files); the control changed 120 | section 10 |

## What was built

| File | What changed |
|---|---|
| `api/_utils/sharedResearch/formSpend.js` (new, pure) | The form's side of the ledger: each step kind's maximum, the 40,000-byte ceiling and its measure (UTF-8 bytes), the operation's id, the usage mapping, how a step's turn and search settle or close, and what the player is told for each refusal. |
| `api/_utils/sharedResearch/store.js` | `beginStep` reserves; `recordStep` and `recordRead` settle (or release a read that made no call); `failStep` releases, settles or leaves open. Each in its own transaction, at the place item 6 names. |
| `api/forge/shared-research.js` | `stepForm` and `readStep` hand the writers what the step made (`spend`); the ceiling on the step's request; the refusal count after a `month_limit` or stopped-switch refusal. |
| `api/_utils/playerSpend/refusals.js` (new) | The refusal count: one best-effort write, outside any transaction, by code and month. |
| `api/_utils/playerSpend/store.js` | `readPlayerSpendMonth` returns the counts. Headers updated for session 2. |
| `api/_utils/playerSpend/ledger.js`, `switch.js` | Headers only: the one caller, and what the player sees for each code and for a failed switch read. |
| `api/_utils/sharedResearch/copy.js` | The two approved lines, word for word. |
| `firestore.rules` | One deny block, `playerSpendRefusals/{docId}`. |
| `test/rules/playerSpendDenials.rules.mjs` | The count's denials, the owner included, with a positive control. |
| `api/_utils/compositionProtectedStoresScan.js`, `...Allowlist.json` | `playerSpendRefusals` listed, its one write site counted; the ledger's note rewritten for session 2. |
| Tests | 4 new files, 108 rows: `formSpend.test.js` 16, `store.spend.test.js` 49, `shared-research.formSpend.route.test.js` 29, `refusals.test.js` 14 (the full suite's own count per file at `ddae84108`). Changed: `playerSpend/store.test.js` (2 rows, each run on both doubles, and one row's expectation), `dark.test.js` (+1 row, the census by module), the `planOff` golden (+1 row; the golden file itself unchanged), `kb1.route.test.js` (row 11), `ideaEvents/store.test.js` (the event census's one line), `test/rules/playerSpendDenials.rules.mjs` (the count's denials). |

## 1. Every paid call is reserved before it is made (item 1)

`beginStep` reserves on its non-replay path only, after every read and check and before its first write
(`store.js` `beginStep`, the `reserveFormStepIn` line). The step's kind is the one `admit` chose for this request (a
sentence form's first request is its read). A replay (a completed step id) returns before it; a step still running
answers `step_in_flight` before it. VERIFIED (store rows "a replay never reserves", "the same step still running";
route row "a replay of a finished step and the reads make no reservation").

**The maximum per step kind** (`formSpend.test.js` prints it; the ledger prices it, Sonnet 5.5 from
`modelPriceTable.js`, every input token at the dearest input rate the ledger reserves, a 5-minute cache write):

| Kind | Most input tokens | Most output tokens | Searches | One attempt | The step (2 attempts + searches) |
|---|---|---|---|---|---|
| read | 7,894 | 300 | 0 | $0.022735 | **$0.04547** |
| area | 46,568 | 2,000 | 1 | $0.13642 | **$0.28484** |
| find | 47,684 | 2,000 | 1 | $0.13921 | **$0.29042** |
| link | 45,278 | 2,000 | 1 | $0.133195 | **$0.27839** |
| fill | 46,535 | 2,000 | 1 | $0.136338 | **$0.284676** |
| retry | 45,340 | 2,000 | 0 | $0.13335 | **$0.2667** |

Most input tokens = the request's ceiling in bytes (40,000 for a step; 4,000 for the read, see below) + the schema's
own bytes (read 894, area 3,568, find 4,684, link 2,278, fill 3,535, retry 2,340) + 3,000 tokens for what the API adds
around a structured output. A token holds at least one byte, so bytes bound tokens. Searches at $0.012 each. Two
attempts: `runTurn` makes at most two (`modelTurn.js`, `while (attempts < 2)`, the SDK's own retries off), and a
transport failure after the request left may still be billed, so the retry is reserved (item 1: "unless you show a
retried call cannot be billed twice": it cannot be shown). VERIFIED (`formSpend.test.js`: the ceilings per kind, the
schema bytes, the two attempts read from `modelTurn.js`'s source, the ledger prices every kind).

**The read's bound.** The go names a ceiling on the step's request only, so the read has none at run time. Its request
is its fixed system prompt (1,115 bytes) and the player's words at their stored cap (500 characters): at most 2,635
bytes even when every character is three bytes, held under 4,000 by a row that renders the largest possible read
(`formSpend.test.js`). A prompt change that passes 4,000 fails that row. VERIFIED

## 2. The 40,000-byte ceiling (item 2)

On the step's request only (system prompt + user message, UTF-8 bytes; `formSpend.js` `formRequestOverOf`), checked
in `stepForm` after the prompt is built and before the model call. Over it, the step goes through the existing
`prompt_too_large` path: `failStep` (the search already made is settled, item 5), then a 400 `prompt_too_large` (since
the founder's answer 1, a 400 `form_step_too_large`; the records still say `prompt_too_large`: section 11). Each
fire logs ONE line of lengths only: `[shared-research] FORM_STEP_CEILING <kind>: system <n> + user <n> bytes, over
40000`. VERIFIED (route row "a request over 40,000 bytes": five items of two highlights in three-byte characters, no
model call, one line with no word of the request, the operation settled at the search's cost).

`fitPrompt`'s own cap (12,000 tokens soft, 16,000 hard, counted as characters ÷ 4) still runs first. Between the two:
an ASCII request of 40,001 to 48,000 characters passes `fitPrompt` and is now refused by the ceiling. None of the 304
replayed forms comes near (below).

**The line the player sees** (item 9): today's `prompt_too_large` line, "This investigation holds more than one step
can read. Close it, or save what it found as an idea." It is **not true for a form**, for two reasons:
- a running form cannot be saved as an idea (`sharedResearch/store.js:1082` `adoptIdea` and `:1157` `adoptThesis` refuse
  its shape), and a plan needs a finished form;
- "holds more" is wrong when the overflow is the step's own new search results. The byte ceiling meets them before any
  trimming: a scratch form of the review held 35,230 bytes without its search items and 42,745 with five, all of which
  `fitPrompt` kept.

"Kept as it is" would be wrong too: `failStep` writes the failed step onto the form, and a second such refusal ends it
unfinished (`FORM_FAILED_STEPS_MAX` 2). Proposed for the founder's approval, as a new code thrown only at the form's
ceiling (`copy.js:32` stays: the older steps answer with it), no figure, and passing the copy guard:

> "This step had more to read than a step can take, so it stopped before giving an answer. You can close this form."

Not built at first (item 9 asks for a proposal). The founder approved it on 17 Dec 2026 (answer 1), and it is built
under a new code, `form_step_too_large`: section 11.

## 3. A refusal throws before any write (item 3)

`reservePlayerSpend` answers `{ ok: false, code }`; `beginStep` throws the player's answer for it inside the
transaction, so the transaction writes nothing: no quota, no `lastStep`, no form, no entry. The ledger has logged its
one line (`PLAYER_SPEND_REFUSED`). VERIFIED (store rows: each refusal, the whole database unchanged, one log line, no
figure; route rows: the same through the route, the session, the quota and the operations unchanged, no model call
and no search).

| Ledger code | The player sees | Status |
|---|---|---|
| `month_limit` | "This month's research steps are used. I can take the next step from the first day of next month; your form is kept as it is, and you can still open it or close it." (the founder's answer 2; section 11) | 429 |
| `paid_calls_stopped` (stopped or malformed switch) | "I can't take research steps right now. Your form is kept as it is, and you can still open it or close it." (`research_paused`; answer 2) | 503 |
| a switch read that fails (a store error, or the SDK's one codeless read failure, a document never sent back) | the `research_paused` line; the step never runs | 503 |
| `open_full` | the existing `step_in_flight`: "A step is already running for this investigation." | 409 |
| every other code (`op_id_conflict`, `op_already_closed`, `model_unpriced`, `pricing_unsupported`, `clock_behind_spend_month`, `spend_state_invalid`), and any store error a ledger read throws | the `research_paused` line (true for each: the step is refused and never run; no figure) | 503 |

A throw that is not a store error (one carrying no numeric store code and not the SDK's missing-document message: an
argument the ledger refuses, a read after a write) is a fault in the code and stays a server error (500), never dressed as a pause. VERIFIED (store row "a throw
that is not the store's").

**The refusal count** (answer 1). After a `month_limit` or stopped-switch refusal, the route makes ONE write outside
any transaction: `playerSpendRefusals/{month}_{uid}`, `{ v, uid, month, counts: { <code>: increment(1) }, updatedAt }`
with merge (`refusals.js`). One call with no retry of our own (the SDK itself may resend its commit after a transport
error, so a count can run high, never low), raced against a 1,500 ms deadline, never awaited by the route (handed to
`waitUntil` on Vercel), never thrown: a failure is logged (`PLAYER_SPEND_REFUSAL_COUNT_FAILED` /
`..._UNCONFIRMED`). The letter's "a stopped switch (`research_paused`)" is counted under the ledger's own code,
`paid_calls_stopped`, which is what `research_paused` answers. A failed switch read and the other codes are not
counted (each still logs its line). `readPlayerSpendMonth` returns `refusals: { month_limit, paid_calls_stopped }`.
VERIFIED (route rows: counted only for those two codes, with merge and `increment(1)`, under the signed-in player; a
count that never confirms leaves the answer as it was, on promise turns alone with no timer firing; a failed count
logged only. `refusals.test.js`: path, month, adding up, deadline, never throws, the reader).

## 4. Settled at the real charge (items 4 and 5)

| Writer | What it closes |
|---|---|
| `recordStep` | settles: the model turn's attempts and the step's search |
| `recordRead` | settles the read's call; releases a read that made no call |
| `failStep` | no call and no search: **release**; a search but no call (the ceiling refuses after searching): **settle the search**; a call with its usage known: **settle**; anything else: **left open** (charged at its maximum by the player's next reservation once it is 10 minutes old). If `failStep`'s own write is lost, the reservation stays open too. On its skip path (the step no longer its own) it still closes its own attempt's reservation (section 9) |
| `closeThrownFormStep` | a request that throws after its reservation and before a writer takes the step: the same rule, by what had started (section 9) |

- Usage: the adapter's `{ input, output }`, exactly those keys and at least one input token, becomes the ledger's `{
  inputTokens, outputTokens }`. Any other shape is unknown, and an unknown turn is charged **every attempt at its
  maximum** (the step's whole maximum). A transport retry before a known usage adds one attempt at its maximum.
- Searches: the real count, each at its reported cost when the search reports one; a search that failed or reported
  none (or zero) at the $0.012 set-aside.
- A settlement the ledger refuses (e.g. the reservation was never made, or already swept) never fails the step and
  never counts an event gap; the ledger logs it.
- The closers settle the reservation **of the attempt their own request began** (`spend.attempt`, the
  `lastStep.startedAt` that request's `beginStep` stored), never the session's `lastStep` as read at close time: a
  stale rerun of the same step that began since keeps its own reservation. A closer handed no attempt leaves the
  reservation open and logs `PLAYER_SPEND_NOT_CLOSED`.

VERIFIED (store rows per case; route rows: a ticker step, a sentence read and find, a 529 with unknown usage left open
then a rerun settled; `formSpend.test.js` tables).

## 5. The order inside each transaction (item 6)

In `beginStep`, `recordStep`, `recordRead` and `failStep`: the writer's own reads and checks; the form it writes
(pure); `appendEventsIn` (its reads); **the one ledger call** (its reads, then its writes); the writer's own writes, the
session write keeping `eventGapPatchOf`; `write()` (the entries). A builder that throws counts one gap and leaves the
ledger as without it; a ledger refusal never counts a gap. Entries keep their shape: no spend field. VERIFIED (store
rows log every operation of each transaction in order through a wrapper that throws on a read after a write, as the
server SDK does; `expectLedgerOrder` checks all reads first, the ledger's reads last, the ledger's writes first).

## 6. Ids and the player (item 7)

- The operation's id: `form-` + SHA-256 of `["formSpend/1", sessionId, stepId, attempt]`, the attempt being
  `lastStep.startedAt` as `beginStep` stores it. Nothing from the body. VERIFIED
- `beginStep` sets `startedAt` once per step; no writer rewrites it. VERIFIED (rows in each writer; planted bugs G9a–c)
- The player's id is the gate's verified uid, which each writer checks against the session's owner before its ledger
  call. VERIFIED (route row: `uid`, `userId` and `playerId` of another player in the body are ignored; the reservation
  and the count are the signed-in player's)

## 7. Dark (item 8)

- With the form's switch off, no ledger, switch or count document is read or written: the `planOff` golden's new row,
  for `'off'` and for `'allowlist'` with a player not on the list; the setup's two steps (switch on) wrote the ledger
  and two settled operations, so the row is not vacuous. The golden file itself is unchanged. VERIFIED
- With the form admitted and no switch document, steps run (every route row runs with none). VERIFIED
- The daily counts (`step_limit`, `budget_paused`) are unchanged and still checked first. VERIFIED (the order row:
  quotas read before the ledger; the golden)
- A census row pins where the route hands `spend`: `beginStep` in `stepForm`, the closers in `stepForm` and `readStep`,
  and `closeThrownFormStep` in `stepFormClosing` only. VERIFIED

## 8. The proofs owed (the go's section 3)

### The replay: 304 forms, main against the branch

The six saved sittings (form-a4 64 forms, fresh3, fresh4, fresh5, research-4w, research-5w 48 each) replayed through
the route of each tree, dry (every model reply and search result the saved one; no call, no search, $0), with the
in-repo harness (`formReplay.run.mjs`) plus a scratch tap outside the repo that records only numbers: each request's
byte lengths and the ledger's documents' amounts and states. Main at `9e4c19213`, the branch at `3990d3a1b` (the frozen code; the two later commits change test files only).

- **The stored forms: 304 of 304 the same** (each form's session and research record, keys sorted and minted ids
  numbered; the scratch `compare.mjs` of the event record's proof, which prints paths only). The ledger's documents
  are not part of a stored form. VERIFIED
- **Steps refused by the ceiling: 0.** Every replayed step request measured below 40,000 bytes (the largest 17,700),
  and no stored form differs, so no step failed where main's did not. VERIFIED
- The replay's known divergences are the same on both trees (5 forms: fresh5 2, research-4w 1, research-5w 2, each
  where the saved run never got the reply the route now asks for). Each such step is a model failure with unknown
  usage, so its reservation was **left open** (5 operations), as item 5 says. VERIFIED
- The ledger's line total equals the sum of its settled operations in every form (0 mismatches); no charge above a
  reservation. VERIFIED

### The margin, numbers only

The largest step request (system prompt + user message, UTF-8 bytes) per kind, against 40,000:

The ceiling counts the system prompt and the user message. The request also carries the step's schema, which the
set-aside covers on its own (the schema's bytes plus 3,000 tokens); the last column counts it too (review SD-5):

| Kind | Source | Requests | Largest | Margin | With the schema's bytes |
|---|---|---|---|---|---|
| area | the directions-a sitting's 22 forms (lengths only) | 4 | 13,850 | 65.4% | 17,418: 56.5% |
| find | the replay (304 forms) | 288 | 15,898 | 60.3% | 20,582: 48.5% |
| find | directions-a | 10 | 15,309 | 61.7% | 19,993: 50.0% |
| link | the replay | 63 | 15,136 | 62.2% | 17,414: 56.5% |
| fill | the replay | 266 | 17,700 | **55.8%** (the smallest) | 21,235: **46.9%** |
| fill | directions-a | 20 | 17,469 | 56.3% | 21,004: 47.5% |
| retry | the replay | 124 | 14,830 | 62.9% | 17,170: 57.1% |
| read | the replay / directions-a | 288 / 22 | 1,271 / 1,205 | against the read's 4,000-byte bound: 68% / 70% | 2,165 / 2,099: 45.9% / 47.5% |

No margin is under 25% either way: nothing to tell the exam owner. The saved sittings hold no area step; its margin comes from
directions-a's lengths only (no text read or printed). VERIFIED

### What the saved forms cost in the ledger

From the replay's ledger documents (each form alone, one player, Eastern-month December):

- **The most held at once, per form: $0.29042** (one find step's maximum: a form's requests are serial, so one
  reservation is open at a time), against a **settled charge of $0.117 at the median** (90th percentile $0.170,
  largest $0.361; reads at their maximum, as replayed): about **2.5 times** what the form costs (the median of each
  form's ratio, 2.48). With every read charged nothing, the lower bound, the median form costs $0.074.
- **The read is overstated here:** the saved sittings hold no read, so the replay answers it with a synthesized reply
  carrying no usage, which the ledger charges at its maximum ($0.045 a read on the frozen code). A real read is a
  request of about 1,300 bytes and at most 300 tokens out, so it costs well under a cent; both bounds are given below.
- **How many median forms the $2.40 line buys:** under the ledger (a step admitted only while its whole maximum fits), against the same
  forms charged only what they cost:

  | Reads charged | Room | Median forms, under the ledger | By their cost alone | Left unused |
  |---|---|---|---|---|
  | at their maximum (as replayed) | the line, $2.40 | 18 | 20 | $0.249 |
  | at nothing (the lower bound) | the line, $2.40 | 29 | 32 | $0.265 |
  | at their maximum | the line and the whole reserve, $4.30 | 34 | 36 | $0.278 |
  | at nothing | the line and the whole reserve, $4.30 | 55 | 58 | $0.250 |
- **Forms lost at the month's edge:** a step is admitted only while the month's room covers its whole maximum
  ($0.27–$0.29), so the last quarter-dollar or so of a line is never used. Replaying the saved forms in order, from each of the 304 as a starting point, until the
  ledger refuses: with reads at their maximum, 17 forms done at the median (11 to 25) and **2 lost at the edge** at the
  median (at most 4); with reads at nothing, 25 done (20 to 36) and **3 lost** (at most 8). "Lost" is a form the month
  would have paid for at its real cost that the ledger refused because a step's maximum no longer fit.

### The strict wrappers

Every wrapper the go names now has a row that does a read after a write and expects the server's error, and a read
before a write that succeeds; and each wrapper, with its rule taken out, turns that row red (planted bugs W1–W5):

| Wrapper | Row |
|---|---|
| session 1's `strict(tx)` (`playerSpend/store.test.js`) | "the wrapper itself (session 2, the go's proof)", new, on both doubles |
| the event tests' `strictTx` (`ideaEvents/store.test.js`) | "the fakes here keep the real SDK's rule (review D2)", already there |
| the event tests' `strictDb` (`ideaEvents/history.route.test.js`) | "the route runs under the real SDK's read-before-write rule", already there |
| the route test's `strictDb` (new) | "the strict database (the go's proof)" |
| the store test's `logged(db)` (new) | "the strict wrapper keeps the server SDK's rule" |

### Planted bugs

The battery: each plant is one edit to the code or a test wrapper, applied to the tree, the touched test files run, and
the tree restored by hash. A plant is caught when at least one row turns red; the baseline before and after every
batch was green (104 rows at the end). **65 plants, 65 caught.**

- **The go's ten** are G1 to G10, some planted at each writer (G1a to G10b, 21 plants).
- X1 to X14 are the build's own risks.
- W1 to W5 are the strict wrappers with their rule taken out.
- C-A to C-M2 are reviewer C's ten plants that had survived on `0f49e07b6`.
- T1 to T9 are the thrown-request close.
- R-M4 to R-M14 are the fix check's six survivors.

T9 first survived (a replay's close was skipped only by accident of a null attempt); the replay row now asserts that
no close runs and none is logged (`313dd0b2e`), and T9 is caught. The R-plants were caught only after the rows
`efb70053f` added. VERIFIED (`battery/run.mjs`, `mutants.mjs`, outside the repo)

| Plant | The bug | Rows red | One of them |
|---|---|---|---|
| G1a | a paid step with no reservation (the store) | 54 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G1b | a paid step with no reservation (the route hands none) | 24 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G2a | a player id read from the body (the step) | 1 | `shared-research.formSpend.route.test.js`: the player's id is the signed-in one (the go's item 7) a player id in the body is never read: the reservation  |
| G2b | a player id read from the body (the refusal count) | 1 | `shared-research.formSpend.route.test.js`: the player's id is the signed-in one (the go's item 7) a player id in the body is never read: the reservation  |
| G3a | a ledger call after a write (beginStep) | 60 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G3b | a ledger call after a write (recordStep) | 13 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G3c | a ledger call after a write (recordRead) | 6 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a sentence form' |
| G3d | a ledger call after a write (failStep) | 9 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a model error wh |
| G4a | a ledger call before the entries' reads (recordStep) | 12 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G4b | a ledger call before the entries' reads (failStep) | 6 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a model error wh |
| G5a | eventGaps dropped (recordStep) | 1 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) a builder that throws: one gap counted on the session, an |
| G5b | eventGaps dropped (failStep) | 1 | `store.spend.test.js`: failStep closes the reservation as the go's item 5 says a builder that throws: the gap counted, the reservatio |
| G5c | eventGaps dropped (recordRead) | 1 | `store.spend.test.js`: recordRead settles or releases the read a builder that throws: one gap counted on the session, and the ledger  |
| G6 | a release when searches ran (failStep) | 8 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| G7 | a refusal that still writes the quota and lastStep | 12 | `shared-research.formSpend.route.test.js`: a refused reservation (the go's item 3) no room left this month: the line, no call, no search, nothing of the  |
| G8 | a reservation on a replay | 3 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a replay of a fi |
| G9a | startedAt rewritten (recordStep) | 2 | `store.spend.test.js`: beginStep reserves the step (the go's items 1, 3 and 7) a replay (the same step id, completed) never reserves: |
| G9b | startedAt rewritten (failStep) | 2 | `store.spend.test.js`: failStep closes the reservation as the go's item 5 says no model call and no search: released; the step's star |
| G9c | startedAt rewritten (recordRead) | 1 | `store.spend.test.js`: recordRead settles or releases the read a read that made its call: settled at its usage, after the entries' re |
| G10a | two ledger calls in one transaction (recordStep settles twice) | 14 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| G10b | two ledger calls in one transaction (beginStep reserves twice) | 53 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a ticker form's  |
| X1 | the count awaited: the answer waits for it | 1 | `shared-research.formSpend.route.test.js`: a refused reservation (the go's item 3) the count never delays the answer: with its write never confirming and |
| X2 | spend handed to another writer (the legacy step's failStep) | 1 | `shared-research.formSpend.route.test.js`: where the route hands `spend` (the census; a source-level dark pin) to beginStep in stepForm, to the three clo |
| X3 | closed by the session read at close time, not the begun attempt (recordStep) | 2 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) closed by the attempt its request began: a stale run and  |
| X4 | every throw from the ledger tagged as a failed read | 2 | `store.spend.test.js`: beginStep reserves the step (the go's items 1, 3 and 7) the SDK's one codeless read failure (a document the st |
| X5 | the step's ceiling not enforced | 2 | `shared-research.formSpend.route.test.js`: the step's request ceiling, in UTF-8 bytes (the go's item 2) a request over 40,000 bytes: the form's own line (form_step_too_large)… (re-run on the final rows, section 11) |
| X6 | the ceiling measured in characters, not UTF-8 bytes | 4 | `shared-research.formSpend.route.test.js`: the step's request ceiling, in UTF-8 bytes (the go's item 2) a request over 40,000 bytes: the form's own line (form_step_too_large)… (re-run on the final rows, section 11) |
| X7 | a settlement the ledger refuses fails the step | 3 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) a settlement the ledger refuses (no reservation was made) |
| X8 | an unknown usage settled at what is known, not left open | 4 | `shared-research.formSpend.route.test.js`: every paid call is made with its reservation open, and settled after (the go's items 1 and 4) a model error wh |
| X9 | month_limit answered as research_paused | 3 | `shared-research.formSpend.route.test.js`: a refused reservation (the go's item 3) no room left this month: the line, no call, no search, nothing of the  |
| X10 | a refusal counted for every code | 2 | `shared-research.formSpend.route.test.js`: a refused reservation (the go's item 3) a read of the switch that fails: the line, no call, no search, nothing |
| X11 | a search of unknown cost charged at nothing, not its set-aside | 2 | `formSpend.test.js`: what a step is charged (the go's items 4 and 5) the search: none; one at its reported cost; one whose cost is  |
| W1 | ideaEvents/store.test.js strictTx keeps no rule | 1 | `store.test.js`: the helper: read before any write, create only the absent, never update or delete the fakes here keep the real |
| W2 | ideaEvents/history.route.test.js strictDb keeps no rule | 1 | `history.route.test.js`: the record replays a plan's history in order (section 3) the route runs under the real SDK's read-before-write |
| W3 | playerSpend/store.test.js strict keeps no rule | 6 | `store.test.js`: on srFirestore the calling rule: one ledger call in a transaction, after the caller's reads and before its wri |
| W4 | the formSpend route test strictDb keeps no rule | 1 | `shared-research.formSpend.route.test.js`: the strict database (the go's proof) a read after a write in one transaction fails; a read before it does not |
| W5 | the store spend test logged keeps no rule | 1 | `store.spend.test.js`: the strict wrapper keeps the server SDK's rule (the go's proof: a read after a write fails) a transaction that |
| X12 | a usage with no input token read as known (charged one attempt, not the maximum) | 2 | `formSpend.test.js`: what a step is charged (the go's items 4 and 5) the adapter's usage, exactly { input, output }, is the ledger' |
| C-A | review C: waitUntil dropped | 1 | `shared-research.formSpend.route.test.js`: a refused reservation (the go's item 3) on the platform, the count is handed to waitUntil, so it outlives the  |
| C-B | review C: route imports store | 1 | `dark.test.js`: the ledger's importers: the research form's caller only (session 2) under api/, src/, scripts/ and test/, only |
| C-D | review C: figure in 200 | 1 | `shared-research.formSpend.route.test.js`: the step's request ceiling, in UTF-8 bytes (the go's item 2) an ordinary step (about a quarter of the ceiling) |
| C-F | review C: failStep refusal counts gap | 1 | `store.spend.test.js`: failStep closes the reservation as the go's item 5 says a settlement the ledger refuses (no reservation was ma |
| C-G | review C: recordRead refusal fails read | 1 | `store.spend.test.js`: recordRead settles or releases the read a settlement the ledger refuses (no reservation was made): the read is |
| C-H | review C: failStep refusal fails write | 1 | `store.spend.test.js`: failStep closes the reservation as the go's item 5 says a settlement the ledger refuses (no reservation was ma |
| C-I | review C: recordRead refusal counts gap | 1 | `store.spend.test.js`: recordRead settles or releases the read a settlement the ledger refuses (no reservation was made): the read is |
| C-I2 | review C: every coded error paused | 2 | `store.spend.test.js`: beginStep reserves the step (the go's items 1, 3 and 7) the SDK's one codeless read failure (a document the st |
| C-M | review C: lost read released | 1 | `shared-research.formSpend.route.test.js`: the read's two closers settle what its call cost (review SC-1) a read whose save is lost: failStep settles the |
| C-M2 | review C: failed read released | 1 | `shared-research.formSpend.route.test.js`: the read's two closers settle what its call cost (review SC-1) a read whose answer is no use but whose usage i |
| T1 | a throw after the reservation never closes it (the wrapper's close removed) | 5 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| T2 | a thrown step's search released, not settled | 6 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| T3 | a call that threw released or settled without it, not left open | 2 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| T4 | failStep's skip path closes nothing (review SB-1) | 2 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) closed by the attempt its request began: a stale run and  |
| T5 | the thrown close skips the owner check | 1 | `store.spend.test.js`: the close of a step whose request threw before a writer took it (review SA-1, SB-2) another player's session:  |
| T6 | the search not recorded as started | 3 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| T7 | the step's turn not recorded once returned | 1 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| T8 | the thrown close writes the session too (the step marked failed) | 5 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| X13 | the SDK codeless missing-document read not a failed read (review SD-16) | 1 | `store.spend.test.js`: beginStep reserves the step (the go's items 1, 3 and 7) the SDK's one codeless read failure (a document the st |
| X14 | the missing-document match unanchored: any message holding it is a failed read | 1 | `store.spend.test.js`: beginStep reserves the step (the go's items 1, 3 and 7) the SDK's one codeless read failure (a document the st |
| T9 | the thrown close on a replay (a replay's attempt is null: closes nothing, but reads) | 1 | `shared-research.formSpend.route.test.js`: a request that throws after its reservation, before a writer takes the step (review SA-1, SB-2; the go's item  |
| R-M12 | failStep's skip path closes by the session's startedAt, not its own attempt (fix check M12) | 1 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) the rerun finished first: the first request's late failSt |
| R-M13 | failStep's skip path settles an unknown usage instead of leaving it open (fix check M13) | 1 | `store.spend.test.js`: recordStep settles the step (the go's items 4 and 6) the same, with the first request's usage unknown: its res |
| R-M4 | readStep never marks its call made (fix check M4) | 1 | `shared-research.formSpend.route.test.js`: the read's two closers settle what its call cost (review SC-1) the read's call made, then a throw before its s |
| R-M5 | readStep never records its turn (fix check M5) | 1 | `shared-research.formSpend.route.test.js`: the read's two closers settle what its call cost (review SC-1) the read's call made, then a throw before its s |
| R-M6 | the ceiling path never hands the step to failStep (fix check M6) | 1 | `shared-research.formSpend.route.test.js`: the step's request ceiling, in UTF-8 bytes (the go's item 2) the ceiling refuses and failStep's own write is l |
| R-M14 | the thrown close may retry its transaction (fix check M14) | 1 | `store.spend.test.js`: the close of a step whose request threw before a writer took it (review SA-1, SB-2) one attempt only, as failS |

### Counts

- **The allowlist** moves by one write-site entry, `api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal::set::playerSpendRefusals: 1`:
  the refusal count's one write, which the scan resolves to its collection because `playerSpendRefusals` joined
  `PROTECTED_COLLECTIONS` (the founder asked for "an allowlist entry"; a second writer now fails the scan). One note
  added for it, and the ledger's note rewritten from "dark in session 1" to the one caller. The seven ledger sites'
  counts do not move: session 2 adds callers, not write sites. VERIFIED (the scan's 30 rows)
- **`CALLS_PINNED` does not move.** It counts the route's calls of the event writers (`failStep` 8, `recordStep` 3,
  `recordRead` 1, `openOwnWords` 2, `savePlan` 1, `stopPlan` 1). Session 2 adds no call: it hands `spend` to calls
  that were there. In its place a census row of its own pins where `spend` is handed: `beginStep` in `stepForm`, two
  `failStep`s and the `recordStep` in `stepForm`, the `failStep` and the `recordRead` in `readStep`, and `closeThrownFormStep` in
  `stepFormClosing` (the review's fix); a planted `spend` on a legacy step's `failStep` turns it red (X2). The event
  census (`ideaEvents/store.test.js`) changes one line only: `handleForm` now reaches `stepForm` through
  `stepFormClosing`, which hands no event builder. VERIFIED
- The ledger's dark census (`dark.test.js`): its importers move from none to the form's writers and route
  (`sharedResearch/store.js`, `forge/shared-research.js`) and the three new test files; `refusals.js` joins the
  ledger's modules. VERIFIED

The allowlist diff and the rules diff, whole:

```diff
diff --git a/api/_utils/compositionProtectedStoresAllowlist.json b/api/_utils/compositionProtectedStoresAllowlist.json
index 9471c8fd3..c33fb4a0a 100644
--- a/api/_utils/compositionProtectedStoresAllowlist.json
+++ b/api/_utils/compositionProtectedStoresAllowlist.json
@@ -426,6 +426,7 @@
     "api/_utils/playerSpend/store.js::settlePlayerSpend::set::unresolved": 1,
     "api/_utils/playerSpend/store.js::releasePlayerSpend::update::unresolved": 1,
     "api/_utils/playerSpend/store.js::releasePlayerSpend::set::unresolved": 1,
+    "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal::set::playerSpendRefusals": 1,
     "api/_utils/practiceField/entry.js::cancel::update::unresolved": 1,
     "api/_utils/practiceField/entry.js::enterIdea::update::unresolved": 1,
     "api/_utils/__fixtures__/deployHarness.js::makeDeployDb::create::unresolved": 1,
@@ -911,6 +912,7 @@
     "api/_utils/dailyBars/store.js::extendRuns (create, update) + recordNight (set)": "Beta task 5.1, the nightly prices, session 1 (build prompt of 16 Dec 2026, rule 4; Phase 0 report docs/audits/20261216_PHASE0_NIGHTLY_BARS.md; the founder's rulings Q-9 and Q-11 of the same day). HUMAN REVIEW: extendRuns writes each symbol's run of bars, dailyBars/{symbol}_{year}, in ONE runTransaction per chunk of WRITE_CHUNK (200) symbols, every read (one tx.getAll of the chunk's documents) before every write. For a symbol with no document for the year: ONE tx.create (its first bar). For a symbol whose document holds no bar for the session: ONE tx.update that adds bars.{session} and updatedAt, nothing else. For a symbol whose document already holds the session's bar, the bar is NEVER written again: when a raw field (open, high, low, close, volume) differs, ONE tx.update appends the later values to differences.{session}; when only the adjusted close differs, ONE tx.update appends them to adjustedChanges.{session}; an entry already there for the same fetch time is not added twice; an equal bar writes nothing. One create site and three update sites, all on dailyBars. recordNight writes the night's count, dailyBarNights/{session}, with ONE tx.set inside ONE runTransaction that reads the document first and writes nothing when the night is already complete. NOT a composition-protected store: all three are the nightly prices' own server-only collections, which firestore.rules denies to every client, an admin claim included (test/rules/dailyBarsDenials.rules.mjs). Unresolved because the writes are tx.* calls (the refs are built from a symbol or a session inside the transaction). The fourth write site, createDayFile's ref.create of dailyBarFiles/{session} (created once, never updated), is resolved by the scan to the plain collection dailyBarFiles and needs no entry. Reached only from api/cron/daily-bars.js through api/_utils/dailyBars/run.js, and only while DAILY_BARS_ENABLED (src/config/dailyBarsFlags.js) is true; it ships false."
   },
   "_notes_player_spend": {
-    "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). DARK IN SESSION 1: nothing outside api/_utils/playerSpend/ imports these functions (pinned by api/_utils/playerSpend/dark.test.js), so none of these seven sites runs until session 2 wires the research form. HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. Taking the player's id from the signed-in request (or the owner-checked session), never from a body field, is a duty of session 2's caller: nothing in session 1 enforces it, since nothing calls these functions yet."
+    "api/_utils/playerSpend/store.js::reservePlayerSpend + settlePlayerSpend + releasePlayerSpend (create, update, set)": "Beta task 2.3, the player's monthly limit, session 1 (the founder's go and rulings of 17 Dec 2026; build record docs/audits/20261217_SPEND_CAP_SESSION1_BUILD.md). WIRED IN SESSION 2 (build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md): one caller, api/_utils/sharedResearch/store.js (beginStep reserves; recordStep, recordRead and failStep settle or release), each in its own transaction, on the research form's step only, while SHARED_RESEARCH_FORM_MODE admits the player; nothing else imports these functions (pinned by api/_utils/playerSpend/dark.test.js). With the form's switch off none of these seven sites runs (the planOff golden's row). HUMAN REVIEW: each function runs inside the CALLER'S transaction and reads everything before it writes. reservePlayerSpend reads the master switch (playerSpendConfig/switch), the player's ledger (playerSpend/{uid}), this operation (playerSpend/{uid}/ops/{opId}) and each open operation old enough to be stale (limits.js STALE_AFTER_MS). It writes nothing when the switch is stopped or malformed (a failed read of it fails the whole transaction), when the operation already exists (an open one is answered as a replay, a closed one refused), when the model is not in the price table or the call states a cache use or server tool the table cannot price, the clock is behind the ledger's month, the ledger is not as written, the open list is full (OPEN_MAX) or the month's total, or the line and the reserve together, lack room for the call's maximum. Otherwise it writes ONE tx.update per stale operation (closed at its maximum, closedBy stale_sweep), ONE tx.create of the operation (ledger.js planReserve's record, whole) and ONE tx.set of the ledger (planReserve's ledger, whole). settlePlayerSpend and releasePlayerSpend each read the ledger and the operation, and write nothing unless the operation is the caller's, still open, and held open by the ledger; then ONE tx.update of the operation (how it closed: the charge, part by part) and ONE tx.set of the ledger. The one exception, a settlement only: an operation a later reservation's sweep already charged at its maximum, whose settlement says it cost more than that maximum. Then the same ONE tx.update of the operation and ONE tx.set of the ledger add only the difference, flagged, once; at or below the maximum nothing is written. A release is only for a step that made no model call and no search, and its caller must say so. Neither reads the switch: what a call cost is always recorded. Three update sites, one create site and three set sites, on playerSpend/{uid} and playerSpend/{uid}/ops/{opId} only. NOT a composition-protected store: both are the ledger's own server-only collections, which firestore.rules denies to every client, the owner included. Unresolved because the refs come from ledgerRefOf and opRefOf inside a transaction the caller hands in, as the plan file's do. The player's id is the route's verified uid, which the writer checks against the session's owner in the same transaction before its ledger call, never a body field (session 2's rows send another player's id in the body and find it ignored).",
+    "api/_utils/playerSpend/refusals.js::countPlayerSpendRefusal (set)": "Beta task 2.3, session 2 (the founder's answer 1 to session 1's questions; build record docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md). HUMAN REVIEW: ONE set with merge, outside any transaction, on playerSpendRefusals/{month}_{uid} only: { v, uid, month, counts: { <code>: FieldValue.increment(1) }, updatedAt }. Called only by api/forge/shared-research.js, after beginStep's reservation was refused month_limit or paid_calls_stopped (never for another code, and never inside the refused transaction, which still writes nothing), one call with no retry of our own (the SDK may resend its commit after a transport error, so a count can run high, never low), waited for at most REFUSAL_COUNT_DEADLINE_MS, and handed to waitUntil where the runtime has it: it never changes or delays the player's answer, and its failure is logged only. The uid is the gate's verified uid. Listed by name: playerSpendRefusals joined PROTECTED_COLLECTIONS (compositionProtectedStoresScan.js) in session 2 so that this one site is counted, as the founder asked; a second writer fails the scan. Not one of the composition fence's stores: listed only so its one write site is counted; the ledger's own server-only collection, which firestore.rules denies to every client, the owner included (test/rules/playerSpendDenials.rules.mjs)."
   }
 }
diff --git a/firestore.rules b/firestore.rules
index 5eb5afe86..8a2187eb5 100644
--- a/firestore.rules
+++ b/firestore.rules
@@ -1510,6 +1510,16 @@ service cloud.firestore {
       allow read, write: if false;  // Admin SDK only
     }
 
+    // Beta task 2.3, session 2: playerSpendRefusals/{docId} counts the steps the
+    // ledger refused for lack of room or a stopped switch, one document per
+    // player and month (api/_utils/playerSpend/refusals.js), written by the
+    // server through the Admin SDK in one best-effort write outside any
+    // transaction. Server only, as the ledger is, the owner included; equal to
+    // the default deny below. Proven by the same rules file.
+    match /playerSpendRefusals/{docId} {
+      allow read, write: if false;  // Admin SDK only
+    }
+
     // ═══════════════════════════════════════════
     // AGENT LEARNING SYSTEM — L1 Foundation (DARK-INERT)
     // Architecture V1.3 (FROZEN), T13: learning evidence is a
```

### failStep's budget, and the two new closers'

`failStep` is unchanged in shape: one attempt (`maxAttempts: 1`), raced against `TURN_OUTCOME_DEADLINE_MS` = 1,500 ms,
not changed. Its reads, at the heaviest (a refund, the failure's entry, a call settled): the session, the player's
quota, the global quota, the entry, **and now the ledger and the operation: 6 reads (4 before)**. On the Firestore
emulator (WSL, Admin SDK, 40 runs each, at `313dd0b2e`, whose code is the frozen code):

| Closer | Reads | Within 1,500 ms | Median | 95th percentile | Slowest | The operation after |
|---|---|---|---|---|---|---|
| `failStep`, the form's switch off (no ledger call) | 4 | 40 of 40 | 19 ms | 34 ms | 49 ms | none |
| `failStep` with the ledger call | 6 | 40 of 40 | 19 ms | 30 ms | 56 ms | settled |
| `closeThrownFormStep` (a search and a call made) | 3 (the session, the ledger, the operation) | 40 of 40 | 8 ms | 12 ms | 13 ms | settled |
| `failStep` on its skip path (a stale rerun began) | 5 | 40 of 40 | 12 ms | 15 ms | 15 ms | its own settled; the rerun's still reserved |

The emulator has no network latency: production adds a round trip per wave of reads. VERIFIED (emulator) / ASSUMED (production)

## 9. What the review changed (review record: `docs/audits/20261217_SPEND_CAP_SESSION2_REVIEW.md`)

- **A request that throws after its reservation now closes it** (findings SA-1, SB-2; `44e869f68`).
  - **The gap.** `stepForm` and `readStep` await store reads after `beginStep` commits: the quota view, the partner's agent, the peer names, and the read's own. Those reads sat outside any try. When one failed, the route answered 500 and the reservation stayed open, to be charged in full by the sweep.
  - **The fix.** `stepFormClosing` (`api/forge/shared-research.js:1194`) wraps `stepForm` and tracks what the request started (`spent`: begun, searched, the search, called, the turn, handed to a writer). On a throw before a writer took the step, and not on a replay, it calls `closeThrownFormStep` (`api/_utils/sharedResearch/store.js:902`).
  - **How it closes, by `thrownCloseOf`** (`formSpend.js:180`), which is item 5's rule:
    - nothing started: released;
    - a search: settled at what it reported, or at the set-aside if it threw;
    - a call that returned: settled at its usage;
    - a call that threw: left open.
  - **Its own budget.** One attempt, raced against `TURN_OUTCOME_DEADLINE_MS`. It reads the session, checks the owner, and makes the one ledger call. It writes nothing but the ledger. It never throws; a failure logs `PLAYER_SPEND_NOT_CLOSED`. The player's answer is still the throw's, `server_error`, as on main.
  - **VERIFIED:**
    - the route's "a request that throws after its reservation" rows: 7, one per read, plus the search throwing, the call throwing, and a replay;
    - the store's `closeThrownFormStep` rows: 8;
    - plants T1 to T9 (T9 first survived; the replay row now checks that no close runs).
- **`failStep`'s skip path closes its own attempt's reservation** (SB-1, SD-7; `44e869f68`).
  - **The gap.** A closer that found the step no longer its own (a stale rerun had begun) skipped before its ledger call.
  - **The fix.** It now closes the reservation its own request began, by `spend.attempt`, as `failureCloseOf` says, and writes nothing else (`store.js:857-858`).
  - **VERIFIED:** the store row "the rerun's recordStep 409, then its failStep settles the rerun's op"; plant T4.
- **The SDK's one codeless read failure answers `research_paused`** (SD-16; `3990d3a1b`).
  - **The gap.** A batch read whose stream ends without the document throws a plain Error with no code (`@google-cloud/firestore` 7.11.6 `document-reader.js:86`). On the switch, it answered `server_error`.
  - **The fix.** It is a failed read now (`store.js:654`), anchored to the message's start. Every other codeless throw is still a fault in the code.
  - **VERIFIED:** a store row; plants X13 and X14.
- **The refusal count is "one call with no retry of our own"**, not "one attempt" (SA-2, SB-4, SD-4).
  - **Why.** The SDK resends a commit after a transport error, so a count can run high, never low.
  - **Where it is said now:** `refusals.js`, its test, and the allowlist note.
  - **What did not change: the behaviour.** A one-attempt transaction would not help, because its commit keeps the client's default retry on codes 8 and 14.
- **Rows added for reviewer C:**
  - the read's two closers (SC-1);
  - a refused settlement in `recordRead` and `failStep` (SC-2);
  - the dark census pinned module by module (SC-3);
  - the `waitUntil` hand-off run on the platform's own context (SC-4);
  - coded store errors that are not the reservation's (SC-5);
  - read usage within the read's ceilings (SC-7);
  - a figure guard on the step's answer (SC-9);
  - one search, never retried, pinned by source (SC-11).

  C's ten surviving plants each turn a row red on the final code.
- **Words** (SD-8 to SD-13, SD-15, SA-5): stale sentences, a misquote, the store's label, and two citations.
- **The fix check** (a fresh reviewer on `3990d3a1b`, given the three fixes and the code): the code of each fix SOUND,
  its rows INCOMPLETE. Rows added in `efb70053f`, tests only:
  - `failStep`'s skip path closes its own attempt's reservation at its own usage, and the rerun's is untouched (M12); with
    its usage unknown, its own is left open (M13);
  - a read whose call returned, then a throw before its save: settled at the call's usage (M4, M5);
  - the ceiling refuses and `failStep`'s own write is lost: the reservation stays open and no close runs (M6);
  - the thrown close runs one attempt, pinned by source (M14);
  - the SDK's message, read from the installed `@google-cloud/firestore` package, so the match cannot drift from it.

  Each of the six plants is now caught (R-M4 to R-M14). The review record lists the four plants left green and why.

## 10. The tail (BUILD_RULES §2)

- **Review.** Mandatory: 21 files and about 2,300 lines. Four lenses ran on `0f49e07b6`: A (money), B (races), C (the tests, with
  plants), and D (the words and the letter). Each finding went to a refuter. The fixes went to a fresh reviewer, who
  checked them on `3990d3a1b`. The record is `docs/audits/20261217_SPEND_CAP_SESSION2_REVIEW.md`. VERIFIED
- **Full suite**, once, in WSL on the final code (Node 20.20.2, `TZ=UTC`, 8 workers, under `flock`): **exit 0 at `ddae84108`**: 1,856 files and 47,072 rows passed, 16 files and 231 rows skipped. VERIFIED
  - Two earlier runs: at `313dd0b2e`, exit 0 (47,067 rows); at `efb70053f`, one row red.
  - The red row was the event census (`ideaEvents/read.test.js`). It reads every module, a test that names
    `ideaEvents/` as strictly as code, and refused the new SDK-wording row's `createRequire`, a load no static reading
    follows. `ddae84108` finds the SDK's file by walking up to `node_modules` and reads it as a file.
  - The targeted runs had not included the census; only the full suite reads every file.
- **Rules and emulator suites** (WSL, the Firestore emulator): **exit 0 at `ddae84108`**: 53 files, 964 rows, `playerSpendDenials` among them. VERIFIED. The emulator timing of section 8 ran at
  `313dd0b2e`, whose code is the final code.
- **`lint:gate`** (WSL, the whole gate): **exit 0 at `ddae84108`** (`eslint . --config eslint.gate.config.js --max-warnings 0`). VERIFIED
- **The vite build pair** (WSL, main `9e4c19213` and the head built in one tree, every output file hashed): **the same 129 files, byte for byte** (each file's SHA-256), for main and `ddae84108`. Nothing under `src/` changed, so
  that is the expected result, and it needs a control. A word Tailwind mints from server code (`table-cell`), planted
  in the new `refusals.js`, changed 120 files and minted the class, so the pair does see a change in the branch's new
  server files. The commit that adds this record is built again before the push (the PR says so). VERIFIED
- **Fenced code.** No file of BUILD_RULES §1 is in the diff, and no new import of one. No fenced function is called by
  anything this branch adds. `formPrompt.js`, `formPrompt.pin.test.js`, every fixture and `src/config/sharedResearchFlags.js`
  are not in the diff. VERIFIED (`git diff --name-only 9e4c19213`, and a grep of the added lines)
- **$0.** No model call, no search and no network call was made. The replay and the timing ran on doubles and the
  emulator. VERIFIED

## 11. The founder's answers (17 Dec 2026), and what was built for them

The founder accepted the build, its review, the limits kept (1 to 13) and the go-live notes as written, and answered
the report's seven questions. Two of them change code; the other five keep the build as it is.

| # | Question | Answer | What it changed |
|---|---|---|---|
| 1 | The ceiling's line | **Approved as proposed**, under a new code thrown only at the form's ceiling; `copy.js`'s `prompt_too_large` line stays for the older steps | Built (below) |
| 2 | The two ledger lines | **Replaced by the proposed ones**, word for word | Built (below) |
| 3 | The read's bound | **No run-time ceiling.** The row that renders the largest possible read is the guard; a charge above a reservation is recorded and flagged (choice A) | Nothing |
| 4 | What the 40,000 counts | **The build's reading kept**: the system prompt and the user message; the schema is covered by the set-aside. Both margins stay in this record (section 8) | Nothing |
| 5 | The lost acknowledgement | **The token is not built now.** Limit 1 stands; it goes on the list for after paper trading | Nothing |
| 6 | The refusal count | **The upper-bound count is kept** | Nothing |
| 7 | Addition 5 | **No lever now.** All of it goes to the launch-cost work after paper trading. Recorded for then: levers 1 + 2 are the cheap step, lever 3 or 5 the large one | Nothing |

**What was built** (`cea2cb261`; no other code moved):
- `api/_utils/sharedResearch/copy.js:58-59`: `month_limit` and `research_paused` are the approved lines, word for word:
  - "This month's research steps are used. I can take the next step from the first day of next month; your form is kept as it is, and you can still open it or close it."
  - "I can't take research steps right now. Your form is kept as it is, and you can still open it or close it."
- `copy.js:62`: a new code, `form_step_too_large`, with the approved line, word for word: "This step had more to read
  than a step can take, so it stopped before giving an answer. You can close this form." `copy.js:32`, the
  `prompt_too_large` line, is unchanged.
- `api/forge/shared-research.js:1314`: the form's step throws `form_step_too_large` where it threw `prompt_too_large`.
  It is the one refusal of the form's step before its call, so both ways in answer with it: the 40,000-byte ceiling,
  and `fitPrompt`'s token cap, which runs first. The older steps still throw `prompt_too_large` (`:581`, `:857`).
  What the records keep is unchanged: the session's `lastStep.error`, the form's failed step, the event entry and the
  call record still say `prompt_too_large`. No reader answers a player with a stored reason, and the client shows the
  answer's own message (`gate.js` `copyFor`).
- `api/_utils/sharedResearch/formSpend.js:12`: one comment, which named the old path.

**Rows** (`shared-research.formSpend.route.test.js`):
- "the approved lines, word for word" (:438) pins the three lines, and pins `prompt_too_large`'s line unchanged.
- The two ceiling rows (:498, :517) expect the new code and line.
- A new row (:529) takes the token cap's way in, through a seam on `fitPrompt`, and gets the same line, with no call.
- The byte-ceiling row and the token-cap row check that every record of the refused step keeps `prompt_too_large`:
  the session's last step, the form's failed step, the event entry and the call record (`recordsKeepTheReason`).
- A census row parses the route and names each refusal by the top-level declaration it stands in:
  - `form_step_too_large` is thrown once, by `stepForm`, and written nowhere else;
  - `prompt_too_large` is thrown by `handleStep` and `handleBuildStep` only;
  - every refusal's code is a literal, and no refusal is built but through `refuse`.

**The review of this change** (r4: an adversarial reviewer on the delta, a read-only snapshot of `cea2cb261`). It
found the three lines word for word, the code thrown only at the form's ceiling, and nothing else moved in behaviour.
No reader turns a stored reason into a line: `gate.js` answers `copyFor` of the thrown code, and the client shows
the answer's message. It made three findings, each now closed:
1. This record was not yet updated. Closed by this section.
2. The census was a text slice, so a helper function, a comment or double quotes got past it (its plants P1, P2, P3,
   P7). It is now a parse (`d377d2e8b`).
3. Only one of the four records' reasons was checked (its plants P4a to P4c survived). All four are checked now.

**Planted bugs:** 16 of 16 caught against the final rows. Plants X5 and X6 were re-run on the final rows, as were L1
to L7.

| Plant | What it breaks |
|---|---|
| L1, L2 | either ledger line left as it was |
| L3 | the ceiling line not word for word |
| L4 | the form still throws `prompt_too_large` |
| L5 | an older step throws the form's line |
| L6 | the token cap's way in keeps `prompt_too_large` |
| L7 | the older steps' line changed |
| P7, P7b, P1 | a top-level helper throws the form's line, for the form and the builder step, the builder step alone, or the older ledger step |
| P2 | the token cap's way in keeps the old code through a conditional, with the old literal left in a comment |
| P3 | the old code thrown in double quotes |
| P4a, P4b, P4c | the form's failed step, the event entry or the call record records the new code |
| P9 | the form's refusal built without `refuse` |

**Outside the letter, a question at most.** Three older lines can still reach a form step, and each still says
"saving an idea" works:
- `step_limit` and `budget_paused`, which `beginStep` throws for any step (`store.js:612`, `:614`);
- `budget_spent`, from the step's admission (`session.js:269`), whenever a form's session reaches its step budget.

That clause is the one the founder's answer 2 removed from the ledger's lines. Not changed: the letter asks for the
three lines only.

**Checks on this change:** all run in WSL at `9b42eb4a5`, the head that carries this section (Node 20.20.2, `TZ=UTC`); all $0.
- **Full suite**, 8 workers under `flock`: exit 0. 1,856 files and 47,074 rows passed; 16 files and 231 rows were
  skipped. That is two rows more than at `ddae84108`: the token-cap row, and the census rewritten in place.
- **Rules suite**: exit 0, 53 files, 964 rows.
- **`lint:gate`**: exit 0.
- **The vite build pair**: main `9e4c19213` and `9b42eb4a5` give the same 129 files, byte for byte. The control
  changed 120 files, so the pair can see a change.
- **The next commit** touches this paragraph only. Its head was built again and compared (the PR's description).

