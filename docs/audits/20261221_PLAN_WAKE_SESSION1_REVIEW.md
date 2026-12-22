# Beta task 3.1, what wakes research: session 1's review record (BUILD_RULES §2)

Date: Monday 21 Dec 2026, US Central. Branch `claude/plan-wake`. The build record is
`docs/audits/20261221_PLAN_WAKE_SESSION1_BUILD.md`; this record holds the review's findings, the verdict on each and
what was done.

## How the review ran

Four lenses read the build at commit `0c4b545be`, each on its own snapshot (a `git archive` of the commit with a
`node_modules` link), each briefed with the go and the build prompt word for word, never with the builder's summary of
them. Each finding needed a repro: a row the lens ran in its snapshot.

| Lens | What it read for | Found |
|---|---|---|
| A, the letter | each ruling R-1 to R-14 against the code and rows | 2 MAJOR, 5 MINOR, 5 NIT |
| B, the repository | censuses, guards, the form's answers, the build, lint | 1 BLOCKER, 1 NIT |
| C, session 2's contract | the read contract, the writes, the summary, the `check_ran` shape | 2 MAJOR, 7 MINOR, 3 NIT |
| D, the edges | the calendar, malformed input, orders of nights, scale | 1 MAJOR, 8 MINOR, 6 NIT |

The builder fixed what the lenses confirmed in commit `78b5bbc20`. Then two more passes ran on snapshots of that commit:
a REFUTER, told to doubt every claimed fix and to hunt for defects the fix round made; and lens E (test integrity,
mutating), alone, planting bugs and judging which rows hold. The builder's own battery of planted bugs was re-cut for the
fixed code; after the review it holds 107 plants. On the final code, 106 are killed and one is equivalent (build
record §8).

The refuter found the fix round sound on every claim it could test, and one defect the fix round had not reached (N-1,
also present before it). Lens E found that most of the fixed code's edges had no row: 34 of its 38 plants survived, and
one row held to the letter found a defect (E-2). The builder fixed both in commits `017242b95` (lens E) and `68a9eb89d`
(the refuter), and re-ran the refuter's fuzz on the final code (below). Every row the review asked for is shipped, in
`rules.guards.test.js` and beside the rows it extends.

## The findings, and what was done

"Fixed" names the row that now holds it and the plant that the row turns red. "Question" means the build follows one
reading of the go and the build record's §4 asks the founder.

### Lens A, the letter

| Id | Grade | Finding | Done |
|---|---|---|---|
| A-1 | MAJOR | An open earnings wake not yet answered, whose date moved earlier into the past, was withdrawn `date_moved`, and the moved report was never checked (the withdrawn wake counted as "a check since") | Fixed: only a heads-up is withdrawn for its date; a check since counts open or closed wakes, never withdrawn ones. Row "A-1, D-3"; plant M41. Question: build record §4 item 12 |
| A-2 | MAJOR | R-4's "once per period" broken: two dates of one period listed together made two re-wakes the same night; a reinstated wake skipped the test | Fixed: the test runs on make, open and reinstate, on the night's final states. Rows "D-1", "A-2, D-1"; plants M42, M43. Question: §4 item 13 |
| A-3 | MINOR | A first check made by another reason's check (a heads-up withdrawn `checked_since`) was not counted: three checks for one period | Fixed: such a heads-up is answered, its check night the check's. Row "A-3"; plant M45 |
| A-4 | MINOR | An ended plan of a non-admitted owner had its wakes withdrawn and its request closed, against R-10's "writes nothing" | Fixed: admission first. Row "A-4"; plant M46. Question: §4 item 14 |
| A-5 | MINOR | A `peer_left_out` withdrawal stored neither the link ids nor why | Fixed: `detail.left`. §4 item 18 |
| A-6 | MINOR | Withdrawals carried no facts; `checked_since` did not name the check | Fixed: `detail`, `checkedBy`. Rows "date_gone", "checked_since"; plant M60 |
| A-7 | MINOR | `nextCheckAfterCheck` never applied R-3's unknown list | Fixed with C-2. Row "R-3: a symbol on the unknown list"; plant M54 |
| A-8 | NIT | The 4.33 depends on where the made-up report dates fall | Measured: 4.33 to 4.67 (build record §7) |
| A-9 | NIT | (a) "spent" refused a re-wake exactly 10 sessions on; (b) a re-wake withdrawn the same night counted as spent | (a) Fixed: strictly inside 10 sessions. (b) Fixed with D-2; plant M44 |
| A-10 | NIT | `nextPossible` ignored an open request on a later session | Fixed. Row "A-10"; plant M62 |
| A-11 | NIT | A closed request carried no rule version | Fixed. Rows in `requests.test.js` and "C-9, A-11"; plant M59 |
| A-12 | NIT | Undisclosed: the withdrawal codes `checked_since`, `past_catch_up`, `peer_left_out`; reinstatement; a map item with research beside it always counts | Disclosed: §3 (R-1, R-2, R-7) and §4 items 16 to 18 |

