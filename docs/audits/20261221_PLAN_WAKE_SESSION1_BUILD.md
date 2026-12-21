# Beta task 3.1, what wakes research: session 1's build record (the rules, pure)

Date: Monday 21 Dec 2026, US Central. Branch `claude/plan-wake`, cut from main at `e4d3f072a` (the merge of pull
request 1202, the nightly prices switch). The founder's go for session 1 ("Task 3.1, what wakes research: Phase 0
accepted, the rulings, and 'go' for session 1", 21 Dec 2026) accepted Phase 0 and ruled R-1 to R-14; pasting it was
Flash's approval of R-7.

The commits, oldest first: `4b3bc63bc` the rules, the intervals, the request model and the three shared additions;
`75ebe23d7` and `0c4b545be` replay rows; `78b5bbc20` the review's fixes (lenses A to D); `017242b95` lens E's fixes and
rows; `68a9eb89d` the refuter's fixes, after which no code changed; `8b65175d1` two rows for the battery's one surviving
plant (tests only, §8); then these two records; a merge of main at `f80aa9163` (pull request 1204:
`.claude/settings.json` and two lines of `CLAUDE.md`; it touches no file of this branch); and the suite's result in §1
and §8.

No model call, no search, no network, no vendor call, no read of the live database: $0. The earnings read is injected
in every test. No store, no handler, no schedule entry, no change to `vercel.json`, the rules file or the allowlist: those
are session 2's, and session 2 waits for `api/_utils/cronSecretAuth.js` on main (it is not there today).

Each claim is marked VERIFIED (a row, a command or a count shown here checked it) or ASSUMED (read and not run).

## 1. The verdict first

| Check | Result |
|---|---|
| Session 1 built | Yes: the rules, the intervals, the request model, the replay with the go's six additions, and the three pure shared additions (R-13). No store, no handler, no schedule entry |
| The number first (§7) | A plan with three peers: **4.33 to 4.67** wakes (paid checks) per 21 sessions; with none: **4.33**. At five followed plans and about $3 per player per month, one check can cost at most about **$0.13 to $0.14** |
| The full suite (Linux, the merge with main `f0e2de84a`) | **Exit 0.** Test files: 1883 passed, 16 skipped (1899). Rows: 47816 passed, 231 skipped (48047). §8 |
| The switch-off check | Not in session 1: there is no job and no switch yet (session 2) |
| No plan changed, no event written | VERIFIED: the decision writes only wake documents and request records, on every replayed night (replay row "rule 5"; plants M09, M10); `planWakes/` imports nothing from `ideaEvents/` or `ideaPlans/`, and neither changes (§8) |
| The allowlist diff, whole | Empty: session 1 adds no write site (`compositionProtectedStoresAllowlist.json` unchanged) |
| The rules diff, whole | Empty: `firestore.rules` unchanged |
| The schedule entry | None: `vercel.json` unchanged (R-5's entry is session 2's) |
| The pull request | A draft titled "Hold: …"; its link is in the final report |
| Session 2 | Waits: `api/_utils/cronSecretAuth.js` is still not on main (checked against `origin/main` at `f80aa9163`) |

## 2. What was built

### The rules: `api/_utils/planWakes/` (new; pure: no clock, no store, no network)

