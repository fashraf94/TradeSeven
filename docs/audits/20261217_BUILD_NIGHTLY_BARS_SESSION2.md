# Beta task 5.1, session 2: the risk facts, the splits, the morning count and the backfill, built dark. The review (BUILD_RULES §2)

**The go:** "Task 5.1, nightly prices: run stop 1 accepted, and 'go' for session 2 (facts, count, backfill)", 17 December 2026, with rulings 1 to 10 and sections 2 and 3. **Run stop 2 (the backfill: vendor calls and writes to the live database) still waits for the founder's own "go" at that moment.** This report covers the build and its review. The run stop's numbers are added after it runs.

**Branch:** `claude/nightly-facts`, cut from `origin/main` at `0b279712` after #1193 merged. The final checks ran first on `8e8a71811`, the frozen code. Main then moved to `9e4c1921` (#1196, the event record's session 2: 18 files). Two of them are shared with this branch, `firestore.rules` and the protected-stores allowlist. It merged in automatically at `93ae23324`, with both sides' blocks and entries kept, and every final check ran again on that merge commit. `origin/main` was fetched again before the push.

**Why a full review:** the branch is over BUILD_RULES §2's threshold, with 33 files and 3,951 lines added before this report. So:
- the review was multi-lens and adversarial;
- every finding went to a refuter;
- the fixes were mutation-checked;
- every repro was run again on the fixed code;
- `vite build` was compared with main.

## Verdict

