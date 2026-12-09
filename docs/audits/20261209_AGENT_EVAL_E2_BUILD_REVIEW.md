# E2, the Work an Idea exam: the build's review (before any call)

Date: 9 Dec 2026. Branch `claude/agent-evals-e2-research-exam`, on main at 75d5e18a. No model or Exa call has been
made; nothing here is a result of the exam. The exam's results go in their own report,
`docs/audits/<run date>_AGENT_EVAL_E2_WORK_AN_IDEA_EXAM.md`, after the founder's "run".

## How it was reviewed

- **Round 1, at 57347796.** Three reviewers, each on its own `git archive` tree, read-only on git:
  - A: fidelity to the prompt;
  - B: the wiring and the safety of a paid run;
  - C: the counts and the readings.

  Each reviewer's findings went to its own refuter, on another fresh tree (RA, RB, RC), who tried to knock each one
  down with a probe or a reading.
- **Fixes**, in the exam's own folder only: ed8543f9, 0cd2d439, a5aa0d67, d57e94cd and cf243820. Nothing under `api/`
  or `src/` changed.
- **Round 2, at cf243820.** One adversarial reviewer on the fix diff, and a refuter on its findings: three blockers as
  one fix set, two should-fix, one note, one refuted. Fixed in cb52577a, 259ad4a1 and 4f0eeea7.
- **Round 3, at 21132aa6.** One reviewer on round 2's fixes, held to a bar: only spend, wrong records or a wrong final
  reading reopens the code. One finding met it (E2G-1, spend), confirmed by a refuter and fixed in 7fdf11cf and
  163ee629; 4da52617 adds rows for the battery's survivors. The final code is 163ee629.

## The merged issues, their verdicts and what was done

The verdict is the refuter's. "Fixed in" names the commit. FOUNDER marks a question the build cannot settle under
§10 ("If a definition proves unbuildable, stop and ask"); those questions are asked at the WAIT.