### Lens B, the repository

| Id | Grade | Finding | Done |
|---|---|---|---|
| B-1 | BLOCKER | `planWakes/peers.js` imported `peerMap.js` and `peerMapData.js`, and `rules.js` imported `peerMapData.js`: three rows of the peer map's census turned red, so the full suite and CI would fail | Fixed: the peer map is handed in; nothing in `planWakes/` imports it (a boundary row in `model.test.js`); a night with no readable map is refused. The census passes. Plants M47, M65. Question for session 2: §4 item 11 |
| B-2 | NIT | The rows "the form's answers stay the same" compared `nextCheckOf` with the helper it calls: they could not fail | Fixed: hand-counted literals. They are not cited as R-4 (1) evidence; that is `formSchedule.test.js` untouched, the differential and the six sittings |

Lens B found sound: `nextCheckOf` (4,518 cases) and `readEarningsDates` (8,000 cases) answer byte for byte as on main;
the admission parity widened to 48 rows, all equal; the other censuses (the invited list, the event record's store pins,
the protected stores scan, the flag guard, …) pass; the ten census failures on Windows name no file of the branch and
are the known Windows-only reds; no new CSS from Tailwind's scan; eslint clean.

### Lens C, session 2's contract

| Id | Grade | Finding | Done |
|---|---|---|---|
| C-1 | MAJOR | `opened.nightCloseIso` is the close of the night a wake opened: a wake retried later, or one check answering wakes of several nights, gives no single attempt for `check_ran` | Fixed: each woken answer carries the night's close; the attempt is the night the check runs (build record §9). Plant M61 |
| C-2 | MAJOR | `nextCheckAfterCheck` took one all-or-nothing answer: a symbol not read became "no report" | Fixed: per symbol, `notRead`, `partial`. Rows in `intervals.test.js`; plant M54 |
| C-3 | MINOR | A withdrawal or a reinstatement stored nothing of the read; a new date beyond the look-ahead was stored nowhere | Fixed: `detail.answer` holds every report as read; a reinstatement carries its facts |
| C-4 | MINOR | No write was conditioned on the plan's `rev` | Fixed: every write names `planId` and `planRev`; session 2 applies them only while the rev holds (§4 item 22). Plant M48 |
| C-5 | MINOR | A plan handed in twice was decided twice | Fixed: once, on its highest rev. Row "C-5, D-5, D-11"; plant M49 |
| C-6 | MINOR | The history read whole documents, and 63 sessions of every kind | Fixed: earnings wakes 63 sessions, others the read's window; `WAKE_FIELDS_READ`; the replay reads through it and decides the same. Plant M58 |
| C-7 | MINOR | The summary mixed the night's state with this run's changes | Fixed: `changes` apart. Row "the summary carries counts" (a second run decides the same, `changes` empty) |
| C-8 | MINOR | `rewakeOf` depended on input order on a tie | Fixed: stored wakes by id; ties by wake id |
| C-9 | NIT | A request id reused after the recent list dropped it found the old closed wake | Fixed: the key is `{ requestId, session }`. Plant M55 |
| C-10 | NIT | The schema id is in the wake id's hash | Disclosed: §4 item 21 |
| C-11 | NIT | The contract did not say which request records to hand in, nor the order of writes | Fixed: the `rules.js` header says both |
| C-12 | MINOR | A vendor date that fits the pattern but is not a day (2026-12-32) threw for the whole night | Fixed: real calendar days only, in the reader and the rules. Rows in `earnings.test.js`; plant M63 |

