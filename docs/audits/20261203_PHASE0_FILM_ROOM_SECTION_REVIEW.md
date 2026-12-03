# Review — the Film Room section census (Phase 0)

**Date:** 3 Dec 2026 · **Under review:** `scripts/census-film-room-section.mjs` and `scripts/census-film-room-section.test.js`, and the report claims they back (`docs/audits/20261203_PHASE0_FILM_ROOM_SECTION.md`) · **Snapshot reviewed:** `62a0e9d6` · **Fixes:** `d597b61a`, `35e87fe7`, `e883384a` · **Why:** the branch passes the BUILD_RULES §2 threshold (1,500 lines with the verbatim prompt and mock-up).

**How it ran.**
- Three lenses, each a separate agent on a frozen snapshot of the branch: the counting rules (L1), read-only safety and output (L2), and test integrity (L3).
- Each lens's findings went to a refuter of their own, which tried to show them wrong.
- Every agent ran vitest only. None executed either census script, in any form. None called `main()`, read a `.env` file, or imported firebase-admin outside a vitest factory mock.
- All scratch files are deleted.

## Verdict

| | |
|---|---|
| Findings | 33: L1 ten, L2 six plus one question, L3 seventeen |
| Refuted outright | None. Six were corrected in their mechanism, citation or severity (below). |
| Fixed in the census or its test | 27 |
| Fixed in the report | 4: C2 (L1-3), B4 and FQ-4 bytes (L1-9), FQ-2's cost (L1-5), the test and mutant claims (L3) |
| Not fixed, with a reason | 5: B1's three (reported in the report's "Found outside the task"), and two mutants unreachable in practice (M16, M25) |
| Most important | **L1-3.** On a stamped battle, the score at a swap is taken after the tick's swaps. Report C2 had said, VERIFIED, that it was the score the decision saw. Now FQ-13. |
| Tests after | 48 rows, all passing. Was 31. |
| Mutants after | 56 planted, 56 killed by a named row, judged by exit code; none by a load failure. Lens 3 found 30 survivors in the first 31 rows. |
| Lint | Default config and `eslint.gate.config.js --max-warnings 0`: pass |
| Tailwind | 91 candidates in the two files; the CSS is identical with and without them |
| Hidden code points, CR | None in either file. The scan's single "escape" match is the word "scrubbed". |
| vite build | `b768fa48`: exit 0, built in 18 s; the only warning is the usual chunk-size note. |
| Full Linux suite | `b768fa48`: exit 0. 9,871 files; 42,083 tests: 41,854 passed, 0 failed, 229 skipped. |

## Lens 1 — the counting rules