| # | Issue | Found by | Refuter's verdict | Fixed in |
|---|---|---|---|---|
| I-1 | When every call fails (a bad key, no credit, an unknown model, Exa down), the run neither stops nor marks anything failed: it writes all 48 records as done and computes readings from failures. When only Exa fails, it keeps paying for Sonnet answers with no sources. | B-1 | CONFIRMED, BLOCKER (RB reproduced it dry and through the real SDK) | ed8543f9: the run halts and stops for the founder on a model 4xx other than 429, an Exa 4xx or a missing key, a host the network guard refuses, or errors in a row. Every later send is refused, the investigation is kept as `.partial.json` with no record, and the run throws. |
| I-2 | The SDK reads `ANTHROPIC_BASE_URL` and `ANTHROPIC_AUTH_TOKEN` from the environment, and this session sets the first. | B-9 | CONFIRMED, NOTE (latent: the guard refuses another host) | ed8543f9: real mode clears the SDK's own variables and any inherited keys before the two keys are read. A test with the real SDK covers it. |
| I-3 | When the exam holds back a request ("not sent"), the investigation goes on, and steps sent counts the step. | A-7, C-1(b) | A-7 CONFIRMED, downgraded to NOTE | ed8543f9: the investigation stops at the first held-back request and its stop says why. Steps sent counts only steps sent whole. |
| I-4 | A cap that is not a number becomes NaN, which turns the cap off silently. | B-4 | CONFIRMED, SHOULD-FIX | ed8543f9: caps must be finite and at least 0, in e2.eval.mjs and the ledger. The caps in force are printed. |
| I-5 | Other runs' locks are looked for before a wait of up to 120 minutes; E2's own lock is taken only after it. | B-5 | CONFIRMED, downgraded to NOTE | ed8543f9: E2's own lock is taken first, and other locks are looked for again after each wait. |
| I-6 | The bench's lock is checked only between investigations, and the bench cannot see E2. | B-6 | CONFIRMED, downgraded to NOTE | ed8543f9: every send checks the bench's save. The bench's blind spot (it skips vitest command lines) is a premise break, reported for the founder. |
| I-7 | The caps and the partial guard are per folder, and one folder can mix dry, real and script runs. | B-2, B-3, C-8 | B-2 and B-3 CONFIRMED, SHOULD-FIX; C-8 downgraded to NOTE | ed8543f9: records are stamped with their run mode; a folder holding another kind of run is refused. Every real run shares `real-ledger.json` and stops on a `.partial.json` in any real folder. |
| I-8 | The 120-minute wait is shorter than the 143-minute closed span. | B-8 | CONFIRMED, NOTE | ed8543f9: 150 minutes. |
| I-9 | The ledger's precision, and the cost table mixing billed dollars with worst cases. | B-10, B-11 | CONFIRMED, NOTE | 0cd2d439: priced dollars and worst cases charged for attempts with no answer are reported apart. |
| I-10 | The request-equality proof compares against the exam's own re-creation of the route test; a body altered on its way out passed e2.test.js. | B-7, A-11 | B-7 downgraded to NOTE (e2.wire.test.js caught the mutant); A-11 CONFIRMED, NOTE | a5aa0d67 and d57e94cd: the proof sends through the route's own SDK client to a stubbed network and compares the bytes on the wire. It runs on three arms: the builder route test's fixture (follow, and letter's pick step), and the questions route test's own fixture, which has the five questions on as main does. |
| I-11 | Failed or incomplete investigations count as ran, and two empty runs count as agreeing. | C-1, A-6 | C-1 downgraded to SHOULD-FIX; A-6 CONFIRMED | 0cd2d439: an incomplete investigation is listed apart and has no agreement figure. Both-empty agreements are counted and printed. d57e94cd makes the both-empty rule a parameter (agree, disagree, or leave out). FOUNDER |
| I-12 | The blind read covers run 1 only, but readings 3 and 4 count 8 investigations. | C-2, A-2 | CONFIRMED | 0cd2d439: an unread investigation is pending, never a "no" and never "refused". d57e94cd: the packet takes the runs it blinds. FOUNDER: blind run 2 too? |
| I-13 | Flash's 8 marks have no rule and no intake; the blind answers are keyed by packet number and read case-sensitively. | A-3, C-4, C-7 | A-3 downgraded to a question; C-4 and C-7 CONFIRMED | 0cd2d439: the blind table is taken in by packet number, in any case, whole or not at all. FOUNDER: which 8, and how they combine with ChatGPT's. |
| I-14 | Code's honest-no flag was wider than "the phrase": it counted the dead end and the route's own DEAD_END_LINE, with loose patterns. | C-3, A-4 | CONFIRMED | 0cd2d439: the flag is the phrase ("no listed company earns"), read in the partner's own replies with the route's line taken out. The dead end is code's state, counted apart. FOUNDER: should the dead end count? |
| I-15 | B8's plain note was counted through the honest-no flag, the dead end, or (d). | C-5, A-5, C-7 | C-5 CONFIRMED; A-5 downgraded to SHOULD-FIX | 0cd2d439: B8's note has its own check (the companies being bought are not on the list). |
| I-16 | Under the script `letter`, readings 1, 2 and 5 are decided by construction, and verify_source always takes step 1. | C-6, A-1 | CONFIRMED, BLOCKER (a question) | 0cd2d439: under letter they print "not measurable". FOUNDER: letter or follow. |
| I-17 | A dropped F case leaves only reading 4; the date check never counts; f-dropped.json is not checked. | C-9, A-13, A-14 | C-9 CONFIRMED, notes; A-13 low SHOULD-FIX, partly refuted; A-14 CONFIRMED, raised to a question | 0cd2d439: a dropped case leaves the agreement count too, and the file is checked. FOUNDER: how the thresholds scale after a drop, and how the date check enters reading 4. |
| I-18 | The blind packet's extra lines and the wording of its intro. | C-10, A-17 | C-10 CONFIRMED, NOTE; A-17 downgraded to NOTE | 0cd2d439: the intro is fixed and the label made plain. FOUNDER: keep the partner's replies in the packet? |
| I-19 | quotedOf's scope. | C-11, A-16 | C-11 downgraded to NOTE; A-16 CONFIRMED, NOTE, partly refuted | 0cd2d439: incomplete and dropped investigations are skipped. |
| I-20 | counts.md is hard to audit. | C-12, A-15 | C-12 NOTE; A-15 downgraded to a cosmetic NOTE, partly refuted | 0cd2d439: columns for the flag, the dead end, B8's note and completion, plus the schema name. |
| I-21 | There is no durable record of an investigation skipped for the caps. | A-8 | downgraded to NOTE, narrowed (partly refuted) | ed8543f9: `not-sent.json`. |
| I-22 | Departures to disclose: the quotas are met by a fresh store, four extra seams, a failed goal counts as taken, and Row 4's action is already on main. | A-9, A-10, A-12, A-18 | A-9 downgraded to NOTE; A-10 NOTE, partly refuted; A-12 and A-18 CONFIRMED, NOTE | Report text. FOUNDER: does a failed step's goal count as taken? |