Lens C found sound: `PLAN_FIELDS_READ` exact; the read contract complete; the `from` states catch the races they cover;
the ids; rule 8; the summary names no one; the facts on creates; the `check_ran` shape fits.

### Lens D, the edges

| Id | Grade | Finding | Done |
|---|---|---|---|
| D-1 | MAJOR | R-4 checked only at creation: a date moved 17 → 16 → 17 → 18 paid three checks for one period | Fixed with A-2. Row "D-1" (two checks, then spent); plants M42, M43 (M43 survived the last battery: two rows were added for it, build record §8) |
| D-2 | MINOR | A re-wake withdrawn the same night still counted as spent: the real report a night late | Fixed: withdrawals first, final states. Row "D-2"; plant M44 |
| D-3 | MINOR | An open wake withdrawn on a date move; its open night still counted as a check since | Fixed with A-1 |
| D-4 | MINOR | Any status other than `following` taken as ended; after that, `check_date_not_moved` for good | Fixed: only `ended` ends; other statuses `plan_status_unreadable`; only a closed check-date wake is "not moved". Rows "not judged", "D-4"; plants M50, M51. Question: §4 item 15 |
| D-5 | MINOR | Plans not deduplicated | Fixed with C-5 |
| D-6 | MINOR | The first batch answer won: a failed batch before its retry made the symbol failed | Fixed: a read in any batch wins. Row in `earnings.test.js`; plant M53 |
| D-7 | MINOR | `nextCheckAfterCheck` read the shapes 3.2 holds as "no report"; `GEF-B` trusted | Fixed with C-2 |
| D-8 | MINOR | One malformed document threw for the whole night | Fixed: counted, not used. Row "D-8"; plant M57 |
| D-9 | MINOR | A heads-up whose symbol is no longer read stayed scheduled forever | Fixed: withdrawn `past_catch_up` past the window. Row "D-9"; plant M52, equivalent once D-9 was held to R-7's letter (M69 holds it now; build record §8). Question: §4 item 17 |
| D-10 | NIT | A report up to 5 sessions before the plan existed wakes a paid late check on its first night | R-7's letter; a cost question for the founder (build record §9) |
| D-11 | NIT | A plan with no id skipped in silence | Fixed: counted. Plant M64 |
| D-12 | NIT | The calendar's ends | Left: build record §12 |
| D-13 | NIT | Order-dependent ties | Fixed with C-8 |
| D-14 | NIT | A weekend report whose due session is exactly the fifth back is outside the window by its date | Left: build record §12 |
| D-15 | NIT | A request time with no time of day reads as UTC midnight | Left: nothing calls it yet; build record §12 |

Lens D found sound: the night's close across the clock changes and on half days; a request's session at New York's
midnight; holidays and weekends; two periods or two timings on one date give null; a stock listed as its own peer counts
once; plans in any order decide the same; frozen input; the earnings reader; the request limits; 5,000 plans in about
15 seconds on a first night.

## The refuter, on `78b5bbc20`