| Id | Finding | Refuter | Done |
|---|---|---|---|
| L1-1 | An action with no `tickSeq` fell back to an earlier check. A check's `at` is the end-of-tick capture, so the fallback took the previous tick. | **Partly confirmed.** The outcome holds for forced exits and early-exit swaps. For a model swap, the fallback finds the same tick's evaluation row instead, which carries no opponent, so there is no gap at all. The claimed capturedAt chain applies only when a tick document exists but the action was not keyed to it (`tapeAssemble.js:504`). | The fallback is removed. The score is the own tick's check only, and a missing gap names its reason (`NO_GAP_REASONS`). Rows: "only the own tick…". Mutant F01. |
| L1-2 | An own check with `scores: null` also fell back to an earlier check. | **Confirmed.** A stamped frame without a quote is null (`stockThresholdAdmission.js:171-175`, `captureWriter.js:364`, `tapeAssemble.js:213`), and the tick continues on it (`agent-evaluate.js:1567-1570`). | `its_check_unscored`. Mutant F02. |
| L1-3 | On a stamped battle, the check's scores are the frame after the tick's swaps, not the `scores_marked` capture. | **Confirmed**, traced: the proxy `:1043-1046`, `commitStockFrame` `:1557-1565`, `onCommitted` (`stockThresholdAdmission.js:221`), `scoreFields` replaced (`captureContext.js:233`), the legacy-only capture `:1580`. Pinned by `agent-evaluate.stockThresholds.test.js:205-215` on all six swap routes. Severity: minor while the audience is an allowlist (INFERRED, `BAGGERBOMB_THRESHOLDS_CLEANUP_BUILD_REPORT_20261028.md:40`); it would be more if the audience opened. | Report C2 rewritten (re-read by me, VERIFIED). Report FQ-13 added. Census header corrected. |
| L1-4 | The cells pooled stamps. | **Confirmed.** | Everything that reads a score (the gap, the cells, the last hour, each owner's fullest cell) is per stamp (`byStamp`). Row "never pools stamps…". Mutants F03, F04. |
| L1-5 | `answeredFromPartial` lumped the two partial kinds, so FQ-2's (b) could not be read from a cell. | **Confirmed.** | Each cell counts `fromPathPartial`, `fromOutsidePartial` and `fromNotCurrent`. `placesOf` gives FQ-2's (a), (b), (c), lettered as the report's. Mutant F05. |
| L1-6 | Candle status `skipped` read as "no replay written". | **Confirmed.** | `candle_pass_skipped`. Mutant F06. |
| L1-7 | "Tags not recorded" covered three shapes. | **Confirmed.** | No tags section is "not recorded"; could-not-tag and threw are "unavailable". Mutant F07. |
| L1-8 | A finished game with a missing taped day had no flag. | **Confirmed.** | `finishedMissingADay`, from the final day's `dayNumber` against written days. Mutant F08. |
| L1-9 | The summary estimate omitted fields the report lists: 1,876 bytes, not 1,724. | **Confirmed.** | The summary carries dates, stamp, tick and replay state. It measures 1,873 bytes: 3 fewer than the refuter's figure, because Sep 23's tempo now reads "tags unavailable". A row pins it. Report B4 and FQ-4 amended. Mutant F09. |
| L1-10 | A stale replay counted as complete. The candle pass's rule needs a replay to be current. | **Confirmed.** | `currencyOf` applies the candle pass's own test (`replayBuiltFrom`, `replayBuiltFromV1`). Currency is counted apart, in the totals and in every cell. Mutants C1–C3. |

## Lens 2 — read-only safety and output

| Id | Finding | Refuter | Done |
|---|---|---|---|
| L2-1 | "Read-only by construction" overstated. The gate is a line regex over two files, and nothing enforces that the handle stays in `main()`. | **Confirmed. The example route was wrong.** After the census's named app exists, `marketDataCache`'s `getFirebaseAdmin` sees one app and calls a bare `getFirestore()`, which throws; it cannot get a handle from `.env.local`. The core claim stands. `marketDataCache` is the only writer in the 51-module closure, and nothing of it is called. | Header rewritten as "held by four things". Rows: `db` used exactly twice in `main()`; the core run with firebase-admin watched (no call), plus a positive control that cannot write. |
| L2-2 | Four raw tape strings printed unbounded. | **Confirmed. Nit, not minor.** None is owner-writable (tapes `write: false`; the update allowlists exclude `gameMode`, `agentContext` and `dials`). | Closed vocabularies (`vocab`), with `other` for anything else. Mutant F10. |
| L2-3 | `--json` accepted any path, `.env.local` included, and overwrote it. | **Confirmed. Nit.** The counts print before the write, so a bad path loses only the JSON. | `jsonTargetProblem` before `loadEnv`: a new file in a folder that exists. The write uses `{ flag: 'wx' }`. Mutants F12, F13, F16. |
| L2-4 | B1's `censusErrorLine` keeps a Windows path. | **Confirmed. Nit.** | `errorLineOf` adds a backslash-path scrub locally. Mutant F14. B1 is reported, not changed. |
| L2-5 | `bump` had no own-key guard. | **Confirmed. Nit, unreachable today.** | Own-key guard. Mutant F11. B1's own `bump` is reported. |
| L2-6 | B1's `\.batch\(` has no `\s*`. | **Confirmed. Nearly cosmetic:** a batch writes only through gated mutators. | Reported (B1's file). |
| Q | The run does not say which credential it used or whether an emulator host is set. | **Confirmed as open.** The SDK honours `FIRESTORE_EMULATOR_HOST` from the process environment only. | The run prints the credential's source and the emulator line, names only. A row pins its place before `getFirestore`. |