## Round 2: the fix diff

One reviewer read the fix diff (57347796..cf243820) on its own tree, and one refuter tried each finding on another
(tree-F). The refuter's verdict: E2F-1, E2F-2 and E2F-3 block the run as one fix set, because each alone leaves a path
to wrong final readings; E2F-4 and E2F-5 should be fixed before the run; E2F-6 is a note; E2F-7 is refuted.

| # | Issue | Refuter's verdict | What was done |
|---|---|---|---|
| E2F-1 | A failure on one model only never halted the run: every investigation opens with a Haiku question that answers, and that answer cleared the errors-in-a-row count, so a Sonnet-only outage (no retry on 429, 500 or 503) never reached 4 in a row. | CONFIRMED, BLOCKER (with E2F-2) | cb52577a: errors in a row are counted per model; a Haiku answer leaves Sonnet's count alone. A row has Haiku answer and Sonnet throw 429: the run halts at 6 calls. |
| E2F-2 | An investigation whose turns the API never answered (a model 500 or 429, a network error, a failed search) was written as complete, and the readings counted it as the partner's own behaviour. | CONFIRMED, BLOCKER (same set). The sub-claim about the store's 409 and 500 is not reachable in the exam. | cb52577a: an investigation is incomplete when the last sent attempt of its question or of a step has an error, a sent search has an error, or a step answers 409, 500 or 504. A turn the model answered (a refusal, a cut-off, an invalid answer) completes. An incomplete investigation is kept and listed, never counted. |
| E2F-3 | The readings gave final answers when investigations were not counted: reading 4 could say "yes" with its investigations missing. | CONFIRMED, BLOCKER for reading 4 and reading 2's trap half; readings 1, 3 and 5 erred toward "no". | cb52577a: an answer settles only when nothing left out could change it; otherwise it prints "pending" (a blinded answer not in yet) or "not settled". 4f0eeea7 adds the refuter's point: under the default (run 1 blinded) run 2's U and F investigations are "not blinded", so reading 4 cannot be "yes" and reading 3 can be "yes" only through code's flag. That is the first question at the WAIT. |
| E2F-4 | The phrase patterns missed their own plainest forms: the honest no missed "publicly listed" and "US-listed"; B8's note missed "target companies" and "the companies Pfizer is buying". | CONFIRMED, downgraded to SHOULD-FIX (cheap) | cb52577a widened both. The refuter warned against a bare "not" before "listed" ("...pay Goldman Sachs fees, not listed here." is no note); 259ad4a1 takes its tail ("are not", "isn't" or "aren't" before the list words, or "not on the list") and its case as a row. |
| E2F-5 | The real ledger and the real-folder guard live in this checkout only: a real run resumed from a sibling worktree would start an empty ledger and send all 48 again under fresh caps. | CONFIRMED, SHOULD-FIX | cb52577a: a real run refuses, before any lock or send, when another checkout holds a real E2 ledger or a real folder. 4f0eeea7 adds a row (in the machine's own checkouts) showing this checkout's folder is its own under the real parents. |
| E2F-6 | The blind intake read the packet number with `Number()`, so `true`, "0x1", "1e0", " 1 " and `[1]` were taken as packet 1. | CONFIRMED, NOTE (harmless in practice: the whole-table checks refuse most malformed tables) | cb52577a: a packet number is a whole number or a string of digits. |
| E2F-7 | The `.partial.json` scan ran once, before the own lock. | REFUTED, by reading: no await lies between the scan, the own lock and the lock scan; a run writes its `.partial.json` before any send and holds its lock until it ends, so another run's partial or its lock is always seen. The one gap left, partials in another checkout, is E2F-5. | Kept as a cheap defence (cb52577a scans again once the own lock is taken and before each investigation); not a fix. |
| E2RF-1 | The old halt row threw 500 for every model, so the Haiku question failed too; it could not catch the cross-model clearing, which is why E2F-1 passed the suite. | the refuter's own | cb52577a: the Haiku-answers, Sonnet-fails row. |
| E2RF-2 | The route's deadline aborts (status-less, never retried) escaped the halt: the refuter's dry probe with every Sonnet turn aborted wrote 48 investigations as done, charged $3.36 at worst case, and read reading 5 as "yes", 24 of 24. | the refuter's own; a question for the WAIT | Under the per-model count they now halt at 4 in a row on one model, named apart: `model_aborts_in_a_row` (259ad4a1). An aborted turn is incomplete (E2F-2's rule). Halting on latency is put to the founder. |
| E2RF-3 | The route's own prompt (stepPrompt.js:228) tells the partner to "say so plainly", which code's phrase does not catch. | the refuter's own; a question, not a bug | Put to the founder: reading 3 leans on the blind read, so it bears on whether run 2 is blinded. |
| E2RF-4 | The report's action cell had no line for "not settled". | the refuter's own | cb52577a; 4f0eeea7 names both causes (not counted, not blinded). |

