# Monitoring in tabs, the server half: the fresh review

Fri Dec 25, 2026. Branch `claude/monitoring-tabs-server`. The reviewers read commit `d686a2a91`. Ordered by the build prompt's section 5 ("The review is part of this build"). Builder: Claude, Opus 5.6. Reviewers and second readers: Claude Sonnet 5.6. What was built, and why, is in [the build record](20261225_MONITORING_TABS_SERVER_BUILD.md).

## Verdict

| Question | Answer |
|---|---|
| Did the review find anything major? | No. No reviewer found a way to read another player's data, to send an invited player something new, to change what the nightly wake job does, or a wrong number. |
| How many findings? | 15 filed by the six reviewers, one of whom filed nothing. Every one went to a second reader who was told to refute it with a concrete case. |
| Confirmed | 14, every one minor or a note. Eleven are settled in this pull request: three in the code, three in the tests, five in notes and in the build record. Three are left as they are, each for a reason: one follows the prompt's letter and is a question for the plan thread (MTN-3), one is main's own rule, which the prompt asks to reuse (MTX-N1), and one describes what the rulings ask for (MTP-2). |
| Refuted | 1 (MTD-5). |
| What changed in behaviour | Three small things: section 3. A night on which the vendor's report calendar comes back empty no longer clears any company's dates one request at a time. No read begins once the nightly read's time is up. A plan's calendar no longer loses a company's past and far dates for the day or the weekend between its research and the next night's read. A fourth change is mine and not the review's: a report due today is no longer marked as followed by a check, because ruling 3 says "a day ahead". |
| Does anything a player would read change? | No new words. The calendar holds more of what was stored. |
| Guard lists | None loosened. The new folder's own guard got two rows more, and two of its rows are stricter. Two guard lines outside the ruled table are now both named in the build record. |
| Tests | Fifteen rows added for the findings, and six more for four gaps that a second reader's own planted bugs showed. Three older rows are stricter. 183 bugs were planted on the finished code, 28 of them new: 183 caught. Section 4. |
| Full suite, Linux, Node 20 | Run once, after the last code edit. Exit code 0. Test Files 2081 passed and 16 skipped (2097). Tests 57954 passed and 231 skipped (58185). |
| Lint gate and build | Both exit code 0. |
| Fenced files | None edited. |
| Limits | No helper wrote to git, touched my working tree, opened `scripts/experiments` or asked the app's built-in advisor. Section 8 names a few small slips, one of them mine. |

## 1. How the review was run

- **Six reviewers, one a lens,** all on Sonnet 5.6, a different model from the builder. W: whose data. N: the nightly write and what it may not disturb. D: days and the calendar's edges. P: what a player may read, and "off means off". G: the guard lists, and whether the tests can fail. X: the numbers of the price line, the sources, the pattern and its replay. The first five are the prompt's. The last is mine, because the prompt asks that every number sent equals a stored one or the exact arithmetic on it.
- **Each on its own copy** of commit `d686a2a91`, made by `git archive` without `scripts/experiments` (7,245 files). No two helpers shared a copy.
- **What each was given:** the same brief, its own lens, the build prompt and the rulings word for word, the build record, the list of the 72 files that differ from main, and the difference itself. Lens G also had the ruled table of guard lines from the Phase 0 report. Each lens was a list of faults to try for, so they knew my reasons for each choice and where I thought a fault could hide. None was told that one was there.
- **Five second readers,** also on Sonnet 5.6, each on a fresh copy, each with one reviewer's findings word for word. Their task was to refute every finding with a case of their own, and to grade it CONFIRMED or REFUTED. Each started as soon as its reviewer had finished. Lens W filed nothing, so it had none.
- **Read-only.** Every helper's transcript was read by script afterwards. Section 8 says what that found.

## 2. Each lens: what it found, and what the second reader said

File and line in this section are at the reviewed commit, `d686a2a91`.

### W, whose data

