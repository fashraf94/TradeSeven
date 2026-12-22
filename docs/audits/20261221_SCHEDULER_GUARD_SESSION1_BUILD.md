# Scheduler guard (row F): session 1 build report

21 Dec 2026, US Central. Build prompt "scheduled jobs accept only the scheduler's secret" (17 Dec), the founder's go and answers Q-1 to Q-7 (21 Dec). Session 1 builds and runs the suite. Session 2 does the review, the planted-bug battery, the fixes, the final suite on the merged tree, and the records. **Session 1 is done and STOPPED.**

Branch `claude/scheduler-guard`, cut from main `b7c6cc115`. Head `c39354695`. Draft PR [#1200](https://github.com/fashraf94/TradeSeven/pull/1200), titled "Hold: …". Not marked ready, not merged.

## Verdict

| # | Item | Result | Cite |
|---|---|---|---|
| 1 | One guard, one meaning | `isCronSecretValid(req)` admits only when `CRON_SECRET` is set and not blank, and the whole `Authorization` value equals `Bearer <secret as stored>`. It compares in constant time: `timingSafeEqual` over SHA-256 digests. | `api/_utils/cronSecretAuth.js:35-40` VERIFIED |
| 2 | Q-4 agreement | Admits exactly what `film-room-debrief` admitted. Checked on all 37 table cases plus a 14 × 14 × 11 sweep; at least 10 cases admitted. | `api/_utils/cronSecretAuth.test.js` VERIFIED |
| 3 | Handlers moved | 54 of 54: the founder's 52, `film-room-debrief` and `activate-training-pod`. The only change in each handler is its guard, plus comments about the old guard. `api/agent/decide.js` is untouched (fenced). | census row 5, matrix VERIFIED |
| 4 | Census | 12 rows. It fails on: any `x-vercel-cron` reader; any `CRON_SECRET` reader or `Bearer` comparison outside the named exceptions; a listed handler off the one form; or a `vercel.json` cron path off the list. | `api/_utils/cronSecretAuth.census.test.js` VERIFIED |
| 5 | Runtime matrix | All 54 handlers × their methods. 13 refused credentials each answer 401 with no work. The bearer gets past the guard: 74 of 104 admitted calls reached work (the floor is 60). | `api/cron/schedulerGuard.everyHandler.test.js` VERIFIED |
| 6 | Calls between jobs | training-pick → activate-training-pod is admitted. The orchestrator → `decide.js` deploy request passes both checks. With no secret, or a different secret, the call is refused. | `api/tournament/schedulerGuard.interJob.test.js:83-123` VERIFIED |
| 7 | Wire (Q-1) | The version is in no generation key; proof in `20261221_Q1_WIRE_VERSION_PROOF.md`. `WIRE_GENERATION_VERSION` went 24 → 25 and the baseline was regenerated on Linux. 9 per-file hashes moved: the 8 seam files and `wireContracts.js`. | `api/_utils/wireContracts.js:206` VERIFIED |
| 8 | Finding H (Q-6) | `bugReports/{reportId}` and `bugReports/_counter` deny every client read and write. 14 emulator rows pass. **No deploy.** | `firestore.rules:980-985`, `test/rules/bugReportsDenials.rules.mjs` VERIFIED |
| 9 | Docs (Q-5) | BUILD_RULES §6 line, as proposed. `MANDATE_RUNBOOK.md:78`. Guard comments. | `docs/BUILD_RULES.md:81` VERIFIED |
| 10 | Full suite (WSL, Linux) | exit 0. Test Files: 1866 passed, 16 skipped, 1882 in all. Tests: 47426 passed, 231 skipped, 47657 in all. Node 20.20.2, TZ=UTC, 8 workers, flock; 1:32 to 1:40 AM CT. The first run, on `0ce1f97af`, had 1 failed file (oneDoor.census, fixed in `c39354695`) | `c39354695` VERIFIED |
| 11 | test:rules (Windows, LF snapshot) | `Test Files 56 passed (56)`, `Tests 993 passed (993)`, exit 0 | `f2186caaf` (rules unchanged since) VERIFIED |
| 12 | lint:gate (LF snapshot) | exit 0, no output | `c39354695` VERIFIED |
| 13 | vite build | exit 0. Byte-identical to main `b7c6cc115`: all 129 files in `dist`, maps included. Tailwind scans only `src/` and `index.html` | VERIFIED |
| 14 | Header senders outside `api/` | None. No `x-vercel-cron` in `.github/`, `scripts/`, `src/` or `vercel.json`, and no workflow calls a job path. | `git grep` at `c39354695` VERIFIED |
| 15 | Live site | No request to production or any preview. No secret value read, printed, logged or committed. The test secret is `made-up-cron-secret-for-tests`. | — |
| 16 | Cost | No model call and no search, in the build or the tests. | — |

## What changed from the Phase 0 plan (for session 2 and the founder)

1. **No `requireCronSecret`.** The guard module exports `isCronSecretValid` only. Each handler keeps its own refusal line, `401 { error: 'Unauthorized' }`, word for word. That keeps "the only diff in a handler is its guard" literal. The census pins the one form.
2. **The test helper is named `withCronTestSecret`** (`api/_utils/__fixtures__/cronAuth.js`). The first name, `useCronTestSecret`, failed lint:gate's rules-of-hooks check (34 errors), so it was renamed. No behaviour changed.
3. **A Film Room census needed one entry.** `api/_utils/filmRoom/oneDoor.census.test.js` requires the debrief job to reach only modules its sample pack also reaches (DE-8). The job now also reaches the guard module. The rule gained `besides: ['api/_utils/cronSecretAuth.js']`, which:
   - must be reached by the job;
   - must not be reached by the pack;
   - allows nothing else.
   I planted three cases and all three fail: a stale entry, a second module beyond the pack, and the pack reaching the guard. This was the only failure in the first full suite run, on `0ce1f97af`.
4. **Existing test rows changed by the new meaning (all deliberate):**
   - `daily-bars.test.js` and `setup-evidence-sweep.test.js`: the header alone now gets 401 and the bearer gets 200.
   - `film-tape-close.test.js` L3-F5: the header plus the admin secret now gets 401 (it was 400).
   - `openPaidRoutes.everyMethod.test.js`: a new row covers the header alone, an unset secret, the header with `Bearer undefined`, and an empty secret, on GET and POST.
5. **The WSL test tree has its own `npm ci`.** The shared `~/pd-ci` install is older than main's lockfile (it lacks `three` and `unpdf`). The worktree `~/pd-ci-sg` therefore got a fresh, lockfile-exact install instead of the usual node_modules link.

## Behaviour notes (left as is unless the founder says otherwise)

- `activate-training-pod` used to admit a secret made only of spaces (`Boolean(' ')`). It no longer does.
- `api/agent/decide.js` (fenced) still admits a secret that is blank but not empty. Left as it is.
- `docs/LIVE_DRAFT_PREVIEW_SMOKE.md:35, :83` and `docs/MANIFEST_WRITE_FLIP_PREVIEW_SMOKE.md:55` still tell a by-hand caller they may send the header. They were not in Q-5's list. After merge the header is refused, so the bearer line in those same docs is the one that works.
- Windows-only reds, unchanged by this build (Linux is green):
  - `astraD2Findings` and `film-tape-backfill.e2e`: they import shebang scripts;
  - the `agent-evaluate.evalRun` "exactly ONE block" row and the `dailyBarsImportGuard` "the library logs in run.js only" row: CRLF.

## For session 2

- Start from the pushed branch. Do not re-run session 1's steps.
- PR 1197 (`claude/nightly-facts`) is still an open draft. It touches `dailyBarsImportGuard.test.js` (this branch added `api/_utils/cronSecretAuth.js` to the daily-bars import pin at `:75`) and `firestore.rules`. It also touches `daily-bars.dark.test.js`, which this branch edited too. Merge `origin/main` before the final suite. If 1197 has landed by then, recheck `daily-bars.js`, its import pin and the rules file against it.
- The final report gives Flash, in order:
  1. the two checks before merging;
  2. when to merge;
  3. what to watch;
  4. the way back;
  5. the rules deploy as its own step;
  6. the PowerShell by-hand run line.

  They are drafted in the PR body and in Phase 0 §7.