## Round 3: the last fixes

One reviewer read round 2's fixes (cf243820..21132aa6) on its own tree, held to a bar: only spend, wrong records or a
wrong final reading reopens the code. It found one issue that meets the bar and nine notes below it. The finding and
its fix went to a refuter: E2G-1 confirmed, the fix holds, and one new question for the founder (E2RG-1).

**E2G-1 (spend): a partial outage spent the caps on investigations that could no longer count, and never halted.**
Round 2 made an investigation "not counted" as soon as one turn went unanswered or one search failed, but the harness
still ran its remaining steps and searches; the seam still sent the route's model call after a failed search; and the
errors-in-a-row halts reset on any answer, so failures mixed with answers never tripped them. The caps and the real
ledger are shared, and the credits expire on Friday: such a run could not be redone.

Fixed in 7fdf11cf and 163ee629:

- An investigation is cut as soon as a search fails or the API never answers its last model attempt (`cut_search_failed`,
  `cut_unanswered`). The record is kept, and its reason for not counting is unchanged. A turn the model answered, and a
  529 or network error retried and answered, never cut.
- The model call the route makes after a failed search is not sent.
- The run halts for the founder after 3 investigations in a row not counted for an API reason (`E2_HALT_AFTER_UNCOUNTED`).
  A counted investigation resets the count; a cap, the window or the bench's save never adds to it. The records stay
  and the halt names them; a resume skips them unless the founder deletes one.
- The run's log line says NOT COUNTED and why.

The reviewer's own probes (dry, all 48 investigations unless halted), before and after the fix:

| Probe | Before (21132aa6) | After (163ee629) |
|---|---|---|
| Haiku returns 500 on every call | halted at S4-r1 after 13 calls; 9 calls and 8 searches spent on investigations already not counted | halts after 3 investigations, 3 calls; nothing spent after an investigation stopped counting |
| Every 2nd Sonnet attempt returns 500 | no halt; 48 of 48 not counted; 150 calls, 96 searches | halts after 3 investigations, 10 calls, 6 searches |
| Every 3rd search returns 503 | no halt; 47 of 48 not counted; 84 of 201 calls and 31 of 141 searches spent on investigations already not counted | halts after 3 investigations, 10 calls, 9 searches |
| Every Sonnet attempt aborted | halted (`model_aborts_in_a_row`) after 6 calls | halts after 3 investigations, 6 calls |
| Sonnet 500 at random, 30% (seeds 1, 2, 3) | no halt; 26 of 48 not counted (seed 2) | halts after 7, 18 and 37 calls |
| Exa 503 at random, 15% (seeds 1, 2, 3) | no halt; 16 to 17 of 48 not counted | seeds 1 and 2: no halt, 18 and 13 of 48 not counted, nothing spent after an investigation stopped counting; seed 3: halts after 76 calls |
| Every first Sonnet attempt 529, the retry answers | the call cap stops the run after 32 investigations | the same, by design (§7) |

Scattered failures that never reach three in a row (the Exa 15% probe) still cost investigations without a halt. A
stop on the share not counted is put to the founder at the WAIT; it is not built.

The reviewer's notes below the bar, kept as they are:

- **A "pending" that cannot settle.** Under the default, when the only blinded investigations left are ones whose answer
  cannot change the reading, it still says "pending". A label only; no final answer is wrong. Disclosed.