The refuter was told to doubt each fix and to hunt for defects the fix round made. It re-ran every lens's repro, wrote
38 rows of its own, and fuzzed the rules: 470 random walks of 30 nights each. In each walk AAA's date moves, fails,
vanishes or is listed twice, its period is P, none, flipping or two periods, task 3.2 answers on random nights or a night
late, and the check date moves with each check. Every night it held the read contract (every id looked up is named;
the masked read decides the same), a shuffled store, frozen input, and a re-run of the night (no writes, the same
decision). None of these hard checks fired. Its verdict: nothing blocks. Every confirmed finding of lenses A to D is
fixed, except three it found only partly fixed and six left by plan.

| Id | Status on `78b5bbc20` | Done |
|---|---|---|
| A-1, A-2, A-3, A-4, A-6, A-7, A-9, A-10, A-11, B-1, B-2, C-2 to C-9, C-11, C-12, D-1 to D-6, D-8, D-11, D-13 | Fixed, each re-run from its repro | — |
| A-5 | Partly: a left-out peer is named in its withdrawal, but on a night with no wake it is stored nowhere (the answer and a count only) | Disclosed: build record §4, item 18, a question for session 2 |
| C-1 | Partly: the stored wake keeps the close of the night it opened; only the night's answer has tonight's | The record's line for 3.2 corrected: 3.2 takes its own night's close, `nightCloseIsoOf` (§9) |
| D-7 | Partly: `nextCheckAfterCheck` dropped peers.js's own entries (objects) and an empty list as "no report" | Fixed in `68a9eb89d`: entries read as their symbols; an unreadable list is refused `symbols_unreadable`. Rows in `intervals.test.js`; plants M71 to M73 |
| D-9 | Fixed as a reading of R-7 that needs disclosure | The advisor's review held it to R-7's letter ("A failed read withdraws nothing"): reverted in `68a9eb89d`. Read, a heads-up past the window is withdrawn; not read, it stays and is no longer named as a possible night. The calendar reading is now §4 item 17's question. Plants M69, M70 |
| A-8, C-10, D-10, D-12, D-14, D-15 | Left, by plan | Disclosed (§4, §9, §12) |
| **N-1** (MINOR, new, also before the fix round) | R-4: the period read as P, then none, then P again gave **three** paid checks for one period: a re-wake of another period was never counted against P | Fixed in `68a9eb89d`: a re-wake joins the report it repeats, whatever its period (§4, item 28). The refuter's walk ships held to the letter (two checks, then spent), with its controls; plant M67 |
| **N-2** (NIT, new) | A re-run of a night wrote nothing but could name a different suppression code (`earnings_rewake_spent` for `earnings_already_checked`) | Fixed in `68a9eb89d`: the first check is judged before the re-wake budget (§4, item 29). The refuter's row ships asserting the re-run's answer equal; plant M68 |
| N-3 (NIT, new) | A stored wake in a state the rules do not know is silently not woken | Left for session 2's reader, which validates states on read (§12) |
| N-4 (NIT, new) | `past_catch_up` compares the report's date, not its session | Folded into D-14 (§12) |
| A-12 | Not verifiable (the build record was not in its snapshot) | — |

The refuter also confirmed lens B's census note for session 2: the job needs every link id on the record, which
`peerMap.js` does not export today. It is added to the build record's §4, item 11.

### The fuzz on the final code

E-2 loosened what counts as a spent re-wake and N-1 tightened it, and the refuter's fuzz had seen neither. The builder
re-ran it, unchanged but for one more tally (more than two of AAA's checks when its period flips between P and none), on
`68a9eb89d`: 40 seeds in each of 8 modes (period P, none, flipping, or two periods P and Q; task 3.2 on random nights,
or a night late), 320 walks of 30 nights.

- **The hard checks** (the read contract, a shuffled store, frozen input, a re-run that writes or decides differently):
  none fired, in any mode.
- **A re-run's suppression code** (N-2): never differed. On `017242b95` the same walks show it twice (none, random and
  late).
- **R-4's cap:** period P, never more than two of AAA's checks; flipping, never more than two; a re-wake only after the
  first check ran before the new date; the final report always covered.