| Question | Answer |
|---|---|
| Lenses | Five, each on its own `git archive` of `6d1cc1ea5`: A the facts and splits (domain); B the dark switch, the key and the scripts' safety; C the stores, the shared registries and whether tests can fail; D the founder's rulings and the code's own words; E the backfill against the live database and the vendor. |
| Findings | 37 in all: 8 major, 22 minor, 7 nits. Lens E called one major "arguably a blocker". |
| Refuters | Five, each on its own archive of `6d1cc1ea5`, one per lens. **One blocker for run stop 2's go (E-2, with D-1); four majors (A-1, B-1, C-1, D-1).** |
| CONFIRMED / PARTLY / REFUTED | 19 CONFIRMED, 15 PARTLY, 3 REFUTED. D-12's three parts count once, as CONFIRMED (two parts CONFIRMED, one PARTLY). |
| Fixed | 30, in `c46a5893b` with emulator rows in `ce8df3e55`. A-1 is built as an option and put to the founder. B-2, D-3 and E-7 (one letter gap) are a question. The three REFUTED were not changed. |
| The repros, run again on `ce8df3e55` | Every defect a reviewer reproduced is gone, apart from the open question (the plan's remaining allowance) and a reported nit (no headroom over the allowance). The re-run found **two new defects in the fixes**, a minor and a nit, both fixed in `b8d9dabf9`. |
| Mutation battery | On `ce8df3e55`: **40 planted, 40 killed, none survived**. That is 10 of section 3.5's bugs in the facts' form and 30 of the fixes' own gates; a side variant was also killed. The two new fixes were planted on `b8d9dabf9`: both killed. |
| Full suite (WSL, Node 20.20.2, TZ=UTC, 8 workers) | On the merge commit `93ae23324`: **exit 0. Test Files 1,857 passed, 16 skipped (1,873). Tests 47,095 passed, 231 skipped (47,326).** 489 s. All 21 of the task's files were collected and passed. Before the merge, on `8e8a71811`: **exit 0. Test Files 1,855 passed, 16 skipped (1,871). Tests 46,998 passed, 231 skipped (47,229).** 501 s. All 21 of the task's files were collected and passed. |
| Emulator suite (`npm run test:rules`) | On `93ae23324`: exit 0, 53 files, 969 tests. On `8e8a71811`: exit 0, 52 files, 963 tests. `dailyBarsStore` 15 of 15; `dailyBarsDenials` 32 of 32. The session 2 rows first ran on the emulator at `ce8df3e55`, where one row red: an earlier row had left a partial night that the real query then found. It was fixed in `579de5c5a`. |
| Lint gate; `vite build` | On `93ae23324` and on `8e8a71811`: the lint gate is clean. The build's 66 assets, the CSS included (`index-DXxojBT9.css`), match main's own build by hash, size and name: at `9e4c1921` for the merge, and at `0b279712` before it. |
| The switch off | `DAILY_BARS_ENABLED` is `false`. The dark row (the real cron, unmocked) answers skipped before a database handle, the key or a request, and prints nothing. It now loads 37 modules against main's 26, with no import-time effects, so its timeout is 20 s. |
| The game untouched | `git diff origin/main...HEAD` is empty over `setupEvaluator/`, `setupEvidence/`, `setupEvidenceSweep/`, `compute-rankings*`, `setup-evidence-sweep*`, `mandateCorporateActions.js`, `technicalCalculations.js`, `rankingHelpers.js`, `marketSchedule.js`, `marketDataCache.js`, `api/cron/daily-bars.js`, `vercel.json` and the calendar of record. No golden file is in the diff. The 21 golden and sweep test files ran in WSL: on main at `9e4c1921` and on `93ae23324`, and on main at `0b279712` and on `8e8a71811`. Each run had 914 rows, and every row passed on all four. |
| Vendor calls and live writes | **None during the build.** Run stop 2, on the founder's go of 21 Dec 2026, then made **26,785 calls by the usage counter** (24,300 for the 243 price files and 2,485 for the lists) and about 85,000 writes. It ran one sitting, which exited 0 with nothing left. Section "Run stop 2 (21 Dec 2026, on the founder's go)". |
| Final checks on `6a869b488` (after #1198 and #1199 merged) | Full suite exit 0: Test Files 1,867 passed, 16 skipped (1,883); Tests 47,387 passed, 231 skipped (47,618). Emulator suite exit 0: 55 files, 989 tests. Lint gate clean. The build's files are identical to main's at `b7c6cc115`. The golden tests pass on both (914). All 11 GitHub checks are green. |

## The findings, the refuters' verdicts, and what was done

The lenses and the refuters judged `6d1cc1ea5`. The fixes landed after them, in `c46a5893b`, with emulator rows in `ce8df3e55`. Every repro the reviewers parked was run again on `ce8df3e55` (section "The repros, run again").

### Lens A: the facts and the splits, domain correctness

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| A-1 | major: the stored ratio scan answers "none" for a split whose ratio is between 0.9 and 10/9 (21-for-20, 11-for-10, 10-for-9), so the facts read that split as a real move | CONFIRMED on behaviour, major. "Contrary to the founder" only PARTLY: no founder sentence forbids reading a pass of the check as "no split", but rule 7 turns on the split existing, and the blind spot was disclosed nowhere. A cash dividend steps the ratio as much (run stop 1: NRP 0.980, GEF 0.990), so no local line can tell the two apart. | **Built as an option, and put to the founder (question 1).** `--split-lists=all` fetches a per-stock splits list for every scanned symbol (about 2,485 calls) and phase D waits for every list; the default, `flagged`, fetches lists for flagged stocks only. The plan prints the blind spot in both modes. Rows: a 21-for-20 split read as a move under `flagged` and restated under `all`. The headers of `reader.js` and `factsReader.js` now state the 10% line. |
| A-2 | minor: `readAdapterRows` passes a stored exact 1.05 split as `heuristic_ok`; two headers say the check "trips exactly at a stored split" | PARTLY, nit: the behaviour is the ruled 10% line; only the headers are false | **Fixed (the words).** Both headers now say the check trips only above a 10% step, and why. |
| A-3 | minor: a held splits file answers "none" just by existing; the splits it states are never read | CONFIRMED, minor | **Fixed.** `readSplitAnswers` reads the file's `splits` beside its `rejected`. A split the file states that the stock does not hold answers `indicated` (`file_split_not_kept`), so the fact is missing, never computed across it. The backfill re-keeps every held splits file each sitting (with E-1). |
| A-4 | minor: on a 2027 night the stored facts say `too_few_sessions` where `factsOfStore` says `gap_in_window` | PARTLY, nit | **Fixed.** `readHistories` reads the year before the window's years with a `['symbol']` mask, and `historyOf` takes `heldBefore`. `factsOfStore` now reads through `readHistories`, so both give the same reason. Rows on the fake and on the emulator. |
| A-5 | minor: an exact decimal tie at the unusual-move line counts as beating it | CONFIRMED, minor (house precedent: the adapter's own threshold) | **Fixed.** Move sizes compare as exact decimals (`evidenceValues.js`, cross-multiplied). Row: closes 1.1, 1.21, 1.43, 1.0, 1.1 give `beyond: false`, `smaller: 117`. |
| A-6 | minor: the swing rank has no window and no `restated`; the liquidity tier has no `restated` | PARTLY, nit (provenance only) | **Fixed.** The rank carries the swing's `window` and `restated`; the tier carries the dollar volume's `restated`. |
| A-7 | nit: `too_few_sessions` hides a later gap and overstates `available` | REFUTED: `available` counts sessions, as the reason's name and Phase 0's `{required, available}` do | Not changed. |

### Lens B: the dark switch, the key, the scripts' safety

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| B-1 | major: a failed per-stock splits list still lets phase D freeze `split_in_window`; the script exits 0; a resume cannot repair it | PARTLY, major. Core CONFIRMED. Only a failed **download** is transient; an unreadable list is ruling 4's letter and stays frozen. The failure was printed, not silent. | **Fixed as the refuter narrowed it.** A list whose download fails holds phase D (`D. not started: N splits lists not read`), and the sitting exits 8 (`UNFINISHED`). The next sitting reads the list and computes restated facts. An unreadable list still freezes `split_in_window`. Rows for both. |
| B-2 | minor (letter): the plan-only run never prints the day's remaining allowance | CONFIRMED as a letter gap, minor. A usage read costs 0 calls, so a plan-mode read would not break "making no call". | **Put to the founder (question 2).** The plan still reads no key and makes no request. It now says so in a line of its own, and `--go` reads the counter before any priced call and stops if the allowance is short. |
| B-3 | minor: the key-masking row cannot fail | CONFIRMED, minor | **Fixed.** A new row plants the key's three forms (as written, URL-encoded, JSON-escaped) inside a ruling 8 vendor row and asserts `[key]` and no leak. Mutation-checked: `say = (line) => print(String(line))` reds it. |
| B-4 | nit: the plan's count of usage reads is never right | PARTLY, nit | **Fixed.** The plan prints the formula (two, plus two for each measured list) and that each costs 0 calls. |
| B-5 | nit: Q-10's `--dry-run` is refused | PARTLY, nit | **Fixed.** `--dry-run` is the plan; with `--go` it is refused (exit 2). |
| (timeout) | the dark row's timeout bump | CONFIRMED sound: 37 modules against 26, no import-time effects, every assertion unchanged. One-clause nit in the comment. | The comment now names the eleven added modules. |

### Lens C: the stores, the shared registries, whether tests can fail

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| C-1 | major: the cron never computes facts for a night outside its lookback once that night's window completes | CONFIRMED, major (low end). Broader: an absent night the switch never reached strands later nights the same way. Prototype: after the lookback, complete older nights with no facts, floored at the oldest night with facts. | **Fixed, by a different guard (a departure, below).** After the 5 lookback nights, `runFacts` takes complete nights of the last 122 sessions that have no facts, oldest first, **leaving out every night the backfill kept** (`keptBy: 'backfill'`, Q-6). Older nights still waiting are summed in one entry, `older_nights_waiting`. The near-deadline stop defers them. Rows on the fake. |
| C-2 | minor: an older partial night asks for its splits file again on every run; "with no download" is false | PARTLY, minor. Asking is right (ruling 2). The real harm: five nights with a repeating refusal hold every resume slot and spend up to 800 calls a day. | **Fixed.** The texts are corrected. The cron reads up to 20 partial nights, and skips an older night whose attempts show 3 paid splits failures (`OLDER_SPLITS_TRIES`). A refusal by the run's own limits, and a failed write, are not counted as tries. One entry says how many were skipped (`older_splits_tries_spent`). Row: three paid failures skip the night with no download; two paid failures and three free ones ask again. |
| C-3 | minor: `recordSplits`' mask on `splitDifferences` is unpinned | CONFIRMED, minor | **Fixed.** A row makes three calls with three ratios and expects both differences, in order. |
| C-4 | minor: a failed facts create could be counted as "kept", and no row can fail a plain create | CONFIRMED, minor | **Fixed.** The store double can fail a plain create (`failCreates`, code 14). One row: `createFactsDocs`, `createSplitFile` and `createDayFile` each reject, and nothing is written. |
| C-5 | minor: the protected-store scan resolves `createDayFile`'s create to `dailySplitFiles`, so the allowlist note is false | PARTLY, nit: no write escapes the gate | **Fixed.** The variable is `splitRef`; the scan resolves `createDayFile` to `dailyBarFiles` again, as the kept note says. |
| C nit | the `FACTS_CHUNK` comment says transactions | CONFIRMED | **Fixed.** |

### Lens D: the founder's rulings and the code's own words

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| D-1 | major (near-blocker): phase B scans night X+1 even when night X failed, so X+1's stored scan answers "unknown" for every stock, and the scan is never replaced | CONFIRMED, major. A failure from about June on costs between 9 and 121 frozen facts nights. | **Fixed (with E-2).** Phase B scans a night only when the night before is complete and both share one fetch basis. Phase D waits on any night of the window kept with no splits file and no scan (`factsReadinessOf`: `unscanned`). Row: 8 Jan is not scanned while 7 Jan fails, is scanned on the resume with no unknowns, and its facts are computed. |
| D-2 | major: ruling 8's rows are printed only at the end, so an exit 6 or 7 or a throw loses them | PARTLY, minor | **Fixed.** Each night's ruling 8 rows print as its file is read. The end line says it covers this sitting's downloads only. |
| D-3 | minor (letter tension): the plan's remaining allowance | CONFIRMED as a letter tension, nit | Question 2 (with B-2 and E-7). |
| D-4 | minor: the swing rank and the tier drop window and `restated` | CONFIRMED, nit | Fixed (A-6). |
| D-5 | minor: the swing stores `atr` and `close`, not its 14 true ranges | REFUTED: Q-4's clause is "recomputed from the bars", and the bars are kept | Not changed. |
| D-6 | minor: the ratio check is blind under 10%; two comments overclaim | Code part REFUTED (inherent to the ruled 10% line); comments PARTLY, nit | Comments fixed (A-2); the blind spot is question 1. |
| D-7 | minor: a list's id runs to `--through`, so a later sitting buys every list again; the id spelling and the usage-read count are wrong | CONFIRMED, nit | **Fixed.** A list's `to` is the stock's latest flagged date (with `all`, the plan's last session); the constants comment spells the id; the plan prints the usage-read formula (B-4). |
| D-8 | minor: the count loses a splits refusal once the night completes; a straddle failure is never printed; straddles are counted before the download | CONFIRMED, minor | **Fixed.** The count line adds "splits file not held N"; a straddle failure prints `<session> splits file <reason>`; a straddle is counted only once its file is kept. |
| D-9 | minor: the gap report's longest run bridges a failed night | PARTLY, nit (documented) | **Fixed.** An incomplete night breaks every stock's run; the table header says so. |
| D-10 | minor: the fact functions' `nights` defaults to null, which answers `splits_unknown` | REFUTED: a stated reason, never a number; `factsOfStore` supplies it | Not changed. The doc comment says what null gives. `factsOfStore` is named in the 5.2 to 5.5 lists below. |
| D-11 | nit: `--dry-run` refused | CONFIRMED, nit | Fixed (B-5). |
| D-12 | nits: "Four collections"; "with no download"; three constants outside `constants.js` | CONFIRMED / PARTLY, nits | **Fixed.** "Five collections"; the texts corrected; the constants header names the three margins kept elsewhere. |
| D question | `readAdapterRows` always attaches a split-derived adjusted close; ruling 2 says the reader's adjusted close stays off by default | Compliant reading; the founder to confirm | Question 3. |

### Lens E: the backfill against the live database and the vendor

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| E-2 | major (arguably a blocker): the same root as D-1; also, by trace, a straddle splits download that fails or is over the cap on a complete night lets phase D freeze `splits_unknown` | CONFIRMED, **blocker for run stop 2's go**. D must wait on any complete night of the window with neither a file nor a scan; gating on the night before alone is not enough. | **Fixed (with D-1).** Phase B also does not scan a night whose splits file is a straddle still to fetch; phase D waits on any unscanned night. Rows for a failed straddle download across three sittings, and for `--straddle-cap`. |
| E-1 | major: a straddle splits file held from an earlier sitting whose `recordSplits` failed is never kept on the stock, and the facts read it as no split | PARTLY, minor (three coincidences) | **Fixed.** Every held splits file in range is re-kept each sitting (`recordSplits` is idempotent). With A-3, a stated split not kept answers `indicated`. |
| E-3 | major: a transient list failure lets D freeze `split_in_window` | PARTLY, minor | Fixed (B-1). |
| E-5 | minor: the first list's cost is measured against an account the game also spends on; a false exit 6 discards the paid list | PARTLY, minor (the lagging-counter part REFUTED) | **Fixed.** Each list is kept before any cost stop. Up to 3 lists are measured; the run goes on at the first reading of 1, and stops (exit 6) only if all 3 read more than 1. |
| E-6 | minor: a later sitting buys every list again | PARTLY, nit | Fixed (D-7). |
| E-7 | minor (letter gap): the plan's remaining allowance | CONFIRMED, minor | Question 2. |
| E-4 | nit: "usage counter reads: 3" | CONFIRMED, nit | Fixed (B-4). |

### Where the fixes depart from a refuter's proposal

- **C-1, the guard.** Refuter C floored the older nights at the oldest night that has facts. The fix leaves out nights the backfill kept (`keptBy: 'backfill'`) instead. Both keep Q-6: backfilled nights outside the last 20 get no facts. On the fix, refuter C's probe gives the floor's outcome. The stranded cron nights get facts, and none of 214 backfilled nights before the backfill's 20 does. The two differed in one case, a backfill night the nightly run finished. That was a defect in the fix, and it is fixed (next section).
- **E-5, a reading of 0.** A measured list that reads 0 calls counts as a failed measure, like a reading of 2, so three readings of 0 also stop with exit 6.
- **The facts-phase row's timeout.** The cron's facts-phase row reads nine nights of the whole list (2,485 symbols each). It took 3.5 s alone and 5.07 s beside the other files on Windows, over the 5 s default, so it has a 20 s timeout. Its assertions are unchanged.
- **Three changes reverted after their refuters:** D-5 (the swing's bars), A-7 (`available`) and D-10 (the default).

### Outside this task (reported, not fixed)

- The protected-store scan resolves a local reference by its variable name across the whole file (C-5's root). C-5's own symptom is fixed by the rename; the scanner is not changed.

## The repros, run again on the fixed code

Every repro the lenses and refuters parked was run again on a full archive of `ce8df3e55` by two reviewers. Where a printed line or an exit code had changed by design, the row was adapted and the adaptation recorded. Their verdicts:

- **Gone:** A-3, A-4, A-5, A-6; B-1, B-4, B-5; C-1, C-2; D-1 (end to end: all 20 facts nights now equal the no-failure control, where 14 had read `splits_unknown`), D-2, D-7, D-8 (all three parts), D-9; E-1, E-2 (both traced paths: the failed straddle download and `--straddle-cap`), E-3, E-4, E-5 (a list measuring 0 and one measuring 6 are both kept, with no false exit 6 and no second payment), E-6. B-3's guard row is new; its mutant is G25, below.
- **Kept by design:** A-1's blind spot under the default `flagged` (question 1); A-2 and D-6's 10% line; A-7, D-5 and D-10 (REFUTED); an unreadable list freezing `split_in_window` (B-1 as narrowed).
- **Still reproduces:**
  - B-2, D-3 and E-7. The plan prints no remaining allowance. It now says why, and `--go` prints the remaining figure before any priced call (question 2).
  - A nit (E-5's). `--go` proceeds when the remaining allowance exactly equals the run's maximum. Not fixed: the maximum is an upper bound, and the founder sees both figures.

**Two defects the re-run found in the fixes, both fixed in `b8d9dabf9`:**
1. **Minor: a backfill night finished by the nightly run got cron facts.**
   - The trigger: a night the backfill left partial (its straddle splits file over the cap, or failed) that lies within 122 sessions of the nightly run's target.
   - The nightly run finished it, and `recordNight` re-recorded the night as kept by the cron.
   - The facts' catch-up then computed its facts outside the backfill's 20, labelled not a reconstruction. That breaks Q-6.
   - The fix: once a night holds a prices file, `recordNight` keeps that file's keeper. The attempts still say who ran.
2. **Nit:** the backfill's `splits_straddle_cap` (no call made) was counted as a paid splits try.

Both were planted on `b8d9dabf9`. Dropping the keeper reds the store row and the run row; counting the cap refusal reds the run row.

## Not fixed, with the reason

- **An unreadable list is asked for again each sitting**, at 1 call a stock, though that stock's facts are already frozen as `split_in_window`. Keeping it would mean storing a list that could not be read as fetched. One call a sitting is the cost of not doing that.
- **The nightly run's splits-tries count misses a paid call** in one case: the same run's bars write also failed or ran out of time, so the run records `write_failed` or `deadline`, not the splits reason. The bound then allows a fourth paid ask. It needs two failures in one run.
- **The bound on older partial nights moved, rather than went away.** It now takes 20 spent older nights (`RESUME_OLDER_SCAN`), not 5, to hold every resume slot.
- **While an older night waits for its window**, every nightly run reads about 243 sessions' night and splits documents. These are reads only, with no vendor call.
- **A night the backfill kept with the ratio check, whose straddle file came later**, keeps `splits {held: false}` with no scan. `readNightAnswers` lays the file over it, and its facts equal the control.
- **Outside this task:** the protected-store scan resolves a local reference by its variable name across the whole file (C-5's root). C-5 itself is fixed by a rename; the scanner is not changed.

## Questions for the founder (unruled choices this build makes)

1. **A split the ratio scan cannot see (A-1).**
   - The ratio scan points at split dates for free, but only for a step above 10%. A 21-for-20 or 11-for-10 split, or a 5% stock dividend, is answered "no split". The fact is then computed across it, frozen. A 5% stock dividend reads as a −4.8% move.
   - A cash dividend moves the ratio as much (run stop 1: NRP 0.980, GEF 0.990), so no local threshold can separate the two.
   - The backfill offers both choices:
     - `--split-lists=flagged`, the default: lists for the flagged stocks only, at most 300 calls. The blind spot is printed in the plan.
     - `--split-lists=all`: a list for every symbol, about 2,485 calls (+10%). Phase D waits for every list.
   - Because the facts are created once, `all` is cheap now and impossible later. Under `all`, one symbol whose list keeps failing (an odd vendor code answering an error) holds phase D on every sitting. That is fail-closed, and far likelier across 2,485 lists than across a flagged few.
   - ASSUMED: the vendor's split data lists stock dividends. Run stop 2 can check CBSH (an annual 5% stock dividend, on the list) under `all`.
2. **The plan's remaining allowance (B-2, D-3, E-7).**
   - §2 asks the plan-only run to print "the total against the day's remaining allowance"; §3 asks for "the plan-only run making no call".
   - A usage read costs 0 calls (measured at run stop 1) but needs the key. The plan reads neither the key nor the counter.
   - `--go` reads the counter first, prints the remaining figure and stops before any priced call if it is short.
   - Should the plan read the counter once (0 calls, key read)?
3. **`readAdapterRows` (factsReader.js) attaches a split-derived adjusted close (D's question).**
   - It is the close divided by the stored exact ratios after the bar. A bar whose split state is unknown, or that lies before an indicated split with no ratio, gets none, so the adapter says `not_available`.
   - Ruling 2 says "the reader's adjusted close stays off by default". The vendor's adjusted close on the bar reader (`asAdapterRows`) is still off by default.
   - Is the derived one in the facts' reader the reading the founder meant?
4. **New provisional constants:**
   - `MEASURED_LISTS` 3: lists measured before the cost is taken as differing.
   - `RESUME_OLDER_SCAN` 20: partial nights the nightly run reads.
   - `OLDER_SPLITS_TRIES` 3: paid splits asks for an older night.

### The founder's rulings on the four questions (pasted Sunday 20 Dec 2026, 11:53 PM US Central)

The build and its review were accepted as written: the fixes, the three reverted changes, the departures and the "not fixed" list. Pull request 1197 stays a draft on Hold until the plan thread has read run stop 2's results.

1. **Every list** (`--split-lists=all`). The facts are created once, so a stock dividend read as a real move must be stopped now. The hold on phase D is handled by the order of sittings, with no code change.
2. **The plan's remaining allowance: as built.** The plan reads no key and no counter; `--go` reads the counter before any priced call.
3. **The derived adjusted close in the facts' reader: the reading meant.** It is our own arithmetic on our stored exact ratios. The vendor's adjusted close stays off by default and is never a basis. The run's report says when the derived one is absent, for task 5.2.
4. **The three new numbers stand** as provisional named constants.

The page arrived at 11:53 PM on Sunday. Main had moved, so the merge and the full rerun the page asks for ran past midnight, and the run would have started on Monday. The run stop therefore waited for the founder's own word, "Run it now", given early on Monday 21 Dec 2026. Section "Run stop 2 (21 Dec 2026, on the founder's go)" below.

## The mutation battery

Two mutation reviewers worked on fresh full archives of `ce8df3e55`, each in its own snapshot. They planted one bug at a time and ran the library's rows, the backfill's, the count's and the cron's (15 files, 330 rows). Each file was restored byte-exact (`cmp`) before the next bug. The control passed before and after in both. A row that timed out under load was not counted as a kill, and every mutant it touched has its own value-check kill.

| Group | Planted | Killed | Survived |
|---|---|---|---|
| Section 3.5's bugs in the facts' form (M1 to M10) | 10 | 10 | 0 |
| The fixes' gates: backfill and facts (G1 to G11) | 11 | 11 | 0 |
| The fixes' gates: the nightly run, the count, the stores (G12 to G30, plus G17b) | 20 | 20 | 0 |
| The re-run's two fixes, planted on `b8d9dabf9` | 2 | 2 | 0 |

**Section 3.5's bugs in the facts' form, each killed:**
- a gap bridged;
- a default number for a missing move;
- the restatement's direction swapped (8 rows red);
- the adjusted close as the basis (the backfill's split rows);
- the answer order changed;
- a night's facts counted twice;
- a ratio scan replaced;
- a held bar written over;
- every night of a new document counted as created;
- the backfill's facts not marked a reconstruction.

**The gates, each killed:**
- phase B's two readiness clauses, planted apart;
- the unscanned wait, and its oldest-session exclusion;
- held files re-kept, and held files left out of the scan;
- `file_split_not_kept`, and the splits field mask;
- a failed list holding phase D;
- the three-measure stop, and the list kept before it;
- the nightly run's Q-6 guard, its older nights and its tries bound with the free reasons;
- `heldBefore` and its read;
- the exact tie, both ways;
- the rank's and the tier's provenance;
- the count's run break and its splits refusals;
- ruling 8 printed per night;
- the key mask (B-3);
- `--dry-run` with `--go`;
- the list's `to`;
- exit 8;
- a failed create counted as kept (C-4);
- the `splitDifferences` mask (C-3).

**Seen by one kind of row only:** the adjusted close used as the basis is caught by the backfill's two split rows. The facts' own rows cannot see it, because their bar fixture sets the adjusted close to the close.

## Run stop 2: what the go would start

Nothing here has run. The go starts it, on the head this pull request's checks pass on.

**The run.**
- `node scripts/daily-bars-backfill.mjs` (the plan, or `--dry-run`): it prints the project id, every call by kind and count, and every document by collection and id. It makes no request and writes nothing.
- Then, on the go, `node scripts/daily-bars-backfill.mjs --go`, with `--split-lists=all` if question 1 is answered that way.
- It is resumable: a second sitting repeats no finished night, file or list. A sitting that leaves work prints `left for another sitting` and exits 8.

**The calls**, for a weekend sitting on Saturday 19 December (through Friday 18 December; 243 sessions from 2 January). The plan prints the real figures for the day it runs.

| Kind | Calls |
|---|---|
| Prices: one whole-market file a night, none held yet | 243 × 100 = **24,300** (the go expected about 24,100) |
| Splits files for a night whose neighbour was fetched on another basis | none expected in one weekend sitting; at most 5 × 100 = 500 |
| Per-stock split lists | `flagged`: at most 300 (ASSUMED 1 each, measured on the first lists); `all`: about 2,485 |
| Usage counter reads | 0 calls each (run stop 1); 2, plus 2 for each measured list |
| **At most** | **25,100** (`flagged`) or **27,285** (`all`) |

**Before any priced call,** `--go` reads the usage counter and stops if the day's remaining allowance is less than the most it could spend. The account is the game's own. Its weekend jobs spend on it at the same time, so the counter will show their calls too.

**The writes,** about 83,000 with `flagged` and about 85,500 with `all`:
- phase A: 243 files, 13 batches × 2,485 stock-year documents and 243 nights (about 32,800);
- phase B: one ratio scan on each night kept with no splits file (at most 243 small updates);
- phase C: at most 300 list documents (`all`: about 2,485), and the exact splits kept on the stocks' documents;
- phase D: 20 nights × 2,485 facts documents, created once (49,700), and 20 night counts.

**The time:** about an hour with `flagged`.
- Phase A: 12 to 25 minutes at about 20 downloads a minute.
- Phase B: about 25 minutes of computing.
- Phases C and D: a few minutes each.
- `all` adds 2,485 list requests in sequence, about 20 to 40 minutes (ASSUMED pacing).

**It writes to the live database.** A weekend is preferred.

**The settings file:** as in run stop 1. The main checkout's `.env.local` is copied to this worktree's root for the run, and `git check-ignore` confirms it is ignored. Only the presence of the key's name is checked. The copy is deleted after the run. The output is checked for the key as written, URL-encoded and JSON-escaped. The usage counter's account name and email are never read out.

**After it:**
- the count's lines for the first, a middle and the latest night;
- the gap report (ruling 7);
- the facts for the 20 nights;
- anything refused, and why;
- ruling 8's rows;
- the vendor's split lists against the flagged dates.

**If the switch is turned on weeks after the backfill:** the nightly run finishes partial nights from their stored files. It does not fetch absent nights older than its 5-night lookback. So rerun the backfill through the night before the switch goes on.

## Run stop 2 (21 Dec 2026, on the founder's go)

**The go.** The founder's page (the rulings and the go) arrived at 11:53 PM on Sunday 20 Dec. Main had moved (#1198, #1199), so the page's own steps came first:
- the merge, at `364fa8891`;
- the rulings, at `6a869b488`;
- the full checks again;
- a read of the GitHub checks.

By then it was Monday. The plan-only run was printed at 12:10 AM Central, and the run waited for the founder's own word. It came as "Run it now". The one sitting ran from 12:44:37 to 1:59:48 AM CST on Monday 21 Dec 2026. It took 75 minutes: the 243 price files in the first 12, then the bars, the scan, the lists and the facts.

**Before the run.**
- `git fetch origin`: main was at `b7c6cc115`, unmoved since the merge. The head was `6a869b488`, pushed, with a clean worktree.
- **Checks on `6a869b488`** (WSL, Node 20.20.2, TZ=UTC, 8 workers):
  - full suite: exit 0, Test Files 1,867 passed and 16 skipped (1,883), Tests 47,387 passed and 231 skipped (47,618), 476 s; all 21 of the task's files passed;
  - emulator suite: exit 0, 55 files, 989 tests;
  - lint gate: clean;
  - build: its files are identical to main's own build at `b7c6cc115`;
  - golden tests: the 21 files and 914 tests pass on both.
- **GitHub:** all 11 checks green on `6a869b488`. The pull request reads clean and mergeable.
- **The plan-only run** (`--split-lists=all --through=2026-12-18`):
  - database project `tradeseven`;
  - 243 sessions, none complete;
  - at most 27,285 calls;
  - the documents by collection, as in "Run stop 2: what the go would start".

**The key** was handled as at run stop 1:
- The main checkout's `.env.local` was copied to this worktree's root. `git check-ignore` confirmed it is ignored (`.gitignore:37`).
- Only the presence of four names was checked: `EODHD_API_KEY`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`.
- The copy was deleted after the plan, copied again for the run, and deleted after the last read.
- Every output was checked for the key, as written and URL-encoded, and for any `api_token=`: the plan, the sitting, the count, the gap report and the read-only checks. None appears.
- The usage counter is read through its whitelisted fields only. The account's name and email were never read out.

**The sittings.** There was one: `node scripts/daily-bars-backfill.mjs --go --split-lists=all --through=2026-12-18`. It exited 0 with "nothing left". Every one of the 2,485 lists was read, so no second sitting and no `--split-lists=flagged` sitting was needed. No stock is marked "small splits not checked".

**The calls**, against the usage counter:

| | Calls |
|---|---|
| The counter before (21 Dec, Central) | 284 used of 100,000 + 500: 100,216 remaining |
| Price files, 243 × 100 | 24,300 |
| Splits files for a change of basis | 0: none was needed |
| Per-stock splits lists, 2,485 × 1 | 2,485. The first list measured 1 call, as assumed. |
| Usage counter reads | 0 |
| The counter after | 27,069 used. **26,785 spent: exactly 24,300 + 2,485.** |

**The writes:**

| Collection | Writes |
|---|---|
| `dailyBarFiles` | 243 created |
| `dailyBars` | each of the 2,485 symbols' 2026 document, once in each of 13 batches; later, `splits.{date}` for the 48 exact splits kept (41 at flagged dates, 7 not flagged) |
| `dailyBarNights` | 243 set, each with its ratio scan added; the facts added to 20 of them |
| `dailySplitFiles` | 2,485 symbol lists created; no night files |
| `dailyRiskFacts` | 49,700 created: 20 nights × 2,485 |

**Refused:** nothing. No night was refused as not ready, no download failed, no list was unreadable, and no splits file for a change of basis was needed.

**The count's lines** for the first, a middle and the latest night:

```
2026-01-02  complete · kept 2,396 of 2,469 stocks, 16 of 16 funds; missing 73 (not_in_file 73) · file: 1 run(s), refused not ready 0, failed 0, kept Dec 21, 2026, 12:44:43 AM CST; splits file not held 0 · splits: the backfill's ratio check · facts: not computed yet
2026-06-29  complete · kept 2,448 of 2,469 stocks, 16 of 16 funds; missing 21 (not_in_file 21) · file: 1 run(s), refused not ready 0, failed 0, kept Dec 21, 2026, 12:50:43 AM CST; splits file not held 0 · splits: the backfill's ratio check · facts: not computed yet
2026-12-18  complete · kept 2,452 of 2,469 stocks, 16 of 16 funds; missing 17 (not_in_file 17) · file: 1 run(s), refused not ready 0, failed 0, kept Dec 21, 2026, 12:56:35 AM CST; splits file not held 0 · splits: the backfill's ratio check · facts (later reconstruction): 2,417 of 2,469 stocks complete, 52 short (too_few_sessions 18, no_bar_tonight 17, gap_in_window 8, unusable_volume 4, split_in_window 5)
```

All 243 nights are complete. A night kept between 2,393 and 2,466 of the 2,469 stocks, and all 16 funds every night.

**The gap report (ruling 7).** No remedy was built.
- 243 complete nights; none not complete.
- 2,442 stocks had a bar on every night after their first.
- 73 stocks have their first bar after 2 Jan, which is the 73 missing on 2 Jan.
- 27 stocks have missing nights, all `not_in_file`:

| Stock | First bar | Missing nights | Longest unbroken run |
|---|---|---|---|
| WSO-B | 2026-01-09 | 195 | 4 |
| BIO-B | 2026-01-20 | 142 | 22 |
| SENEB | 2026-01-06 | 141 | 23 |
| WLYB | 2026-01-02 | 85 | 29 |
| AGM-A | 2026-01-02 | 76 | 24 |
| MOG-B | 2026-01-02 | 46 | 129 |
| FORTY | 2026-01-07 | 42 | 128 |
| AKO-A | 2026-01-02 | 34 | 128 |
| PCRX | 2026-01-02 | 26 | 217 |
| DGICB | 2026-01-02 | 24 | 135 |
| BIPC | 2026-01-02 | 18 | 225 |
| BKH | 2026-01-02 | 18 | 225 |
| DV | 2026-01-02 | 15 | 228 |
| BOW | 2026-01-02 | 14 | 229 |
| HZO | 2026-01-02 | 14 | 229 |
| PSNL | 2026-01-02 | 14 | 229 |
| AES | 2026-01-02 | 13 | 230 |
| TECH | 2026-01-02 | 13 | 230 |
| VAL | 2026-01-02 | 13 | 230 |
| BNT | 2026-01-02 | 12 | 231 |
| ENHA | 2026-01-02 | 11 | 212 |
| DSGR | 2026-01-02 | 10 | 233 |
| CSAN | 2026-01-02 | 8 | 88 |
| OGN | 2026-01-02 | 6 | 237 |
| TRAX | 2026-03-10 | 2 | 180 |
| GRAL | 2026-01-02 | 1 | 181 |
| IRDM | 2026-01-02 | 1 | 242 |

**The facts for the 20 nights.** Each night has 2,485 documents created: 2,469 stocks and 16 funds. "Complete" counts the stocks with every fact. A stock short for two reasons counts under each.

| Night | Stocks complete | Short | too_few_sessions | no_bar_tonight | gap_in_window | split_in_window | unusable_volume |
|---|---|---|---|---|---|---|---|
| 2026-11-20 | 2,416 | 53 | 31 | 3 | 9 | 5 | 6 |
| 2026-11-23 | 2,415 | 54 | 31 | 3 | 9 | 6 | 5 |
| 2026-11-24 | 2,417 | 52 | 28 | 5 | 9 | 6 | 4 |
| 2026-11-25 | 2,419 | 50 | 26 | 5 | 9 | 6 | 4 |
| 2026-11-27 | 2,419 | 50 | 26 | 5 | 9 | 6 | 4 |
| 2026-11-30 | 2,417 | 52 | 26 | 6 | 9 | 6 | 5 |
| 2026-12-01 | 2,413 | 56 | 26 | 8 | 10 | 6 | 6 |
| 2026-12-02 | 2,412 | 57 | 25 | 11 | 10 | 6 | 5 |
| 2026-12-03 | 2,412 | 57 | 25 | 12 | 10 | 5 | 5 |
| 2026-12-04 | 2,413 | 56 | 24 | 12 | 10 | 5 | 5 |
| 2026-12-07 | 2,414 | 55 | 23 | 14 | 9 | 5 | 4 |
| 2026-12-08 | 2,414 | 55 | 23 | 13 | 10 | 5 | 4 |
| 2026-12-09 | 2,415 | 54 | 23 | 14 | 9 | 5 | 3 |
| 2026-12-10 | 2,416 | 53 | 22 | 15 | 8 | 5 | 4 |
| 2026-12-11 | 2,414 | 55 | 22 | 15 | 9 | 5 | 4 |
| 2026-12-14 | 2,414 | 55 | 22 | 14 | 10 | 5 | 4 |
| 2026-12-15 | 2,414 | 55 | 22 | 15 | 9 | 5 | 4 |
| 2026-12-16 | 2,416 | 53 | 21 | 16 | 8 | 5 | 4 |
| 2026-12-17 | 2,417 | 52 | 19 | 14 | 10 | 5 | 4 |
| 2026-12-18 | 2,417 | 52 | 18 | 17 | 8 | 5 | 4 |

No night has a stock short for `splits_unknown`. The 16 funds have every fact complete on all 20 nights, by each night's stored count.

**The vendor's lists against the flagged dates.**
- Phase B flagged 47 stocks at 49 dates.
- 41 of those dates have an exact ratio in the stock's list. The sitting's output names each.
- 8 have none, so their facts say `split_in_window`: AD 23 Jan and 11 Jun, CHA 23 Nov, ENHA 26 Oct, IEP 16 Nov, MSGK 26 Oct, STNE 24 Apr and SUPN 3 Nov.
- The vendor states 7 splits the scan did not flag, on 7 stocks. They are now kept as exact splits.

| Stock | Date | The vendor's split | What it is, by its own data |
|---|---|---|---|
| TR | 5 Mar | 103/100 | a 3% stock dividend, by its ratio: the kind ruling 1 asked every list for |
| SENEB | 17 Nov | 5/1 | a real split. The scan could not check it, because SENEB had no bar on 16 Nov. SENEA, the other class, was flagged and confirmed at 5/1. |
| CMCSA | 5 Jan | 1067/1000 | a ratio like a spin-off's value adjustment rather than a share split (not confirmed) |
| HON | 29 Jun | 1907/2000 | the same |
| SPGI | 1 Jul | 1057/1000 | the same |
| ENHA | 29 Oct | 1/10 | The price stepped on 26 Oct (close 1.10 to 10.90; the vendor's adjusted close stepped there too). The list dates it 29 Oct. |
| MSGK | 27 Oct | 1328/1000 | The price stepped on 26 Oct (close 388.63 to 289.45; the vendor's adjusted-to-close ratio 0.753 to 1). The list dates it 27 Oct. |

**ENHA and MSGK: the list's date is later than the step.** No remedy was built. What it does to what is stored:
- Every fact window that holds 26 Oct says `split_in_window`, because 26 Oct is indicated with no ratio. That covers unusualMove and overnightDrops on all 20 nights.
- A window that holds the list's date but not 26 Oct restates the bars of 26 to 28 Oct as if they came before the split, though they came after it. On the 20 nights that happens only in the 20-session dollar volume: ENHA on 20, 23 and 24 Nov, and MSGK on 20 Nov. The restatement divides the price and multiplies the volume by the same ratio, so the dollar volume and its tier are unchanged. No other stored fact holds those bars.
- For task 5.2, `readAdapterRows` gives ENHA a derived adjusted close ten times too high for 27 and 28 Oct (108.0 and 116.0 against 10.8 and 11.6), and none for 26 Oct. By its header, the adapter's own check trips at the stored split of 29 Oct, as at any stored split; that was not run here. MSGK's derived close before 26 Oct matches the vendor's, and 26 Oct has none.

**CBSH.** No remedy was built.
- The vendor's list for CBSH is stored with 0 rows for 2026, and the scan did not flag CBSH.
- Its adjusted close steps by about 0.5% four times (6 Mar, 5 Jun, 4 Sep and 1 Dec), which is the size of cash dividends.
- On 1 Dec the raw close fell 7.09% (53.73 to 49.92), with an adjusted step of 0.51%.
- That is consistent with a 5% stock dividend going ex on 1 Dec that the vendor states nowhere: not in the list and not in the adjusted close. Our data cannot confirm the dividend.
- The stored facts for 1 Dec hold a move of −7.09%, larger than all 120 in its `unusualMove` window.
- If the dividend is real, about 4.8 points of that move are the dividend, frozen as a real move.

**Where the derived adjusted close is absent (ruling 3, for task 5.2).** A stock-session after the stock's first bar has none when its split answer is neither exact nor none. That is 308 of 593,808 stock-sessions, on 19 stocks:
- **8 indicated by the ratio check, with no ratio:** the 8 flagged dates above (AD twice, CHA, ENHA, IEP, MSGK, STNE and SUPN).
- **300 unknown:** a session whose bar comes after a night with none, so the scan had no pair to check. By stock: SENEB 48, AGM-A 46, WLYB 45, BIO-B 32, WSO-B 29, FORTY 25, AKO-A 24, MOG-B 19, DGICB 17, CSAN 7, ENHA 5, TRAX 2 and GRAL 1.

**Ruling 8.** These are codes in the files that spell one of our share classes without being read as it. No mapping was changed.

| Code | Our class | Nights | The same close as our class |
|---|---|---|---|
| GEFB | GEF-B | 214 | 214 |
| MKCV | MKC-V | 212 | 183 |
| HEIA | HEI-A | 171, from 15 Apr | 171 |

**Not changed:** `DAILY_BARS_ENABLED` stays `false`. There was no merge, and no code was changed during the run stop. Pull request 1197 stays a draft on Hold.

## The founder's rulings on run stop 2 (21 Dec 2026)

Run stop 2 was accepted: one sitting, 26,785 calls, 243 nights complete, facts for 20 nights, nothing refused, every list read. Flash marks pull request 1197 ready and merges it; the session does not.

1. **The 27 stocks with missing nights: no refetch.** "Not in file" means the vendor's own file had no row that night. The gaps stay as honest gaps.
2. **CBSH (a likely stock dividend the vendor's list does not state): no remedy in this task.**
   - The stored facts stay as computed. CBSH goes to task 5.2's first report as a named input, with this question. Either:
     - a small committed file of hand-confirmed corporate actions (symbol, effective date, ratio, kind, source), which the readers apply ahead of the vendor's list; or
     - a shorter "not trusted" list, which makes a reader answer a missing reason for any window that holds a listed date.
   - **Until one exists, no later task may use a frozen fact for a listed stock and date as a real move.** The list starts below.
3. **CMCSA, HON and SPGI (ratios that look like spin-off adjustments): left as stored.**
   - Restating the price by such a ratio is the reading wanted. Restating share volume by it is not exact.
   - They go on the same list with kind `spin_off`, and to Astra with the split-restating rule.
   - Which facts read share volume is below.
4. **ENHA and MSGK (the vendor's date is later than the price change): left as stored.**
   - Both go on the list with the date the price changed and the date the vendor states.
   - The rule to propose in 5.2: when the scan flags a date with no ratio, and the vendor states a ratio matching the observed change within a few sessions after it, the effective date is the scan's.
   - No stored split is rewritten.
5. **Ruling 8's three codes (GEFB, MKCV, HEIA): no mapping change here.** They go to 5.2's first report with the counts above.
6. **The gap after 18 Dec: avoided by flipping this week.** The dates are checked against the code in "Going live" below. If the flip is not live in time, one more backfill sitting with every list (`all`) comes first, on Flash's go at a new run stop.

### The list: corporate actions a reader must not take on trust (started 21 Dec 2026)

Until 5.2 decides the list's form, a frozen fact whose window holds one of these dates, for that stock, is not to be used as a real move.

| Symbol | Kind | Effective date (by the prices) | Date the vendor states | Ratio | Source and status |
|---|---|---|---|---|---|
| CBSH | stock dividend, likely; not confirmed | 2026-12-01 | none | none stated; a 5% stock dividend would be 1.05 | The vendor states it nowhere: the list is empty and the adjusted close steps 0.51%. The raw close fell 7.09% (53.73 to 49.92). |
| CMCSA | `spin_off` | 2026-01-05 | 2026-01-05 | 1067/1000 | the vendor's list (`eodhd/splits`), kept as an exact split |
| HON | `spin_off` | 2026-06-29 | 2026-06-29 | 1907/2000 | the vendor's list, kept as an exact split |
| SPGI | `spin_off` | 2026-07-01 | 2026-07-01 | 1057/1000 | the vendor's list, kept as an exact split |
| ENHA | reverse split, by its ratio | 2026-10-26 | 2026-10-29 | 1/10 | the vendor's list. The price stepped on 26 Oct: close 1.10 to 10.90, and the vendor's adjusted close stepped there too. |
| MSGK | not known; the vendor states a split | 2026-10-26 | 2026-10-27 | 1328/1000 | the vendor's list. The price stepped on 26 Oct: close 388.63 to 289.45, and the adjusted-to-close ratio went from 0.753 to 1. |

### Which facts read share volume

No stored fact reads share volume alone as a value.
- Share volume enters only the 20-session `dollarVolume`, which is the mean of close × volume each day, and its `unusable_volume` check.
- The restatement multiplies a bar's volume and divides its close by the same ratio, so each day's close × volume is unchanged. The check only asks whether the volume is missing, not a number, zero or negative, and no positive ratio changes that.
- `liquidityTier` comes from the dollar volume.
- So the spin-off ratios change no stored number through volume.

Outside the stored facts, two places see share volume:
- `restateBars` (`splits.js`) hands any caller restated bars whose volume is multiplied by the ratio. A later task that reads those bars' volume alone, such as a relative volume, would read the spin-off ratio as a change in share count.
- `readAdapterRows` passes the volume raw, not restated, beside the derived adjusted close.

## Going live (for the founder: none of this is done)

1. **The release.** First merge #1197. Then the flip pull request, in ONE commit (BUILD_RULES §2). The flag's own doc comment lists what that commit changes:
   - `DAILY_BARS_ENABLED` set to `true`, with its paragraph;
   - the first row of `dailyBarsFlags.test.js` moved to `true`;
   - the DARK_BY_DESIGN expect of its registration row turned around;
   - the DARK_BY_DESIGN entry in `flagPinGuard.test.js` dropped;
   - `api/cron/daily-bars.dark.test.js` turned around or dropped.
2. **Before the flip, close the gap after 18 Dec, or flip in time (ruling 6).** Checked against the code (`run.js` `latestFetchableSession` and `lookbackSessions`, on the market calendar of `src/utils/marketCalendar.js`):
   - The 24 Dec half day is a session.
   - 25 Dec is a holiday.
   - Each run's look-back is five sessions in all, the target included.

   | The run (Central) | Target | Look-back |
   |---|---|---|
   | Tue 22 Dec, 4:15 and 5:15 AM | 21 Dec | 15, 16, 17, 18, 21 Dec |
   | Wed 23 Dec | 22 Dec | 16, 17, 18, 21, 22 Dec |
   | Thu 24 Dec | 23 Dec | 17, 18, 21, 22, 23 Dec |
   | Fri 25 Dec and Sat 26 Dec | 24 Dec | 18, 21, 22, 23, 24 Dec |
   | **Tue 29 Dec** | 28 Dec | **21**, 22, 23, 24, 28 Dec |
   | Wed 30 Dec | 29 Dec | 22, 23, 24, 28, 29 Dec: 21 Dec is no longer reached |

   - A run makes at most 4 downloads (`MAX_DOWNLOADS_PER_RUN`). A night needs two, its prices file and its splits file, so a run fetches at most two nights, oldest first.
   - A new download also needs 120 s of the run's 240 s budget left. The live timing of two nights in one run is not measured, because the backfill wrote its bars in batches.
   - If the first live run is Tue 29 Dec at 4:15 AM: that run takes 21 and 22 Dec, the 5:15 AM run takes 23 and 24 Dec, and Wed 30 Dec takes 28 and 29 Dec.
   - If the first live run is the 5:15 AM one: it alone can take 21 Dec, with no second try that morning.
   - **So the flip must be merged and deployed before Tue 29 Dec, 4:15 AM Central.** The hard edge is 5:15 AM, with no room for a failed download.
   - Later than that, one more backfill sitting with every list comes first, on Flash's go at a new run stop.
   - The cost if that sitting is needed: 100 calls a night of the gap, plus 2,485 for the lists, because a later `--through` gives every list a new id.
3. **The first morning after the flip.** The nightly run fires at 4:15 and 5:15 AM Central, Tuesday to Saturday (`15 10,11 * * 2-6` UTC). In `node scripts/daily-bars-count.mjs`, its night's line reads:
   - `{session}  complete · kept N of 2,469 stocks, 16 of 16 funds; missing M (not_in_file M) · file: 1 run(s), refused not ready 0, failed 0, kept {time}; splits file not held 0 · splits: file, K stated · facts: X of 2,469 stocks complete, Y short (…)`
   - The splits part reads "splits: file" rather than the backfill's ratio check.
   - The facts part carries no "(later reconstruction)".
   - If a night of the window is missing, the facts part reads `facts: not computed; {n} night(s) of the window not complete (…)` instead.
4. **How to turn it off.** One commit sets `DAILY_BARS_ENABLED` back to `false` and turns the flip's test rows back. The cron then answers skipped before a database handle, the key or a request. The stored nights, bars, lists and facts stay as they are; nothing in the game reads them.

## The tail

Every check ran twice. The first round was on `8e8a71811`, the head the code was frozen at. The second was on `93ae23324`, that head merged with main at `9e4c1921`, which is the tree GitHub's checks test. The only commit between the two holds this report, and the merge brings in #1196's own files. Tailwind does not scan `docs/` (`src/index.css:9`), so the report cannot change the build.

- **`origin/main`** was `0b279712` when the first round started. When fetched before the push it was `9e4c1921`; that was merged in, and the second round ran on the merge.
- **Full suite:** WSL, in a private worktree on the lockfile's install, with Node 20.20.2, `TZ=UTC` and `--maxWorkers=8`, under the shared suite lock.
  - `93ae23324`: exit 0. Test Files 1,857 passed, 16 skipped (1,873). Tests 47,095 passed, 231 skipped (47,326). 489 s.
  - `8e8a71811`: exit 0. Test Files 1,855 passed, 16 skipped (1,871). Tests 46,998 passed, 231 skipped (47,229). 501 s.
- **Emulator suite:** exit 0 on both: 53 files and 969 tests on the merge (#1196 adds `ideaEventsDenials`), 52 and 963 before it.
- **Lint gate:** exit 0 on both.
- **`vite build`:** on each head, the asset list (hash, size, name) matches main's own build (`9e4c1921` for the merge, `0b279712` before it), built the same way in the same worktree. There are 66 assets, with one CSS file.
- **Goldens:** 21 files and 914 rows, all passed on both mains and both heads.
- **Windows (targeted):** the library's, the scripts' and the cron's rows, the probe, the boundary test, the flag guard and the protected-stores scan: 19 files, 453 tests, all passed on `b8d9dabf9`; the backfill's file again on `8e8a71811` (29 of 29).

## What tasks 5.2 to 5.5 read

- **5.2, the setup scan over the whole list:**
  - `readNightBars(db, session)` (reader.js), one stored night across the list;
  - `readAdapterRows(db, symbol)` (factsReader.js), rows for the adapter's `buildDailyEvidence` with the split-derived adjusted close (question 3);
  - `readNightFacts(db, session)` for that night's facts count, and `readFacts(db, session, symbol)` for each stock's frozen facts.
- **5.3, the fact sheet:**
  - `readFacts(db, session, symbol)`, the stored frozen facts;
  - for a night with none stored, `factsOfStore(db, symbol, session)`, the same pure functions over the same reads, never stored;
  - `readBars` and `readSplits` for the history behind them.
- **5.4, the room below a stop:**
  - `readFacts` for the swing and the worst overnight drops;
  - `readBars(db, symbol, { newestFirst: true })` for the bars;
  - the pure functions (`swingOf`, `overnightDropsOf`) through `factsOfStore`, which supplies the split answers. A caller that passes none gets `splits_unknown`: said, never a number.
- **5.5, the market and sector record:**
  - `readFacts` for the 16 funds' frozen facts (`FUND_FACTS`: no rank and no sector fund), and `readNightFacts` for the night's count;
  - `readBars` for their history.

**What run stop 2 adds for each task** (no remedy built here):
- **5.2:** the derived adjusted close is absent on 308 stock-sessions of 19 stocks. That is 8 flagged dates with no ratio, plus 300 unknown, each the session after a night with no bar. It is wrong for ENHA on 27 and 28 Oct, ten times too high, because the vendor's list dates the split 29 Oct where the price stepped on 26 Oct. It is null for MSGK on 26 Oct.
- **5.3:** these stored facts carry a known premise:
  - CBSH's 1 Dec move of −7.09% is frozen as a real move. It may hold a 5% stock dividend the vendor states nowhere.
  - ENHA's 20, 23 and 24 Nov `dollarVolume.restated`, and MSGK's 20 Nov, name a split that does not apply to the bars it restates. The value is unchanged.
- **5.4:** CMCSA (5 Jan), HON (29 Jun) and SPGI (1 Jul) have vendor ratios kept as exact splits that look like spin-off adjustments. A window that holds one of those dates restates the bars before it by that ratio, the volumes too, as it would for a split.
- **5.5:** the 16 funds have every fact complete on all 20 nights. The vendor's lists state no split for any fund.
- **5.2's first report (rulings 2, 4 and 5):**
  - CBSH, with the question of the list's form: a hand-confirmed file applied ahead of the vendor's list, or a "not trusted" list that answers a missing reason;
  - the effective-date rule for ENHA and MSGK;
  - ruling 8's three codes, with their counts: GEFB 214 of 214 nights with the same close as GEF-B, MKCV 183 of 212 with MKC-V, and HEIA 171 of 171 with HEI-A.
