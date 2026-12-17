# Beta task 5.1, session 1: the nightly prices, built dark. The review (BUILD_RULES §2)

**Build prompt:** "nightly prices and risk facts for the whole list", 16 December 2026. Phase 0 report `docs/audits/20261216_PHASE0_NIGHTLY_BARS.md`. The founder's rulings Q-1 to Q-13 and "GO for session 1 only" came the same evening.

**Branch:** `claude/nightly-bars`, cut from `origin/main` at `6d0d9822`. While the first final suite ran, main moved to `258f00d4` (#1192, the event record: 11 files, none of them shared with this branch). It was merged in cleanly at `fecbd4d92`, and every final check was run again on that merge commit.

**Why a full review:** the branch is over BUILD_RULES §2's threshold (10 files or 1,500 lines). So the review was multi-lens and adversarial, every finding went to a refuter, it was mutation-checked, and `vite build` ran explicitly.

## Verdict

| Question | Answer |
|---|---|
| Lenses | Four, each on its own `git archive` of `a36d65fd`: A domain, B dark switch and key, C registries and whether tests can fail, D the founder's rulings and the code's own words. |
| Findings | 37 in all: 1 blocker (already fixed when found), 8 major, 13 minor, 15 nits. |
| Refuters | Four, each on its own archive of `d1191da76`, one per lens. **Nothing was a blocker or a major once refuted.** |
| CONFIRMED / PARTLY / REFUTED | 17 CONFIRMED, 16 PARTLY, 4 REFUTED (table below). |
| Fixed | 27, in `6539cd885`. The rest are reported, with the reason, under "Not fixed". |
| Mutation battery | 140 planted on the fixed code. 112 killed, 24 survived, 4 equivalent. Each survivor got a row and was planted again: every one is now killed, the two race mutants on the emulator. The reviewers found 5 more defects in the fixes; all are fixed. |
| Full suite (WSL, Node 20.20.2, TZ=UTC, 8 workers) | On the merge commit `fecbd4d92`: **exit 0. Test Files 1,840 passed, 16 skipped (1,856). Tests 46,579 passed, 231 skipped (46,810).** 448 s. On `1014684bb` before the merge it was also exit 0, with 1,836 files passed and 16 skipped (1,852), and every file of the task was collected and passed. |
| Emulator suite (`npm run test:rules`) | On `fecbd4d92`, and on `1014684bb` before it: exit 0, 51 files, 937 tests. `dailyBarsStore` 11 of 11; `dailyBarsDenials` 26 of 26. |
| Lint gate; `vite build` | On `fecbd4d92`: the lint gate is clean. The build's 65 assets, the CSS included, are byte-identical to main's own build at `258f00d4`. |
| Run stop 1 | Run on the founder's go, 17 Dec 2026, 11:24 AM CST: 3 downloads, **300 calls by the usage counter, 100 each**. The latest file held 2,451 of the 2,469 stocks and all 16 funds. The 2 Jan file came back re-adjusted. The splits download exists and costs 100 calls. Section "Run stop 1" below. |

## The findings, the refuters' verdicts, and what was done

The refuters judged `d1191da76`. The fixes landed after them, in `6539cd885`.

The verdict counts in the table above are counted from these rows. D-10 counts as seven, one for each part.

### Lens A: domain correctness

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| A-1 | major: a night is frozen `complete` from an unfinished file, and is never asked for again | PARTLY, minor. The gate counted stocks only, at 90%, with no check on the 16 funds and no limit on stale rows. The trigger is a vendor state nobody has seen at the cron's hour. | **Fixed.** `readinessOf` (`run.js`): every fund dated, at least 90% of the stocks dated, and at most 2% still on another date. Otherwise `file_not_ready`, nothing kept, and the next run asks again. **The thresholds are unruled: a question below.** |
| A-2 | major, latent: on nightly-kept bars the split check cannot fire, yet the reader says it serves that check | PARTLY, minor. The accepted Phase 0 says the same (row 7, "a 2-for-1 split never trips the check"). Ruling Q-2 set the remedy, which is the splits download. | **Fixed, and further than the refuter asked.** `asAdapterRows` no longer attaches the adjusted close by default, so the adapter's split check reports `not_available` (`adjustment_metadata_absent`), never a false `heuristic_ok`. With `{ adjustedClose: true }` it attaches it. **A question below.** |
| A-3 | minor: a partial night that leaves the 5-session look-back is never finished | PARTLY, nit. The next scheduled run finishes it, and stranding it needs nine runs in a row to miss. | **Fixed.** Up to 5 older partial nights are finished from their stored file, with no download. A partial night with no stored file is `deferred`. Session 2's backfill must also finish partial nights, not only absent ones. |
| A-4 | minor: no log line, though Phase 0 promises one | CONFIRMED, minor | **Fixed.** One line a run (`[dailyBars] run {...}`): sessions, outcomes, reasons and counts, never the key, a URL or a body. With the existing write-failure line, `run.js` has **two** console calls; nothing else in the library logs. |
| A-5 | minor: 31 Dec 2027 is never fetched unless 2028 is in the calendar by 1 Jan 2028 | PARTLY, nit. With 2028 added, runs to 7 Jan reach 31 Dec. Phase 0 :274 (accepted) says the calendar needs 2028 first. | Not fixed. Reported. |
| A-6 | minor: overlapping runs each download, and the loser's fetch is thrown away | PARTLY, nit. Not reachable on the schedule: the runs are an hour apart with a 300 s cap. What real locking does under an overlap is UNPROVEN. | Not fixed. Reported. |
| N-1 | nit: a resumed night records today's list version | CONFIRMED, nit | Not fixed. The stored file keeps the true list. |
| N-2 | nit: on a partial night, `withBar` counts the file, not the store | CONFIRMED, nit | Not fixed. `notReached` and `partial` sit beside it. |
| N-3 | nit: a refused file leaves no evidence | CONFIRMED, nit | **Fixed.** `refused: { fetchedAt, rowCount, bytes, sha256 }` is kept on the night, plus `readiness` for `file_not_ready`. |
| N-4 | nit: the summary ignores that a complete night was not rewritten | CONFIRMED, nit | **Fixed.** Outcome `complete`, reason `already_complete`. |

### Lens B: the dark switch, the key, no model and no search

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| B-1 | minor: the dark test misses an import-time key read or print | CONFIRMED, minor. A planted `console.log` of the key at import passed all 13 control files. | **Fixed.** The dark test sets an env Proxy and console spies **before** `await import`, and asserts no key read and nothing printed. |
| B-2 | minor: the probe's `--session` takes any date, and `--each` makes 4 usage reads | PARTLY, nit. Q-3's default is pinned, and the dry run prints every call before `--go`. | **Fixed:** `--session` must be a completed trading day whose file is final, after 2 Jan 2026. `--each` stays opt-in. **The go question below.** |
| B-3 | nit: a URL-encoded or JSON-escaped key is not masked | CONFIRMED as a mechanism, nit. It needs a 200 body that echoes the key. | **Fixed.** The raw, `encodeURIComponent` and JSON-escaped forms are masked, longest first. |
| B-4 | nit: a refused argument is echoed | CONFIRMED, nit | **Fixed.** It prints "argument N; not shown". |
| B-5 | nit: no direct `readUsageCounter` row; a bare model-package import passes | PARTLY, nit. The usage part is covered through the probe. The import part stands. | **Fixed.** Direct `readUsageCounter` rows. A new import-guard row allows no package in the library, the cron or the probe but `node:` and `firebase-admin`. |
| B-6 | nit: the flag note says "one vendor download a night" | PARTLY, nit | **Fixed** wording: "on a catch-up night at most two a run, two runs a night". |

### Lens C: shared registries, and whether the tests can fail

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| C-1 | blocker at `a36d65fd`: a third cron-count pin (`compute-index-intelligence.axes.test.js:126`) | CONFIRMED; the fix in `d1191da76` is confirmed | Fixed in `d1191da76`. Phase 0 named two pins. There were three. |
| C-2 | minor: the fake database ignored `fieldMask`, so a mask that drops what the code reads passes | CONFIRMED, wider. Mutants dropping `bars.{s}`, `differences.{s}` or `adjustedChanges.{s}` from the mask all survived the unit rows; the second also survives the emulator by trace. | **Fixed.** The fake honours masks. A new unit row keeps two adjusted-only changes. All three mask mutants now fail a unit row (checked). A new emulator row keeps two different later fetches. |
| C-3 | minor: the founder's Q-1 row matched the task's files by pattern | PARTLY, nit | **Fixed.** `DAILY_LIST_NAMERS`, six files by name. The header now says which guard keeps what. |
| C-4 | nit: a cron-count title says 47 | CONFIRMED, nit | **Fixed** (48). |
| C-5 | nit: the Central-time row checks a literal, not the schedule | PARTLY, nit | **Fixed.** It reads `CRON_SCHEDULE` and expands a winter week and a summer week. |
| C-6 | nit: the allowlist note's wording | PARTLY, nit | **Fixed** ("adds bars.{session} and updatedAt, nothing else"). |

### Lens D: the founder's rulings and the code's own words

| id | Lens said | Refuter | What was done |
|---|---|---|---|
| D-1 | major: two usage reads cannot give each download's cost | PARTLY, minor | The probe's `--each` measures each download, with 4 reads. **Asked at the go.** Usage reads are worded "ASSUMED to cost 0". |
| D-2 | major: the adjusted-close check ran on the 2 Jan file only | CONFIRMED, minor | **Fixed.** It runs on every whole-market file. |
| D-3 | major (a session-2 trap): the reader hands 5.2 an adjusted close for a split check that cannot fire | PARTLY, minor | **Fixed** by A-2's change. |
| D-4 | major: Q-13 says rows "exactly as fetched", but the store re-serialized them | PARTLY, nit. Value-identity suffices, the refuter argued. | **Fixed by building the letter.** `splitTopLevelArray` cuts the vendor's own text, and each kept row's text is checked against its parsed value. `rowsJson` is the vendor's row texts joined. A row that cannot be cut refuses the file (`rows_unsplittable`). |
| D-5 | minor: no log line | CONFIRMED, minor | = A-4. **Fixed.** |
| D-6 | minor: the job never re-asks for a held day, so a difference cannot arise | Mostly REFUTED. That is the design (rule 8); the residual nit is A-6's loser. | Not fixed. Session 2's backfill is where a later fetch of a held day happens. |
| D-7 | minor: no whole-night read | REFUTED as a defect | **Added anyway:** `readNightBars`. |
| D-8 | minor: the probe hid share-class spellings the map cannot read | CONFIRMED, narrowed | **Fixed.** `shareClassSpellingsInFile` shows e.g. `BRKB` beside "not traded". |
| D-9 | minor: three copies (`isDirectRun`, `readUsageCounter`, `latestFetchableSession`) | REFUTED. Each has a reason (below). | Not fixed. Reasons below. |
| D-10a | nit: "a volume is kept as the vendor gave it" | CONFIRMED, nit | **Fixed** wording. The bar holds the mapper's reading; the night's file holds the vendor's text. |
| D-10b | nit: prices as text counted as missing by the probe | PARTLY | **Fixed.** The probe reads each row through `barOfRow`, as the job does. |
| D-10c | nit: commit `5dbd4f5` says "three tx write sites" | CONFIRMED, nit | Recorded here. There are **five** sites (1 create, 3 updates, 1 set) under three allowlist keys. The allowlist note counts them correctly. |
| D-10d | nit: a bare `15` in `run.js` | CONFIRMED, nit | **Fixed:** `LATEST_SEARCH_DAYS`. |
| D-10e | nit: "an unfinished file can never be the one frozen" is too strong | CONFIRMED, nit | **Fixed** wording: ASSUMED, and the ready check also reads the file. |
| D-10f | nit: the probe prints UTC | PARTLY, nit | **Fixed.** `fetchedAtCentral`. |
| D-10g | nit: the comparison with the 14 of 9 Dec is left to hand | REFUTED | Done by hand in run stop 1's report, as the ruling asks. |

### Not fixed, with the reason

- **A-5:** the calendar of record must hold 2028 before 1 Jan 2028. This was already accepted in Phase 0.
- **A-6, D-6 residue, N-4's overlap:** two runs overlap only if someone starts one by hand during a scheduled run. The loser stores nothing and works from the winner's file, so nothing is overwritten.
- **N-1, N-2:** both are diagnostic only, and the true values sit beside them.
- **D-9, the three copies:**
  - `isDirectRun` is four lines that every hand-run script in `scripts/` carries.
  - `readUsageCounter` reads the same four fields as the directory generator's inline reader, which the research list's boundary test bars from every scheduled reader.
  - `latestFetchableSession` walks the calendar of record through `getPreviousSessionDate` and does not copy it.

## Questions for the founder (unruled choices this build makes)

1. **The ready check's numbers.**
   - The current check: every fund dated, at least 90% of the stocks dated, and at most 2% still on another date.
   - Other numbers: `LATEST_SEARCH_DAYS` 15 and `RESUME_OLDER_LIMIT` 5.
   - All are named constants marked provisional, like Q-4's windows. Run stop 1's whole-market file will show how dated a real file is at the time it is fetched.
2. **The adjusted close and the split check.**
   - FD-P3-2 names the adjusted close for the split check.
   - Session 1's reader does not attach it by default, because on the nightly bars it equals the close and the check would pass a split.
   - Run stop 1 corrects the premise: on 16 Dec the adjusted close equals the close for 2,450 of our 2,467 rows, not all. Section "Run stop 1" below.
   - Session 2's splits download (Q-2) is the remedy. Until then the check says `not_available`.

## The mutation battery

Two mutation reviewers worked on fresh archives of `6539cd885` (the fixes above). Each had its own snapshot. They planted one bug at a time, ran the library's rows, the cron's rows, the probe's rows, the boundary test and the flag guard, and restored each file byte-exact (`cmp` against `git show`). Both also read the fix diff adversarially.

| Reviewer | Planted | Killed | Survived | Equivalent |
|---|---|---|---|---|
| store, run, fetch, cron | 76 | 60 | 13 | 3 |
| file, reader, symbols, list, probe, boundary | 64 | 52 | 11 | 1 |

**The equivalent mutants:**
- `>=` to `>` and `<=` to `<` in the ready check. The thresholds are 2,222.1 and 49.38, and the counts are whole numbers.
- The target found by walking days instead of sessions. Every walked day is a trading day.
- A missing open filled with 0, which `isPrice` already refuses.

**Section 3.5's planted bugs, in their session-1 form:**

| Planted bug | Killed | Survived at first |
|---|---|---|
| A default number where a fact is missing | a missing volume becomes 0; a missing adjusted close becomes the close; a night with no file counted as 0 | a missing open taken from the close; a refused file's row count 0; a write-failed night's writes 0 |
| A past night's facts rewritten | the file created with set; the complete guard dropped; a complete night worked again | two runs recording one night at once (emulator only) |
| A bar overwritten without a trace | each field-mask mutant; an overwrite with or without the difference recorded | two writers at once (emulator only) |
| The adjusted close used as the basis | the bar's close from the adjusted close; the adapter's close from the adjusted close; an adjusted-only change counted as raw | none |

**What survived, and what was done.** A row was added for every survivor in `533b5d7b0` and `bc760db25`. Each survivor was then planted again on a fresh archive of those commits, together with mutants of the new fixes:
- `snap-MC` (`533b5d7b0`): **16 of 16 killed**, each by the row written for it.
  - The 10 survivors from the file, reader and probe reviewer.
  - A bare `./list.js` importer planted in the library.
  - 5 mutants of the new fixes: strict decoding loosened three ways, and the changed-list reason dropped two ways.
- `snap-MD` (`bc760db25`): **14 of 14 killed**, each by the row written for it: the 13 survivors from the store, run, fetch and cron reviewer (the race pair aside), plus the run's line dropped on a throw.
- The two race mutants (a transaction's reads taken outside it) were run against the emulator file in WSL, on `bc760db25`. **Both killed**: the control passed 11 of 11, and each mutant failed its two-writers row.

**Defects the mutation reviewers found in the fixes** (all fixed):
1. **The body was decoded loosely.** A byte that is not UTF-8 was kept as U+FFFD, so a stored row was not "exactly as fetched". It is now decoded strictly, and such a file is refused as `not_json`.
2. **`readNightBars` guessed a reason after the list changed.** A symbol added after the night read `not_in_file`. Now `listChanged` names both versions, and such a symbol is lacked as `list_changed` (rule 7).
3. **One boundary row's case did not test what its title said.** A new library file importing `./list.js` names no folder. The library's guard now pins the list module's importers by name.
4. **The run's log line was lost when a store write threw.** It is now written in a `finally`, with status `threw` and the nights worked before the throw.
5. **The dark test imported the switch's module before its spies**, so an import-time read there was not caught. It is now imported after them.

## Run stop 1 (17 Dec 2026, on the founder's go)

The founder's go came on 17 Dec 2026. The probe, `node scripts/daily-bars-probe.mjs --go --each`, ran in this worktree at `e4a54e2e` from 11:24:53 to 11:24:59 AM CST. It exited 0 and wrote nothing to the database or to disk. A run without `--go` came first and listed the same seven calls.

**The key** came the house way (Q-12):
- The main checkout's `.env.local` was copied to this worktree's root for the run. `git check-ignore` confirmed it is ignored (`.gitignore:37`).
- Only the presence of the name `EODHD_API_KEY` was checked. No value was printed.
- The copy was deleted after the run.
- The probe's output was then checked against the key, as written and URL-encoded. It does not appear.
- The usage counter's account name and email were never read out of its answer.

**The calls**, as approved: 3 downloads and 4 usage reads.

| Call | Usage counter after it | Spent |
|---|---|---|
| (before) | 16,596 | |
| Whole-market file, 16 Dec 2026 | 16,696 | 100 |
| Whole-market file, 2 Jan 2026 | 16,796 | 100 |
| Splits file, 16 Dec 2026 | 16,896 | 100 |

That is 300 calls in all, as estimated. Each step includes one usage read, so a usage read cost nothing. The account's daily limit is 100,000 calls, plus 500 extra. 16,896 had been used on 17 Dec by 11:25 AM CST. The counter's date stayed `2026-12-17` throughout, so no reset fell between two reads.

**A real row's fields.** Every row of both files carries the same nine fields: `code`, `exchange_short_name`, `date`, `open`, `high`, `low`, `close`, `adjusted_close` and `volume`. Prices and volume are JSON numbers. Here is AAPL's 16 Dec row, as fetched:

```json
{"code":"AAPL","exchange_short_name":"US","date":"2026-12-16","open":326.58,"high":328.5,"low":323.2,"close":326.57,"adjusted_close":326.57,"volume":55218733}
```

**The files.**

| | 16 Dec 2026 (the latest session) | 2 Jan 2026 |
|---|---|---|
| Rows | 43,772 | 48,754 |
| Bytes | 6,574,190 | 7,361,050 |
| SHA-256 | `c88446a0719b9f645e14e466c510920335247150be36a003bfaff806cc289432` | `3dcf115c60477a718f6bc35b64d92cd780e79a5d8220c2c4b50f68615099ef11` |
| Rows dated that session | all of them | all of them |
| Fetched | 11:24:56 AM CST, 17 Dec | 11:24:59 AM CST, 17 Dec |
| Our rows kept | 2,467: 2,451 stocks and 16 funds | 2,412: 2,396 stocks and 16 funds |
| The kept rows fit one document | yes | yes |
| The ready check | ready: 16 of 16 funds, 2,451 stocks dated, none stale | ready: 16 of 16 funds, 2,396 stocks dated, none stale |

**A probe slip.** The kept rows' byte size was meant to be printed, but the field came out empty. The probe reads `fit.rowsBytes` (`scripts/daily-bars-probe.mjs:140`), and on success the size sits at `fit.doc.rowsBytes`.
- The check itself ran: on both days the kept rows are under the 900,000-byte cap.
- The stored document carries its own `rowsBytes`.
- Not fixed in session 1, because a code change would reopen the tail. It is for session 2.

**Which of the 2,469 the latest file held:** 2,451, and all 16 funds. The other 18 stocks are not in the file at all (`not_in_file`). None was refused for a duplicate, a stale date or an unusable price.

Against the 14 of 9 Dec:
- **In both (13):** AES, AGM-A, BIO-B, BIPC, BKH, BNT, BOW, DSGR, DV, HZO, PCRX, TECH, VAL.
- **Only on 9 Dec (1):** AUPH. It is in the 16 Dec file.
- **Only on 16 Dec (5):** CSAN, JBIO, OGN, PSNL, WSO-B.

The 2 Jan file lacked 73 stocks, all `not_in_file`: AADX, ACCV, ADRX, AGBK, AGLT, ALMR, ANT, ARXS, AVLN, BIO-B, BOBS, BRVE, BSP, BXDC, CBRS, COAG, CSQR, CTY, DPC, EQPT, EROK, FDXF, FORTY, FPS, FRVO, GENB, HAWK, HONA, INFQ, INIO, IOND, ITG, JAN, JMKE, KARD, KLRA, LCLN, LFTO, LIFE, LIME, LYNX, MAIR, MANE, MBGL, MDA, MFP, MMED, MSGR, MWH, NHP, OCTV, PAYP, PBLS, PS, QNT, REF, RML, SECZ, SENEB, SGP, SIND, SKHY, SPCX, SPTX, SSMR, STDN, SUNB, TRAX, VGNT, WSE, WSO-B, WWB, XE.

**Share-class spellings.** The vendor writes our 17 share classes with a dash, as the symbol map does (`BRK-B`).
- 16 Dec: 14 of the 17 are there under the dash. AGM-A, BIO-B and WSO-B are there in no spelling.
- 2 Jan: 15 of the 17. AGM-A is there; BIO-B and WSO-B are not.
- So BIO-B and WSO-B are in neither file, in any spelling the probe looks for: with a dash, dot or slash, with none, or with `.US`.
- The files also hold codes with no separator, which the map does not read: `HEIA` on 16 Dec, beside `HEI-A`; `GEFB` and `MKCV` on 2 Jan, beside `GEF-B` and `MKC-V`. The probe does not show what those rows are.

**Did the 2 Jan file come back re-adjusted? Yes.**
- 1,469 of our 2,412 rows have an adjusted close that differs from the close. AAPL's close is 271.01, its adjusted close 270.0691.
- The largest ratios of adjusted close to close are whole numbers, as a later split would give: AGL 25, ASST 20, ENHA 10, KRSA 7, TOP 5, MQ 4.
- So a dated file's adjusted close is restated to the day it is fetched, while its open, high, low and close stay as they were. This is FD-P3-2's case: every fact uses the raw bar.

**The latest file's adjusted close.** Phase 0 assumed that on the nightly file it equals the close.
- On 16 Dec it does for 2,450 of our 2,467 rows. 17 differ.
- The largest is IRDM: close 48.46, adjusted 21.46, a ratio of 0.443. Next come NRP 0.980, RYN 0.986, FG 0.987, FNF 0.987, ARES 0.989, GEF 0.990 and GEF-B 0.990.
- Both values are kept as fetched in the stored row. This corrects question 2's premise above.

**Does the splits download exist? Yes.**
- `type=splits` for 16 Dec answered a JSON list of 2 rows, 167 bytes.
- Its four fields are `code`, `exchange`, `date` and `split`, a ratio written as text, for example `"1.000000/4000.000000"`.
- Neither row is ours: BFCH and BFCHD.
- **It costs 100 calls, the same as a whole-market file.** With one a night under Q-2 (a), a night's cost goes from 100 calls to 200.

## The tail

Every check ran twice. The first round was on `1014684bb`, the branch alone. The second was on `fecbd4d92`, the branch merged with main at `258f00d4`, which is the tree GitHub's checks test. The only commit after the merge fills in this report.

- **`origin/main`** was fetched again before the push and was still `258f00d4`.
- **Full suite:** WSL, a private worktree. The install matches the lockfile (`6d01297094c2`). Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under the shared suite lock.
  - `fecbd4d92`: exit 0. Test Files 1,840 passed, 16 skipped (1,856). Tests 46,579 passed, 231 skipped (46,810).
  - `1014684bb`: exit 0. Test Files 1,836 passed, 16 skipped (1,852). Tests 46,449 passed, 231 skipped (46,680).
- **Emulator suite:** exit 0 on both: 51 files, 937 tests.
- **Lint gate:** clean on both.
- **`vite build`:** on `fecbd4d92`, the asset list (hash, size, name) is identical to main's own build at `258f00d4`. On `1014684bb`, it is identical to main's at `6d0d9822`. Each is 65 assets, with the one CSS file `index-DXxojBT9.css`.
- **The game untouched (§3.5):**
  - `git diff origin/main...HEAD` over the rankings job, the evidence sweep, `setupEvaluator/`, `setupEvidence/`, the row mapper, the calendar, the lists and the indicator code is empty.
  - The static import closure of `compute-rankings.js`, `setup-evidence-sweep.js` and `setupEvaluator/` is 33 files, with none unresolved. **None of the 39 files this branch changes is in it** (checked on `1014684bb`; the merge adds only #1192's files).
  - The 21 golden and sweep test files ran in WSL on main and on the branch (`6539cd885`): 914 rows, and every one passed on both. The only name that differs between the two runs is one row whose title prints the current time.
- **The switch off:** the real cron, unmocked, answers `{ skipped: true }`, with spies set before any module of the graph is imported. It takes no Firebase handle, makes no request, never reads the key, and prints nothing.