- **One tally, allowed by the letter:** in one walk with two periods, two re-wakes fell within ten sessions, one of P
  (15 Dec, repeating 11 Dec) and one of Q (28 Dec, repeating 17 Dec). R-4 allows one re-wake per fiscal period; the
  tally's ten-session test does not look at the period. The refuter reached the same reading of the same case.

## Lens E, test integrity, on `78b5bbc20`

Lens E planted 38 bugs, one at a time, in its own snapshot, restoring each byte for byte (SHA-256) before the next. The
shipped rows killed 4. **34 survived**: the tests were green under each. None was an equivalent mutant: lens E wrote a
probe row for each that passes on the code as built and goes red under its plant. One more row, held to R-4's letter
rather than to the code, went red on the code as built: a defect. Lens E recomputed all 22 of the replay's plans by hand
from the calendar's holiday table; every hand-written night matched.

| Id | Grade | Finding | Done |
|---|---|---|---|
| E-1 | MAJOR | No row guarded the night's summary: 9 plants on its counts survived (rule 9 and R-10: "counted in the summary") | Fixed: a replay row holds the summary to the night's answers, count by count, on all 221 nights, and is held not vacuous; a row per count in `rules.guards.test.js` |
| E-2 | MINOR, a defect | Two heads-ups of one period answered by ONE check (`checked_since`, the same `checkedBy`) counted as two first checks, so the moved date's one re-wake, which R-4 allows, was refused `earnings_rewake_spent` | Fixed in `017242b95`: first checks are counted by the night their check ran (one check a plan a night), every owed one as the one check to come. Lens E's letter row is shipped; plant M66 (the old count) turns it red |
| E-3 | MINOR | R-7's catch-up edge (exactly 5 sessions back) was unguarded: a report on the edge dropped, a check on the edge not seen | Rows E21, E22, E30 |
| E-4 | MINOR | A late reinstatement (a date moved away, then back after its night) was unguarded | Rows E12, E13 |
| E-5 | MINOR | Facts and traces beyond the rebuild were unguarded: the left-out peers in the facts, an opened heads-up's `nightCloseIso`, the request's time, the read's window, the `peer_left_out` detail, a request wake's `late` | Rows E07, E10, E11, E28, E29, E36 |
| E-6 | MINOR | R-4 (2)'s "never guessed" for disagreeing rows was unguarded, in the rules and in the reader | Rows E19, E35; the reader's row in `formMarket.withReports.test.js` (E34) |
| E-7 | MINOR | R-3's partial night finished by its second run was never played | Row E20 |
| E-8 | MINOR | An ended plan's OPEN wake's withdrawal was unguarded (the row's input had none) | Row E27 |
| E-9 | MINOR | Another player's request record was not guarded against | Row E09 |
| E-10 | MINOR | `PLAN_FIELDS_READ` was a pinned constant: no row decided on a plan cut to it | Row E37; the replay's contract decision now reads every plan through the mask |
| E-11 | NIT | The moved-date trace's choice (same period, then nearest, then earlier) was unguarded | Rows E17, E18 |
| E-12 | NIT | R-4's no-period ten-session edges were held only by the constant | Rows E14, E15 |
| E-13 | NIT | Two unit guards equivalent through today's pipeline | Rows E32, E33 |

The stronger re-run row (every field of every answer, not only its outcome) found one more thing: an ended plan's answer
listed the wakes that run withdrew, so a second run of the night answered differently. The list is the run's change, in
its writes and `changes`; the answer is now the night's, the same on every run (`017242b95`).

Rows lens E judged weak, and what was done: the replay's `Object.isFrozen` check could not fail (replaced: the input is
the same after the decision as before it); the re-run row compared only outcomes (now every field); the read-contract
row cannot see a defect present in both of its runs (the summary row and the guard rows now cover what it cannot); the
"32 nights, printed" row is a print row (its one count is held elsewhere). The battery (build record §8) carries all 34
of lens E's plants with the builder's 73.
