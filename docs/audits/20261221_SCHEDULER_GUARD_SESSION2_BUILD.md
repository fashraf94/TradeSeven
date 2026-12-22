# Scheduler guard (row F): session 2 build report

21 Dec 2026, US Central. This follows the plan-thread page "Scheduler guard (row F): session 1 accepted, and the go for session 2 (Dec 21, 2026)". Session 2 did:
- the review BUILD_RULES §2 asks for, with lenses and refuters;
- the fixes;
- the merges of main;
- the planted-bug battery;
- `vite build`, `lint:gate`, `test:rules` and the full suite once in WSL, on the merged tree;
- this record and the review record, `docs/audits/20261221_SCHEDULER_GUARD_REVIEW.md`.

**Session 2 is done and STOPPED.**

Branch `claude/scheduler-guard`. Draft PR [#1200](https://github.com/fashraf94/TradeSeven/pull/1200), titled "Hold: …". Not marked ready, not merged. The code is frozen at `8c4acb15c`. This record's own commit holds only `docs/audits/` files. Main was merged in once more after the stop, and the checks were run again (§10).

## Verdict

| # | Item | Result |
|---|---|---|
| 1 | Review (BUILD_RULES §2) | Six lenses, each with its own refuter. **No live defect.** The guard admits exactly what `film-room-debrief` admitted, and each of the 54 handlers differs from main only by its guard. The test nets had gaps, all fixed or named. Details are in the review record. |
| 2 | Ruling 1 (by-hand lines) | Three lines now send the bearer only (§2). The `docs/` sweep found no other line that tells a person to send `x-vercel-cron`. |
| 3 | Ruling 2 (`decide.js`) | Untouched. Its blank-but-not-empty case is left as it is (§3). |
| 4 | Ruling 3 (`activate-training-pod`) | Accepted. A secret of only spaces is refused (§3). |
| 5 | Merges of main | #1201 (`07834150d`), then #1197 (`677d600dc`), then #1202 (`e4d3f072a`). All three landed before this PR, so **this PR merges last**. The final checks ran on the merged tree (§4). |
| 6 | Fixes from the review | Three commits, plus the one test file in the #1202 merge. Test files and one fixture comment only. No handler, guard or rules change (§5). |
| 7 | Planted bugs | **44 planted, 44 caught, none survived**, on the frozen code (the review record §4) |
| 8 | `vite build` | Byte for byte the same as main `e4d3f072a`: all 129 built files, maps included, built in WSL at `8c4acb15c`. A control proves the comparison can see a change: a Tailwind class planted in an `api/` file changed 120 of the 129 files (119 under new content-hash names, one in place) (§6). |
| 9 | `lint:gate`, `test:rules`, full suite (WSL) | Each run once on the frozen code `8c4acb15c`, the merged tree (§6). Full suite: exit 0. Test Files: 1876 passed, 16 skipped (1892). Tests: 47860 passed, 231 skipped (48091). 463 s. `lint:gate`: exit 0. `test:rules`: exit 0. Test Files: 57 passed. Tests: 1015 passed. Session 1 had 56 files and 993 tests; since then, L5-1 added 5 rows, and the merges of #1201 and #1197 added their own rows. |
| 10 | Live site, secrets, cost | No request to production or any preview. No secret value read, printed, logged or committed: the tests use the made-up `made-up-cron-secret-for-tests`. No rules deploy. No model call. |

## 1. The order of work

1. Ruling 1's docs lines: `5ae1a8277`.
2. Merge main `07834150d` (#1201, player removal): `253cdea60`. This is the commit the six lenses read.
3. The review: six lenses, then six refuters. #1197 merged while the lenses ran (11:57 AM CT); lens L6 caught it.
4. Merge main `677d600dc` (#1197, nightly facts): `453b60a21`. This is the commit the refuters read. Rechecked against #1197 (§4).
5. Fixes L1-1, L1-2, L2-2, L5-1: `0e71cc6c4`.
6. Merge main `e4d3f072a` (#1202, nightly prices on, merged 12:55 PM CT): `5f37a52e5`. Flash's instruction is in §4.
7. Fixes L3-1, L3-3 (with the refuter's two new findings), L3-4: `98aac2f77`.
8. Fixes L4-1 to L4-9 and the census timing: `8c4acb15c`. **The code is frozen here.**
9. The build comparison and the battery, both on the frozen code.
10. `lint:gate`, `test:rules` and the full suite, each once, on `8c4acb15c`. Then this record and the review record, in a commit that adds only these two files.

## 2. Ruling 1: the by-hand lines

Changed in this PR, each now naming the bearer only:

| File | Line now | Was |
|---|---|---|
| `docs/LIVE_DRAFT_PREVIEW_SMOKE.md` | `:35-36` "handler by hand with `Authorization: Bearer <CRON_SECRET>` only (the one scheduler guard, `api/_utils/cronSecretAuth.js`)." | "either `x-vercel-cron: 1` **or** `Authorization: Bearer <CRON_SECRET>`" |
| `docs/LIVE_DRAFT_PREVIEW_SMOKE.md` | `:83` `Authorization: Bearer <CRON_SECRET>` | the same, with `# or header  x-vercel-cron: 1` after it |
| `docs/MANIFEST_WRITE_FLIP_PREVIEW_SMOKE.md` | `:54-55` "drive the orchestrator handler by hand on preview with `Authorization: Bearer <CRON_SECRET>` only (the one scheduler guard)." | "with the `CRON_SECRET` / `x-vercel-cron` pattern" |

**The sweep.** I searched `docs/` once for `x-vercel-cron`, `vercel-cron`, "cron header" and "header alone", case ignored. I found no other line that tells a person to send the header. These lines name it, but none instructs anyone to send it:

| Line | What it is |
|---|---|
| `docs/ARCHETYPE_CONTROL_CENSUS_REPORT_V1.md:1019` | A report describing the old auth pattern |
| `docs/README.md:333` | An index row summarising a Film Room audit |
| `docs/SPEC1_MANDATE_SUBSTRATE_SPEC_V1_4.md:391` | A spec's past requirement |
| `docs/specs/CHART_EVIDENCE_SPEC_V1.md:52` | A spec's past requirement |
| `docs/specs/FILM_ROOM_BUILD_D_SPEC_V1_AMENDMENT_F_20261122.md:90`, `:95`, `:98` | A spec amendment: the header alone stopped admitting for D2, and the other crons were the founder's separate item (this one) |
| `docs/BUILD_RULES.md:81`, `docs/MANDATE_RUNBOOK.md:78` | Already the new rule (Q-5, session 1) |

Records of past work under `docs/audits/` are history and stay as written.

**Outside `docs/`.** One file was seen but not changed: `DAILY_REGIME_BRIEF_TECHNICAL_REFERENCE.md:146-153`, at the repo root. It shows the old header-or-bearer code as the handler's auth, which is false after this merge. It is a description, not an instruction, and its smoke recipe at `:305-306` already sends the bearer. This is question 2 in §8.

## 3. Rulings 2 and 3

- **Ruling 2.** `api/agent/decide.js` is fenced (BUILD_RULES §1) and untouched; its blob equals main's.
  - Its `isInternalDeployCaller` still admits a secret that is blank but not empty, sent exactly. It also compares with plain `===`, not in constant time. **Left as it is.**
  - The tests call `isInternalDeployCaller` in `api/tournament/schedulerGuard.interJob.test.js:113-129`; it is not edited.
  - The census now also fails if any other file names it (row 2d, from review L4-6). That keeps it from becoming a second door for scheduled jobs.
- **Ruling 3.** `activate-training-pod` used to admit a secret made only of spaces (`Boolean(' ')`). It now refuses one, like every guarded handler. **Accepted.**

## 4. The merges of main

**#1197 (`677d600dc`), merged into the branch as `453b60a21`.** The merge was clean. The four things the go named were rechecked against it:

| Item | Result |
|---|---|
| `api/cron/daily-bars.js` | #1197 does not change it |
| Its import pin | `api/_utils/dailyBars/dailyBarsImportGuard.test.js:85` still lists `api/_utils/cronSecretAuth.js`. #1197 added its facts modules and scripts around it |
| `api/cron/daily-bars.dark.test.js` | #1197 added only a 20 s row limit. The file kept this branch's `withCronTestSecret()` and `cronHeaders()` |
| `firestore.rules` | #1197's `dailySplitFiles` block (`if false`) sits in another region from `bugReports` (`:980-985`), which is unchanged |

`vercel.json` is unchanged from main through every merge.

**#1202 (`e4d3f072a`), merged as `5f37a52e5`.** Flash's instruction: "keep 1202's version of api/cron/daily-bars.dark.test.js and change its scheduled call to send the bearer."
- That file was the one conflict. #1202's version is kept as it is, with this branch's two changes on top:
  - the file sets the made-up test secret (`withCronTestSecret()`);
  - its cron call, the `no_vendor_key` row, sends `cronHeaders()` in place of `{ 'x-vercel-cron': '1' }`, which the guard refuses.
- #1202's other three files merged cleanly: `src/config/dailyBarsFlags.js`, its test, and `flagPinGuard.test.js`.
- With `DAILY_BARS_ENABLED` now on, the runtime matrix's admitted `daily-bars` calls reach work. That is in the matrix's count.
- On Linux, these all passed: the guard, census, matrix and between-jobs tests, the every-method test, the import pin, both daily-bars tests, the Film Room census, and #1202's two flag tests.

**The order.** #1197 and #1202 both merged before this PR. So this PR is the one that merges second, and it was rerun on the merged tree (§6).

## 5. What the review changed

Only tests and one fixture comment changed. Rule 5 stands: a handler's only diff is its guard. `git diff 453b60a21 8c4acb15c` touches no handler, no guard and no rules.

| Commit | Files | Review ids |
|---|---|---|
| `0e71cc6c4` | `api/_utils/cronSecretAuth.test.js`: two encoding rows, and the guard's whole code pinned | L1-1, L1-2 |
| | `api/_utils/__fixtures__/scheduledJobHandlers.js`: the `methods` note now says an OPTIONS preflight or the rate limiter may answer first | L2-2 |
| | `test/rules/bugReportsDenials.rules.mjs`: every client is refused creating the counter when it is absent | L5-1 |
| `5f37a52e5` | `api/cron/daily-bars.dark.test.js`, the merge of #1202 (§4) | — |
| `98aac2f77` | `api/cron/film-tape-close.test.js`: the admin-only row sends the bearer with `ADMIN_SECRET` set | L3-1 |
| | `api/cron/schedulerGuard.everyHandler.test.js`: the clock pinned; work counted per call; an admitted call that throws a non-sentinel error or answers 5xx with no work is a problem | L3-3, refuter NEW-1, NEW-2 |
| | `api/cron/daily-bars.test.js`, `api/cron/setup-evidence-sweep.test.js`: header comments | L3-4 |
| `8c4acb15c` | `api/_utils/cronSecretAuth.census.test.js`: rule 3 by an exact list of work-free steps; readings broadened; row 2d; header and OUT OF REACH; the tree parsed once up front | L4-1 to L4-9, L2-1 |
| | `api/cron/schedulerGuard.everyHandler.test.js`: every unserved method gets the refused credentials | L4-1 |

Row counts: guard test 43 → 46, census 12 → 45, matrix 110 → 164, bug-reports rules test 14 → 19.

## 6. Checks

| Check | Where | Result |
|---|---|---|
| Targeted, Linux | WSL `~/pd-ci-sg`, Node 20.20.2, TZ=UTC, 8 workers, `8c4acb15c` | 12 files, 619 tests, exit 0: the guard, census, matrix, between-jobs, every-method, import pin, both daily-bars tests, setup-evidence-sweep, film-tape-close, tapeAstraDelta and the Film Room census |
| `vite build` | WSL, `8c4acb15c` against main `e4d3f072a` | Exit 0 both. All 129 files byte-identical (sha256), maps included. **Control:** a planted Tailwind class (`bg-[#123457]`, in a comment in `api/cron/live-draft-fire.js`) changed 120 of the 129 files (119 under new content-hash names, one in place). The file was restored, and `git diff` was clean |
| Planted bugs | Windows, an LF `git archive` of `8c4acb15c` | The review record §4 |
| Full suite | WSL `~/pd-ci-sg`, Node 20.20.2, TZ=UTC, 8 workers, under `flock`, `8c4acb15c` | exit 0. Test Files: 1876 passed, 16 skipped (1892). Tests: 47860 passed, 231 skipped (48091). 463 s |
| `lint:gate` | WSL, `8c4acb15c` | exit 0 |
| `test:rules` | WSL, the Firestore emulator, `8c4acb15c` | exit 0. Test Files: 57 passed. Tests: 1015 passed. Session 1 had 56 files and 993 tests; since then, L5-1 added 5 rows, and the merges of #1201 and #1197 added their own rows |

## 7. Left as it is

These are recorded here and not changed. Each is outside the letter, pre-existing, or by design:

- **Stale "Called by Vercel cron" headers** (review L2-3) in:
  - `api/earnings/resolve-tournament.js:3-6`;
  - `api/options/resolve-tournament.js:3`;
  - `api/options/transition-status.js:3`.

  No schedule calls these three, and none did at base: their crons were removed in `0e242cc90` and `b9f723e70` (options) and `6fe210cb0` (earnings). The two options files are guarded handlers, so rule 5 forbids a comment edit there. This is question 1 in §8.
- **Swaps to the test helper that do nothing** (L3-6). Four files call the sweeps directly and never build a request:
  - `practiceFieldNoBook.trace`;
  - `practiceFieldIsolation`;
  - `mandateIntegrationHarness`;
  - `mandateBatchInterleavings`.

  Dropping the swaps would be churn against the letter. Putting the header back would re-plant it.
- **`api/_utils/filmTape/tapeAstraDelta.test.js:1274`** (L3-2) passes for the wrong reason: it stops at the cron guard. It is true and harmless. Phase 0 (`docs/audits/20261221_SCHEDULER_GUARD_PHASE0.md:253`) promised the "bearer without the admin secret" adaptation for `film-tape-close.test.js:151-153` (line numbers at main `b7c6cc115`). That row already had it: the bearer alone, refused by the admin check, at `:151` then and `:157` at the frozen code. In tapeAstraDelta, `:1273` carries the same proof. Both turn red when the admin check is switched off (battery M2). The lens read Phase 0's citation as `:136`, which is a different row; that row is review L3-1, now rewritten.
- **#1202's dark test wording.** Its header and its first row's title say "without the cron header or the secret". That is true (a call with neither is refused), but it reads as if the header were a credential. It is the "misleading only" class of L3-4, and Flash said to keep #1202's version.
- **`api/cron/daily-bars.test.js:6`** says the dark test "runs the switch-off row". Since #1202 it runs the switch-on rows. That line is #1202's context, not this PR's.
- **`film-tape-close` backfill with the bearer alone.**
  - While `ADMIN_SECRET` is unset, as it is today, the admin check falls back to `CRON_SECRET`. So the bearer alone can run a backfill.
  - Main allowed the same, and also the header plus `x-admin-secret`, so this branch is strictly narrower.
  - The scheduled call never backfills, because its path has no query (`vercel.json:213`).
  - With `ADMIN_SECRET` set, the rewritten row proves the bearer alone is refused.
- **What neither test net sees** (review L4, the census header's OUT OF REACH):
  - a module's top-level code;
  - code in the shared modules a handler imports;
  - a write to a global's property;
  - work over a channel the matrix does not count (`node:https`, `child_process`);
  - a `vercel.json` rewrite;
  - `.ts` and `*.test.mjs` files under `api/` (none today).

  The L4 refuter proved the first class concretely: module-level work gated on an environment variable passes both nets. Code review covers these.
- **`isCronSecretValid(undefined)` answers false where the old code threw** (L1-3). No call site passes no request.
- **Two Q-1 notes** (review L5-4, L5-5):
  - **The third store.** The proof says "one stored field". In fact the version also lands on the batch document: `api/fantasytimes/submit-earnings-batch.js:308` writes `wireGenerationConfig` onto `fantasyTimesBatches/{id}`, gated by `WIRE_WRITES_ENABLED`. So the field lands in three places: the envelope, the ledger entry and the batch document, all with the same value, 25. It is still in no key, so the verdict stands.
  - **Line numbers.** The proof's line numbers are main `b7c6cc115`'s, as it says. Two have moved on this branch: `wireContracts.js:195` → `:206`, and `poll-batch.js:181` → `:180`.

## 8. Questions for Flash (none blocks the merge)

1. **The three stale "Called by Vercel cron" headers** (§7). Should they be fixed in a later, comment-only change?
2. **`DAILY_REGIME_BRIEF_TECHNICAL_REFERENCE.md:146-153`** (repo root) shows the old guard as the handler's auth. Should it be replaced with a pointer to the one guard?
3. **`docs/MANDATE_RUNBOOK.md:79`** says neither mandate cron is in `vercel.json`. Both are (`vercel.json:197`, `:201`), and have been since the commit that wrote the sentence (`e9459ebff`, 13 Aug). It also cites the gate at `mandate-evaluate.js:237-239`; the gate is at `:339-341`. Should it be fixed? It is outside Q-5's line (`:78`).
4. **Instant Rollback.** After an Instant Rollback, does Vercel give the domain to the revert's new build on its own, or does it stay pinned to the rolled-back deployment until Flash promotes again? The repo does not say; Vercel's Instant Rollback page does. This decides the wording of step 4 of the way back.
5. **Log retention.** How far back do Vercel's logs reach? If they don't reach back to Friday, the Monday check finds no run to read. The fallback is to wait for the 9:45 PM run.

## 9. Going live

The two checks before merging, when to merge, what to watch, the way back, the rules deploy and the PowerShell by-hand line are in the pull request's description, in that order. They correct Phase 0 §7 in these ways (review L6):
- **The production address.** It is `https://www.fantasytrades.io` (`api/_utils/tournamentOrchestrator.js:250-263`), never the bare domain: the bare domain answers 307 and drops Authorization. `trade-seven-cyan.vercel.app` was ASSUMED in Phase 0.
- **The 15 minutes** start when the new production deployment is Ready, not at the merge. Until then, the old deployment answers the jobs, and its guard also admits the bearer.
- **Four jobs take POST only:**
  - `art-director`, `generate-macro`, `generate-mover`, and `activate-training-pod` (missing from Phase 0's list);
  - each needs a JSON body: without one it answers 400 and does no work, and with one, the first three spend money.
- **`?nextArc=1` is not needed**, because `LEAGUE_NEXT_ARC_ENABLED` is on.
- **`migrate-dates`** needs `&dryRun=true` first, since `?testMode=true` alone applies its fixes.
- **The by-hand line** uses the house form: a hidden prompt, the secret kept in-process, and `Invoke-RestMethod` (Film Room B1, `docs/audits/20261012_BUILD_FILM_ROOM_B1.md:186-189`). It does not put the secret in `$env:` on a `curl.exe` command line.
- **Phase 0 `:361`** says the debrief "runs Mon-Fri" because of its mode. The schedule decides when it runs. Any answer but 401 proves the bearer matches.

## 10. After the stop: main merged in again

Later on 21 Dec, main moved to `6faf7c339` (#1203 the card coverage count, #1204 the safety settings, #1205 what wakes research, #1206 the components skill). Flash asked for the branch to be updated. It was merged in as `4276289c1`, with no conflict.

**What the merge touched.**
- One file changed on both sides: `api/_utils/dailyBars/dailyBarsImportGuard.test.js`. Main added the card coverage reader to its lists. This branch's line for `cronSecretAuth.js` is kept, and moved from `:85` to `:86`.
- Every other file in this branch's diff against main is the same as before the merge.
- Main added no scheduled job, and nothing that reads `x-vercel-cron` or `CRON_SECRET`. It did not change `vercel.json`, `firestore.rules`, `src/` or the lockfile.

**The checks, run again on `4276289c1`** (WSL, Node 20.20.2, TZ=UTC):

| Check | Result |
|---|---|
| Full suite (8 workers, under `flock`) | exit 0. Test Files: 1888 passed, 16 skipped (1904). Tests: 48112 passed, 231 skipped (48343). 474 s |
| `test:rules` | exit 0. Test Files: 57 passed. Tests: 1015 passed |
| `lint:gate` | exit 0 |
| `vite build` | Byte for byte the same as main `6faf7c339`: all 129 files, maps included |

**Not run again:** the review and the planted bugs. The guard, the handlers, their tests, the rules and `vercel.json` are the same, byte for byte, at `8c4acb15c` and `4276289c1`, so §6 and the review record stand.