Filed nothing. It tried another player's plan, updates, answers, research and scan read; a Diversifier's cover, which is made from a player's other plans; who is admitted; whether a name can reach the new store, a log line or an answer; the archetype kept on a new plan; the player's copy and the removal. It also took out the checks one at a time to see a test fail. One of them, a second check on the owner of the plans in the cover, can be removed with every test still green, because the query before it already asks for that player's plans alone. It stays as a second lock.

### N, the nightly write

| Id | As filed | What it says | Second reader | Done |
|---|---|---|---|---|
| MTN-1 | MEDIUM, `api/_utils/companyReports/run.js:89-90` | The rule on empty answers is asked of each request of thirty stocks by itself. On a night on which every answer is empty, a last request of one stock is still taken, and its dates are cleared. Two stocks in two requests are both cleared. | CONFIRMED, NOTE. The ruling's letter is kept, its purpose is not. | Fixed. |
| MTN-2 | NOTE, `run.js:58-65` | When the plans come back after the time limit, the read of the stored dates still begins, though the file's header says that nothing does. | CONFIRMED, NOTE. Nothing is stored or answered by it. | Fixed. |
| MTN-3 | NOTE, `api/_utils/companyReports/model.js` | A date that was still ahead when a stock was last read stays as a past report day if the stock is not read again until that day is behind the window, although the report may have moved. | CONFIRMED, NOTE. It follows the prompt's letter. | Left as it is. A question for the plan thread, section 5. |

### D, days and the calendar's edges

| Id | As filed | What it says | Second reader | Done |
|---|---|---|---|---|
| MTD-1 | MEDIUM, `api/_utils/planUpdates/calendar.js:80-88` | Until the nightly job has read it, a company known only from the peer map reads "none is listed", although the research's own request for it may have failed. The research keeps no mark of that. | CONFIRMED, LOW. No rule in the calendar can be right from what is stored, and the fix the reviewer proposed would be wrong more often than today's answer. | Said in the calendar's header and in the build record. The missing mark is main's: section 6. |
| MTD-2 | LOW, `calendar.js:92-96` | A research newer than a company's stored document makes the calendar drop the whole document, its past days and the days beyond the research's 15 market days too. | CONFIRMED, LOW | Fixed. |
| MTD-3 | LOW, `calendar.js:88` | The research's list begins the day after it, so a report due on that same day is not known until the next night's read. | CONFIRMED, NOTE. The fix of MTD-2 brings the day back where a stored document holds it. | Said in the header and the build record. |
| MTD-4 | NOTE, `calendar.js:146` | The yes-or-no "a check follows this report" does not know the job's rule on repeat checks: a report whose day moves a second time, after its one repeat check, is still marked. | CONFIRMED, NOTE. Ruling 3's conditions do not name it, and a player's route may not read the wakes it rests on. | Said in the build record. A note for the screens, section 5. |
| MTD-5 | NOTE, `api/_utils/planUpdates/notes.js` | The running week can say "no check" before its check had a chance to run. | REFUTED. It is certain so far, and a null in its place would say that a check may be missing, which is false. | A note for the screens' words, section 5. |

### P, what a player may read

| Id | As filed | What it says | Second reader | Done |
|---|---|---|---|---|
| MTP-1 | NOTE, `api/_utils/planPicture/held.js` | A note says that a step's reason is empty for a step that plainly does not hold. One such step has a reason: a last step whose numbers give no stop and target. | CONFIRMED, NOTE | The note and the build record now say so. |
| MTP-2 | NOTE, `api/_utils/planPicture/replay.js` | The replay sends an invited player the stored row's own reason codes for a number it withholds. | CONFIRMED as described. No rule is broken: the rulings ask for codes, and the picture sends such codes today. | The codes are listed in the build record, for the screens. |

Lens P also compared 188 panel answers before and after the cut for an invited player, and found no difference. In 509 replay answers it found four fields that go, the same four that the plan page's picture loses today.

### G, the guard lists

