# Beta task 5.2, setups across the whole list: session 4's review (the Diversifier's pattern, card 5)

Date: Wednesday 23 Dec 2026, US Central (the file carries the date the prompt gave it). Branch `claude/setup-scan-diversifier`. The build's own record is
`20261224_SETUP_SCAN_SESSION4_BUILD.md`.

## 1. The verdict

| Question | Answer |
|---|---|
| Can it be merged? | Yes, once the founder is satisfied. No reviewer found a reason against it |
| Who looked | Four fresh Sonnet 5.6 sessions, read-only, on full copies of the commit apart from the working folder: three with one area each, on one copy, then a fourth on a later one that tried to refute the findings and read the fixes |
| Blockers | None |
| Findings | 15: one that should be fixed (fixed), five minor (four fixed, one left and written down), nine notes. None was refuted |
| Planted bugs | 64 planted one at a time, 64 caught |

The reviewers had the prompt's own words as their standard, not the builder's summary of them.

## 2. The first round: three areas

**Area 1: the pattern, the levels and the ties.** No blocker, nothing that should be fixed.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| L1-1 | note | The two average checks use the evaluator's four-decimal average. With prices finer than a cent the rounding could decide one | Kept: the prompt says the averages are the scan's own functions, and the count uses the same. Now said in `dv1.js`, with a row. In 2026 it decided none of 474,595 windows |
| L1-2 | note | No row for a split dated on a day with no session, nor for the band exactly at 3% and 8% with this family's stop | Rows added |

**Area 2: `tf1` untouched, the job, the store and the readers.** No blocker, nothing that should be fixed. This reviewer rebuilt main's version of the folder, ran it beside the new one over 14 nights of two
made-up markets, and found `tf1`'s rows, cases, summaries and state identical, field order included.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| L2-1 | minor | A database read that fails for `dv1` before any night begins stops the whole run, `tf1`'s night too | Left: `run.js` is session 3's and unchanged, and the second run of the morning tries again. Written down, with a question for the plan thread (build record, sections 8 and 9) |
| L2-2 | minor | No row at the job's level for `dv1` waiting on 51 sessions while `tf1` waits on 55 | Row added. The planted bug that had survived for the same reason is now caught |
| L2-3 | note | Each family's held rows and cases are read together with the other's and sorted out after | Written down (build record, section 8) |
| L2-4 | note | Two comments, in the handler and the store, are a little behind | Left: the prompt keeps both files as they are. Written down |
| L2-5 | note | Until `dv1`'s first night is finished the count line ends with exit code 3 | Written down |

**Area 3: the measurement, the parity and the held-back dates.** No blocker. This reviewer worked the three checks out again from the raw closes, with a program of their own that calls none of this session's code: 55,404 stock-nights, no mismatch.
They walked every value of all 4,017 cases found after 20 Aug and found no outcome.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| L3-1 | should fix | Nothing failed if the count's own recorded figures stopped coming out | Fixed: the run stops unless the count gives 43,900, 1,002 and 4 again. Rows check the totals against a count made by hand |
| L3-2 | minor | A setup both had found, but with no case, was not compared, and nothing said so | Fixed: the run stops; the number compared is printed |
| L3-3 | minor | A split of the stock could explain a refusal that was about its fund, and the reverse | Fixed: the split is looked for in the window the reason is about |
| L3-4 | minor | Gaps in the comparison's own tests | Fixed, but for one: no row shows that the command line hands its family on. Its real scope is the whole list, and the final run shows it |
| L3-5 | note | The record must say how the counts differ from the count's own table | Said (build record, section 5) |

**The builder's own finding.** The counter of endings was new code, and the prompt wanted the runner's own. It now calls the first family's.

## 3. The second round: refute the findings, read the fixes

A fourth fresh session was given the prompt, the findings and what was done, and asked to show each finding false, then to read the fixes as new code.

- **None of the findings was false.** One was slightly overstated (L2-4: of the two comments only the handler's is behind; the store's still says what comes back). One was incomplete (L2-1): the prices are read once for both families, so a failure there stops both as well.
- **Leaving L2-1 as it is breaks no rule of the prompt.** Rule 2 is about `tf1`'s bytes, and they do not change. A failure that passes is mended by the second run, an hour later, on the same morning.
- **The new stops do not fire on the real run.** The final run shows the same.

| Id | Weight | Finding | What was done |
|---|---|---|---|
| R-1 | note | The header of `diversifier.mjs` said less than the shared counter of endings now reports, and the row that pinned what may be reported was gone | Header corrected; the row is back |
| R-2 | note | The same header did not say that the row's reason picks the window in which a split is looked for | Corrected |
| R-3 | note | If `tf1`'s night takes more than about 110 s of the run's 250, `dv1` waits for the second run of the morning | Written down (build record, section 6) |

## 4. Planted bugs

Each was planted alone in a copy of the commit, and the rows were run. With nothing planted, every row passes.

| Where | Planted | Caught |
|---|---|---|
| Check 1: today's close above the average | 4 | 4 |
| Check 2: yesterday's close at or under it | 5 | 5 |
| Check 3: ahead of its sector fund | 6 | 6 |
| The stop | 7 | 7 |
| The target | 5 | 5 |
| The four kinds of "nothing yet" (rule 4) | 6 | 6 |
| Not judged is never nothing found (rule 5) | 11 | 11 |
| The night: which family's rule is used where | 5 | 5 |
| The register | 2 | 2 |
| The held-back dates (rule 8) | 5 | 5 |
| The comparison with the count, and the counts | 8 | 8 |
| **All** | **64** | **64** |

- The first battery, of 59 on an earlier commit, caught 56. One was missed: a night that waits on the first family's 55 sessions instead of its own 51. It has a row now.
- Two had stopped the test file before any row could run, so they were not counted as caught. One was cut again so that a row answers it. In the other the date fence itself stops the run ("an outcome was handed 2026-09-09, after 2026-09-08"), which is what the fence is for. That is how it is counted here.
- Five were added for the fixes of the first round.

## 5. What no reviewer checked

- Real Firestore time, and time and memory on Vercel.
- The database, which nobody in this session may read.