## Lens 3 — test integrity

Lens 3 planted 30 mutants of its own against the 31 rows. All 30 survived, each with a witness row that failed on it alone. The refuter re-ran them and confirmed every survivor.

| Id | Finding | Refuter | Done |
|---|---|---|---|
| L3-1 | The fallback's "last" check was unpinned (M1–M3). | Confirmed (M2 is boundary-only). | Moot: the fallback is removed (L1-1). |
| L3-2 | `not_recorded` had no row (M5); M6 also survived. | Partly confirmed. M5 is reachable; M6 is narrow, and its `none` arm looks unreachable on a written tape. | Row for `opponent_not_recorded`. The entry reason is removed. Mutants L3-M5, F15. |
| L3-3 | The path / outside split was weakly pinned (M7–M9). | Confirmed. The citation was corrected: the names are at `tapeReplay.js:241`, `:164`, `:167`, `:327-328`. | Rows for the sold name's swap sample, the bought name's later samples (tick and instant), and a mix. Mutants L3-M7, M8, M9. |
| L3-4 | "One leg is partial" was unpinned (M10). | Partly confirmed. The claim that the fixture was not a writer's shape was wrong: one-leg replays are a real build shape. | Rows for both one-leg orientations and the no-leg shape. Mutant L3-M10. |
| L3-5 | `gap.behind`, `ahead`, `level` and `beyond` were never asserted (M13, M14). | Confirmed. | A gap-distribution row with an asymmetric fixture (the battery's first run caught a symmetric one). Mutants L3-M13, M14. |
| L3-6 | The gate's refusal and the JSON payload had no row (M26–M28). | Confirmed. | `gateRefusal` and `jsonOf` pulled out of `main()`, each with a row. `main()`'s text row pins `if (refusal) stop(refusal, 3)`, `jsonOf(result)` and `registerNeverPrinted(...)`. Mutants L3-M26, M27, M28, M28b. |
| L3-7 | Only `pending` and `expired` fed the unavailable reasons (M11a/b). | Confirmed. | Every selectable and terminal status. Mutants L3-M11a, M11b. |
| L3-8 | The last hour's upper edge was unpinned (M15); M16 (the `closeAt` fallback) survived. | Partly confirmed. A swap after the close is hard to reach. | Rows at the close and one second after, and after a half day's close. Mutant L3-M15. **M16 not fixed:** tapes exist only for calendar dates, so the fallback is not reached. |
| L3-9 | The tempo lookup was unpinned (M17, M24). | Confirmed. M24 is reachable. | Rows with several perCheck rows and a null-tick one. Mutants L3-M17, M24. |
| L3-10 | Auxiliary counts were never asserted (M12, M18–M21, M23). | Confirmed. | p90, the even-count middle, the "earlier" buckets, the fullest cell by answers with a tie. M12's target was removed (now currency, C1–C3). Mutants L3-M18 to M21, M23. |
| L3-11 | The sort could be removed (M22). | Partly confirmed. That Firestore returns a collection group in path order is from recall, not verified. | A reversed-input row: the whole result and the text are unchanged. It stands without that claim. Mutant L3-M22. |
| L3-12 | No fixture had an unscored check row; M4 would throw on real data. | Confirmed, conditional. | Moot: the fallback is removed. A row puts evaluation and run rows beside the swap. |
| L3-13 | The Sep 23 placement row summed the cells and could not see where a swap lands. | Confirmed. | The row now asserts every cell for each rule. |
| L3-14 | Fixture shapes the writer never writes. | Confirmed. | Removed: the `price:BBB@close` with a gap, and the entry check with a tickSeq. |
| L3-15 | Sep 23's tags are the could-not-tag shape. | Confirmed. | A row: "tags unavailable" ×3. |
| L3-16 | Small fixture inconsistencies. | Confirmed, nit. | The `unfinished` day's checks now carry its own date. The default final of 10/4 against checks of 30/20 is left: the census never compares them. |
| L3-17 | `byCloseStatus` ties printed in input order. | Confirmed, nit. | Counted after the sort, and `kv` breaks ties by name. |
| (M25) | The stamp taken from the first day. | Survived at the snapshot. | **Not fixed:** a battle's stamp is set at creation and never changes mid-game. Not carried into the battery. |

## The mutation battery

Run by `scratchpad/battery/run.mjs`. It plants each mutant in the census and runs only `scripts/census-film-room-section.test.js` (vitest, TZ=UTC, JSON reporter). It records the exit code and failed row names, and restores from `git show HEAD:`.
- **Control (unmutated):** 48 of 48, exit 0.
- **A kill** is a non-zero exit with named failed rows. A file that failed to load is not counted as a kill.
- **Restore:** the census was restored clean after every run.

**Results:** 56 defined, 56 run, 56 killed, 0 by a load failure.

The first run killed 53. Two rows were then strengthened and the battery re-run:
- L3-M13 survived, because the gap fixture was symmetric;
- F16 survived, because the row did not pin the `--json` stop's place.

One result was a load failure, so not a kill: F03, because a describe block read `byStamp` at collection time. It is now read inside each row.

| Group | Mutants |
|---|---|
| This session's first 15 | S01 exclusive Close boundary · S02 stall rule as platform · S03 games with no swap dropped · S04 bought name at the swap as a path sample · S05 prototype keys as makers · S06 a skipped day counted · S07 zero as beat · S08 owners in id order · S09 whole points truncated · S10 half up · S11 stamp ignored · S12 state moves from hundredths · S13 zero at whole points as exactly zero · S14 `argsOf` accepts anything · S15 the usage stop after the credential lookup |
| Lens 3, re-anchored (22) | M5 · M7 · M8 · M9 · M10 · M11a · M11b · M13 · M14 · M15 · M17 · M24 · M18 · M19 · M20 · M21 · M22 · M23 · M26 · M27 · M28 · M28b (`gateRefusal` never refuses) |
| Currency (3) | C1 every replay current · C2 earlier logic as stale · C3 not-current answers never counted |
| The fixes (16) | F01 an earlier check taken · F02 unscored check misnamed · F03 stamps pooled · F04 owner grids pooled · F05 partial kinds lumped · F06 skipped as none written · F07 unavailable as not recorded · F08 missing day never counted · F09 summary without dates · F10 raw string through `vocab` · F11 `bump` without the guard · F12 `--json` over an existing file · F13 no `wx` · F14 backslash path kept · F15 no-opponent reasons crossed · F16 the `--json` stop after the credential lookup |

## Final checks

- **The census test on the final code** (`e883384a`): 48 of 48 under TZ=UTC, America/New_York and Asia/Kolkata.
- **The battery on the same code:** 56 of 56 killed, control 48 of 48, census restored clean.
- **Full Linux suite at `b768fa48`:** exit 0. 9,871 files; 42,083 tests: 41,854 passed, 0 failed, 229 skipped. The census file passed its 48 rows. WSL, TZ=UTC, 8 workers, Node 20.20.2, lockfile `6d01297094c2`.
- **vite build at `b768fa48`:** exit 0, built in 18 s, output outside the tree. The only warning is the chunk-size note every build prints.
- **The commit after `b768fa48`** changes only this file, so both runs hold for the pushed head.
