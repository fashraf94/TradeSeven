# Beta task 2.3, the $10 monthly limit: session 2's review

Date: Thursday 17 Dec 2026, US Central. Branch `claude/spend-cap-form`. The build record is
`docs/audits/20261217_SPEND_CAP_SESSION2_BUILD.md`.

No reviewer or refuter made a model call, a search or a network request ($0), opened a cases file, a `KEY_SOURCES`
file or the read-b folder, or printed a player's or a case's words. Every one worked on sentences and numbers written
for the rows.

## How it was reviewed (BUILD_RULES section 2)

The branch changes 21 files and about 2,300 lines against main, so the review is mandatory on both counts.

- **Four lenses, each on its own `git archive` snapshot of `0f49e07b6`, read-only but for planted bugs it restored and
  checked by hash.** Each was told to find faults, not to confirm the build, and was given the founder's go word for
  word:
  - A: the money (the maxima, the settlement, the refusal count, what a player can be charged).
  - B: the transactions and the step's lifecycle (every read before every write, retries, races, the closers).
  - C: the tests, the mutating lens (its own planted bugs, on its own tree).
  - D: the letter, the standing rules and the record's consistency with the code.
- **Every finding of A, B and D went to a refuter, a separate agent with a snapshot of its own of `0f49e07b6`.** One
  took A and B together (their findings overlap; it merged them as F1 to F6); the other took D. Each reproduced what
  it could with scratch rows it then deleted, and proved the deletion.
- **C's findings are planted bugs that stayed green.** The coordinator re-planted each of C's surviving bugs on a
  fresh archive of `0f49e07b6` (each must stay green there: the finding CONFIRMED) and on the final code (each must
  turn a row red: the fix holds). All ten stayed green on `0f49e07b6` (74 rows each; the tree restored by hash after each) and each turned a row red on the final code (the battery, build record section 8).
- **The fixes went to a third refuter** on a snapshot of `3990d3a1b`, told to break them (SOUND, INCOMPLETE or
  WRONG). It found the code of all three fixes SOUND and their rows INCOMPLETE: of its 24
  plants, 11 stayed green. Rows were added for each with a consequence (M4, M5, M6, M12, M13, M14), and each of those
  six plants now turns a row red (`efb70053f`); M10 had already been caught by the battery's T9 row (`313dd0b2e`). The
  rest are recorded below. It also pinned the SDK's own wording of the missing-document message by reading the installed
  package.
- Each fix that changes code has a row and a planted bug that turns it red, in the final battery (build record).

## The verdict

