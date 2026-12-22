# Scheduler guard (row F): Phase 0 record

Saved on the branch on 21 Dec 2026, at the founder's request in the go for session 2. It has three parts, each copied word for word from the session's inputs and outputs:

1. the build prompt the session was given at the start (17 Dec 2026);
2. the Phase 0 report (21 Dec 2026, read-only, ended in a STOP);
3. the founder's go, with the answers to Q-1 to Q-7 (21 Dec 2026).

The Q-1 proof and the session 1 report sit beside this file: `20261221_SCHEDULER_GUARD_Q1_WIRE_VERSION_PROOF.md` and `20261221_SCHEDULER_GUARD_SESSION1_BUILD.md`.

---

<!-- Part 1 of 3: the build prompt, word for word -->

# Build prompt: scheduled jobs accept only the scheduler's secret

**Date:** 17 Dec 2026 · **From:** the beta build plan thread (row F of the open-routes report of 17 Dec) · **For:** a fresh local Claude Code session on the founder's own machine
**Attached by the founder:** nothing. This prompt is the whole brief.
**Status:** run only AFTER the pull request of `claude/open-paid-routes` (rows A to E) is merged, because both change seven of the same handlers. Phase 0 is read-only.
**Branch:** `claude/scheduler-guard`, cut fresh from `main` after the "go".
**Ends as:** a draft pull request on Hold. You push, report and stop. **The founder merges only after confirming `CRON_SECRET` is set in Production** (section 4).
**Cost:** nothing. No model call and no search, in the build or the tests.
**Planned size:** 1 to 2 sessions.

---

## 0. What this is, in plain terms

Almost every scheduled job on the site decides that a request comes from the hosting scheduler in this way: the request carries the header `x-vercel-cron: 1`, OR it carries `Authorization: Bearer <CRON_SECRET>`. The open-routes report of 17 Dec (its build record is in `docs/audits/` once rows A to E are merged; read it first) found:

- 53 handlers admit a request on the header alone. The hosting provider's documentation names only the secret as the way to verify a scheduled call, never mentions that header, and nowhere says an outside caller's copy of it is removed. So the header must be treated as something anyone can send.
- 50 of them also admit the literal `Bearer undefined` when the secret is not set.
- The jobs behind these checks include the trading agent's evaluation tick, the daily scores, and jobs that reach every paid vendor.
- One handler already does it right: `api/cron/film-room-debrief.js` (lines 42 to 46 at `6d0d982`) admits only the bearer with a non-empty secret. The founder ruled that form for it (DF-7), and the wider fix is the founder's own open item from Film Room Amendment F.

Make every such handler use one shared guard of that form. Change nothing about what any job does.

## 1. Rules for this session

1. **`git fetch origin` first.** Open by reporting branch, HEAD and clean-tree status. `docs/BUILD_RULES.md` binds this session; where this prompt is stricter, this prompt wins.
2. **Phase 0 is read-only and ends in a hard STOP.** Write nothing to the repo before the founder replies "go".
3. **Never send a request to the live site**, with or without a header. Nothing here is proven by trying it. Never read, print, log or commit a secret's value; refer to secrets by name only.
4. **One guard, one meaning.** Admitted: `Authorization: Bearer <CRON_SECRET>` where the secret is set and not empty. Refused: everything else, on every method, including the header alone, `Bearer undefined`, an empty secret, and any `testMode`. The comparison must not leak timing if the house already has a helper for that; use the house's helpers and write no second way.
5. **No job's behaviour changes.** What each handler does after the guard, its schedule, its answers and its stored records stay byte for byte. The only diff in a handler is its guard.
6. **The scheduler must still get in.** Show from the provider's documentation (link and the sentence) that a scheduled call carries the bearer when `CRON_SECRET` is set. This is the fact the whole release rests on.
7. **Jobs that call other jobs.** Find every place where one handler calls another over HTTP (the tournament orchestrator and the training pick already send the bearer). Each such call must still be admitted after the change; prove it with a test.
8. **Manual runs.** The founder runs some jobs by hand. List how each is run today (a script, a workflow, a browser address) and say exactly what the founder types after the change. No secret in a URL.
9. **Plain words** in everything the founder reads. Lead each report with a short verdict table. Times in US Central. Run the full suite once at the end by this machine's own test rules (WSL), with the exit code checked and the `Test Files` line read.

## 2. Phase 0: read, report, STOP