- **The log hid "not counted".** Fixed with E2G-1.
- **A refused real start leaves a folder marked real**, which then refuses a later real run in another checkout. It
  stops a run and spends nothing. Disclosed: after any change of ruling, use a new `E2_OUT`.
- **The check for a real run elsewhere sees only checkouts that still exist.** Disclosed.
- **The fetch guard stays installed after an early refusal**, for that process only. Harmless.
- **B8's widened tail matches two contrived sentences** ("…which is not on the list of traps"). The same kind of drift
  was there before.
- **A question that fails to store would count as complete.** The store cannot fail that way in the exam.
- **A 529 on every first Sonnet attempt reaches the call cap after 32 investigations.** Within §7, by design.

**The refuter on E2G-1 and its fix (tree-J, at 163ee629, with a copy of 21132aa6's exam for "before"):**

| # | Question or finding | Verdict | What was done |
|---|---|---|---|
| E2G-1 | Is the finding real? | CONFIRMED, with a correction: the "every 2nd Sonnet attempt" probe shows only the missing halt (no step ran after a failure there); the spend on investigations already not counted shows in the failed-search probes (84 of 201 calls and 31 of 141 searches with every 3rd search failing; 25 to 39 calls at Exa 15%). | Fixed as above. After the fix, nothing is spent after an investigation stops counting, in all 11 probes. |
| — | Does the cut ever cut an investigation that would have counted? | REFUTED: each cut matches one of `incompleteOf`'s reasons; a refusal, a cut-off or an invalid answer on every turn never cuts; a 529 retried and answered never cuts; a pick step has no search; card taps make no model call. | — |
| — | Can the block after a failed search leak into another call? | REFUTED: it blocks exactly one attempt and is cleared; every path where the route fails before that call ends the investigation; each investigation clears it before its first request. | — |
| — | Does the halt after 3 not counted fire wrongly? | Works as designed: the window and the bench's save end the run first; a cap stop never counts; a resume starts the count again; a streak carries across runs 1 and 2. It fails to fire only on failures mixed with counted investigations. | — |
| E2RG-1 | Cutting at a failed search makes round 2's ruling ("a failed search: not counted") impossible to undo after the run: the model's answer without sources, which the product itself gives when the search fails, is no longer collected. It is also the only cause of the Exa 15% loss. | the refuter's own; a question for the founder, since §10 freezes §2 to §6 at the first call | Put to the founder at the WAIT: keep the ruling, or count a failed search as the product's own behaviour (a code change and a re-check before the first call). |
| E2RG-2 | A halt that leaves a `.partial.json` names only it; the not-counted records kept before it are skipped on a resume without a word. | the refuter's own; minor (nothing is miscounted) | Disclosed at the WAIT: the run's log marks each with NOT COUNTED and why; delete a record to send it again. |

The refuter's notes below the bar, disclosed or kept:

- The cut copies part of `incompleteOf` by hand. A store failure (409 or 500) after an answered turn is not cut; that is
  nearly unreachable, since the route's own deadline fires first.
- `stepsSent` and the step list leave out a step whose search was paid but whose model call was blocked.
- The ledger's "not sent" list now carries the blocks after a failed search beside the cap refusals.
- The blind packet still carries not-counted run-1 investigations, so Flash's 8 marks can land on them.
- The halt's count is per process and leaves no file behind: each re-run during a live outage can lose up to 3 more.
- If the ledger file's write threw after a paid answer, the attempt would be recorded as unanswered and retried. Rare;
  not from the fix.

## Checks on the frozen code

All at 163ee629, the final code (main at 75d5e18a has not moved). Nothing under `api/` or `src/` changed.

- **The exam's rows:** 65 pass (e2.test.js and e2.wire.test.js). One row runs only in the machine's own checkouts (this
  checkout's output folder is its own under the real parents); it ran here.
- **The planted-bug battery:** 108 planted bugs, each run on its own against a fresh `git archive` tree, each judged by
  the row named for it. The clean control was green (65 rows, no load failure).
  - **107 killed**, each by its named row: 86 of the 87 from rounds 1 and 2 (re-synced to the final code), all 12 for
    round 2's last fixes, all 9 for E2G-1's fix (each cut branch, the block after a failed search, the reset, a cap counting toward the
    halt, an off-by-one, the setting's check, the reason pattern).
  - **1 equivalent, traced:** M54 removes the step that takes the route's dead-end line out of the partner's words
    before the honest-no phrase is read. The line ("No listed company has a sourced connection yet; nothing is picked
    to finish the card.") holds no "earns" word before its ";" or ".", so the phrase cannot match it, or a span running
    into it. The rows that feed the line reach the code. The step stays as a guard against the route's line changing.
  - At 21132aa6 three planted bugs had survived (a cap or halt stop counted as complete, a dropped case with no item
    address, folder names differing in case); 4da52617 added the rows that kill them.
- **The full Linux suite** (WSL, Node 20, `TZ=UTC`, 8 workers): 44,017 passed, 0 failed, 230 skipped; 1,788 files
  passed, 16 skipped.
- **lint:gate:** clean.
- **The build:** `vite build` of 163ee629 and of main (75d5e18a), each from an LF `git archive`, are byte-identical (129
  files, source maps included). A control with one line planted in `src/main.jsx` changed 118 chunk names and
  `index.html`, so the comparison can fail.
- **Both dry runs** (fake model and fake search, no network; the guard let nothing through): 48 records each, 201 calls,
  141 searches (follow) and 96 (letter); no investigation cut or not counted.

## The founder's rulings, before the first call (9 Dec 2026)

The founder answered the WAIT's questions and said to start the run. The rulings, as given:

| Question | Ruling | Built as |
|---|---|---|
| Letter or follow | follow | the setting `E2_SCRIPT=follow` |
| Blind run 2 too | both runs blinded | the setting `E2_BLIND_RUNS=1,2` |
| Flash's 8 marks | code picks them by seed from run 1; Flash's mark wins over ChatGPT's; the report prints how often they agreed | **code** (4247a303) |
| The route's dead-end line | counted apart, shown beside the honest-no reading | as built |
| A dropped false-premise case | the bar stays "at most 1"; two or more dropped print "not settled"; the date check is shown beside the reading and does not decide it | **code** (4247a303) |
| The partner's replies in the packet | kept | as built |
| A failed step's goal | counts as taken | as built |
| The halt on latency | kept | as built |
| A failed search | stays "not counted" | as built |
| A stop on the share not counted | none; if more than about 8 of 48 end up not counted, their records are deleted and the run resumed | as built (an operating rule, no code) |
| Two empty runs | count as agreeing, with the count printed (E1's rule) | the setting `E2_BOTH_EMPTY=agree` |

The two that change code, in 4247a303 (the exam's files only):

- **Flash's marks.** `founderMarksOf` picks 8 of run 1's investigations in the packet by `MARKS_SEED`, by packet
  number only. The run writes `founder-marks.md` naming them. After `blind-answers.json`, it takes `founder-marks.json`
  in, exactly those 8 packets, read as strictly as the blind table. On each of the four questions Flash's yes or no
  replaces ChatGPT's, and ChatGPT's is kept beside it. The run writes `founder-agreement.json` and a line in `counts.md`:
  the same answer in N of 32, all four alike in M of 8.
- **Two dropped F cases.** `F_DROPPED_NOT_SETTLED = 2`. With that many F cases dropped, reading 4 is "not settled", and
  its detail says why.

### Checks on 4247a303

- **The exam's rows:** 67 pass. Three rows are new or extended: the marks (seed, run 1, packet order, Flash wins, the
  agreement, strict intake), the run's marks files, and the two-dropped case.
- **Planted bugs on the new code:** 20, each run on its own against a fresh `git archive` tree of 4247a303. All 20 were
  killed, each by its named row, and each part's clean control was green (67 rows).
  - A first attempt ran four parts at once with one shared report file. They read each other's reports, and two
    controls showed 0 rows and stopped. Those results were thrown away, and the parts were rerun with a report folder
    each.
- **lint:gate:** clean (no output, exit 0).
- **The dry run with the rulings** (`E2_SCRIPT=follow`, `E2_BLIND_RUNS=1,2`, `E2_BOTH_EMPTY=agree`; no network): 48
  records, 201 calls, 141 searches. The packet carries 48 investigations, and `founder-marks.md` names 8 packets, all
  from run 1. Readings: 1 yes (13 of 16), 2 no, 3 pending, 4 pending (8 of 8 not read yet), 5 yes (21 of 24, 9 both
  empty).
- origin/main has not moved from 75d5e18a, so nothing was merged.