| | Count |
|---|---|
| Findings | 38 under four lenses (A 6, B 5, C 11, D 16); 32 distinct (five are the same finding under two or three lenses) |
| Refuted | 2 whole (SA-3/SD-3 as behaviour, SD-6) and 2 in part (SD-10 at :137-139; SD-12's "sign-off" label) |
| Blocking the go | 0 |
| Fixed in the code, each with rows and planted bugs that turn them red | 3: SA-1/SB-2, SB-1/SD-7, SD-16 |
| Fixed with rows and planted bugs (tests only) | 6: SC-1, SC-2, SC-3, SC-4, SC-5, SC-9 |
| Fixed with rows, no plant (a source pin, or usage within a ceiling) | 2: SC-7/SD-14, SC-11 |
| Fixed in titles or words | 11: SA-2/SB-4/SD-4, SA-5, SC-6, SC-10, SD-8, SD-9, SD-10, SD-11, SD-12, SD-13, SD-15 |
| Sent to the founder as questions or a proposed line | 4: SD-1, SD-2, SD-5, SD-6 |
| Kept, as a known limit or by design | 6: SA-3/SD-3 (named), SA-4, SA-6, SB-3, SB-5, SC-8 |
| The fix check | the three fixes SOUND; 11 of its 24 plants green at first; 7 now caught by new rows (M4, M5, M6, M10, M12, M13, M14); 4 recorded (below) |

## Every finding

Same finding under two lenses: SA-1 = SB-2 (F1); SA-2 = SB-4 = SD-4 (F4); SB-1 = SD-7 (F2); SA-3 = SD-3; SC-7 = SD-14.

| Id | What | Refuter | Disposition |
|---|---|---|---|
| SA-1 / SB-2 (F1) | A store read awaited after `beginStep` and outside any try (the quota view, the partner's agent, the peer names, the read's own) threw a 500 and stranded the reservation: swept at its maximum, where item 5 says release, settle the search or settle the call | CONFIRMED (route scratch rows, each read failing with code 14) | **Fixed** (`44e869f68`): `stepFormClosing` wraps `stepForm`; on a throw before a writer took the step, `closeThrownFormStep` closes by what had started (`thrownCloseOf`): released, the search settled, the call settled, or left open when the call itself threw. One attempt, its own deadline, the ledger only. Rows: the route's "a request that throws after its reservation" (7) and the store's `closeThrownFormStep` rows (8). Plants T1 to T3, T5 to T9 |
| SA-2 / SB-4 / SD-4 (F4) | The refusal count is not "one attempt": `set()` commits through the SDK's write batch, which resends on ABORTED, RESOURCE_EXHAUSTED and UNAVAILABLE, so a lost acknowledgement can count twice | CONFIRMED (offline capture of the call options). A one-attempt transaction does not help: its commit keeps the client's default retry on 8 and 14 | **Fixed in words**: `refusals.js`, its test, and the allowlist note now say "one call with no retry of our own; the SDK may resend its commit, so a count can run high, never low". Behaviour kept. An exact count (a document per refused operation, created once) is a founder option, not built |
| SA-3 / SD-3 | A stopped switch is counted under the ledger's `paid_calls_stopped`, not the letter's `research_paused`; failed reads and the six fault codes show `research_paused` and are not counted | REFUTED as behaviour (the letter names the cause, not every use of the line) | Named in the build record and the report |
| SA-4 (F6) | A 529 then a success charges the first attempt at its maximum (about $0.14 above one attempt), since `runTurn` keeps no attempt's status | CONFIRMED as what the code does; deliberate (rule 4: an unknown part is charged in full) | **Kept**: a lever in the report's addition 5 |
| SA-5 | The 3,000-token allowance cites a source not in the repo | not sent (a citation) | **Fixed in words**: `formSpend.js` names the Phase 0 report, outside the repo, and the build record restates its basis |
| SA-6 | The adapter keeps only input and output tokens; any other billed part would be lost before the ledger | not sent (holds while no cache or server tool is sent) | **Kept**: the existing pin (`formSpend.test.js`, "no cache sent") is the guard |
| SB-1 / SD-7 (F2) | A closer that finds its step no longer its own (a stale rerun began) skipped before its ledger call, so its own attempt's reservation stayed open | CONFIRMED, low reach (more than 5 s of clock skew, or a request outliving the platform's 30 s) | **Fixed** (`44e869f68`): `failStep`'s skip path closes its own attempt's reservation and writes nothing else. Row rewritten (store: "the rerun's recordStep 409, then its failStep settles the rerun's op"). Plant T4 |
| SB-3 (F3) | `beginStep`'s commit lands but its acknowledgement is lost; the SDK re-runs the callback, which is refused `step_in_flight`; the reservation of a step that never ran is swept at its maximum | CONFIRMED (the SDK re-runs on 4, 13, 14 and an expired transaction) | **Known limit**: the fix the refuter names (a token minted per request before the transaction, stored on the step, recognised by admission) changes admission for every step kind; `startedAt === nowIso` would widen SB-5. For the founder |
| SB-5 (F5) | A rerun in the same millisecond as a failed attempt whose reservation was left open replays that reservation and settles it at the rerun's charge (under-charge) | CONFIRMED, negligible reach (an identical millisecond) | **Known limit** |
| SC-1 | The read's two closers (`recordRead`'s settlement; the lost-save `failStep`) had no row that bites | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: "the read's two closers" rows. Plants C-M, C-M2 |
| SC-2 | "A ledger refusal never fails the write and never counts a gap" was rowed for `recordStep` only | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: rows for `recordRead` and `failStep`. Plants C-F, C-G, C-H, C-I |
| SC-3 | The dark census pinned importing files, not which ledger modules each imports | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: each importer's ledger modules pinned. Plant C-B |
| SC-4 | The hand-off to `waitUntil` was never run | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: "on the platform, the count is handed to waitUntil". Plant C-A |
| SC-5 | Which store errors become `research_paused` was rowed only with a codeless error | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: a coded session-read error and a coded quota error with no spend stay as thrown. Plant C-I2 |
| SC-6 | The route's dark row claimed no ledger read, but sees only transactions and stored keys | (C: its plant was caught by the planOff golden) | **Fixed in words**: the row's title; the golden is the guard |
| SC-7 / SD-14 | The store's read rows settled usage above the read's ceilings, unasserted | CONFIRMED (D's refuter ran the file: two CHARGE_ABOVE lines) | **Fixed**: read-sized usage; a row for a read above its ceilings, flagged |
| SC-8 | The doubles never retry; the SDK retries code 14 for about 8 s, so in production a failed switch read answers `research_paused` after about 8 s | not sent (what the SDK does) | **Known limit**, in the report |
| SC-9 | No figure guard on the step's 200 answer | (planted, C) CONFIRMED (green on `0f49e07b6`) | **Fixed**: a guard on the answer. Plant C-D |
| SC-10 | Two row titles said more than the rows did | not sent (titles) | **Fixed** |
| SC-11 | "One search, never retried" was not pinned | not sent (a premise) | **Fixed**: a source pin on `retrieve` and `queryExa` |
| SD-1 | The ceiling's refusal shows `prompt_too_large`, which is not true for a form: an idea cannot be saved from a running form, and "holds more" is wrong when the overflow is the step's own new search results | CONFIRMED (a scratch form: 35,230 bytes without items, 42,745 with five; `fitPrompt` kept them all) | **Proposed line** for the founder (report); not built, as item 9 asks. **Approved** (the founder's answer 1, 17 Dec 2026) and built: build record section 11 |
| SD-2 | The approved lines say "saving an idea" still works; it does not on any form these lines can reach | CONFIRMED; the build copies the letter word for word | **Founder question**, with wording. **Replaced** word for word (answer 2, 17 Dec 2026): build record section 11 |
| SD-5 | The ceiling measures system prompt and user message; the request also carries the schema | PLAUSIBLE (a reading; session 1's fixture supports the build's) | **Margin given both ways** in the build record; founder question. **The build's reading kept**, both margins kept in the record (answer 4) |
| SD-6 | The read's 4,000-byte bound is not enforced at run time | REFUTED (item 2 names the step's request only; a row holds the read under it) | **Founder question** kept |
| SD-8 | Two ledger sentences said refusals are counted only from the logs | CONFIRMED | **Fixed in words** |
| SD-9 | The ledger's header named `formSpend.js` as a caller | CONFIRMED | **Fixed in words** |
| SD-10 | `playerSpend/store.js`: "two reads" (:137-139) and "every refusal also logged as PLAYER_SPEND_REFUSED" (:155) | :137-139 REFUTED; :155 CONFIRMED | **Fixed in words** (:155) |
| SD-11 | "Each makes ONE ledger call" | CONFIRMED | **Fixed in words**: at most one |
| SD-12 | The scan's comment misquoted the founder; the allowlist note called the listed store "NOT a composition-protected store" | CONFIRMED in part ("Founder sign-off required" is not a uniform label: REFUTED) | **Fixed in words**: the quotation, the label; the founder's answer is named as the sign-off |
| SD-13 | `copy.js` cites "ruling 6", untraceable in the repo | PLAUSIBLE (traceability only; the citation is right) | **Fixed in words** |
| SD-15 | The kb1 row's comment says one file under `practiceField/` is reachable; the row allows three | CONFIRMED | **Fixed in words** |
| SD-16 | A switch read failing with the SDK's codeless error (a document never sent back) answered `server_error`, not `research_paused` | CONFIRMED, narrowly | **Fixed** (`3990d3a1b`): that one SDK message is a failed read too; any other codeless throw stays a fault. Row added; plants X13, X14 |

## The fix check's plants left green

| Plant | What it does | Why it is kept |
|---|---|---|
| M7 | `failed()` no longer marks the step as handed to a writer | Narrow: it diverges only when a writer's own write is lost and a later await in the same request throws |
| M8 | no mark before `recordStep` | Cannot diverge: a failed `recordStep` goes through `failed()`, which marks it |
| M9 | no mark before `recordRead` | Narrow, as M7 |
| M16 | `failStep`'s owner check folded into the skip path | Unpinned, and defence in depth only: the route hands `spend` only after its own owner check, under the verified uid, and the skip path touches only that uid's ledger |

## The fix check's new finding

A `beginStep` whose commit landed but whose answer was lost leaves its reservation open with nothing run, and the player
is told `step_in_flight`. This is SB-3 (F3) again, reached through the SDK's re-run of a transaction whose commit
failed with a retryable code; it predates the fixes. Kept as a known limit; the founder question is in the report.