1. **The list as it stands on `main` now.** Regenerate the report's appendix (every handler with a scheduler or secret guard: its guard line, whether it is scheduled, what admits an outside caller). Say what rows A to E already changed.
2. **The provider's documentation**, read again today: how a scheduled call is authenticated, which headers it carries, on which deployments jobs run. Links and the sentences relied on.
3. **Every caller that relies on the header today:** tests (the report counted 44 test files), scripts, workflows, other handlers. For the tests, propose the one shared test helper that replaces the header with the bearer and a test-only secret, so the 44 files change in one small, mechanical way.
4. **The shared guard:** where it lives, its exact behaviour for each case of rule 4, and whether the existing `requireAdminSecret` (`api/_utils/adminSecretAuth.js`) should be the base or stay separate (it accepts the admin secret or the scheduler's; say what each choice means for a manual run).
5. **Preview and local runs.** What happens on a preview deployment and in local development where the secret may be unset: everything refuses. Say who that affects.
6. **A related row for the founder to approve or refuse:** the open-routes report's finding H. The database rules let any signed-in player update any bug report (`firestore.rules`, the `bugReports` block) and read and write the ticket counter. Say who writes these from the browser today, and the smallest rule change that loses nothing for a real player.
7. **Go-live steps and the way back.** The exact check the founder makes before merging (the secret's name present in Production), what the first scheduled runs after release should show and where to look, and how to undo the release if jobs are refused.
8. **Size**, and where you would split.

Then **STOP** with one row per question and the list of question 1.

## 3. What to build (after "go")

- The shared guard and its tests: each case of rule 4, on GET and POST.
- Every listed handler uses it. Nothing else in a handler changes.
- The shared test helper; the test files that used the header use it instead.
- Calls between jobs still pass (rule 7).
- Finding H's rule change, only if approved, with its rules test.
- A guard-census test: a new handler that reads `x-vercel-cron` or builds its own bearer check fails the suite, so the old form cannot come back.
- Planted bugs: the header alone admits; an unset secret admits; POST skips the guard; a handler left on the old form.

## 4. The final report

1. Verdict table: build done or not; the suite's `Test Files` line and exit code; the pull request link; the count of handlers changed against the list.
2. **Before merging, the founder confirms `CRON_SECRET` exists in Production** (name only). State this at the top, in one line, and what happens if it is merged without it: every scheduled job is refused and the game stops updating.
3. What the founder types for each manual run.
4. What to look at after release, and the way back.
5. Anything left as it is, and why.

---

<!-- Part 2 of 3: the Phase 0 report, word for word -->

# Phase 0: scheduled jobs accept only the scheduler's secret (row F)

**Date:** 21 Dec 2026, US Central. **Status:** read-only. Nothing was written to the repo. **STOP:** this report ends in a hard stop, and the build starts only after the founder replies "go" and answers questions Q-1 to Q-7.

**Session preamble (BUILD_RULES §2, §3)**
- `git fetch origin` ran first.
- Branch: `claude/nostalgic-varahamihira-a77ce4`, the session's worktree. `claude/scheduler-guard` will be cut fresh from `main` after "go".
- HEAD: `b7c6cc115`, which equals `origin/main` after the fetch. The tree is clean.
- Prerequisite met: PR #1194 (`claude/open-paid-routes`, rows A to E) merged on 17 Dec at 11:31 AM Central (merge `1ae06fccb`) and is on `main`.
- Outside reads:
  - Vercel's documentation, four pages, read today. The quotes are in §2.
  - `vercel env ls production` and `vercel env ls preview`. These list variable **names and environments only**. No value was read, printed or stored.
  - No request was sent to the live site.

Each claim is marked VERIFIED (read in this session at the cited line) or ASSUMED.

---

## Verdict

| # | Question | Answer | Founder decision needed |
|---|---|---|---|
| 1 | The list on `main` now | **50 handlers admit a request on the `x-vercel-cron: 1` header alone** (40 scheduled, 10 not). **48 of them** also admit the literal `Bearer undefined` when `CRON_SECRET` is unset. **2 more** (`options/resolve-tournament`, `options/transition-status`) check only the bearer, but also admit `Bearer undefined`. The full list is Appendix A. Rows A to E took the count from 53 to 49. The nightly-bars job (#1193), merged after them, brought it to 50 | Q-2 (scope) |
| 2 | The provider's documentation | "Vercel sends `CRON_SECRET` as a bearer token in the `Authorization` header when it invokes the job." The header `x-vercel-cron` is **not mentioned anywhere**. Jobs run on production only, with GET | none |
| 3 | Callers that rely on the header | **48 test files** (not 44): 40 use the header to get in, 5 check that it is refused, and 3 must be inverted or adapted. **No** script, workflow, browser screen or other handler sends it. One test helper replaces it in each file | none |
| 4 | The shared guard | A new `api/_utils/cronSecretAuth.js`, separate from `requireAdminSecret`. Basing the guard on `requireAdminSecret` would lock the scheduler out if `ADMIN_SECRET` is ever set. Each rule-4 case is set out in §4 | Q-3 (census exceptions), Q-4 (constant-time compare) |
| 5 | Preview and local runs | **The premise is partly wrong.** `CRON_SECRET` is **set for Preview too** (one variable for Production and Preview). On a preview, a by-hand call with the bearer gets in, and the scheduler never runs there anyway. Locally the secret is unset, so everything refuses. That affects only a by-hand run on a local server, and none is documented | none |
| 6 | Finding H (bug-report rules) | **No browser code writes `bugReports` or its counter.** Only the server does, with the Admin SDK, which the rules do not bind. The smallest change is to deny every client read and write on both. Nothing is lost for a real player | **Q-6 (approve or refuse)** |
| 7 | Go-live and the way back | Before merging: (1) confirm the name `CRON_SECRET` is in Production (I saw it listed); (2) check that `film-room-debrief`'s recent runs answered 200. It has accepted only the bearer since 23 Nov, so a 200 proves the scheduler already sends the right secret. Way back: Vercel Instant Rollback, then revert the merge | none |
| 8 | Size and split | About 110 files, each a small change. That is over the review threshold (BUILD_RULES §2), so it gets the full adversarial review. **One PR**, built in session 1 and reviewed in session 2 | Q-7 |

**Two findings the brief did not foresee (both block the build until ruled):**
- **The Wire lock (Q-1).** 8 of the 50 handlers sit inside the FantasyTimes Wire's content-hash lock. Any edit to their guard forces `WIRE_GENERATION_VERSION` from 24 to 25, and new Wire stories store that number. That conflicts with rule 5 ("stored records stay byte for byte").
- **A fenced bearer check (Q-3).** `api/agent/decide.js` (fenced, BUILD_RULES §1) carries its own bearer check. The orchestrator's deploy call depends on it. The census must name it as the one exception, because it may not be edited.

---

## Questions for the founder

**Q-1. The Wire lock (blocks the build).**
- **The lock.** `api/_utils/wireGenerationBaseline.json:28-36` stores a content hash of each of these files:
  - `generate-column`
  - `generate-econ`
  - `generate-macro`
  - `generate-mover`
  - `generate-pulse`
  - `generate-recap`
  - `scan-movers`
  - `submit-earnings-batch`
- **What an edit forces.** Changing any of these files reds the lock test. The baseline cannot be regenerated without bumping `WIRE_GENERATION_VERSION` (`api/_utils/wireContracts.js:195`, now 24). VERIFIED.
- **What the bump touches.** Every new Wire story's execution record carries the number (`wireGenerationConfig.js:112` → `wireModelCall.js:70`). The editorial gate's epoch also resets, but that is dormant while `EDITORIAL_REVIEW_ENABLED = false` (`src/config/featureFlags.js:1639`). VERIFIED.
- **Precedent.** v24 (25 Oct) was the same kind of mechanical bump with no story-text change. Its baseline was regenerated on Linux.
- **Options:**
  - **(a) Bump to 25, and record it as the one stored-field change (recommended).** New stories say 25 instead of 24, and no story text changes.
  - (b) Leave these 8 handlers on the old guard. That keeps an open door into jobs that make paid model calls, so I don't recommend it.
  - (c) Another ruling.

**Q-2. Scope.**
- **Required:** the 50 header handlers plus the 2 `options/*` routes, **52 in all**. The 2 `options/*` routes are included because `Bearer undefined` is refused under rule 4.
- **Recommended, yes or no:** also move `film-room-debrief.js` and `activate-training-pod.js` onto the shared guard.
  - They already have the right meaning. Moving them leaves **one** form in the codebase, and the census can then be strict.
  - Their answers do not change. That covers the "a secret of only spaces is no secret" case, DF-7 R-6.
- **`decide.js` stays as it is,** because it is fenced. See Q-3.

**Q-3. The census (the test that keeps the old form from coming back).** Proposed: the suite fails when any non-test file under `api/` does any of the following:
- (1) reads `x-vercel-cron` in code (comments don't count; the file is read with the house lexer, `api/_utils/filmRoom/__fixtures__/jsSource.js`);
- (2) reads `CRON_SECRET` to build its own check;
- (3) is named in `vercel.json`'s `crons` but does not call the shared guard.

Named exceptions, each with its reason:

| File | Reason |
|---|---|
| `api/agent/decide.js` | Fenced. Already the right meaning (`Boolean(secret)` and exact bearer, `:88-90`) |
| `api/_utils/adminSecretAuth.js` | Admin fallback to `CRON_SECRET` |
| `api/_utils/backingFingerprint.js` | Uses the secret as a salt, not a check |
| `api/_utils/tournamentOrchestrator.js` | Sends the bearer |
| `api/tournament/training-pick.js` | Sends the bearer |
| The 7 inline-admin handlers (`academy/*` ×3, `admin/backfill-snake-draft-day`, `admin/generate-briefs`, `admin/populate-season-experiment`, `earnings/manual-resolve`) | Row M (`?secret=` in the URL), outside this task |

**Sub-question:** `api/earnings/resolve-tournament.js:186` reads the header only to label a log line "Vercel Cron" or "Manual". No scheduler calls that route.
- (a) Change that one log line to stop reading the header (recommended). The label is false today anyway.
- (b) Exempt it in the census.

**Q-4. Comparing the secret.**
- The house has **no exported** constant-time helper:
  - `api/_utils/huddle/playback.js:39-40` has a private `sameHash`.
  - `api/_utils/expiryPreviewToken.js:55` calls `crypto.timingSafeEqual` inline.
  - VERIFIED.
- Rule 4 asks for no timing leak "if the house already has a helper".
- **Options:**
  - **(a)** Plain `===`, as `film-room-debrief.js:44` and Vercel's own sample do.
  - **(b) Recommended:** `crypto.timingSafeEqual` over SHA-256 digests of both strings, inside the one new guard. This is the same Node function the two house files use. Hashing first means even the secret's length cannot leak. It costs nothing.
- Either way there is one guard and no second way.

**Q-5. Words that will contradict the code after merge.**
- `docs/BUILD_RULES.md:81` reads "Cron auth = vercel-cron header / `CRON_SECRET` (in-repo pattern)". Only a founder-cited PR may change that file. Proposed text: "Cron auth = `Authorization: Bearer <CRON_SECRET>` only, through `api/_utils/cronSecretAuth.js`; the `x-vercel-cron` header admits nothing (scheduler guard, Dec 2026). Internal service-to-service calls send the same bearer."
- Change it in this PR? Yes or no.
- Also proposed for this PR:
  - `docs/MANDATE_RUNBOOK.md:78`.
  - The comments that describe the guard itself: `daily-bars.js:14`, `setup-evidence-sweep.js:14`, `huddle-worker.js:12`, `live-draft-fire.js:16`, `mandate-rollover.js:45`, `film-tape-candles.js:35`, `film-tape-close.js:66` and `film-room-debrief.js:11-12, 39-41`.
  - I read rule 5 as allowing these, because they are part of the guard. Yes or no.

**Q-6. Finding H: approve or refuse** the rules change in §6.

**Q-7. The split.** One PR, two sessions, as in §8. Or put finding H in its own small PR, since its deploy is a separate step anyway.

---

## 1. The list as it stands on `main` (`b7c6cc115`)

Appendix A has every handler under `api/` with a scheduler or secret guard: its guard line, its schedule, what lets an outside caller in, and what runs before the guard. VERIFIED by reading each guard block and `vercel.json`.

| Group | Count | What lets an outside caller in |
|---|---|---|
| A. Header or bearer (`if (!isVercelCron && …)`) | **50** (40 scheduled, 10 not) | The header alone. 48 of them also take `Bearer undefined` when the secret is unset. `daily-bars.js:29` and `setup-evidence-sweep.js:28` check `secret.length > 0`, so they don't |
| B. Bearer only, with no empty check | **2**: `options/resolve-tournament.js:208` and `options/transition-status.js:45` (neither scheduled) | `Bearer undefined` when the secret is unset |
| C. Bearer only, empty secret refused (the target meaning) | **3**: `cron/film-room-debrief.js:44`, `tournament/activate-training-pod.js:48`, `agent/decide.js:88-90` (fenced) | Nothing without the secret |
| D. `requireAdminSecret` | 18 | Nothing without `ADMIN_SECRET` (or `CRON_SECRET` while `ADMIN_SECRET` is unset, as now) |
| E. Inline admin secret | 7 | The secret, including as `?secret=` in a URL (row M, outside this task) |

- **The schedule.** `vercel.json` holds 48 entries over 41 paths. 47 entries (40 paths) go to group A, and 1 goes to `film-room-debrief`. No group-B, group-D or group-E handler is scheduled. VERIFIED.
- **The 10 unscheduled group-A handlers:**
  - `season-daily-evaluate` and `season-pit-stop-manage` are retired but kept (BUILD_RULES §6).
  - `earnings/debug-tournaments` and `earnings/migrate-dates` also demand `?testMode=true` *after* the guard, as a second gate. It never lets anyone in. This stays as it is.
  - The rest: `fantasytimes/art-director`, `backfill-visuals`, `generate-macro`, `generate-mover`, `test-art-director` and `test-ingestion`.
- **`testMode`.** No handler admits on `testMode` any more. In `lobbies/cleanup-expired.js:318` and `options/resolve-tournament.js:217` it is a behaviour switch after the guard. VERIFIED.

**What rows A to E already changed** (VERIFIED against `6d0d9822d`, the base of #1194, where `git grep` finds 53 group-A files):
- **Row D** moved 4 group-A routes to `requireAdminSecret`: `earnings/verify-calendar`, `verify-batch`, `sync-queue` and `resolve-tournament`. That took 53 to 49. Row D also put `queue-verification` POST behind it.
- **Row B** put `earnings/verify-stock` behind `requireAdminSecret`.
- **Row E** made the check run on every method in 7 handlers, 5 from group A and the 2 in group B. Before, POST skipped it.
- **After #1194**, #1193 (nightly bars) added `cron/daily-bars.js`, which took 49 to 50.
- **A correction to the build record.** Its "48 code readers of the header remain" is low. 51 code lines read the header: the 50 guards, plus the log label at `earnings/resolve-tournament.js:186`.

## 2. The provider's documentation, read today

These pages were read today through a page-reading helper and are quoted verbatim. The founder can open each link. The site now gives the pages a canonical address under `/docs/schedules/cron-jobs/`.

| Page (last updated) | Sentence relied on |
|---|---|
| https://vercel.com/docs/cron-jobs/manage-cron-jobs (11 Dec 2026) | **"Vercel sends `CRON_SECRET` as a bearer token in the `Authorization` header when it invokes the job."** |
| same | "The `authorization` header will have the `Bearer` prefix for the value." |
| same | "Vercel invokes cron jobs on the production deployment serving your production domain, and sends that deployment's copy in the `Authorization` header." |
| same | "In your handler, reject requests if `CRON_SECRET` is missing or the header doesn't match." Their sample's check is `` if (!cronSecret \|\| authHeader !== `Bearer ${cronSecret}`) ``, then 401. That is rule 4's meaning |
| same | "Every cron job request includes the `x-vercel-cron-schedule` header" |
| same | "Editing `CRON_SECRET` in project settings changes nothing until your next deployment." |
| same | "Don't include line breaks or leading or trailing spaces, which can be added when you paste the value." |
| same | "Cron jobs do not follow redirects." and "Vercel will not retry an invocation if a cron job fails." |
| https://vercel.com/docs/cron-jobs (24 Nov 2026) | "Vercel Cron Jobs send an HTTP `GET` request to a route on your production deployment on a recurring UTC schedule." |
| same | "Vercel Functions triggered by a cron job on Vercel will always contain `vercel-cron/1.0` as the user agent." |
| https://vercel.com/docs/cron-jobs/quickstart (16 Dec 2026) | "Vercel runs cron jobs only on production deployments." |
| https://vercel.com/docs/headers/request-headers (20 Nov 2026) | No `x-vercel-cron` header is listed. Nothing says a client's own `x-vercel-*` headers are removed. The one such sentence is about a different header: "Vercel removes any `x-vercel-waf-source` header that the client sends." |

**What this means:**
- The header our 50 handlers trust is not documented at all, and nothing says an outside caller's copy is removed.
- The secret is the documented way in, and the scheduler sends it on every run when it is set.

**Not documented:**
- Whether the dashboard can run a job by hand, or what such a run sends. The pages name no "Run" button.
- Anything about Deployment Protection.

**One caveat.** The pages call this "legacy Cron Jobs", which "will be migrated to Schedules in the future." A future move to Schedules must re-check this sentence.

## 3. Every caller that relies on the header today

| Caller | Finding (VERIFIED by `git grep` over the whole repo) |
|---|---|
| Tests | **48 files** mention the header (list in Appendix B). (a) **40** use it only as the way in, and get a mechanical swap. (b) **5** only check that it is refused, or mention it in a comment; their rows stay and become guard rows. (c) **3** need more than a swap: `daily-bars.test.js:48-49` and `setup-evidence-sweep.test.js:40-41` assert that the header *admits*, so they are **inverted**. `film-tape-close.test.js:151-153` uses the header to show "the scheduled call never backfills", so it is adapted to send the bearer without the admin secret, and still proves the same thing. The same adaptation applies to `tapeAstraDelta.test.js:1274` (group b) |
| Scripts | None send it. `scripts/verify-kb-entries.js:160` and `scripts/ingest-vera.js:128` send a bearer to other routes (`academy/pull-chart-data`, `fantasytimes/ingest-deepdive`), which are outside this task |
| Workflows | None. `.github/workflows/main.yml:36-54` warms three public routes only |
| Browser screens | No `src/` file calls any of the 52 routes. `TournamentDevScreen.jsx` uses admin routes (group D) |
| Other handlers | None calls one of the 52 over HTTP. Four files import a *named function* from a group-A file and never pass through its guard: `filmTape/battleResult.js:9`, `tournamentClaims.js:39`, `scan-movers.js:11` and `test-art-director.js:6` |
| Calls between jobs (rule 7) | Two exist, and neither goes to one of the 52. (1) The orchestrator's deploy goes to `/api/agent/decide` with `Authorization: Bearer ${CRON_SECRET}` (`tournamentOrchestrator.js:313-320`). It is admitted by `isInternalDeployCaller` (`decide.js:88-90`, fenced, unchanged). (2) `training-pick.js:48-50` calls `activate-training-pod` with the same bearer, admitted at `activate-training-pod.js:48`. The build adds a row for each: the headers the caller builds, fed to the receiving check, with the secret set, are admitted. The `verify-calendar` → `verify-stock` call uses the admin secret (group D), which is outside this task |

**The proposed test helper:** `api/_utils/__fixtures__/cronAuth.js`. It goes under `__fixtures__` because censuses walk `__testsupport__`. It exports:
- `CRON_TEST_SECRET`, a fixed string that is not a real secret;
- `cronHeaders(extra)`, which returns `{ authorization: 'Bearer ' + CRON_TEST_SECRET, ...extra }`;
- `useCronTestSecret()`, which stubs `CRON_SECRET` with `vi.stubEnv` before each row and unstubs after.

Each of the 40 files changes in the same two ways: `{ 'x-vercel-cron': '1' }` becomes `cronHeaders()`, and one `useCronTestSecret()` line is added.

**Rows known to go red, fixed in the same commit:**
- `api/_utils/dailyBars/dailyBarsImportGuard.test.js:75` pins `daily-bars.js`'s exact import list, so it gains the guard module.
- The Wire lock (Q-1).
- Other censuses may need an entry for the new module. Some show only in the full suite.

## 4. The shared guard

**Where.** A new `api/_utils/cronSecretAuth.js`. It holds:
- `isCronSecretValid(req)`, a pure check;
- `requireCronSecret(req, res)`, which writes `401 { error: 'Unauthorized' }` and returns false. That is byte for byte the refusal all 52 send today.

Each handler calls it where its old guard stood. The old 3 to 5 lines become one or two. Everything that runs before the guard today stays, and none of it does any work:
- the rate limiter (15 handlers);
- a 405 for the wrong method (3 handlers);
- a CORS preflight answered 200 (2 handlers, plus the 15 behind the middleware).

The guard reads the secret when called, as `film-room-debrief.js:42` does, so tests can stub it.

**Behaviour.** The guard never reads the method, the query or any other header, so GET and POST behave alike:

| Request | Secret | Answer |
|---|---|---|
| `Authorization: Bearer <secret>` | set, not blank | **admitted** |
| `x-vercel-cron: 1` alone | any | 401 |
| `x-vercel-cron: 1` with a wrong bearer | set | 401 |
| `Bearer undefined` | unset | 401 |
| `Bearer ` (empty) | `''` | 401 |
| any | only spaces (DF-7 R-6: `trim()` is empty) | 401 to everyone |
| a wrong secret, `bearer <secret>` (lower case), `x-admin-secret: <secret>`, `?secret=<secret>`, `?testMode=true` | set | 401 |
| no `headers` object at all | any | 401 (today most handlers throw and answer 500) |

An unset secret answers **401, not 500**. That matches DF-7 and keeps every handler's answer unchanged.

**`requireAdminSecret` as the base, or separate?** Separate is recommended.
- `requireAdminSecret` compares against `ADMIN_SECRET` whenever that is set (`adminSecretAuth.js:46`), but Vercel sends `CRON_SECRET`. If the founder ever set `ADMIN_SECRET`, every scheduled job would silently be refused.
- It also opens a second door, the `x-admin-secret` header (`:29-31`).
- **For a by-hand run:**
  - With a separate guard, a by-hand run always sends `Authorization: Bearer <CRON_SECRET>`.
  - Built on `requireAdminSecret`, it would send `ADMIN_SECRET` when set (`CRON_SECRET` only when not), by either header.
- **Today `ADMIN_SECRET` is set in no environment** (`vercel env ls`, names only), so `requireAdminSecret`'s secret *is* `CRON_SECRET`. The founder has one value for both kinds of by-hand run.

**Planted bugs the build will prove are caught:**
- the header alone admits;
- an unset secret admits;
- POST skips the guard;
- a handler left on the old form;
- a census blind to a new `x-vercel-cron` reader;
- a scheduled path whose handler skips the guard.

**What the census will not catch.** A secret read built from pieces (`process.env['CRON' + '_SECRET']`) is out of reach by design. Code review covers it.

## 5. Preview and local runs

| Place | `CRON_SECRET` | What happens after the change |
|---|---|---|
| Production | set (one variable, "Production, Preview", created 335 days ago) | The scheduler sends it, and every job runs as today |
| Preview | **set, the same variable** | The scheduler never runs on a preview (docs). A by-hand call with the bearer gets in; the header alone no longer does. **Today the header opens every job on every preview, and previews use the production database**, so this change closes a second door |
| Local (`vercel dev`, `.env.local`) | not set (the Development environment lists it nowhere; the main checkout's `.env` and `.env.local` hold neither name, checked by name only) | Everything refuses until the developer puts `CRON_SECRET` in `.env.local` |
| Tests | stubbed per file | Through the new helper |

**Who is affected:**
- Only someone running a job by hand on a local server. None is documented.
- The preview smoke recipe in `DAILY_REGIME_BRIEF_TECHNICAL_REFERENCE.md:305` already sends the bearer, so it keeps working.
- Nothing in the orchestrator's preview path changes. Its deploy call goes to `decide.js`, which is not touched.

## 6. Finding H: the bug-report rules

**Today** (`firestore.rules:977-987`, VERIFIED):
- any signed-in player may **create** a report with any `userId`;
- any signed-in player may **update any** report: status, text, `reporterUid`;
- any signed-in player may **read and write** `bugReports/_counter`.

The `{reportId}` block also matches the document `_counter`, so both blocks apply to it.

**Who writes these from the browser: nobody.**
- No file in `src/` names `bugReports` or `_counter`. The only hit is a mock string in a test.
- `git log -S bugReports -- src` shows no app code ever did.
- The widget posts to `/api/bug-report` through `fetchWithAuth`. The server writes with the Admin SDK (`api/bug-report.js:161, 207, 215, 258, 372`), and security rules do not apply to it.
- A direct client create also bypasses the field limits row A1 added on the server.

**Smallest change that loses nothing:**
```
match /bugReports/{reportId} { allow read, create, update, delete: if false; }
match /bugReports/_counter   { allow read, write: if false; }
```
A rules test (`test/rules/bugReportsDenials.rules.mjs`) would show a signed-in player denied on create, update, read and the counter. It runs in WSL through `npm run test:rules`.

**Go-live.** The rules are not deployed by the merge. The founder publishes them with `npm run deploy:rules` or from the Firebase Console. The way back is to republish the previous rules.

## 7. Go-live steps and the way back

**Before merging:**
1. **Confirm `CRON_SECRET` exists in Production** (name only): Vercel → project → Settings → Environment Variables. I saw it listed for "Production, Preview".
   - **If the PR is merged without it, every scheduled job is refused (401) and the game stops updating:** scores, agent ticks, drafts, lobbies and stories.
2. **Check that the scheduler already sends the right secret.** `film-room-debrief` has refused everything but the bearer since PR #1107 (23 Nov). Its mode is `'allowlist'` (`featureFlags.js:3725`), so it runs Monday to Friday at 9:45 PM Central.
   - Open Vercel → Settings → Cron Jobs → `/api/cron/film-room-debrief` → View Logs.
   - **200s mean the bearer matches.** Any 401 means stop and do not merge.
3. Don't edit `CRON_SECRET` near the merge. An edit "changes nothing until your next deployment", and from then on every job needs the new value.

**After release.** One guard and one secret means the first admitted run proves them all. Where to look:
- **Every day:**
  - `live-draft-fire` and `snake-draft-autopick`, every 10 minutes;
  - `process-pending-reflections`, every 15 minutes, 7:00 AM to 7:45 PM.
- **Weekdays:**
  - `intraday-poll`, every minute, 7:00 AM to 3:59 PM;
  - `agent-evaluate`, every 15 minutes, 7:00 AM to 3:45 PM;
  - the orchestrator, 5:00 to 8:50 AM and 3:00 to 5:50 PM.

Open Vercel → Logs and filter on status 401 with the paths `/api/cron/`, `/api/fantasytimes/` and `/api/lobbies/`. Expect **no 401 from user agent `vercel-cron/1.0`**. If Q-1 is (a), new Wire stories carry generation version 25.

**The way back:**
- **Fastest:** Vercel → Deployments → the previous production deployment → Instant Rollback. No code changes.
- **Then:** revert the merge on GitHub, so `main` matches what is live.
- **If the cause is the secret's value:** fix it and redeploy. The docs say an edit takes effect only at the next deployment.
- **Finding H's rules:** republish the previous rules.
- The Wire version simply returns to 24. Stories written in between keep 25, which is harmless.

**By-hand runs (rule 8).** How each is run today, and what the founder types after:

| Job | Today | After |
|---|---|---|
| `film-tape-close` backfill or refresh | `curl` with `Authorization: Bearer $CRON_SECRET` and `x-admin-secret: $ADMIN_SECRET` (`film-tape-close.js:26`, `:42`; Film Room B2.1 record `:110`) | **Unchanged.** While `ADMIN_SECRET` is unset, the second header carries the same value |
| `compute-daily-regime-brief` preview smoke | `curl -X POST … -H "Authorization: Bearer $CRON_SECRET"` (`DAILY_REGIME_BRIEF_TECHNICAL_REFERENCE.md:305`) | **Unchanged** |
| `debug-tournaments`, `migrate-dates` | Their headers show a browser address with `?testMode=true` (`debug-tournaments.js:12`, `migrate-dates.js:20-22`). A browser cannot send the header or the bearer, so these already fail today in a browser | `curl` with the bearer, keeping `?testMode=true` (it is not a secret) |
| Any job run with `x-vercel-cron: 1` | None documented | Refused. Send the bearer |
| The Vercel dashboard (if the founder runs jobs there) | The docs don't say whether it sends the bearer | After release, check that run's log. On a 401, use `curl` |

What the founder types, in PowerShell, with the secret taken from the password manager into that window only. It never goes in a URL or a file in the repo:
```powershell
curl.exe -H "Authorization: Bearer $env:CRON_SECRET" "https://<production address>/api/cron/<job>"
```
- Add `-X POST` for `art-director`, `generate-macro` and `generate-mover`, which take POST only.
- `.github/workflows/main.yml` uses `https://trade-seven-cyan.vercel.app` as the address. That it is the production address is ASSUMED.

## 8. Size, and where I would split

| Part | Files |
|---|---|
| The guard and its tests | 2 |
| Handlers (52, or 54 with Q-2's two) | 52 to 54, each 3 to 8 lines |
| The test helper, plus the 43 test files that change (40 swaps, 3 inverted or adapted) and the 5 refusal-row files tidied to the helper | about 49 |
| The census, and the rows for calls between jobs | 2 to 3 |
| Wire bump (Q-1): `wireContracts.js`, plus the baseline JSON regenerated on Linux | 2 |
| `dailyBarsImportGuard` pin | 1 |
| Finding H (if approved): `firestore.rules` and one rules test | 2 |
| Records: the build record and the review record; `BUILD_RULES.md` and `MANDATE_RUNBOOK.md` if Q-5 is yes | 2 to 4 |

**About 110 files**, almost all small and mechanical. That is far past the BUILD_RULES §2 threshold, so the build gets:
- the multi-lens adversarial review with refuters;
- `vite build`;
- the planted-bug battery;
- the full WSL suite (`TZ=UTC`, 8 workers, under `flock`);
- `lint:gate`;
- `test:rules` if H is in.

**The split:**
- **One PR (recommended).** The census can only be strict once every handler is on the guard. Splitting handlers across PRs would leave a half-closed door and an allowance list to unwind.
- Session 1 builds and runs the suite. Session 2 runs the review, the planted bugs, the fixes, the final suite and the records.
- If a split is wanted, the natural cut is finding H as its own small PR, because its deploy is a separate step anyway.

---

## Appendix A: every handler with a scheduler or secret guard, on `main` at `b7c6cc115`

Groups: **A** header or bearer; **B** bearer only, no empty check; **C** bearer only, empty refused; **D** `requireAdminSecret`; **E** inline admin secret. Rows 1 to 52 are this task's required list.

| # | Handler | Guard at | Scheduled (UTC cron) | Admits an outside caller with | Runs before the guard | Note |
|---|---|---|---|---|---|---|
| 1 | `api/cron/agent-batch-review.js` | :501 | 25 20,21 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 2 | `api/cron/agent-daily-scores.js` | :234 | 45 1 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 3 | `api/cron/agent-evaluate.js` | :301 | */15 13,14,15,16,17,18,19,20,21 * * 1-5; 0 2 * * 2-6 (mode=settle) | header alone; "Bearer undefined" when unset | — | A |
| 4 | `api/cron/baggerbomb-v4-daily-scores.js` | :293 | 15 1 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 5 | `api/cron/compute-briefs.js` | :76 | 0 1 * * 0 | header alone; "Bearer undefined" when unset | — | A |
| 6 | `api/cron/compute-daily-baggerbomb-levels.js` | :263 | 30 1 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 7 | `api/cron/compute-daily-regime-brief.js` | :224 | 30 12 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 8 | `api/cron/compute-estimates.js` | :396 | 0 10 * * 6 | header alone; "Bearer undefined" when unset | — | A |
| 9 | `api/cron/compute-index-intelligence.js` | :703 | 30 10,11 * * 1-5; 0 14,15,16,17,18,19,20 * * 1-5 (mode=intraday) | header alone; "Bearer undefined" when unset | — | A |
| 10 | `api/cron/compute-institutional-intelligence.js` | :64 | 0 1,2 * * 1 | header alone; "Bearer undefined" when unset | — | A |
| 11 | `api/cron/compute-rankings.js` | :1047 | 0 11 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 12 | `api/cron/daily-bars.js` | :30 | 15 10,11 * * 2-6 | header alone | — | A |
| 13 | `api/cron/film-tape-candles.js` | :38 | 0 11 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 14 | `api/cron/film-tape-close.js` | :69 | 15 2 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 15 | `api/cron/huddle-worker.js` | :24 | */2 12-21 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 16 | `api/cron/intraday-poll.js` | :31 | * 13-21 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 17 | `api/cron/intraday-validate.js` | :76 | */30 10-16 * * 2-6 | header alone; "Bearer undefined" when unset | — | A |
| 18 | `api/cron/live-draft-fire.js` | :40 | */10 * * * * | header alone; "Bearer undefined" when unset | — | A |
| 19 | `api/cron/mandate-evaluate.js` | :335 | */15 14,15,16,17,18,19,20,21,22 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 20 | `api/cron/mandate-rollover.js` | :48 | */15 12,13 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 21 | `api/cron/process-draft-claims.js` | :533 | 25 13,14 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 22 | `api/cron/process-pending-reflections.js` | :110 | */15 13,14,15,16,17,18,19,20,21,22,23,0,1 * * * | header alone; "Bearer undefined" when unset | — | A |
| 23 | `api/cron/promote-discover-themes.js` | :58 | 0 10,11 * * 1 | header alone; "Bearer undefined" when unset | — | A |
| 24 | `api/cron/season-daily-evaluate.js` | :113 | not scheduled | header alone; "Bearer undefined" when unset | — | A; retired, kept unscheduled (BUILD_RULES §6) |
| 25 | `api/cron/season-pit-stop-manage.js` | :72 | not scheduled | header alone; "Bearer undefined" when unset | — | A; retired, kept unscheduled (BUILD_RULES §6) |
| 26 | `api/cron/setup-evidence-sweep.js` | :29 | 30 12,22,23 * * 1-5 | header alone | — | A |
| 27 | `api/cron/snake-draft-autopick.js` | :369 | */10 * * * * | header alone; "Bearer undefined" when unset | OPTIONS answered 200 | A |
| 28 | `api/cron/snake-draft-daily-scores.js` | :447 | 15 21 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 29 | `api/cron/tournament-orchestrator.js` | :42 | */10 11,12,13,14,21,22,23 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 30 | `api/cron/voice-layer-cache.js` | :845 | */15 13,14,15,16,17,18,19,20 * * 1-5 | header alone; "Bearer undefined" when unset | — | A |
| 31 | `api/earnings/debug-tournaments.js` | :38 | not scheduled | header alone; "Bearer undefined" when unset | — | A; also needs ?testMode=true after the guard |
| 32 | `api/earnings/migrate-dates.js` | :93 | not scheduled | header alone; "Bearer undefined" when unset | — | A; also needs ?testMode=true after the guard |
| 33 | `api/fantasytimes/art-director.js` | :83 | not scheduled | header alone; "Bearer undefined" when unset | rate limiter; 405 unless POST | A |
| 34 | `api/fantasytimes/backfill-visuals.js` | :18 | not scheduled | header alone; "Bearer undefined" when unset | 405 unless GET | A |
| 35 | `api/fantasytimes/cleanup.js` | :21 | 0 7 * * 1,4 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 36 | `api/fantasytimes/generate-column.js` | :142 | 0 10,11 * * 1 (type=preview); 0 21,22 * * 5 (type=wrap) | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 37 | `api/fantasytimes/generate-econ.js` | :149 | 0,30 13,14,15,16,17,18,19,20,21 * * 1-5 (mode=recap); 0 1 * * 1 (mode=preview) | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 38 | `api/fantasytimes/generate-macro.js` | :41 | not scheduled | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 39 | `api/fantasytimes/generate-mover.js` | :500 | not scheduled | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 40 | `api/fantasytimes/generate-pulse.js` | :102 | 30 13,14 * * 1-5 (period=pre_market); 0 16,17 * * 1-5 (period=midday); 15 20,21 * * 1-5 (period=post_close) | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 41 | `api/fantasytimes/generate-recap.js` | :189 | 0 13,20,21,22,23 * * 1-5 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 42 | `api/fantasytimes/ingest-cleanup.js` | :20 | 0 8 * * 0 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 43 | `api/fantasytimes/ingest-earnings.js` | :61 | 30 23 * * 1-5; 30 3 * * 2-6 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 44 | `api/fantasytimes/ingest-econ.js` | :98 | 45 14,18,22 * * 1-5 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 45 | `api/fantasytimes/poll-batch.js` | :38 | */15 * * * 1-5 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 46 | `api/fantasytimes/scan-movers.js` | :286 | */15 13,14,15,16,17,18,19,20 * * 1-5 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 47 | `api/fantasytimes/submit-earnings-batch.js` | :92 | 0 5 * * 1-5 | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A; Wire generation lock (Q-1) |
| 48 | `api/fantasytimes/test-art-director.js` | :18 | not scheduled | header alone; "Bearer undefined" when unset | 405 unless GET | A |
| 49 | `api/fantasytimes/test-ingestion.js` | :58 | not scheduled | header alone; "Bearer undefined" when unset | rate limiter (OPTIONS answered 200) | A |
| 50 | `api/lobbies/cleanup-expired.js` | :309 | */15 9-23 * * 1-5 | header alone; "Bearer undefined" when unset | OPTIONS answered 200 | A |
| 51 | `api/options/resolve-tournament.js` | :208 | not scheduled | "Bearer undefined" when unset | — | B |
| 52 | `api/options/transition-status.js` | :45 | not scheduled | "Bearer undefined" when unset | — | B |
| 53 | `api/agent/decide.js` | :88 | not scheduled | nothing without the secret | — | C; FENCED (BUILD_RULES §1); orchestrator deploy target; never edited |
| 54 | `api/cron/film-room-debrief.js` | :42 | 45 3 * * 2-6 | nothing without the secret | — | C; the DF-7 form this task copies |
| 55 | `api/tournament/activate-training-pod.js` | :48 | not scheduled | nothing without the secret | — | C; training-pick.js:48-50 calls it with the bearer |
| 56 | `api/admin/expire-stuck-training-pods.js` | :38 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 57 | `api/admin/seed-tournament-bracket.js` | :40 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 58 | `api/admin/seed-tournament-group.js` | :45 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 59 | `api/earnings/queue-verification.js` | :55 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 60 | `api/earnings/resolve-tournament.js` | :178 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D; reads the header for a log label only (:186) |
| 61 | `api/earnings/sync-queue.js` | :104 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 62 | `api/earnings/verify-batch.js` | :51 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 63 | `api/earnings/verify-calendar.js` | :26 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 64 | `api/earnings/verify-stock.js` | :54 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 65 | `api/tournament/backing-settle.js` | :114 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 66 | `api/tournament/bank-daily-scores.js` | :39 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 67 | `api/tournament/place-cpu-claims.js` | :29 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 68 | `api/tournament/process-claims.js` | :24 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 69 | `api/tournament/produce-agent-boards.js` | :47 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 70 | `api/tournament/reconcile-ledger.js` | :30 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 71 | `api/tournament/resolve-agent-draft.js` | :39 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 72 | `api/tournament/resolve-user-draft.js` | :225 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 73 | `api/tournament/run-duty.js` | :42 | not scheduled | nothing without ADMIN_SECRET (or CRON_SECRET if ADMIN unset) | — | D |
| 74 | `api/academy/generate-audio.js` | :138 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 75 | `api/academy/generate-script.js` | :329 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 76 | `api/academy/pull-chart-data.js` | :136 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 77 | `api/admin/backfill-snake-draft-day.js` | :100 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 78 | `api/admin/generate-briefs.js` | :73 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 79 | `api/admin/populate-season-experiment.js` | :69 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |
| 80 | `api/earnings/manual-resolve.js` | :121 | not scheduled | secret also by ?secret= URL | — | E; row M (outside this task) |

## Appendix B: the 48 test files that mention `x-vercel-cron`

**(b) Refused or comment only (5):**
- `api/_utils/filmRoom/astraD2Findings.test.js`
- `api/_utils/filmTape/tapeAstraDelta.test.js` (`:1274` adapted)
- `api/cron/film-room-debrief.test.js`
- `api/cron/openPaidRoutes.everyMethod.test.js`
- `api/earnings/openPaidRoutes.earnings.test.js`

**(c) Inverted or adapted (3):**
- `api/cron/daily-bars.test.js`
- `api/cron/setup-evidence-sweep.test.js`
- `api/cron/film-tape-close.test.js`

**(a) Mechanical swap (40):** all the others, in `api/cron/` (31) and `api/fantasytimes/` (9):
- `agent-daily-scores.firstDay`, `agent-daily-scores.invalidQuote`
- `agent-evaluate.evalRun`, `agent-evaluate.limitsOnRecord`, `agent-evaluate.pool`, `agent-evaluate.tickCapture.handler`
- `compute-daily-regime-brief`, `daily-bars.dark`
- `film-tape-backfill.e2e`, `film-tape-candles`, `film-tape-flip.live`
- `huddle-worker`, `indexIntelligenceHygiene`
- `intraday-poll.handler`, `intraday-validate.handler`
- `mandate-rollover`, `mandateBatchInterleavings`, `mandateIntegrationHarness`
- `practiceFieldIsolation`, `practiceFieldNoBook.trace`
- `process-draft-claims.consensus`, `process-draft-claims.tournament`
- `process-pending-reflections` and its accountWide, activationEvidence, editorial, hypothesisReview, outcome and setupMenuLabels files
- `snake-draft-daily-scores`, `voice-layer-cache.handler`
- `fantasytimes/cleanup`, `generate-econ.recapRestoration`, the 4 `generate-recap.*` files, `generatePulse.d3`, `pollBatch.handler`, `wirePayloadEquality`

---

**STOP.** Nothing is built until the founder says "go" and answers Q-1 to Q-7.

---

<!-- Part 3 of 3: the founder's go and its answers, word for word -->

# Scheduler guard (row F): Phase 0 accepted, answers Q-1 to Q-7, and the go (Dec 21, 2026)

From the plan thread, pasted by Flash. Pasting this page is Flash's "go" for the build, and it approves the three things that are Flash's to approve: the Wire version bump (Q-1), the new sentence in `docs/BUILD_RULES.md` (Q-5) and the bug-report rules change (Q-6). This PR is the founder-cited PR for that BUILD_RULES line.

Phase 0 is accepted. I checked on main `b7c6cc11`: no `src/` code names `bugReports` (one test's variable name only), the rules block at `firestore.rules:977-987` is as reported, and `film-room-debrief.js:42-46` is the meaning to copy.

## The answers

- **Q-1: (a).** Bump `WIRE_GENERATION_VERSION` to 25, regenerate the baseline on Linux, and record it as the one stored-field change. One condition: before the bump, show by reading the code that the version is not part of any key that decides whether a story is generated (a dedup key, an idempotency key, a cache key, a "done today" marker). If it is part of one, so that the bump could make a story generate twice or again, STOP and report before changing it.
- **Q-2: yes.** All 52, plus `film-room-debrief.js` and `activate-training-pod.js`, so one form is left. `api/agent/decide.js` is fenced and is not touched.
- **Q-3: the census as proposed, with your named exceptions, each with its reason in the test.** Sub-question: (a), change the log line in `earnings/resolve-tournament.js` so it no longer reads the header.
- **Q-4: (b),** `crypto.timingSafeEqual` over SHA-256 digests, inside the one guard. One condition: the guard admits exactly what `film-room-debrief.js` admits today. The whole `Authorization` value is compared to `'Bearer ' + secret` with the secret as stored, not trimmed; the trim is used only to refuse a secret that is blank. A row proves the two agree on every case in your section 4 table, because the go-live check rests on that job's 200s.
- **Q-5: yes to both.** The BUILD_RULES sentence as you proposed it, `docs/MANDATE_RUNBOOK.md:78`, and the comments that describe the guard.
- **Q-6: approved.** Deny every client read and write on `bugReports/{reportId}` and `bugReports/_counter`, with the rules test. No deploy by the session.
- **Q-7: one PR, two sessions,** finding H inside it. Session 1 builds and runs the suite. Session 2 runs the review, the planted bugs, the fixes, the final suite and the records.

## Added by the plan thread

1. **Another branch touches two of your files.** PR 1197 (`claude/nightly-facts`, still a draft) changes `api/_utils/dailyBars/dailyBarsImportGuard.test.js` and `firestore.rules`. Merge `origin/main` before the final suite, and if 1197 is on main by then, recheck `daily-bars.js`, its import pin and the rules file against it.
2. **Never the live site.** No request to production or a preview, by the session, at any point. `vercel env ls` by name only was fine and needs no repeat.
3. **Secrets by name only.** The test secret is a fixed made-up string. No real value is read, printed, logged or committed.
4. **The pull request is a draft titled "Hold: ...".** The session does not mark it ready and does not merge. Flash merges, and only after both checks below.

## What the final report must give Flash, in order

1. The two checks before merging, word for word as steps: the name `CRON_SECRET` is listed for Production; and `/api/cron/film-room-debrief`'s recent runs in Vercel answered 200 (any 401: do not merge).
2. When to merge: outside market hours (after 4:00 PM Central on a weekday, or on a weekend), with Flash at the PC for the next 15 minutes.
3. What to look at in those 15 minutes: the next `live-draft-fire` run (every 10 minutes) answers 200, and no 401 from the `vercel-cron/1.0` user agent.
4. The way back if a 401 appears: Instant Rollback to the previous production deployment first, then revert the merge.
5. The rules deploy as its own later step, and what else that deploy publishes from main at that time (name every rules block on main that is not live yet, if the repo can tell; if it cannot, say so).
6. The by-hand run line for PowerShell, as in your section 7.

Then the usual: what was built, the census and its exceptions, the Wire bump's proof, the planted bugs, the review's findings, the suite's one line, anything left as it is. Then STOP.