| Id | As filed | What it says | Second reader | Done |
|---|---|---|---|---|
| MTG-1 | LOW, `api/_utils/companyReports/companyReportsImportGuard.test.js:125-139` | Nothing would turn red if a file outside the folder wrote the new store by its name. | CONFIRMED, NOTE. Nothing does so today. The wakes' stores have such a row, added after an earlier review. | Fixed: a row that no other file names the store. |
| MTG-2 | LOW, the same file, line 132 | The row on the nightly read's writes lets one kind of database write through. | CONFIRMED, LOW | Fixed. |
| MTG-3 | NOTE, `api/_utils/planPicture/planPictureImportGuard.test.js:104` | One guard line, the name `coverStocksOf`, is in neither the ruled table nor the build record. | CONFIRMED, NOTE | Named in the build record. |
| MTG-4 | NOTE, `api/_utils/planUpdates/reader.js:203` | No test fails if the sources lose their own guard against a failure. | CONFIRMED, NOTE | Fixed: a row. |

### X, the numbers

| Id | As filed | What it says | Second reader | Done |
|---|---|---|---|---|
| MTX-N1 | NOTE, `api/_utils/planUpdates/since.js` | Main's price line looks for a stored split on market days only. One dated on a weekend would be missed, and the day-by-day line rests on the same function. | CONFIRMED, NOTE. The new list follows the same rule as the two figures, as the prompt asks. Splits take effect on market days, so no realistic case was found. | Reported, section 6. Not changed. |

Lens X read the numbers of every part and tried them by small tests; this was all it found. Its second reader also planted 41 bugs of its own in the six files that make them. The five test files named for the job caught 33. Of the other eight, one is caught by the picture's other tests, one changes nothing, and two differ only on input the app cannot produce. **Four were real gaps in the tests, not in the code.** Each has a row now, and each was planted again and caught:

- a site's newest page, when that one is cited first;
- a stored row that lacks what a step needs;
- a Diversifier's two borrowed averages, when its own row withholds the close;
- two splits since the plan was followed.

## 3. What changed

**In behaviour: three things.**

1. **An empty night is held back as a whole** (MTN-1). An answer that holds no report at all now waits until every request of the night has answered. When no answer held a report, and storing them would clear the dates of two or more companies, none is stored and each company keeps what it had. When another request had reports, each empty one is judged by itself, as the ruling says. `api/_utils/companyReports/run.js:100`
2. **No read begins after the time is up** (MTN-2). `api/_utils/companyReports/run.js:60`
3. **A research and an older stored document are read together** (MTD-2, MTD-3). The research has the word for the 15 market days it covers. The document has it for every day before and after them, and gives the time of day of a report both hold. `reports.by` is then `both`, with the older one's night. My first version of this fix let the document stand alone again once the 15 days were over, so a date the research had overruled came back the day after. The app's built-in advisor, asked at the end, saw that; it is fixed and has its own rows. `api/_utils/planUpdates/calendar.js:100`

**One more change, not from the review.** `afterCheck` was true for a report due today as well. Ruling 3 says "a day ahead", so it is now true from tomorrow on: `api/_utils/planUpdates/calendar.js:159`. The reviewers read it as it was. Whether today should count is question 3 in section 5.

**In notes:** the calendar's header (MTD-1, MTD-3), the note on a step's reason (MTP-1), the headers of the nightly read, and the build record.

**In the guards:** two rows of `companyReportsImportGuard.test.js` are stricter than before, and two are new. Nothing was loosened.

**Left as it is:** MTN-3, MTX-N1 and MTP-2, for the reasons in section 2.

## 4. The tests, and the planted bugs

**Rows added or rewritten since the reviewed commit.**

