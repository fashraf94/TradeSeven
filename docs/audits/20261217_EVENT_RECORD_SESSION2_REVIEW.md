# Beta task 2.2, the event record: session 2's review

Date: Thursday 17 Dec 2026, US Central. Branch `claude/event-record-store`. The build record is
`docs/audits/20261217_EVENT_RECORD_SESSION2_BUILD.md`.

**Removed text.** By ruling Q-B, this record prints no entry's removed text. The reviewers and refuters worked only on
sentences written for the rows, and reported counts, keys and row titles.

## How it was reviewed (BUILD_RULES section 2)

The branch changes 16 code, test and rules files and about 1,950 lines, so the review is mandatory on both counts.
- **Five lenses, each on its own `git archive` snapshot of `122a3583c`, read-only but for planted bugs it restored and
  checked by hash.** Each was told to find faults, not to confirm the build, and was given the founder's go word for
  word:
  - A: the transactions, retries and races (every read before every write, the attempt, the refunds, `failStep`).
  - B: the dark guarantee (the switch off; a caller that passes no builder).
  - C: privacy, and whose record it is (the player's id, the log lines, the player reader, the rules).
  - D: the real Admin SDK against the test doubles (what the SDK refuses, and when).
  - E: the tests, the allowlist and the census, the mutating lens (41 planted bugs and 2 planted files), on its own
    tree.
- **Every finding went to a refuter, a separate agent with two snapshots of its own: the reviewed code and the fixed
  code.** It reproduced each finding on the first (CONFIRMED or REFUTED) and tried to break each fix on the second
  (SOUND, INCOMPLETE or WRONG). One refuter took B, C and D (`122a3583c` and `4bd6a2a15`); the other took A and E
  (`122a3583c` and `8142832fd`), and judged the first refuter's three notes too. Both proved their snapshots match their
  commits file for file at the end, and deleted their scratch.
- **Each fix got a row and, but for C3, a planted bug that turns the row red**: the final battery's (build record), or,
  for C1 and C2, the refuter's on its fixed snapshot. C3's rows run green under the emulator; no plant was run for them.

## The verdict

| | Count |
|---|---|
| Findings | 26: A 9, B 2, C 3, D 4, E 8 |
| Refuted | 0 |
| Blocking the go | 0 |
| Fixed with a row and a planted bug (the battery's, or a refuter's on the fixed snapshot) | 15: A1 to A5, B2, C1, C2, D1, D2, E1 to E4, E7 |
| Fixed with a row only (green under the emulator; no plant run) | 1: C3 |
| Fixed in words (a note or a comment) | 2: D3, E8 |
| Recorded as a known limit, not changed | 8: A6 to A9, B1, D4, E5, E6 (A7 and D4 are one limit; A8 is main's behaviour) |
| The refuters' notes on the fixes | 10: from the first, B2, D1, D2 and D3; from the second, five fixes judged INCOMPLETE (E3, B2, A5, E4, D2) and one nit (E8). All closed, in `3f4f8124a`, `8142832fd` or `50d435f64`; each new row with a planted bug |

No finding was a fault in what the code does today. Every "should fix" was a hole a later change could slip through:
a row that was missing, or a guard that could be dodged.

## Each finding

### Lens A: transactions, retries and races

| Id | Finding | Done |
|---|---|---|
| A1 | The refund branches' quota reads (`recordRead`, `failStep`) had no order row; a read moved after a write passed | Two refunded writers in the six writers' table, and a row that both quota documents are read before the first write |
| A2 | Nothing pinned "no entry for a failure that was not recorded" | A row: a skipped `failStep` (the step already recorded; another step running) calls no builder and writes nothing |
| A3 | The second-gap check skipped `stopPlan` | Not skipped: a count seeded at 4 must become 5 |
| A4 | The route's attempt was unpinned (the frozen test clock hid a clock-taken attempt) | A route row moves the clock 5 s while the model answers; the entry ids are the ones the stored start time gives |
| A5 | The moved `formUpdate` call was unpinned | A row checks the form, the record and the session handed; the refuter widened it: `recordStep` hands the record with its patches |
| A6 | A gap's log line repeats on a retry | Known limit: the session's count, written once, is the truth |
| A7 | The entries are read one at a time, inside `failStep`'s 1.5 s too | Known limit, for task 2.3 (with D4) |
| A8 | Main's stale re-run race carries into the record, consistently | Recorded: one entry, no duplicate |
| A9 | A failed step's time on its entry and on the form can differ by milliseconds | Known limit |

### Lens B: the dark guarantee

| Id | Finding | Done |
|---|---|---|
| B1 | The ruled Q-E row cannot see a write on a non-form path (every request is refused at the gate with the switch off) | Kept as ruled; the questionsOff and universeOff goldens and the route census get the credit (a planted builder on the builder-path open turns them red) |
| B2 | Three non-form `failStep` calls rested on a source scan a builder by assignment could dodge | A census of every call of the six writers outside the tests; the refuters widened it to a writer named by `.call`, an alias, an argument or a destructuring pattern |

### Lens C: privacy, and whose record it is

| Id | Finding | Done |
|---|---|---|
| C1 | The error-message census read one throw shape only; two leaky throws planted in `model.js` passed | Every `throw` in the folder parsed; each must be a plain string or a template of pinned names; a runtime row forces six builders to throw on a sentinel and checks the gap line |
| C2 | The owner can read `eventGaps` from their own session; the gap rows checked only the read-back | The gap rows check the answer too; the owner read is a known limit; commit `907bfe156`'s message ("which no answer shows") means no route answer |
| C3 | The denials test had no collection-group query | Two added, for everyone (not a hole: nothing earlier in the rules allows it) |

### Lens D: the real Admin SDK against the test doubles

| Id | Finding | Done |
|---|---|---|
| D1 | The storable check took a hole in an array and an empty field name, which the SDK refuses at create, failing the writer | A hole and a bad field name are gaps; three rows. The refuter found the hole clause an equivalent mutant (a hole reads as undefined, already refused), so it was removed in `3f4f8124a` |
| D2 | Neither test double refuses a read after a write, as the SDK does | The event tests wrap them (`strictTx`, `strictDb`); every writer call in the rows, the races included, runs under the rule; the shared doubles are a follow-up |
| D3 | The storable comment said where the SDK refuses each value wrongly | Rewritten; names class instances |
| D4 | The entries are read one at a time; `tx.getAll` would be one call | Known limit, for task 2.3 |

### Lens E: the tests, the allowlist and the census

| Id | Finding | Done |
|---|---|---|
| E1 | A new module inside the folder could write the store straight and pass every guard | Every module in the folder, at any depth, is pinned, so a new one fails until it joins a write census |
| E2 | The refund reads never ran inside a logged transaction | The same fix as A1 |
| E3 | The route's run tags on its entries were checked in part | The read's, the step's, a failed step's and a lost read's run tags checked whole (the refuter asked for the failures too) |
| E4 | A lost save's failure entry had no row for the checks it carries | Rows for the 500 path and, after the refuter, the 409 path |
| E5 | The new switch-off row alone is not the guard for the builder-path open | Recorded (as B1) |
| E6 | The static census checks only that the first argument is spelled `tx`; a nested transaction passes it | Recorded: the dynamic one-transaction row is the guard |
| E7 | The test-only exemption's planted pair did not pin the rule | A planted lowercase client module, `latest.jsx`, must be reported |
| E8 | The allowlist note named two of the four gap cases | It names every gap and every value the store refuses |

## What the census still cannot see (recorded, not fixed)

- **A writer called by a computed member**, `store['failStep'](db, …)`. The census reads names, not values. It is the
  evasive class; nothing in the code does it, and the refuter asked for it to be named as a limit.
- **A nested transaction whose parameter is also named `tx`** (E6). The static row passes it; the dynamic row (one
  transaction per writer call) fails it.
- **The Q-E row alone** (B1, E5). With the switch off every form request is refused at the gate, so the row sees
  reads only; the questionsOff and universeOff goldens and the route census see a write.
- **The `prompt_too_large` failure's run tags at the route.** No route test can make a prompt too large; the store-level
  row runs that failure (refunded) under the order rule, and `model.test.js` pins the builder.
- **Other suites on the shared doubles** still allow a read after a write; only the event tests wrap them.
