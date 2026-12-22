# Scheduler guard (row F): review record (BUILD_RULES §2)

**What was reviewed.** The branch `claude/scheduler-guard` (draft PR #1200). It holds:
- the one guard, `api/_utils/cronSecretAuth.js`, and the 54 handlers moved onto it;
- the census, the runtime matrix and the rows for calls between jobs;
- the test helper and the 40 swapped test files;
- the Wire version bump and its proof;
- finding H's rules and its emulator rows;
- the docs lines (Q-5 and ruling 1).

**What each pass read:**
- The six lenses read `253cdea60c6cd7214d9e503b4e091fe1c2a8a987`: session 1's build (`cc50da89b`), ruling 1's docs lines (`5ae1a8277`), and main through #1201 merged in.
- The six refuters each read `453b60a21c7b9929c3a18d555f4b4136f5dd0b70`: the same, with #1197 merged in.
- The fixes are `0e71cc6c4`, `98aac2f77` and `8c4acb15c`, with #1202 merged in at `5f37a52e5`.
- The battery and the final checks ran on the frozen code, `8c4acb15c4ac08b611ba906db1f125a49a163e71`. Main was merged in again afterwards. Nothing reviewed here changed, and the checks were run again (build record §10).

**The integrated census was not re-read by a lens.** The census that shipped is the L4 refuter's tested fix set, integrated by this session. It was checked by its own planted rows and by the battery's census plants (§4).

This was session 2, on 21 Dec 2026, on Flash's PC. The build record is `docs/audits/20261221_SCHEDULER_GUARD_SESSION2_BUILD.md`. Copies of both records are kept outside the repo, in this session's scratch folder (`C:\Users\fashr\AppData\Local\Temp\claude\s\469534819961\scratchpad\records\`).

## Executive verdict

| Item | Verdict |
|---|---|
| Blockers | **None.** |
| Live defects | **None found.** The guard admits exactly what `film-room-debrief` admitted, on every input Node can deliver. Lens L1 checked 151,297 fuzz cases with 0 disagreements. L2 ran each old guard against the new one: 1,440 cases × 54 handlers, and the new guard admits nothing the old refused. Rule 5 holds on all 54 handlers: each handler's syntax tree equals main's apart from its guard. |
| The test nets | **The census had real holes.** The worst: a branch before the guard, for a method or a query, could run the job, and both the census and the matrix stayed green (L4-1, L4-2). This was a gap in the safety net, not a live defect: no handler does it today. Fixed. Rule 3 is now an exact list of work-free steps, and the matrix calls every method a handler does not serve. Smaller gaps were also fixed: the guard test (L1-1, L1-2), the matrix (L3-3), the rules test (L5-1) and one `film-tape-close` row (L3-1). |
| A row that would have failed by date | The matrix's floor (at least 60 admitted calls reaching work) would have failed on 25 Dec 2026, found by the L3 refuter. That day the count drops to 56 to 58, because eight fantasytimes jobs answer "Market holiday" first. It also counted a POST's inherited GET work. Fixed: the clock is pinned and work is counted per call. |
| Reliability | Four lenses saw the census's first row time out under load: a cold parse of `api/` inside the 5 s row limit. Fixed: the tree is parsed once in a `beforeAll` with its own limit. |
| Go-live facts | L6's eight findings were confirmed. They are carried into the PR description and the final report. The production address is `https://www.fantasytrades.io` (not `trade-seven-cyan`, which Phase 0 assumed). The 15 minutes start at Ready. Four jobs take POST only, with a body. The secret prompt follows the house form. |
| Left open, by design | Code outside a handler's own body, writes to a global's property, and channels the matrix does not count. These are named in the census header as OUT OF REACH (§3). |
| Planted bugs | **44 planted, 44 caught, none survived** (§4). The plants cover the guard (10), the handlers and the list (7), the census holes in the real tree (12), the census's own readings (11), the matrix and the changed rows (2), and the rules on the emulator (2) |
| `vite build` | Byte for byte the same as main `e4d3f072a`: all 129 files. A control proves the comparison can see a change (build record §6). |
| `lint:gate`, `test:rules`, full suite | On the frozen code `8c4acb15c` (the records' commit adds only `docs/audits/`). Full suite: exit 0. Test Files: 1876 passed, 16 skipped (1892). Tests: 47860 passed, 231 skipped (48091). 463 s. `lint:gate`: exit 0. `test:rules`: exit 0. Test Files: 57 passed. Tests: 1015 passed. Session 1 had 56 files and 993 tests; since then, L5-1 added 5 rows, and the merges of #1201 and #1197 added their own rows. |

## 1. How it ran

There were six lenses. Each worked on its own snapshot: a full LF `git -c core.autocrlf=false archive` of `253cdea60`, under the session's scratch folder, with a junction to the shared `node_modules`. Each was read-only on git.

Each lens got:
- the founder's letter, verbatim: the build prompt's rules, the answers Q-1 to Q-7, and the session-2 go with its three rulings;
- the standing rules (no request to production or a preview; secrets by name only; snapshots restored byte for byte);
- its own brief, told to find faults.

Every finding then went to a refuter: a separate agent, on its own snapshot of `453b60a21`, told to break the finding and to test any proposed fix. Lenses and refuters ran in parallel. Each refuter's verdict decided whether its findings were fixed, recorded, or put to Flash.

| Lens | Asked | Lens result | Refuter result |
|---|---|---|---|
| L1, the guard against the letter | Does it admit exactly the one meaning? Does it admit what debrief admitted (Q-4)? Is the comparison constant-time? | No bug. 2 gaps, 1 nit | Both gaps confirmed. L1-2's proposed regex was the wrong fix; the refuter's whole-module pin catches all 8 of its plants. The nit is not a defect |
| L2, rule 5, handler by handler | Is the only change in each of the 54 handlers its guard? | No bug. 1 reliability nit, 2 doc nits | All confirmed. L2-3's proposed edit is outside the letter, so it goes to Flash |
| L3, the test conversions | Do the 48 files that used the header still test what they say? | No bug. 3 gaps, 2 doc items, 1 nit | All confirmed. **Two new findings:** the matrix's floor fails on 25 Dec (NEW-1), and its work counts carried over between methods (NEW-2) |
| L4, the census's integrity | Can a handler leave the one form, or a second door open, with the census green? | 6 gaps (two serious), 2 doc items, 1 timing nit | All nine confirmed. The proposed fix was incomplete: four more gated plants passed it. The refuter's allowlist fix set closes them. Residual holes are named |
| L5, Wire, the rules, the fence, the docs | Do the Q-1 proof, finding H, the fence and the docs lines hold? | No bug. 1 gap, 4 doc items | L5-1 confirmed on the emulator. L5-2 and L5-3 confirmed as fact and go to Flash. L5-4 confirmed (a third store; a record sentence). L5-5 refuted |
| L6, go-live and the other branch | Are the go-live steps right? Has #1197 landed? | 1 plan gap (#1197 had merged), 6 doc items, 1 nit | All confirmed, with corrections: the POST body file's encoding, the secret left in `$env:`, and one missed Sunday run |

## 2. Findings and what was done

The commits are listed in the build record §5.

| Id | Finding | Refuter | Severity | Done |
|---|---|---|---|---|
| L1-1 | The hash encoding was not pinned. `'latin1'`, `'ascii'` and `'utf8'` plants passed all 43 rows | Confirmed. Reachable only with a secret above U+00FF, which today would refuse every run | Gap, low | Fixed: a row for a secret above U+00FF against its low-byte alias, and a lone-surrogate row as an encoding pin |
| L1-2 | A length short-cut before the digest compare passed every row | Confirmed. So did destructured length, `Buffer.byteLength` and an `endsWith` early exit | Gap, low | Fixed: the guard's whole code is pinned, comments stripped and whitespace collapsed, so any code change must update the pin |
| L1-3 | `isCronSecretValid(undefined)` returns false where the old code threw | Confirmed; not a defect | Nit | Left: no call site passes no request |
| L2-1 = L3-5 = L4-7 = L6-6 | The census's first row timed out under load: a cold parse of `api/` inside the 5 s limit: about 1 to 3.9 s alone, and 4.3 to 8.9 s under load | Confirmed by three refuters. One four-file run went red and the rerun was green | Minor (it can fail the 2-vCPU CI gate) | Fixed: the tree is parsed in a `beforeAll` (120 s limit), and the census rows get 60 s. It passes under `--testTimeout=3000 --hookTimeout=3000` |
| L2-2 | The fixture's note on `methods` was false for an OPTIONS preflight | Confirmed: 17 handlers, not 18 | Doc nit | Fixed |
| L2-3 | Stale "Called by Vercel cron" headers in three unscheduled handlers | Confirmed stale; an edit is outside the letter | Nit, pre-existing | Left. Question 1 to Flash |
| L3-1 | `film-tape-close.test.js:136` no longer guarded the admin check: it sent the header, which stops at the cron guard | Confirmed; lowered to a nit, because the L3-F5 row's bearer-only line (`:157` at the frozen code) and `tapeAstraDelta:1273` still guard it | Nit | Fixed: the bearer with `ADMIN_SECRET` set, a valid range, 401 and nothing written. It turns red with the admin check off |
| L3-2 | Phase 0 promised adaptations not built as written | Confirmed as a record nit, with a correction: Phase 0 cited the L3-F5 row (`:151-153` at main `b7c6cc115`), not `:136`. That row's bearer-only line (`:157` now) and `tapeAstraDelta:1273` carry the promised proof | Nit | Recorded (build record §7) |
| L3-3 | The matrix counted any throw past the guard as "admitted" | Confirmed. lint:gate catches the undefined-name case; the fix adds TypeErrors and wrong calls | Gap, low | Fixed: a throw that is not one of the counters' sentinels, or a 5xx before any work, is a problem |
| NEW-1 (refuter of L3) | The matrix floor (≥ 60) fails on 25 Dec 2026: the holiday list is UTC-keyed, and eight jobs answer "Market holiday" first, giving 56 to 58 | New | Blocks a Christmas suite run | Fixed: the clock is pinned to a weekday instant. At the pin, 75 of 104 admitted calls start work |
| NEW-2 (refuter of L3) | Work counters reset per row, not per call, so a POST 405 inherited its GET's work: 71 true, 76 counted | New | Minor | Fixed: counters reset per call |
| L3-4 | Three test-file headers said the cron header admits | Confirmed | Doc nit | Fixed two. The third (the dark test) was replaced by #1202's text in the merge (build record §7) |
| L3-6 | Four swaps to the test helper do nothing | Confirmed | Nit | Left: dropping them is churn against the letter |
| L4-1 | `isPlainAnswer` did not look inside an answer's payload, and `testReadsOnly` let computed members through. A pre-guard PUT branch or query branch doing work, or a POST branch on a GET-only handler, passed both the census and the matrix | Confirmed, the most serious. The proposed fix was incomplete: a top-level or hoisted shadow of `applySecurityMiddleware`, a top-level `Date`, and an array-pattern re-bind all passed it | Gap | Fixed: rule 3 is now an exact list of 14 work-free steps (`WORK_FREE_STEPS`), each with its reason. The names those steps trust must be the real imports and the global `Date`. A new matrix row calls every method a handler does not serve |
| L4-2 | Destructuring defaults, parameter defaults and re-binding the handler were not checked | Confirmed; raised to L4-1's level | Gap | Fixed: `(req, res)` only (debrief's exact seam aside), and the handler's name is never written in any form |
| L4-3 | Four of the census's readings were never mutation-checked | Confirmed | Gap | Superseded: under the allowlist those readings no longer exist. The battery mutates the new ones (§4) |
| L4-4 | Rule 2b saw only `===`-style comparisons | Confirmed; lower, since 2a catches any `CRON_SECRET` read | Gap | Fixed: any Bearer-prefixed string counts unless it is an outgoing `authorization` value, with five more named exceptions |
| L4-5 | Rule 1 missed a regex literal, and 2a missed a template `CRON_SECRET` | Confirmed | Gap | Fixed |
| L4-6 | `decide.js`'s exported `isInternalDeployCaller` could serve as a second door | Confirmed | Gap | Fixed: row 2d, the name appears only in `decide.js` |
| L4-8 | The census header promised more than rule 3 checked, and OUT OF REACH was incomplete | Confirmed | Doc | Fixed (§3) |
| L4-9 | The Row M reason was wrong for two files | Confirmed | Doc | Fixed |
| L5-1 | The rules test never tried to *create* the counter: every write in it was an update | Confirmed on the emulator: a planted `allow create` passed 14 of 14. With the new row, 4 of 19 fail (or 5 with `if true`) | Gap, low (the live rules already deny) | Fixed: each client is refused creating the counter when it is absent |
| L5-2 | `MANDATE_RUNBOOK.md:79` is false and has been since `e9459ebff` | Confirmed as fact | Doc, pre-existing | Left. Question 3 to Flash |
| L5-3 | The repo-root `DAILY_REGIME_BRIEF_TECHNICAL_REFERENCE.md:146-153` shows the old guard | Confirmed as fact; outside ruling 1 (root, a description) | Doc | Left. Question 2 to Flash |
| L5-4 | The Q-1 proof misses a third store: the batch document | Confirmed | Nit | Recorded (build record §7); the verdict stands |
| L5-5 | Line drift in the Q-1 proof | Refuted: the proof says it reads main `b7c6cc115` | — | — |
| L6-1 | #1197 had merged mid-session | Confirmed | Plan gap | Merged and rechecked (build record §4). #1202 merged later and was merged too |
| L6-2 | The production address was assumed | Confirmed: `www.fantasytrades.io` is the measured host | Doc | In the PR description and the final report |
| L6-3 | The 15 minutes must start at Ready | Confirmed | Doc | Same |
| L6-4 | The POST jobs need a JSON body; `activate-training-pod` was missing; `migrate-dates` needs a dry run first; a 405 says nothing about the secret | Confirmed. A body file written by PowerShell 5.1's `Out-File` carries a BOM and fails to parse | Doc | Same: the house form, with `-Body` on `Invoke-RestMethod` and no file |
| L6-5 | The PR description lacked go-live items 3 to 6 | Confirmed | Doc to-do | Done in the description update |
| L6-7 | Where the secret lives during a by-hand run | Confirmed. `$env:` is inherited and visible on a `curl.exe` command line | Doc | The house form keeps it in-process and removes it after |
| L6-8 | Phase 0 `:361`'s mode wording | Confirmed | Nit | Recorded (build record §9) |

## 3. The census after the review

Rule 3 now holds a listed handler to all of this:
- **The guard's form.** It calls the guard in the one form, as the first statement of its default export's body, apart from steps on `WORK_FREE_STEPS`. Each step is matched exactly as a syntax tree (whitespace, quotes and comments aside), and each has its reason. Today there are 14 steps: three start times, three CORS headers, the preflight answer, three 405s, three rate limiter calls, and `activate-training-pod`'s dark gate.
- **Its parameters.** It takes `(req, res)` only. The one exception is `film-room-debrief`'s exact test seam.
- **Its name** is never written, in any form.
- **The names the steps trust.** `applySecurityMiddleware` and `LEAGUE_NEXT_ARC_ENABLED` are each the one import from their real module, declared once and never written. `Date` is the global, bound and written nowhere in the file.
- **Its exports.** It exports no method handler (`GET`, `POST`, … or `fetch`) beside its default.

Rules 1, 2a and 2b read every spelling the review found, and row 2d keeps `isInternalDeployCaller` inside `decide.js`.

**Out of reach, by design** (named in the census header). The two nets together see nothing of:
- code that runs outside a handler's own body: a module's top-level code, and the shared modules it imports, the guard and `security.js` included;
- a write to a global's property (`Date.now = …`);
- work over a channel the matrix does not count (`node:https`, `child_process`);
- a `vercel.json` rewrite;
- `.ts` and `*.test.mjs` files under `api/`. The census does not read them, `*.test.mjs` would deploy, and none exist today.

The L4 refuter proved the first class concretely: module-level work gated on an environment variable passed both nets, and its ungated control turned the matrix red. A top-level rule for listed handlers was considered and not built. Nine statements already run at load today (three of them `console.log`), so it needs its own design. Code review covers these.

## 4. Planted bugs

The battery ran on the frozen code: an LF `git archive` of `8c4acb15c`, with Node 22 on Windows (the vitest rows) and the Firestore emulator (the rules rows).
- Each plant went into the snapshot and was restored byte for byte.
- A plant counts as caught only when vitest exits non-zero **and** every row named in advance fails.
- **44 plants; 44 caught, none survived.** Specs and logs are in the scratch folder (`battery-specs.mjs`, `battery-out/`, `battery-out-2/`, `rules-*.log`).

**A runner fault, rerun.** The first run gave 8 plants as "unclear", not missed: G1, G2, G10, H1, H2, H3, L4a and L4c. Each passed the matrix with a `-t` handler filter, and vitest applies `-t` to every file in the run. So the guard and census rows were filtered out, and only the matrix rows ran. The matrix caught all 8. The guard and census halves were then rerun without the filter (ids ending `b`), and each was caught by the rows named for it.

| Id | Plant | Caught by |
|---|---|---|
| G1 | The guard admits `x-vercel-cron: 1` alone | Matrix (live-draft-fire: refusal row and every-other-method row); guard test (10 rows: every header-alone case); census rule 1 |
| G2 | An unset secret admits "Bearer undefined" | Matrix (both rows); guard test ("Bearer undefined", secret not set); the code pin |
| G3 | Q-4: the stored secret trimmed before the compare | Guard test (6 rows, including the Q-4 agreement) |
| G4 | Q-4: `length === 0` in place of the blank check | Guard test: a blank secret, a tab-and-newline secret, and 3 more |
| G5 | Plain `===` in place of the digest compare | The constant-time source row; the code pin |
| G6 | `'latin1'` encoding | The U+00FF alias row; the Q-4 sweep; the code pin |
| G7 | `'utf8'` encoding | The lone-surrogate row; the Q-4 sweep; the code pin |
| G8 | A length short-cut before the compare | The code pin |
| G9 | An `endsWith` short-cut before the compare | The code pin |
| G10 | The guard admits every POST | Matrix (refusal row); guard test (37 rows) |
| H1 | A handler skips the guard on POST (`agent-batch-review`) | Matrix (refusal row); census rule 3 |
| H2 | A handler left on the old header-or-bearer form (`live-draft-fire`) | Matrix (both rows); census rules 1, 2a, 2b, 3 |
| H3 | A scheduled handler's guard removed (`daily-bars`) | Matrix (both rows); census rule 3 |
| H4 | A `vercel.json` cron path whose handler is off the list (`verify-calendar`) | Census rule 5 |
| H5 | A new file reads `CRON_SECRET` | Census rule 2a |
| H6 | `training-pick` sends the header, not the bearer | The between-jobs rows (2); census rules 1, 2a |
| H7 | `withCronTestSecret` sets nothing | The dark test's `no_vendor_key` row |
| L4a | A pre-guard PUT branch doing work (`compute-briefs`) | Matrix every-other-method row; census rule 3 |
| L4b | A pre-guard computed-query branch doing work | Census rule 3 |
| L4c | A POST branch before `backfill-visuals`' 405 | Matrix every-other-method row; census rule 3 |
| L4d | A hoisted `applySecurityMiddleware` inside `generate-pulse` | Census rule 3 |
| L4e | A module-level `Date` shadow (`compute-estimates`) | Census rule 3 |
| L4f | The handler re-bound (`compute-briefs`) | Census rule 3 |
| L4g | A third parameter with a default | Census rule 3 |
| L4h | A named `POST` export beside the default | Census rule 3 |
| L4i | A second file gates on `isInternalDeployCaller` | Census row 2d |
| L4j | A regex test of the header name in a new file | Census rule 1 |
| L4k | A `startsWith`/`slice` bearer check in a new file | Census rule 2b |
| L4l | A template `CRON_SECRET` read in a new file | Census rule 2a |
| C1 | The census's header reading goes blind | Its planted-source rows (2) |
| C2 | Every step counts as work-free | 19 planted "before the guard" rows |
| C3 | The `Date` check removed | "a shadowing Date", "Date written" |
| C4 | The trusted-import check removed | Three planted shadow and import rows |
| C5 | The named-export check removed | "a named POST export" |
| C6 | The parameter check removed | Three planted parameter rows |
| C7 | The re-bind check removed | Three planted re-bind rows |
| C8 | Row 2d's reading goes blind | Row 2d on the real tree |
| C9 | Rule 2b's reading goes blind | 2b and 2c on the real tree; the Bearer-shapes row |
| C10 | Rule 1 stops reading regex literals | The regex planted row |
| C11 | 2a stops reading a template `CRON_SECRET` | The template planted row |
| M1 | A TypeError past the guard (`season-daily-evaluate`) | Matrix admission row (L3-3's tightening) |
| M2 | `film-tape-close`'s admin check switched off | The rewritten L3-1 row, and the L3-F5 row (its bearer-only line, `:157`) |
| R1 | Rules: `allow create: if true` inside `bugReports/_counter` | 6 of 19: the five new create rows and the posture row |
| R2 | Rules: `match /{c}/_counter { allow create: if true; }` before the default deny (L5-1's hole) | 5 of 19: the five new create rows. Before L5-1's row, this plant passed 14 of 14 (refuter L5) |

A clean run of the rules file after the plants: 19 of 19, exit 0. `firestore.rules` was compared with the frozen blob: identical.

**The matrix's count.** The pinned work count was measured on the snapshot under `TZ=UTC` and under `America/Chicago`: 75 of 104 in both. The pin makes it independent of the day and of the machine's zone.

## 5. Standing rules, and what was disclosed

- **Production, previews and secrets.**
  - No request to production or any preview, by this session or any agent.
  - No secret value read, printed, logged or committed. The tests use the made-up `made-up-cron-secret-for-tests`, and the guard test uses `made-up-guard-secret`.
  - Refuter L1's header probe used a raw socket to `node:http` on `127.0.0.1` only.
  - Refuter L6 read the pull request with `gh pr view` (read-only).
- **Restored snapshots.** Every reviewer restored each file it planted from `git show <reviewed sha>:<path>` and checked it with `cmp`. Refuter L4 compared all 2,013 files under `api/` and `vercel.json` against `453b60a21` and found none differing. Probe test files were created and deleted inside the snapshots; copies are in the scratch folder.
- **One write into the shared `node_modules`, disclosed.** The reviewers' vitest runs wrote vitest's cache into `node_modules/.vite`, through the junction. Lens L1 and refuter L1 reported it.
- **Fenced files.** None of the 11 BUILD_RULES §1 files is in the diff. `decide.js`'s blob equals main's. The fenced function the tests call is `isInternalDeployCaller` (`schedulerGuard.interJob.test.js`), not edited.
- **The other checkout.** The parent checkout's uncommitted edits, from another session, were never touched.