| Row | Where |
|---|---|
| Empty answers over more than one request (six rows: a whole silent night, one stock alone, a report elsewhere, a request that failed) | `api/_utils/companyReports/run.test.js:156` |
| Plans that come back late are the last thing the job reads | `api/_utils/companyReports/run.test.js:280` |
| Its time is up by the clock before its timer rings: the same answer | `api/_utils/companyReports/run.test.js:295` |
| The research and an older document together: which has the word on which day, until the next night (rewritten; the old row held the behaviour of MTD-2) | `api/_utils/planUpdates/calendar.test.js:212` |
| A day both hold is one report, with its time of day | `api/_utils/planUpdates/calendar.test.js:221` |
| What the calendar says its dates rest on, when both were used | `api/_utils/planUpdates/calendar.test.js:226` |
| A company whose only date is a far one is not one with no date | `api/_utils/planUpdates/calendar.test.js:236` |
| The sources' own failure leaves the rest of the panel standing | `api/_utils/planUpdates/reader.test.js:260` |
| No file outside the folder names the store | `api/_utils/companyReports/companyReportsImportGuard.test.js:147` |
| The same check finds a planted write, and not a comment | `api/_utils/companyReports/companyReportsImportGuard.test.js:151` |
| The nightly read writes nothing of a database (made stricter), with a planted write that is found | `api/_utils/companyReports/companyReportsImportGuard.test.js:140` |

Two older rows changed as well. The one on `afterCheck` now holds that today's report is not marked: `api/_utils/planUpdates/calendar.test.js:318`. "A vendor that never answers" used to fail a planted hang by running out of time, and now fails it by its own check: `api/_utils/companyReports/run.test.js:264`.

**Rows added for the four gaps the second reader of lens X showed:** `api/_utils/planUpdates/sources.test.js:58` (made stricter), `api/_utils/planPicture/held.test.js:50` (four rows), `api/_utils/planPicture/replay.test.js:200`, `api/_utils/planPicture/replay.test.js:158`.

**Planted bugs.** All were planted one at a time in scratch copies of the finished code: 183 planted, 183 caught. 28 are new since the review: 23 aimed at what it changed or asked for, the second reader's four, and one on a report due today. The build record's section 5 has the count by part. Three bugs from the first round no longer fitted their lines, because those lines had changed. Each was written again for the new code and caught.

## 5. Questions for the plan thread, and notes for the screens

**Three questions.** The review raised the first two. Each is left as built.

1. **A date that was never seen to pass (MTN-3).** The prompt says that dates before the window stay as they are. After a gap in a stock's reads, a report that had been set for a day in that gap stays on it, although the company may have reported on another day. The smallest change would be to let such a day go when the new read lists the same fiscal period on another day. My lean: leave it. It takes a gap in the reads and a report that moved in that gap, and the day leaves the store by itself after about 130 days.
2. **The peer map's failed read (MTD-1).** Section 6 says what is missing and where. It is one more yes-or-no on a finished research. My lean: worth doing with the next change to the research form, not by itself.
3. **Today's own report (`afterCheck`).** Ruling 3 says "a day ahead", so a report due today is not marked. That night's job is the one that checks it, so the mark would be true on that day too, and without it the mark goes away on the very day it speaks of. My lean: count today. It is one sign in `api/_utils/planUpdates/calendar.js:159`, and one row.

**Two readings of mine.** Each is built, and each is small to take out if the answer is no.

1. **The empty night (MTN-1).** Ruling 2 judges one answer, and lets one through that would clear a single company's dates. On a night on which no answer held a report, that one is now held back too. My reason: a vendor's bad night is what the ruling is for, and how many requests we cut it into is chance. To take it out: `api/_utils/companyReports/run.js:100` and its two rows.
2. **`pattern.replay`** is true wherever the replay has an answer. Those are the prompt's words. The Phase 0 report's answer 8(c), accepted since, had it true only when steps are played. So it is also true on a night on which no step can be played; the build record says when, under Part E.

**Notes for the screens.**

- `reports.readOn` means "as of the evening of this day". For dates that come from the research, a report on that same day is not known.
- `afterCheck` can be true for a report whose day moved twice after its check (MTD-4). The words should not promise more than "is set to".
- `no_check` on the running week means none yet (MTD-5).
- A step's reason `no_levels` goes with a step that does not hold. Every other reason goes with a step that is not judged (MTP-1).