| File | What it holds | Rulings |
|---|---|---|
| `model.js` | The rule version `plan-wake/1`; the reasons, states and codes; `wakeIdOf` (a SHA-256 of the schema, the plan, the reason and the reason's key, as the event record derives its ids); the sessions on the calendar of record (`dueSessionOf`, `sessionBefore`, `sessionAheadOf`, `nightRefusalOf`, `nightCloseIsoOf`) | R-10, R-12, R-14 |
| `peers.js` | `countedSymbolsOf(plan, { peerMap })`: which symbols count on a night, and the map peers left out with their link ids and why; `peerMapOf`: the peer map as the caller hands it in (every link id on the live record, and the ids of `peerMapLinksDueOf(night)`). Nothing in `planWakes/` imports the map or its reader (§4, item 11) | R-1, R-2 |
| `earnings.js` | The read's window (5 sessions back, 15 ahead), batches of 30, one answer per symbol (read, failed or unknown), the provisional unknown list | R-3, R-7 |
| `intervals.js` | The interval table (5 sessions for follow, hold and trade; 1 while strained) and `nextCheckAfterCheck`, for task 3.2 to call | R-8 |
| `requests.js` | "Check now": the record, the limits, the five refusal codes (codes only) | R-9 |
| `rules.js` | `decideNight`: the decision for one night, its writes and its summary; `wakeIdsToReadOf`: the ids session 2 reads by id; `PLAN_FIELDS_READ` and `WAKE_FIELDS_READ`: the field masks of the plan read and of the wake reads by state and history | all |

### The three shared additions (pure)

- `api/_utils/sharedResearch/gate.js`: `researchFormAdmissionOf(uid)` answers `'owner'`, `'invited'` or null, built
  only from the gate's existing functions in the route's order (R-11). The route does not call it; the route file is
  not changed. The notice is not read.
- `api/_utils/sharedResearch/formSchedule.js`: the form's earnings loop moved, unchanged, out of `nextCheckOf` into
  the exported `earningsWithinOf`, which `nextCheckAfterCheck` also calls (R-8, under R-4's first condition).
- `api/_utils/sharedResearch/formMarket.js`: `readEarningsDates` gains `withReports`. Only when it is `true` does the
  answer also carry `reports`: each report's date, its timing as the vendor states it or null, and its fiscal period
  (the row's `date`) or null (R-4). Without it the answer is exactly as before, and `dates` is the same either way.

## 3. The rules as built, ruling by ruling

Each line names where the ruling lives and the rows that hold it. "Plant" names a planted bug of the battery (§8) that
the rows turn red.

| Ruling | As built | Held by |
|---|---|---|
| R-1 | `peers.js` `countedSymbolsOf`: the stock, then `research.fields.peers.items`, then `known` entries of kind `peer`, each symbol once (the first wins); `dropped` is never read; a research peer (or a map item with the agent's research beside it) always counts | `peers.test.js`; plant M11 |
| R-2 | A map-only peer counts while one of its own link ids (`linkId`, any of `otherLinkIds`, or a `known` map entry's `source.linkId`) is on the live record and not in `peerMapLinksDueOf(night)`. The caller hands both in (`peerMap: { linkIds, dueLinkIds }`); the rules never read the map (§4, item 11). A night with no readable map is refused `peer_map_unreadable`; a plan naming a link id with no map is `peers_unreadable` (`peer_map`). Left out: named with its link ids and `link_gone` or `link_due`, in the night's facts and the plan's answer; a heads-up of a left-out peer is withdrawn `peer_left_out`, the withdrawal naming the left-out entry. Only the plan's own link ids are read, so a peer added to the map later never counts | `peers.test.js` (the due ids come from `peerMapLinksDueOf` itself); replay plans `k` (a link expiring mid-run) and `k2` (a live other link keeps the peer; a `known` map peer whose link is gone); plants M12, M13, M34, M47, M65 |
| R-3 | `earnings.js`: the window is 5 sessions back to 15 ahead of the night (`earningsWindowOf`); batches of 30 (`earningsBatchesOf`); each symbol answers `read`, `failed` (its batch failed, or it was not handed in: `not_read`) or `unknown` (the named list, `vendor_code_unknown`; or a dotted symbol, `symbol_with_dot`, §4). A symbol read in any batch is read: a failed batch before its retry never hides the retry. A report date or period that is not a real calendar day makes the symbol unreadable, never "no report". A partial night is the caller's (session 2: the second run reads only the symbols the first did not) | `earnings.test.js`, `rules.test.js` (not read); plants M02, M03, M14, M17, M53, M63 |
| R-4 (1) | `formMarket.readEarningsDates` answers exactly as before unless `withReports: true`; `dates` is the same either way. `formSchedule.nextCheckOf` calls the moved loop `earningsWithinOf` and answers the same. The form's tests pass untouched; the six sittings replay the same (§8) | `formMarket.test.js`, `formSchedule.test.js` (untouched), `formMarket.withReports.test.js`, `formSchedule.earningsWithin.test.js`; plants M29, M31 |
| R-4 (2) | The timing is the vendor's `before_after_market` as it comes, or null when empty; the period is the row's `date` when it is a calendar day, or null. Two rows of one date that disagree keep each row and agree on null | `formMarket.withReports.test.js`; plant M30 |
| R-4 (3) | The key is `{ symbol, date }`. R-4's test (`rules.js` `rewakeTest`) runs whenever an earnings wake would be made, opened or reinstated, on the plan's wakes as they stand after that night's earlier writes. "The same report" is the symbol's wakes of the same fiscal period; with no period, those with no period due within 10 sessions. A re-wake belongs to the report it repeats, whatever its own period: a wake whose `rewakeOf` names one of them joins them (§4, item 28). Its first check is the earliest of them answered: opened, or a heads-up withdrawn `checked_since` (its check night is that check's). Checks are counted by the night they ran, so two wakes one check answered are one check (§4, item 26). No first check and no re-wake: a first wake. The first check answering this report, still owed while this one opens or run on or after its session: `earnings_already_checked`, judged first (§4, item 29); on its night a heads-up so refused is withdrawn with that code. Else a re-wake not withdrawn, or two checks: `earnings_rewake_spent`. Else the first check ran before the new date's session: the one re-wake (`rewakeOf` names the first); or it is not yet run and this is a heads-up, which may wait, naming it. With no period: at most one re-wake per plan and symbol in any 10 sessions (two re-wakes exactly 10 sessions apart are allowed: no 10 sessions hold both) | `rules.test.js` (the R-4 rows and the review's rows A-2, A-3, D-1, D-2); `rules.guards.test.js` (lens E's rows E14 to E16, its row held to the letter, the refuter's N-1 and N-2 rows, and the two rows "R-4 runs on reinstatement"); replay plans `l` (with a period) and `m` (without); plants M18, M19, M20, M42, M43, M44, M45, M66, M67, M68, E14, E15, E16 |
| R-5 | Session 2 (the schedule entry) | — |
| R-6 | Every code the go accepted, `check_date_not_moved` included (`model.js` `NOT_JUDGED_CODES`, `NOT_WOKEN_CODES`). Only a check-date wake task 3.2 CLOSED means "not moved"; one a past run withdrew is reinstated, open | `rules.test.js`; plants M26, M51 |
| R-7 | Inside the next 3 sessions a report is a `scheduled` wake (free); it opens on the night of its session; a report up to 5 sessions back with no check since (a stored wake of the plan opened on an earlier night, on or after the report's session) is opened `late`; a moved date withdraws the old heads-up `date_moved` naming the new wake's id, a vanished one `date_gone`, each withdrawal carrying the answer as read and the window; an OPEN wake is never withdrawn for its date (§4, item 12); a failed read wakes nothing by earnings and withdraws nothing; a heads-up past the read's window is withdrawn `past_catch_up` when its symbol is read, and while it is not read it stays, no longer named as a possible night (§4, item 17) | `rules.test.js`; `rules.guards.test.js` (lens E's catch-up edge and late reinstatement rows); replay plans `c` (a peer), `d` (earlier, later, gone), `e1` (the failed night, then late), `h`; plants M01, M15, M16, M35, M39, M41, M56, M60, M69, M70, E12, E13, E21, E22, E30 (M52 is equivalent on the final code, §8) |
| R-8 | `intervals.js`: 5 sessions for follow, hold and trade, 1 while `health.state` is `strained`; `nextCheckAfterCheck` takes the earlier of the next report and the interval (a tie reads as earnings); it takes symbols or peers.js's `counted` entries and refuses a list it cannot read, `symbols_unreadable` (§4, item 30). No `FORM_*` constant is imported (a census row). Every answer carries the rule version | `intervals.test.js`, `model.test.js`; replay plan `j` (strained, across Thanksgiving); plants M21, M22, M71, M72, M73 |
| R-9 | `requests.js`: the record (one per plan), the limits (one open at a time; 5 sessions between; at most 10 kept) and the refusal codes. In `rules.js` a due request is its own wake (keyed by its id and session), or joins the night's wake; a plan that ended with one open: the request is closed `plan_ended` and no wake opened. A closed request carries the rule version that closed it. A record whose open request has no id or no session is counted (`requestsUnreadable`) and not used | `requests.test.js`, `rules.test.js`; replay plans `g` (quiet night, woken night, too close), `n` (open when the plan ends), `p3`; plants M23, M24, M40, M55, M57, M59, M62 |
| R-10 | The writes are wake documents (one per reason key, a derived id) and request records, each naming the plan and the `rev` it was decided on; the night's counts are the summary (no ids), split into the night as decided and this run's own `changes`. A plan the rules cannot judge is one `not_judged` document keyed by its code, written once, never opened; a status neither `following` nor `ended` is not judged, `plan_status_unreadable` (§4, item 15). Not due and not admitted: counted, nothing written; admission is decided first, so a non-admitted owner's ended plan gets nothing written either (§4, item 14). A plan handed in twice is decided once (its highest `rev`); a plan with no id is counted | `rules.test.js`; replay plans `p1` to `p4` (not judged), `i` (not admitted); plants M25, M09, M46, M48, M49, M50, M64 |
| R-11 | `gate.js` `researchFormAdmissionOf`, from the gate's own functions in the route's order; a parity test drives the route's plan action under every switch setting (mode × form switch × invited list × seven kinds of player) and holds the function to the route's answer | `shared-research.planAdmission.route.test.js`; plants M27, M28 |
| R-12 | `wakeIdOf` throws for `unusual_move`; nothing makes one | `model.test.js`; plant M36 |
| R-13 | This session: the rules, the intervals, the request model, the replay, the three pure additions | — |
| R-14 | §5 above. Each woken plan's answer carries the night's close (`nightCloseIso`) | `rules.test.js`, `model.test.js`; plants M32, M61 |

The six bugs the prompt's section 3.4 names, and the plants that make them: a failed earnings read taken as "nobody
reports" (M01, M02, M03); a wake written twice (M04); a non-admitted player's plan woken (M07, M46); a wake with no reason
(M08); a past night's decision changed by a newer rule version (M05, M06); a plan changed by the job (M09, M10).

## 4. What differs from the go, and what the go left open

Each is a choice this session made where the go's words did not settle it. Each is a question for the founder; none is
built past the go's letter where the letter is clear.

1. **An ended plan's wakes.** R-9 says the job closes an ended plan's open request as `plan_ended` and opens no wake.
   The build also withdraws the plan's `scheduled` and `open` wakes, `plan_ended`, so no heads-up of an ended plan
   later opens and no check is paid for it. Nothing else of the plan is touched. (Replay plans `h`, `n`; plant M37.)
2. **An open request of a plan that is `not_judged`** is left open and counted as waiting (`summary.requestsWaiting`),
   not closed: the go names no outcome for it, and `CHECK_REQUEST_OUTCOMES` (`requests.js`) holds only `woken` and `plan_ended`. In the
   replay, plan `p3`'s request `req-p3` waits to the end. The player would see the request stay open; whether it should
   close with a new outcome is a question.
3. **A symbol written with a dot** (`BRK.B`) answers `unknown`, `symbol_with_dot`, beside R-3's named list. The vendor
   reader asks for `BRK-B.US` and matches the rows back to `BRK-B`, never `BRK.B` (`formMarket.js`, unchanged), so a
   dotted symbol always reads as "no report"; reading it as `unknown` keeps that from being taken for an answer. No plan
   stores a dotted symbol today: the form resolves its stock and peers through the universe, which has none. It is a
   guard that does not fire today.
4. **The stored history read is 63 sessions** (`WAKE_HISTORY_SESSIONS`, a fiscal quarter). R-4's "at most once per
   symbol and fiscal period" holds for a date that moves up to a quarter after its first check; a date that moves
   further is woken as new. The read contract (§2, `rules.js` header) is what session 2 must read.
5. **`not_judged` documents are keyed by the code only.** A plan not judged for the same code on a later night (a
   second `check_date_not_moved`, for a later date) writes no new document; the first stays, and its `detail` names the
   first date. The night's answer and the summary still count it each night.
6. **"A check since"** (R-7's late rule) is a stored wake of the plan OPENED on an earlier night, on or after the
   report's session, open or closed; never a withdrawn one. A wake opened the same night does not count, so a second run
   of a night decides as the first did; a late report on a night the check date also opens gets its own wake, and the one
   check answers both.
7. **`replacedBy`** on a `date_moved` withdrawal is the derived id of the wake for the new date: a name, not a promise
   that the document exists (it exists only once the new date is inside the look-ahead, or is read late).
8. **The same report with no fiscal period** (R-4's third condition): a closed earnings wake of the same symbol whose
   due session is within 10 sessions of the new one.
9. **A plan whose owner is no longer admitted** keeps its stored wakes as they are: nothing withdrawn, nothing written,
   ended or not (item 14). If the owner is let back in, an open wake is still open; a heads-up whose session passed
   opens late (R-7), is withdrawn `checked_since`, or past the window `past_catch_up`.
10. **Not built here:** a re-run of a past night under a later rule version. The decision is pure and stamps its
    version; the rows hold that a newer version re-run on the same night writes nothing, and on a later night leaves
    every closed document as it is. The store's refusal to rewrite a past night is session 2's.

The review (§8) found the following; each is built as described and is a question where it reads the go.

11. **The peer map is handed in, not read (review B-1, a blocker).** R-2 names `peerMapLinksDueOf(night)` and the live
    record. The peer map's own census (`api/_utils/sharedResearch/peerMap.test.js`, "who reads the map: only the form's
    route, in its form action, after the model's turn (rules 1 and 4)", from task 1.4) allows only the form's route to
    import `peerMap.js`, and only `peerMap.js` to import `peerMapData.js`. A first build imported both from
    `planWakes/` and turned three of the census's rows red. Now nothing in `planWakes/` imports the map or its reader
    (a boundary row in `model.test.js` says so): the caller hands in `peerMap: { linkIds, dueLinkIds }`, and the tests
    build it by calling `peerMapLinksDueOf` itself (test files are outside the census). **A question for session 2:**
    its job must read the map to hand it in, which the census forbids today. R-2 sanctions the read; the census encodes
    task 1.4's rules 1 and 4. Session 2 needs the founder's word on how the census admits the job (one more named reader,
    in the job only, after no model turn), and must not edit the census without it. The job also needs every link id on
    the record, which `peerMap.js` does not export today (the census binds the route to `peerMapPeersOf` and
    `peerMapSymbolsOf`): a new export, or an equivalent, within the same word (the refuter).
12. **An open wake is never withdrawn for its date (review A-1).** R-7: "A moved or vanished date withdraws the old wake
    with a trace." The build reads "the old wake" as the heads-up (`scheduled`): an open wake's paid check is owed, and
    it answers the report wherever the date went. A first build withdrew open wakes too, and a report whose date moved
    earlier while its wake waited for 3.2 was then never checked. R-4 treats a fired wake as the first check of its
    period, which this reading keeps. A question: confirm the reading.
13. **R-4's test runs at every way a wake opens (review A-2, D-1, D-2).** A first build tested only a new wake; a
    heads-up opening on its night or a withdrawn wake reinstated skipped the test, and a date moved back and forth paid
    up to three checks for one period. Now the test runs on make, open and reinstate, after the night's withdrawals. Two
    dates listed at once for one fiscal period: the second is the period's one re-wake (two paid checks at most), and
    only when the first check ran before it; a third is `earnings_rewake_spent` (the refuter, A-2). A question: confirm
    that two dates listed at once count as a move.
14. **Admission is decided first (review A-4).** R-10: "A plan that is simply not due, or whose owner is not admitted, is
    counted in the summary and writes nothing." R-9: "when a plan ends with a request open, the job closes the request as
    `plan_ended`." For an ended plan whose owner is no longer admitted the two meet; the build follows R-10 and writes
    nothing: the request stays open and the wakes stay as they are. A question.
15. **A fifth not-judged code, `plan_status_unreadable` (review D-4).** The plan model has two statuses, `following` and
    `ended`. A first build took any other status (missing, `paused`, `Following`) as ended, withdrew the plan's wakes and
    closed its request, and the plan was then `check_date_not_moved` for good. Now only `ended` ends a plan; any other
    status is not judged with this code (rule 7: never guessed). R-10 lists four codes; this is a fifth. A question.
16. **New codes.** Withdrawals `earnings_already_checked` and `earnings_rewake_spent` (a heads-up R-4 refuses on its
    night, item 13); the night refusal `peer_map_unreadable` (item 11); `nextCheckAfterCheck`'s refusal
    `symbols_unreadable` (item 30).
17. **A heads-up past the read's window, its symbol not read (review D-9).** R-7: "A failed read withdraws nothing."
    A heads-up whose date fell more than 5 sessions back can never be woken late. A first build kept naming it as the
    plan's next possible night, every night, while its symbol was not read. The fix round then withdrew it
    `past_catch_up` by the calendar, whatever the read; that reading is looser than the letter, so the final build
    keeps the letter: read, the heads-up is withdrawn `past_catch_up` (carrying the read); not read, it stays as it is
    and is no longer named as a possible night. **A question:** may a heads-up past the window be withdrawn by the
    calendar alone, the read being no part of it? It would then not wait in the store for the symbol's next read.
18. **What a withdrawal carries (review A-5, A-6, C-3).** Every withdrawal carries `detail`: for a moved or vanished
    date the symbol's answer as read (all its reports, so a new date beyond the look-ahead is stored) and the window;
    for `peer_left_out` the left-out entry with its link ids and why; for `checked_since` the check that answered it
    (`checkedBy: { wakeId, night }`); for `plan_ended` the plan's rev and status; for an R-4 refusal the first wake's
    id. A reinstatement carries the night's facts and what it reinstated after. On a night with no wake, a left-out
    peer is named in the plan's answer and counted in the summary, and nowhere stored: R-10 keeps `ideaWakeNights` to
    counts (the refuter, A-5). R-2 says "named in the night's facts". **A question for session 2:** whether the night's
    stored record may name left-out peers.
19. **The read contract widened, with a field mask (review C-6).** Part 3 now reads every earnings wake opened or
    withdrawn in the last 63 sessions (a heads-up withdrawn `checked_since` can be a first check, item 13), and every
    other wake opened since the read's window began. `WAKE_FIELDS_READ` names the fields parts 2 and 3 may be read
    through; the replay reads them through it and decides the same (§6).
20. **The request's wake key is `{ requestId, session }` (review C-9)**, so an id sent again on another session is a
    new request, never an old wake. R-10 does not name the request's key.
21. **The schema id is in the wake id's hash (review C-10).** A new schema version would re-make every wake; the rule
    version is not in the hash (a newer rule version never re-makes a past night's wake).
22. **Each write names its plan and rev (review C-4).** Session 2 applies a plan's writes only while the plan's `rev` is
    the one decided on: a plan stopped, or moved by 3.2, between the read and the write gets none of that run's writes,
    and the next run decides it again. Writes come in order (a request's wake before its record), plans by id, stored
    wakes by id (review C-8, C-11, D-13).
23. **The summary is split (review C-7):** the night as decided (a later run of the same night replaces it) and
    `changes`, this run's own writes (a later run adds its own).
24. **Malformed input is counted, never thrown (review D-8, D-11):** a plan with no id, a request record whose open
    request has no id or no session. A plan handed in twice is decided once, on its highest `rev` (review C-5).
25. **The next check after a check takes the answer per symbol (review A-7, C-2, D-7).** `nextCheckAfterCheck` takes the
    night's stored `{ bySymbol }`: only a symbol read gives a date; a symbol failed, not read or on R-3's unknown list is
    named in `notRead`, and `earningsRead` says `partial` or `failed`. A first build took the form's shape, so a symbol
    not read was "no report" and `GEF-B` could set the date.
26. **R-4 counts first checks by the check, not by wake (review E-2).** One check a plan a night answers all its open
    wakes, so first checks are counted by the night they ran, and every wake still owed its check counts as the one
    check to come. A first build counted wakes: two heads-ups of one period that one check answered were two first
    checks, and the moved date's one re-wake was refused.
27. **A plan's answer is the night's (review E).** An ended plan's answer no longer lists the wakes the run withdrew:
    that is the run's change, in its writes and `changes`. Every run of a night answers every plan the same, every field
    (the replay holds it on all 221 nights; for the refuter's case, see item 29).
28. **A re-wake belongs to the report it repeats, whatever its own period (the refuter, N-1).** R-4: "at most once per
    symbol and fiscal period". A date the vendor gave with no period, re-woken as the repeat of a wake of period P, is
    P's re-wake. A first build counted re-wakes only among wakes of the same period, so the period read, lost and read
    again (P, none, P) paid three checks for one period. Now a wake whose `rewakeOf` names a wake of the report joins
    it: two checks, then `earnings_rewake_spent`.
29. **The first check is judged before the re-wake budget (the refuter, N-2).** A report the first check answered (still
    owed while this one opens, or run on or after its session) is `earnings_already_checked`, before asking whether the
    re-wake is spent. A first build asked in the other order: on a night listing two dates of one period, a re-run,
    which sees the re-wake the first run made, named the earlier date `earnings_rewake_spent` where the first run said
    `earnings_already_checked`. No write differed; the answer and the summary's count did.
30. **`nextCheckAfterCheck` refuses a list of symbols it cannot read (the refuter, D-7).** Its note named peers.js's
    `counted` entries, which are objects, and a first build dropped them as "no report". Now an entry reads as its
    symbol, and an empty list or an entry with no symbol is refused: `{ ok: false, code: 'symbols_unreadable' }`.

## 5. The notes the go asked this record to carry

- **R-1, a capped agent peer.** The form counts every agent peer for the first check date, the ones its cap of three
  leaves out included (`form.js` `nextCheckSymbolsOf`, "kept or capped out"). The plan stores a capped peer under
  `dropped`, and the wake never counts `dropped`. So a capped agent peer that set the form's first date is still
  answered by the check date (the date is the plan's own), and is not followed after it: its later reports wake
  nothing. VERIFIED (`peers.test.js`, "never dropped"; plant M11).
- **R-3, the vendor's limit.** A symbol the vendor does not know answers no rows, exactly like a symbol with no report
  in the window; the two cannot be told apart. The named unknown list (`GEF-B`, `MKC-V`, `HEI-A`) is one constant,
  `EARNINGS_UNKNOWN_SYMBOLS` in `earnings.js`, marked provisional until task 5.2. VERIFIED (`earnings.test.js`).
- **R-8, the form's stored `reviewSessions` (10) is no longer the rule.** The wake's interval is its own table
  (`intervals.js`): five sessions for every option, one while the plan is strained. It does not import
  `FORM_REVIEW_SESSIONS` or `FORM_FIRST_CHECK_SESSIONS`, and the form still stores `reviewSessions: 10` on each new
  form; that stored number is not read by anything here. VERIFIED (`model.test.js`, the boundary rows; plant M22).
- **The six-sitting replay mocks `formMarket.js`.** The free replay of the six saved sittings
  (`scripts/experiments/agent-evals/e2-research-exam/mocks.mjs`) replaces the whole vendor module, so it proves the
  form unchanged through `formSchedule.js` and `gate.js` only. R-4's first condition for `formMarket.js` itself is
  proven by its own tests, untouched and passing, and by the new rows that compare `dates` with and without
  `withReports`. VERIFIED (§8).

### R-14: the event record's list, copied word for word

Source: the event record's session 2 report, written 17 Dec 2026 at 20:22 UTC in the worktree `interesting-bun-448494`
(transcript `8385777f-22bd-43e5-b15b-f8039eca3ceb`), section "What the nightly check (stage 3) must write for a check
to be replayable". The report file itself was deleted with its scratch folder; the text below was recovered word for
word from that session's transcript.

> ## What the nightly check (stage 3) must write for a check to be replayable
>
> - **Inputs:** a saved document per check under its `checkId`, holding every input exactly as read, never refetched:
>   - each price with its date and its source (the nightly bars' row and run);
>   - earnings dates as read;
>   - any news item with its link and the time it was read.
> - **Rule and plan:** the rule as it stood, and the plan it checked:
>   - the plan id and its `rev`;
>   - the wrong-if and read-through terms from the plan's own copy;
>   - the stock.
> - **Version:** the rule's version, meaning the method and words version and, if a model is involved, the prompt's hash.
> - **Result:** the outcome code (`quiet`, `read_through`, `strained`, `wrong_if` or `data_gap`), its reason code, and the numbers it compared: the value and the line it crossed.
> - **A `check_ran` entry**, already reserved with `woke`, `outcome` and `checkId`:
>   - written by code, inside the transaction that saves the check, through the same helper, every read before every write;
>   - its attempt is the night (the ET date and run id), so a re-run of the same night builds the same id and a new night builds a new one.
> - **A check that could not run** still writes `check_ran` with outcome `data_gap`, and says what was missing.
> - **Visibility:** what a player sees of these entries, including the ids they carry, is stage 3's to rule (ruling 2).

What the wake gives that entry (R-14): each wake carries its own id (`wakeId`, for `check_ran`'s `woke`), the night it
opened and the night's close as an exact time (`opened.night`, `opened.nightCloseIso`: 4 PM ET, or 1 PM on a half
day), the plan's id and `rev` as read, the rule version, and the facts it was decided on (`facts`). VERIFIED
(`rules.test.js`, "due tonight"; `model.test.js`, the close; plant M32).

## 6. The replay (the prompt's section 3.2)

`api/_utils/planWakes/replay.test.js` walks a made-up world (`__fixtures__/replayNights.js`) night by night: 20 plans,
a made-up earnings table that changes from night to night, a made-up peer map, made-up requests and stops, over 32
sessions from Mon 16 Nov to Thu 31 Dec 2026. It crosses two holidays (Thanksgiving 26 Nov, Christmas 25 Dec), two half
days (27 Nov, 24 Dec) and every weekend between; the calendar's list of sessions is itself a row. **Every expected
night is written by hand in the fixture.** They were written before the first run, never computed by the code under
test (VERIFIED from this session's transcript). The earnings read goes through the real `readEarningsDates` with a
made-up vendor answer, in batches of 30 (`earningsBatchesOf`). After each night a stand-in for task 3.2 answers the
woken plans and moves their check date through `nextCheckAfterCheck`, the one function 3.2 will call.

| The prompt's list and the go's additions | Plan |
|---|---|
| A first check date | `a` |
| A report date that set the check date | `b` |
| A peer's report (and a peer on the provisional unknown list, whose rows never wake) | `c` |
| A report date that moves earlier, moves later, and disappears | `d` |
| An earnings read that fails for one night (night 20, 15 Dec): a report that night is woken late the next; a check date that night is still woken | `e1`, `e2` |
| A check date unanswered for three nights: one open wake that says since when | `f` |
| A request on a quiet night, on a night already woken, and two too close together | `g` |
| A plan ending mid-run (with a heads-up scheduled) | `h` |
| An owner no longer admitted | `i` |
| A map link expiring mid-run | `k` |
| A strained plan through "the next check after a check", checked at the next session, across Thanksgiving | `j` |
| A moved report date after the wake fired: one re-wake, then no more | `l` |
| A report with no fiscal period | `m` |
| A map peer kept by a live other link (and a `known` map peer whose link is gone) | `k2` |
| A plan that is `not_judged`: an unreadable date, a date past the calendar, a date not moved, unreadable peers | `p1`, `p2`, `p3`, `p4` |
| A request open when the plan ends | `n` |

What each night checks (19 rows): the plans flagged are the expected ones, night by night; the heads-ups made, the wakes
withdrawn and why, the re-wakes and the ones refused, the late wakes and since when, the peers left out, the requests
closed and the one left waiting, each against its hand-written list; a second run of the same night writes nothing and
answers the same (rule 8); the same night under a later rule version (`plan-wake/2`) writes nothing and answers the same;
the writes apply cleanly (each create is new, each update finds the state it names); the writes are wake documents and
request records only, never a plan; every wake made has a reason and can be rebuilt from its stored facts; no plan
handed in is changed; the night's summary agrees with its answers, count by count (rule 9, and R-10's "counted in the
summary"; review E-1); and the read contract: the decision given only what the contract names, parts 2 and 3 read
through the field mask `WAKE_FIELDS_READ`, is the decision given the whole store. The peer map is handed in each night as
session 2's job will hand it in: the record's link ids, and the ids `peerMapLinksDueOf(night)` answers.

The review's fix round (§4, items 11 to 25) changed no hand-written expectation: the fixture file is the same before
and after it, and every night, heads-up, withdrawal, re-wake and late wake still matches (VERIFIED: `git diff
0c4b545be 78b5bbc20 -- api/_utils/planWakes/__fixtures__/` is empty; the replay passes on `78b5bbc20`).

Then two longer walks, for the number in §7 and for the read contract: a quarter (63 sessions, to 17 Feb 2027) of two
plans, `r3` with three research peers and `r0` with none, each reporting once in the quarter, expected by hand; and a
half year (126 sessions) of the same two plans, held to the same properties only. Over the 221 nights of the three
walks, 195 nights read fewer wakes than the store held: 4473 wake reads were left out, all of them of wakes opened before
the history, and 1314 wake reads went through the field mask; every decision was the same. (A heads-up withdrawn in the
last 63 sessions is now read, §4 item 19, and no fixture is old enough for a never-opened wake to fall out of it, so that
cut is printed, not held.)

The result: **19 of 19 rows pass** (on `8b65175d1`); one earnings request a night (the made-up world's symbols fit in one batch of 30; batches past 30 are `earnings.test.js`'s rows).

## 7. The number the report leads with: wakes per plan per 21 sessions, by reason

From the quarter walk (63 sessions, written by hand; §6), with task 3.2's stand-in answering each wake the night it
opens. A wake is one paid check; one wake can carry several reasons, so the reasons add up to more than the wakes. The
free heads-ups (`scheduled`) are not counted: they cost nothing.

| Plan | Wakes (paid checks) per 21 sessions | with `check_date` | with `earnings_own` | with `earnings_peer` | with `request` |
|---|---|---|---|---|---|
| `r3`, three research peers | **4.33** (13 in 63) | 4.33 | 0.33 | 1.00 | 0 |
| `r0`, no peers | **4.33** (13 in 63) | 4.33 | 0.33 | none | 0 |

**The range (review A-8).** The 4.33 depends on where the made-up report dates fall against the five-session cadence.
With R3C reporting one or two sessions earlier (2 Feb or 1 Feb 2027 instead of 3 Feb), `r3` makes 14 checks in 63
sessions: **4.67** per 21; `r0` stays at 4.33 (VERIFIED on scratch copies of the walk, removed after; the unmoved copy
gave 4.33). So a plan with three peers makes **4.33 to 4.67** wakes per 21 sessions, a plan with none 4.33.

**What it means.** The reports did not add checks: they moved them. After each check, 3.2 sets the next one at the
earlier of five sessions and the next report of a counted symbol (`nextCheckAfterCheck`, R-8), so every report night is
already a check-date night, and the earnings reason rides on a check that was due anyway. The cost driver is the
interval: 21 sessions / 5 = 4.2, and 4.33 here (the walk's first check falls on its first night).

**The cost of one check, at five followed plans.** 5 × 4.33 to 5 × 4.67 = about 21.7 to 23.3 paid checks per 21
sessions (about a month of trading days). Against the target of about $3 per player per month, one check can cost at
most about **$0.13 to $0.14** ($3 / 23.3 to $3 / 21.7), with nothing else spent for that player that month.

**The ceilings the rules allow** (none reached in the walk):
- **Reports pulling a check early.** A report one session after a check pulls the next check four sessions early, about
  0.8 of an extra check per report at worst. With four reporting symbols a quarter (the stock and three peers), a plan
  can reach about 5.4 checks per 21 sessions.
- **"Check now".** One request per plan per 5 sessions (R-9) can add up to 4.2 checks per plan per 21 sessions when
  each lands on a quiet night: about 8.5 per plan, about 43 at five plans, about **$0.07** a check at $3.
- **A strained plan** is checked at every session while strained (R-8): 21 per 21 sessions. One plan strained all
  month takes five plans to about 38 checks (about **$0.08** a check). All five strained all month comes to 105 checks
  (about **$0.03** a check). How many strained checks may follow one another is task 3.2's question, with Astra: it is
  the largest lever on the cost.

## 8. Checks

Every check below ran on `8b65175d1` (the code as frozen at `68a9eb89d`, plus two test rows) unless the line says
otherwise. All VERIFIED: each was run, and the numbers are the run's.

| Check | Result |
|---|---|
| The full suite, Linux | On the merge with main, `f0e2de84a`: WSL, Node 20.20.2, `TZ=UTC`, 8 workers, under the suite lock, 5:18 to 5:26 PM US Central. **Exit 0.** Test files: 1883 passed, 16 skipped (1899). Rows: 47816 passed, 231 skipped (48047). The run holds every file of `planWakes/` (183 rows), the peer map's census, the protected-store scan and the route's parity test; no file failed |
| This build's rows (Windows) | `planWakes/`: 8 files, 183 rows pass. With the peer map's census, the form's schedule and market tests, the gate's tests and the route's parity test: 20 files, 447 rows pass |
| The form's own tests (R-4 (1)) | `formMarket.test.js` and `formSchedule.test.js` are untouched (`git diff e4d3f072a 8b65175d1` lists neither) and pass |
| The six saved sittings (R-4 (1)) | The free replay of the six saved sittings, on main and on the branch: **304 of 304 forms the same**, none differ, none missing (64 + 5 × 48). It ran on a branch tree whose `formSchedule.js`, `formMarket.js`, `gate.js` and `api/forge/shared-research.js` are byte for byte those of `8b65175d1` (`cmp`); nothing else the branch changes is imported outside `planWakes/` and its tests. The replay mocks `formMarket.js` whole (§5) |
| The replay | 19 of 19 rows. 195 of 221 nights read fewer wakes than the store held: 4473 wake reads left out (all of them of wakes opened before the history), and 1314 through the field mask, each night with the same decision. One vendor request a night |
| The battery of planted bugs | 107 plants: the builder's 73 (M01 to M73) and lens E's 34. On `68a9eb89d`: the control run 285 of 285 green, 105 killed, two survived. **M43** (R-4's test skipped when a withdrawn wake is reinstated) survived because a heads-up reinstated ahead of its session is tested again when it opens. Only a date back on its own night, or late, skipped the test and paid a third check. Two rows now hold both cases (`8b65175d1`). On that commit the control run is 287 of 287 green, and M43 is killed by both rows. **M52** is equivalent: the read gate R-7's letter put on the line before it (`68a9eb89d`) leaves its change nothing to change, and M69 holds that rule. Every plant was restored byte for byte, checked by SHA-256. Final: **106 of 107 killed, one equivalent** |
| The refuter's fuzz, on the final code | 40 seeds × 8 modes, 320 walks on `68a9eb89d`: no hard check fired. One `two_rewakes_within_10` (in the two-period mode): its re-wakes repeat two different periods, which the letter allows (review record) |
| Lint | `eslint api/_utils/planWakes`: no problem. `lint:gate` (the whole repository, the gate's config, no warning allowed): exit 0 |
| The build | `vite build` of main (`e4d3f072a`) and of `8b65175d1`, in one tree: 129 files each, **byte for byte the same**, maps included. Control: two Tailwind classes written into a comment in `planWakes/rules.js` reached the CSS and renamed the chunks, so the build does read `api/`. Then the merge with main (`f0e2de84a`) and main at `f80aa9163`, in one tree: 129 files each, byte for byte the same. The commit after the merge changes only these two records, under `docs/`, which the CSS does not read (`src/index.css`: `@source not "../docs"`) |
| Protected files | `git diff e4d3f072a 8b65175d1` lists nothing in `vercel.json`, `firestore.rules`, `firestore.indexes.json`, `api/_utils/compositionProtectedStoresAllowlist.json`, `api/_utils/ideaEvents/`, `api/_utils/ideaPlans/` or `api/cron/` |
| No network, no store, no clock | The source files of `planWakes/` import only each other, `node:crypto`, the market calendar, `formSchedule.js`, `session.js` and `idValidation.js`. None holds a `fetch`, a store handle, an environment read or a clock read (a search of the six files; the only hits are comments naming `ideaEvents` and `ideaPlans`) |
| Cost | $0: no model call, no search, no vendor call, no read of the live database. The earnings read is injected in every row |

## 9. For task 3.2 (running the check)

- **Close what it answers.** On the night a plan is woken, its open wake documents (`answer.wakeIds`) are one check.
  3.2 closes each with `closed: { night, … }`, `night` being the session the check ran on: the rules read `closed.night`
  for R-4's "the first check ran before the new date". A wake left open stays one open wake, saying since when (rule 8);
  it is never woken twice, and never withdrawn for its date (§4, item 12).
- **Always move the date.** 3.2 sets the plan's next check through `nextCheckAfterCheck` (intervals.js) and the plan's
  own writer. A check date whose wake was closed and that did not move makes the plan `check_date_not_moved`, not judged
  (R-6): even a check that could not run (`data_gap`) has to move the date.
- **The `check_ran` entry (R-14, §5).** `woke` is every wake id the check answers (`answer.wakeIds`, whenever each
  opened); `checkId` is 3.2's; the attempt is the night the check runs. Session 2 serves the store, not the night's
  answer, so 3.2 takes that night's close from its own night: `nightCloseIsoOf(night)` (model.js; 4 PM ET, 1 PM on a
  half day), which is the answer's `nightCloseIso` on the night the wake opened. A wake answered on a later night keeps
  its own `opened.nightCloseIso`, the close of the night it opened: never the attempt's time (the refuter, C-1).
  The wake's `facts` hold the plan's id and `rev`, the symbols counted and left out, and the earnings answer for each
  symbol as read: the check's saved inputs can start from them.
- **Check before paying.** The rules leave a non-admitted owner's open wakes open (§4, items 9 and 14), and a plan can
  end between the night's read and the check. 3.2 checks the owner's admission (`researchFormAdmissionOf`) and the
  plan's status and `rev` before it runs a paid check (review C).
- **The next check after a check** takes the per-symbol answer (`nextCheckAfterCheck({ …, earnings: { bySymbol } })`,
  the night's or the wake's `facts.earnings`): a symbol not read never sets the date, and `notRead` names it (§4,
  item 25).
- **A report before the plan existed (review D-10).** R-7 wakes a report up to 5 sessions back with no check since. A
  plan made today whose stock or peer reported in those sessions is woken, late and paid, on its first night. Lens D's
  rough size, ASSUMED (reports spread evenly): about 8% of new plans per counted symbol, about 28% for a plan with three
  peers, more in earnings season and for every plan at switch-on. A cost question for the founder: whether a late wake
  should need the report to fall after the plan was made (the plan's `createdAt` would join `PLAN_FIELDS_READ`).
- **The earnings read.** The night reads with `withReports: true`; 3.2's check should read the same way, so timing and
  fiscal period stay beside each date.
- **Strained checks.** R-8 checks a strained plan at every session. How many may follow one another is 3.2's question,
  with Astra; it is the largest lever on cost (§7).
- **A request** closes `woken` naming its wake (`wakeId`); answering that wake answers the request.

## 10. For task 3.3 (what the player sees)

Nothing here writes a player-facing line. These need words, or a ruling that the player does not see them:
- a heads-up (a report in the next three sessions, free, `scheduled`), and a heads-up withdrawn because the date moved
  or vanished;
- a peer left out (`link_gone`, `link_due`) and what that means for the plan;
- a plan that is `not_judged`, by code (`check_date_unreadable`, `check_date_outside_calendar`,
  `check_date_not_moved`, `peers_unreadable`, `plan_status_unreadable`): the player's plan is not being checked;
- a heads-up withdrawn because R-4 refused it (`earnings_already_checked`, `earnings_rewake_spent`), or because its
  date passed the read's window (`past_catch_up`);
- the request's refusals (`check_request_open`, `check_request_too_soon` with the session it is allowed from,
  `check_plan_not_found`, `check_plan_ended`, `check_request_invalid`), and a request that waits on a plan that is not
  judged (§4, item 2);
- which ids a player sees: stage 3's to rule (the event record's ruling 2).

## 11. The steps to go live

1. **This pull request** ("Hold: …") merges dark: nothing calls the new code. The founder merges.
2. **Session 2**, when `api/_utils/cronSecretAuth.js` is on main (it is not today), and with the founder's word on the
   peer map's census (§4, item 11): the store (each write in its own transaction, applied only while its plan's `rev`
   is the one decided on; the plan read through the field mask `PLAN_FIELDS_READ`; the stored wakes read by the read
   contract, parts 2 and 3 through `WAKE_FIELDS_READ`; the peer map read and handed in),
   `api/cron/plan-wake.js` behind `PLAN_WAKE_ENABLED` (off) and `isCronSecretValid`, the schedule entry
   `45 11,12 * * 2-6` (48 to 49, R-5), the rules file and the allowlist for `ideaWakes`, `ideaWakeNights` and
   `ideaCheckRequests`, the earnings read in batches with the second run finishing a partial night, and a missed night
   named in the next night's summary.
3. **Task 3.2** (the check) and **task 3.3** (the player's words).
4. **Task 5.2** settles the unknown list (`EARNINGS_UNKNOWN_SYMBOLS`, provisional).
5. The founder turns `PLAN_WAKE_ENABLED` on. Crons do not run on Vercel previews: the proof is the rows and the first
   production run, observed.

## 12. Left as it is, and why

- **`formMarket.js`'s dotted symbols.** The reader asks for `BRK-B.US` and matches rows back to `BRK-B`, so a symbol
  stored as `BRK.B` always reads as no report. Changing it would change the form's answer (R-4, first condition). The
  wake marks such a symbol `unknown` instead (§4, item 3), and a row pins the reader's behaviour.
- **The form's stored `reviewSessions: 10` and `FORM_REVIEW_SESSIONS`.** Not the rule any more (R-8), but the form is
  not this task's to change; nothing here reads them.
- **The route** (`api/forge/shared-research.js`) is not changed (R-11); the parity test holds `researchFormAdmissionOf`
  to it.
- **`vercel.json`, the rules file and the allowlists**: unchanged (session 2's).
- **The vendor's limit**: a symbol the vendor does not know looks like no report (R-3). Recorded (§5); not solvable here.
- **The calendar's ends (review D-12).** The calendar of record holds 2026 and 2027. The last session, 31 Dec 2027, is
  refused `calendar_missing` (its read has no session ahead); near the end `nextCheckAfterCheck` gives no date
  (`calendar_short`); `checkRequestOf` throws from 1 Jan 2028. Extending the calendar is its own task.
- **A weekend report at the window's edge (review D-14).** The read's window counts report dates; a report on a
  Saturday whose due session is exactly the fifth back falls outside it by its date, and a heads-up for it, read, is
  withdrawn `past_catch_up` that night (the refuter, N-4). The window's start is the vendor request's `from`; changing
  it changes the read, for one edge night.
- **A stored wake in a state the rules do not know (the refuter, N-3).** The rules take the store as handed in. A wake
  whose state is none of `scheduled`, `open`, `closed` and `withdrawn` is neither active nor history, so a check date or
  report it holds is not woken, and nothing says so. Only a foreign or corrupt writer makes one. Session 2's reader
  validates each stored wake's state as it reads it and names one it cannot read (rule 7).
- **A request time with no time of day (review D-15).** `requestSessionOf('2026-12-22')` reads UTC midnight, the
  evening before in New York. Nothing calls it yet; its caller (session 2 or task 3.3) must hand in the server's own
  time, a full ISO time.
