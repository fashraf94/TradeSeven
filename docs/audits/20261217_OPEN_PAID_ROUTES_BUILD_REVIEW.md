# Open paid routes: build review (17 Dec 2026)

This is the review record required by `docs/BUILD_RULES.md` §2 for the open paid routes fix (rows A1, A1b, A2, B, C, D and E).
- Branch: `claude/open-paid-routes`, cut from `main` at `6d0d9822d`. Later `main` (`258f00d4a`, #1192) was merged in at `dc1f07d53`.
- Final code commit: `c46e58e4d`. Every check in the verdict table ran on that commit. This record is added after it in a commit that changes only this file. Tailwind ignores `docs/` (`src/index.css:9`), and no test walks the `docs` folder.
- Times are US Central.

## Verdict

| Check | Result |
|---|---|
| Rows built | A1, A1b, A2, B, C, D, E, as approved on 17 Dec ("Approve A–E, F later"; "A1b yes. H to M stay outside this task.") |
| Review | 4 lenses plus 1 refuter. Of 23 findings, 22 were CONFIRMED and 1 REFUTED. No blocker. Every should-fix item is fixed, and so are 3 of the refuter's 5 new points |
| Planted bugs (mutation battery) | 47 planted, 47 caught. At `1f4c09746`, 46 of 47 were caught; the survivor exposed a weak row, fixed in `c46e58e4d` |
| Full suite (WSL, Node 20, `TZ=UTC`, 8 workers) | Exit 0. 1833 test files passed, 16 skipped (1849 in all); 46,449 tests passed, 231 skipped (46,680 in all) |
| `lint:gate` (WSL) | Exit 0 |
| `vite build` (WSL) | Exit 0. The CSS is byte-identical to `main`'s. 63 of 64 chunks match `main` once content hashes are masked. The entry chunk differs only by the bug-report changes (§3) |
| Fence (§1) | No fenced file is edited, and no changed file imports one |
| Spend | None. No model call, search or outside request ran in the build, the tests or the review. Every row stubs `fetch` to throw for anything but the three local routes |

## 1. What was open, and what closes it

| Row | Was open | Closed by | What a real caller notices |
|---|---|---|---|
| A1 | `api/bug-report.js` submit: anyone, no sign-in. One paid Haiku classify per report, with fields of any length | `requireAuth` after the limiter (`api/bug-report.js:103`, `:112`). Every field is cut before it is stored and classified: `boundedMetadata` (`:47`), user agent 512 (`:26`), 5 errors (`:30`) of 500 characters each (`:28`), other text fields 200 (`:32`). The widget sends its sign-in with `fetchWithAuth` (`src/components/ClashBot/ClashBotWidget.jsx:276`) | Nothing, for a signed-in player: the widget's real report is stored unchanged (a row checks the whole metadata). A tab opened before the deploy gets "couldn't file that" until it reloads |
| A1b | A report could claim any player through `userId` | `reporterUid` is taken from the verified token (`api/bug-report.js:181`). `userId` is kept as the display field | Nothing |
| A2 | List, update and classify: anyone, no sign-in | Sign-in, then the founder list `MANDATE_FOUNDER_UIDS` matched on whole uids (`api/bug-report.js:117`, `:124`, `:129`). If the list is unset or empty, nobody is admitted. The admin screen sends its sign-in (`src/components/ClashBot/BugReportAdmin.jsx:77`, `:105`) and says so when refused (`:79`, `:284`) | The founder sees the list as before, if their uid is on the list in Production (go-live step 1). Anyone else sees "Access refused …" instead of "running clean" |
| B | `api/earnings/verify-stock.js`: anyone. Up to 12 Sonnet plus web-search calls per request | `requireAdminSecret` (`:54`). `quarters` is clamped by `clampQuarters` to at most `MAX_VERIFY_QUARTERS = 12` (`:20`, `:57`); zero or less means none, and the route stops before any fetch or write (`:94`). `verify-calendar` now sends the admin secret (`api/earnings/verify-calendar.js:61`) | A by-hand run must send the secret |
| C | `api/ai-advisor.js`: the caller set `maxTokens` freely | `outputCeiling` (`:21`) clamps each branch to `ADVISOR_MAX_TOKENS` (`:13`): technical deep 3000, technical other 1500, gameplan 300, research 500 (`:1034`, `:1096`, `:1134`) | Nothing. Every value a caller sends today is at or under its ceiling |
| D | `verify-calendar`, `verify-batch`, `sync-queue`, `earnings/resolve-tournament`: open to `?testMode=true` (and the header). `queue-verification` POST: open | `requireAdminSecret` in each (`verify-calendar.js:26`, `verify-batch.js:51`, `sync-queue.js:104`, `resolve-tournament.js:178`, `queue-verification.js:55`, POST only; GET stays public). `verify-batch`'s `limit` is clamped to 5 (`verify-batch.js:19`, `:54`) | A by-hand run must send `ADMIN_SECRET` when it is set (`CRON_SECRET` only when it is not). No scheduler calls these routes |
| E | 7 jobs checked the scheduler secret on GET only; POST skipped it | The existing check runs on every method: `api/cron/compute-briefs.js:72`, `compute-estimates.js:392`, `compute-rankings.js:1043`, `snake-draft-autopick.js:364`, `api/lobbies/cleanup-expired.js:304`, `api/options/resolve-tournament.js:205`, `api/options/transition-status.js:42` | Nothing. Vercel's scheduler sends GET with the secret |

## 2. The review

Each lens worked read-only on its own `git archive` snapshot of `71cde2d82`, with `node_modules` linked in.
- **L1, door closure.** Looked for any way past each new gate.
- **L2, real callers.** Checked every caller that works today still works. It compared old and new metadata on 5,000 payloads and found 0 differences.
- **L3, test integrity and spend safety.** Planted 14 defects, and every one was caught. It confirmed no row can spend or reach the network.
- **L4, repo-wide guards.** Ran 152 census, guard and directory-walk files and 91 files that reach the widget. It compiled Tailwind at base and head (byte-identical) and checked lint.

The refuter (R) worked on a snapshot of `d38c6fbe5`, after the first two fix rounds. It tried to refute every finding with 31 planted changes, and for each fix showed the old test passing the defect and the new row catching it.

### Findings and dispositions

| Id | Finding | Verdict | Disposition |
|---|---|---|---|
| L1-1 | A founder check that matched by substring passed every A2 row | CONFIRMED (a test gap; the code matched whole uids) | Fixed (`5c78a618f`): rows for contained, prefixed, padded, upper-case, `*` and `,` lists |
| L1-2 | A1 also cuts and types fields beyond the five the approval named | CONFIRMED | Kept, and disclosed in §4. The classifier puts screen, game mode, battle type, app version, screen size and isMobile into the paid prompt |
| L1-3 | `?quarters=0` or a negative value read as 12 | CONFIRMED | Fixed (`5c78a618f`): zero or less means none |
| L1-4 | The E row "Bearer undefined is refused" holds only with `CRON_SECRET` set | CONFIRMED | Fixed: row retitled. With the secret unset it is row F |
| L1-5 | `earnings/resolve-tournament.js` still logs "Trigger: Vercel Cron" from a header the client can set | CONFIRMED | Logged. Only a secret holder reaches that line |
| L1-6 | `requireAuth` admits anonymous Firebase accounts | CONFIRMED (depends on the console setting) | Go-live step 4. A fix would need a new token check, which the brief forbids |
| L2-1 | The admin screen said "running clean" on a 401 or 403 | CONFIRMED | Fixed (`5c78a618f`, `1f4c09746`) |
| L2-2 | `ADMIN_USERS` names "Faisal" | CONFIRMED | Question for the founder (§5) |
| L2-3 | `requireAdminSecret` prefers `ADMIN_SECRET`, so a by-hand run sending `CRON_SECRET` gets 401 when both are set | CONFIRMED | Go-live step 2 |
| L2-4 | A tab opened before the deploy sends no token until reloaded | CONFIRMED | Go-live step 3 |
| L2-5 | A numeric `battleId` or `userId` is now stored as text | CONFIRMED (the widget sends text) | Logged |
| L2-6 | `verification-status.js:59` points to the POST that now needs the secret | CONFIRMED | Logged. Not in the diff |
| L3-1 | Untyping `screenHeight`, `isMobile` or non-text error lines passed every row | CONFIRMED | Fixed (`d38c6fbe5`): a wrong-type row |
| L3-2 | The earnings tests did not stub `EODHD_API_KEY`, so a red row could print a real key | CONFIRMED | Fixed: stubbed |
| L3-3 | Converting a text number in `outputCeiling` passed every row | CONFIRMED | Fixed: technical quick `'1200'` gives 800 |
| L3-4 | The 405 row sent a valid token | CONFIRMED | Fixed: no token, and token checks are counted |
| L3-5 | Nothing proved the limiter runs before the sign-in | CONFIRMED | Fixed: a limiter-refuses row |
| L3-6 | The Firebase service-account variables were not blanked in the tests | CONFIRMED | Fixed |
| L4-1 | The "EODHD's history holds 12" comment is wrong: `earnings-history` returns at most 8 (`api/stocks/earnings-history.js:352`) | CONFIRMED | Fixed: comment corrected |
| L4-2 | `verify-batch`'s comment left out the 3 attempts per quarter | CONFIRMED | Fixed: comment corrected |
| L4-3 | `adminSecretAuth.js`'s doc says every consumer is a tournament admin endpoint | CONFIRMED (stale before this PR) | Logged. The shared helper is left untouched |
| L4-4 | Stale lead comments above the moved E checks | CONFIRMED | Logged |
| L4-5 | `'Flash'` appears in fixtures | REFUTED as an issue: it is already in committed source | No action |

### The refuter's new points (on the fix commits)

| Id | Point | Disposition |
|---|---|---|
| R-1 | No row proved a refusal clears once the list is admitted again | Fixed (`1f4c09746`): a refused-then-admitted row. The battery then found the row weak, and `c46e58e4d` strengthened it (§3) |
| R-2 | A refused status update set the list's refusal line, which could show beside the filter hint | Fixed: a refused update behaves as it did before this PR |
| R-3 | With quarters 0 and a forced refresh, the route still fetched history and wrote an empty verification over the stored one | Fixed: zero quarters stops before the fetch and the write (`verify-stock.js:94`) |
| R-4 | An empty `?quarters=` now reads as 12 (at most 8 paid calls on real data); before, it made none | Kept: the approved wording reads a non-number as 12. Disclosed |
| R-5 | `verify-stock`'s cache can never answer `verify-calendar` (12 asked for, 8 stored at most), so each run re-verifies | Already there before this PR, and not made worse. Proposed as a follow-up |

R-1 to R-5 are the refuter's own findings, each verified by its runs. They were not sent to a second refuter. The planted-bug battery covers the fixes for R-1 and R-3.

## 3. Planted bugs, suite, lint, build

**Planted bugs.**
- **Method:** each of 47 plants made one exact edit on a `git archive` snapshot of the commit, ran the named test files and restored the file. A plant counts as caught only if vitest exits non-zero with at least one failed row. After the run, every changed file in the snapshot was checked byte for byte against the commit.
- **Coverage:** every row of §1 has at least one plant, and every review fix has its own:
  - the substring founder check;
  - a refusal shown as "running clean";
  - a refusal that never clears;
  - zero quarters read as 12;
  - zero quarters still running;
  - a zero batch limit;
  - untyped `screenHeight` and `isMobile`;
  - object error lines kept;
  - the 405 after the sign-in;
  - the limiter dropped;
  - a text number converted.
- **Run 1, at `1f4c09746`:** 46 of 47 caught. "A refusal never clears" survived because the refusal line shows only where the list is empty, and the row's admitted refresh returned a report. `c46e58e4d` makes the row check an admitted empty list, then a list with a report.
- **Run 2, at `c46e58e4d`:** 47 of 47 caught.

**Full suite.** This was run in WSL from `~/pd-ci` in a private worktree at the commit, with Node v20.20.2, `TZ=UTC` and `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`. The lockfile hash `6d01297094c2` matches the linked install.

| Commit | Ran (Central) | Exit | Test files | Tests |
|---|---|---|---|---|
| `1f4c09746` | 1:53–2:02 AM | 0 | 1833 passed, 16 skipped (1849) | 46,449 passed, 231 skipped (46,680) |
| `c46e58e4d` | 2:06–2:16 AM | 0 | 1833 passed, 16 skipped (1849) | 46,449 passed, 231 skipped (46,680) |

The two runs have the same row count because `c46e58e4d` edits a row and adds none.

**Lint.** `npm run lint:gate` gave exit 0 at both commits. At `c46e58e4d`, the first lint try stopped at exit 8 before running anything: its fetch of the branch ref collided with the suite run's fetch of the same ref. The retry ran clean.

**Build.** `vite build` gave exit 0 at `c46e58e4d` and at `main` (`258f00d4a`). The outputs were compared:
- **Minified:** the CSS (`index-DXxojBT9.css`) is byte-identical. 63 of 64 chunks match once content hashes are masked; only the entry chunk `index` differs (5,144,904 → 5,145,074 bytes). The minifier renames identifiers across that chunk, so it was also built unminified.
- **Unminified** (`--minify false`): the same single chunk differs. The changed region holds exactly:
  - the widget's submit, and the admin screen's list and update calls, now call `fetchWithAuth` instead of `fetch`;
  - the admin screen's `refused` state, set on a 401 or 403 from the list and cleared on an admitted list;
  - the "Access refused …" text in the empty state.
- **`fetchWithAuth` was already in the entry chunk**, so no module joins the bundle.
- **`1f4c09746` and `c46e58e4d` build identically.** The commit between them changes a test file only.

## 4. Disclosures: beyond the letter, or a change a caller can see

- **A1 cuts more than the approval named (L1-2).** `screen`, `gameMode`, `battleId`, `battleType`, `appVersion` and `userId` are cut to 200 characters, the screen sizes are kept as numbers, `isMobile` and `isDesktop` as true or false, and error lines that are not text are dropped. Most of these feed the paid classifier's prompt, so without them the padding moves to another field. `battleId`, `userId` and `isDesktop` only reach the store. The widget's real values pass unchanged.
- **`verify-batch` reads a zero or negative `limit` as 5, not 0.** Firestore sends no limit at all for 0 (`@google-cloud/firestore` `build/src/reference/query.js:979`), so 0 would read the whole queue.
- **An empty `?quarters=` reads as 12 (R-4).**
- **A numeric `battleId` or `userId` is stored as text (L2-5).**
- **Comments left stale (L1-5, L4-3, L4-4, L2-6).** These are log labels and comment text. None changes behaviour.

## 5. Outside this task (reported, not fixed)

- **F.** 53 handlers admit a request on the `x-vercel-cron: 1` header alone, and most also admit `Bearer undefined` when `CRON_SECRET` is unset. That includes the 7 E routes, now on every method rather than GET only; POST was fully open before. This is its own task, per the approval. After this PR, 48 code readers of the header remain (`verify-calendar`, `verify-batch` and `sync-queue` dropped it), so the list should be refreshed when F starts.
- **G.** The 18 public market-data routes are left as they are.
- **H.** `firestore.rules` lets any signed-in player update any bug report, and read and write the ticket counter, directly. It also lets them write any `reporterUid`.
- **I.** `getBaseUrl` builds the internal fetch address from `x-forwarded-host`. Not made worse: B and D now check the secret before any outside fetch.
- **J.** `ai-advisor` input size is uncapped for signed-in callers.
- **K.** `verify-stock`'s web search has no `max_uses`.
- **L.** The rate limiter is per server copy, in memory. It is the real ceiling on A1 for any signed-in account.
- **M.** Some admin endpoints still accept the secret as `?secret=` in the URL.
- **Secret comparison.** `requireAdminSecret` compares with `===`, not in constant time.
- **R-5** (above).

## 6. Fenced functions

No fenced file (§1) is edited, and none of the changed files imports one. The house helpers called are `requireAuth` (`api/_utils/authMiddleware.js`), `requireAdminSecret` and `getAdminSecret` (`api/_utils/adminSecretAuth.js`), `readPracticeFieldFounderList` (`api/_utils/practiceField/playerList.js`) and `fetchWithAuth` (`src/utils/fetchWithAuth.js`). None of them is edited.