## 6. Outside the task: reported, not fixed

- **The research keeps no mark of a failed read of the peer map's companies (MTD-1).** Main's code: `api/_utils/sharedResearch/form.js` `earningsWithMapOf` logs the failure and lets the first answer stand. Keeping one more yes-or-no there would let the calendar say "not read" instead of "none is listed" for the first day.
- **A split dated on a day with no session (MTX-N1).** Main's price line asks for a split on market days only (`api/_utils/planUpdates/since.js` `splitOver`). A stored split dated on a weekend would be missed, and the line would show a fall that is no fall. The replay does see it. The second reader wrote a two-line fix and tried it: every test beside it stayed green. No realistic case was found.
- **Two notes of the linter on main:** `api/_utils/planPicture/guideExamples.test.js` (`date` is assigned and never used) and `api/forge/shared-research.planOff.golden.test.js` (`events` and `spend`). The lint gate does not ask for either.

## 7. What no reviewer checked

- No reviewer ran the database emulator's files. I ran all of them: section 9.
- No reviewer ran the real vendor or the real database. Whether the vendor's calendar can come back empty for a whole night is not known. The rule is there in case.
- The copies had no `scripts/experiments`, so one row of the picture's guard was red in every copy before anything was planted. In the full tree it passes.
- No screen draws any of this yet, so nothing a player sees was looked at.

## 8. Disclosures

1. **Writes outside a copy: two helpers.** Lens P kept two backup files one level above its copy. The second reader of lens D wrote one file under `/tmp` and one small folder in my scratch space. Each removed them.
2. **Git, read only: three helpers.** The second readers of lenses D, G and X tried `git status` or `git log`. None stood in a repository, so each was refused. No helper wrote to git.
3. **Reads outside a copy.** Checked by script over every command and file call, on the finished transcripts. Besides their copies, helpers named only my scratch folder, where the brief, the prompt and the findings lie, and the app's own folder, which holds the saved output of their long commands.
4. **`scripts/experiments`:** no helper opened it, and the copies do not hold it. Helpers named it only to leave it out of a search.
5. **Mine:** I ran `node -e` once, with nothing in it. The rulings say to run scripts by path.
6. **Model calls in this whole session:** thirteen helpers and four questions of mine to the app's built-in advisor. Eleven helpers were this review's. Two were Phase 0's, and each read one public web page. I asked the advisor twice in Phase 0, once during the build and once at the end of this review. The review's helpers were told not to use it, by name, and none did.
7. **The web:** nothing in the review or the build. Phase 0 made two searches and read two public pages, the vendor's description of its calendar and the labor bureau's release days. Its report names both.
8. No request to the live site or for the vendor's data, no database read or write, no deploy.

## 9. Checks on the final code

The last code edit is commit `3e41f867a`. `8e6eb2dbe` on top of it holds documents only.

| Check | On | Result |
|---|---|---|
| Full suite, run once | `8e6eb2dbe`, Linux, Node 20.20.2, UTC, 8 workers | Exit code 0. `Test Files 2081 passed and 16 skipped (2097)`. `Tests 57954 passed and 231 skipped (58185)`. This branch adds no skipped test. |
| Rules and emulator files | `3e41f867a`, Linux | Exit code 0. 67 files, 1,109 passed, none failed. |
| Lint gate | `3e41f867a`, Linux | Exit code 0. |
| `vite build` | `8e6eb2dbe`, Linux | Exit code 0. |
| Planted bugs | copies of `3e41f867a` | 183 planted, 183 caught. The unchanged copy passed 27 of its 28 sets of rows; section 7 names the other. |
| Main | `8fa0b7b33`, merged in before the review | It has not moved since. |
| Trial merges with the other open pull requests | ten of them | Seven are clean with this branch. The other three (760, 427, 422) conflict with main in the same way without it. |

The suite's own two lines:

```text
Test Files 2081 passed | 16 skipped (2097)
Tests 57954 passed | 231 skipped (58185)
```
