# Offered directions (pilot build S2): review record

- Date: December 23, 2026
- Branch: `claude/offered-directions`
- The code is final at `5c80ea907ed9f74844e9c2636c18b373bce4c3e5`. One commit after it, `4adcdcea06a3b0703d2b2c993fa965be5881ebd1`, adds four test rows and changes no code.
- Build record: `docs/audits/20261223_OFFERED_DIRECTIONS_BUILD.md`

## 1. Verdict table

| Question | Answer |
|---|---|
| Was the build read by a fresh reviewer? | Yes. One fresh reviewer on Sonnet 5.6, read-only, with the two letters word for word and none of the builder's reasoning. Then a second on the fixes. Then three narrow reads, one on each later round of fixes. Five reads in all. |
| Did any reviewer open an exam file, a key file, or the network? | No, by their briefs and their reports. Each read a snapshot of the repository in a scratch folder, not the live tree. |
| Blockers found | Two, both by the first read, both in the run stop's harness, both fixed before anything was run for real. |
| Does every finding that changed code have a test? | Yes. |
| Open findings | None that breaks a rule of the letters. What was left as a limit is listed in section 4 and in the build record's section 8. |
| Planted bugs | 425 bugs were planted, one at a time, and all 425 were caught. None crashed. 418 were caught by the rows as they stood. 4 survived, and each got a row (tests only). 3 were planted in the rules file, on the emulator. Two more are controls that change nothing: both survived, as they should. |
| One disclosure | During the first planted-bug run, one planted bug let one request leave this PC: an empty request with no key, to the model's host. Section 6. |

## 2. How the review was shaped

Letter 2, section 4, asks for "one fresh reviewer on Sonnet 5.6, read-only, and a second on the fixes if any finding changed code". That is what was done, and then one more narrow read after each later round of fixes, because each round changed code. `docs/BUILD_RULES.md` describes a pass by several reviewers with different lenses and a refuter. This review followed the letter's shape and not that one. It is question 7 in the build record.

Every reviewer:

- was a fresh agent on Sonnet 5.6 with no memory of the build;
- was told to read only, to run nothing, and to open no exam file and no `.env` or key file;
- read a full `git archive` snapshot of the commit under review, in a scratch folder outside the repository;
- was given the two letters word for word as the standard, and, from the second read on, the report before its own and the diff of the round;
- was given none of the builder's reasoning, and was not told which earlier findings had been left alone.

A reviewer's report is a model's output. Nothing in one was treated as the founder's word.

## 3. The five reads

### Read 1: the whole build

Snapshot of the first complete build. Ten findings.

| # | Finding | Severity | What was done |
|---|---|---|---|
| 1 | The $8 cap counted one process only: two runs could each stay under it and together pass it. | BLOCKER | Fixed. Each run saves its ledger from its first moment, and a run starts from what the real runs before it spent. Commit `0af68ef76`. |
| 2 | A read call that failed was reported as "not read as a direction". | BLOCKER for the report's truth | Fixed. A failed call is named as a failed call, with its reason, and counted as neither. `0af68ef76`. |
| 3 | A harness test would fail on Linux. | Should fix | Fixed. `0af68ef76`. |
| 4 | The counts page lacked the per-text counts the letter asks for. | Should fix | Fixed. `0af68ef76`. |
| 5 | "Not offered the night before" used the wrong ids when the night before was never stored. | Should fix | Fixed. `75ca4afca`, and again more fully after reads 2, 3 and 4. |
| 6 | No test for "the first night ever". | Should fix | Rows added. `75ca4afca`. |
| 7 | The host guard did not stop redirects. | Note | Fixed: no redirect is followed. `0af68ef76`. |
| 8 | Error text was stored with a key's value possibly in it. | Note | Fixed: a key's value is taken out of every text before it is written or printed. `0af68ef76`. |
| 9 | Smaller harness points. | Note | Fixed. `0af68ef76`, `99a85710c`. |
| 10 | Product points (a fund's move not known, a rounding edge, code that could never run). | Note | Fixed or removed. `75ca4afca`. |

### Read 2: the fixes of read 1

Findings on both sides, fixed in `7586f7ecb` (product) and `8209d4af9` (harness):

- An entry the night before showed early could be offered again, because only its stored three were barred. Both sets are now barred.
- Two real runs alive at once could together pass the cap. One real run at a time: a lock.
- A run that stopped on an error of its own did not name every planned form. It now does, on both pages.
- A failed area step's reason was read from a field the route does not write.
- A key's value could survive in an error's words cut to length. It is now taken out before the cut.
- Smaller points on the run's folder and on a run asked for part of the catalogue.

### Read 3: the fixes of read 2

Seven findings, fixed in `39aaf76a5` (product) and `11824f420` (harness):

| # | Finding | Severity | What was done |
|---|---|---|---|
| 1 | An entry shown early the night before could still be offered again: working it out later meant walking back through every earlier night. | IMPORTANT | Fixed by the lanes (build record, section 4, point 9). |
| 2 | A run asked for one of the two runs said "no text was left out". | IMPORTANT | Fixed. Both pages say which run was not asked for. |
| 3 | The search client cuts a vendor's refusal at 200 characters before the harness sees it, so a key sent back across the cut would leave a part. | MINOR | Fixed. A refused search keeps its status and none of the vendor's words. |
| 4 | The run's folder was not made exclusively. | MINOR | Fixed. |
| 5 | Some failures wrote no pages, and one error was thrown on unscrubbed. | MINOR | Fixed. |
| 6 | Key assertions that could not fail. | MINOR | A new row makes both vendors send a key back and looks for any part of it. |
| 7 | A test file put the real network back when it ended. | MINOR | Fixed. |

### Read 4: the fixes of read 3

No blocker. All seven of read 3 closed. Six new findings, answered in `a5cedc74b` (product) and `4d9eec9f9` (harness):

| # | Finding | Severity | What was done |
|---|---|---|---|
| A | A night stored late through the `night` argument could change what the next night had already shown, and an entry could come back a night later. | IMPORTANT, before mounting | Fixed. Only the night the clock names is ever chosen and stored. A named night is read. |
| B | A stored night this code cannot read showed the rotation without stepping past the night before, and the night after it guessed what it had shown. | MINOR | Fixed. It steps past the night before (two reads), and bars each catalogue id it still holds. |
| C | A form whose record could not be read was said to have left no record; two page texts were made outside the wrapper. | MINOR | Fixed. One part left as a limit: a page that cannot be written is not announced on the pages written before it (limit 22). |
| D | A success answer that is not valid JSON could quote a part of a key in the runtime's error. | MINOR, far-fetched | Not changed. Limit 21. Neither vendor echoes keys. |
| E | A year-long test's calendar shut three days running, against its own description. | MINOR | Fixed. The row now checks its own calendar. |
| F | Dropping a refused search's words also dropped the word "timeout", which the route reads to name the failure. | MINOR | Fixed. That one word is kept with the status. |

### Read 5: the fixes of read 4

No blocker and nothing important. Four minor findings, answered in `27ae10f19`:

| # | Finding | What was done |
|---|---|---|
| 1 | The counts table's row for a form whose record could not be read said `not_started`. | Fixed: `record_not_read`. |
| 2 | With such a form, the first paragraph still said "every text" was read as a direction. | Fixed: it says so only of the records that could be read. |
| 3 | A request still choosing a night as the next night becomes the one shown can store it late. Also: a caller passing an old `now`. | Not closed in code. Limits 2 and 3 in the build record, the reader's header says so, and question 6 asks the plan thread. |
| 4 | Changed behaviour that no row held. | Two rows added. The reviewer's note that a page could be written past the wrapper is already held: another row pins the run's only write call. |

This round changed two lines of the report's wording, one table cell, one comment and tests. It was not read again by a sixth reviewer. Each change has a row and a planted bug.

### After the reads: what the full suite found

The first full run of the suite, on `27ae10f19`, had one red row out of 54,487: the spend ledger's census of the files that may name its modules. A harness test read one constant from the ledger. The fix is in the harness's own test (commit `5c80ea907`): one row, one import and two comments, and no behaviour. The census's list was not changed. No reviewer read this commit. The full suite was then run again on it (build record, section 12).

The planted-bug run then found four bugs that no row caught (section 5). Four rows were added, tests only (commit `4adcdcea0`). No reviewer read that commit either.

## 4. What was left, and why

| Left | Why |
|---|---|
| The race at the change of night (read 5, finding 3) | Very narrow: a night nobody opened until its last seconds. Closing it needs a check at the moment of the create. Asked as question 6. |
| A part of a key in a malformed success answer (read 4, D) | It needs a vendor to send our key back inside a broken success answer. Recorded as limit 21. |
| A failed page write is not said on earlier pages (read 4, C) | The run throws and the entry prints the error. Recorded as limit 22. |
| A deploy that changes the catalogue mid-day (reads 4 and 5) | A limit of any stored choice. Recorded as limit 5. |

## 5. Planted bugs

One bug at a time is planted in place in the committed tree, the tests named for it are run, and the file's own bytes are written back. A bug is KILLED when a row fails that does not fail without it. It SURVIVED when no row noticed. A run that crashed or timed out is run again and never counted.

The whole run was made once, on the final code (`5c80ea907`), on this Windows PC, with nothing else running. The three bugs in the rules file were planted on Linux, on the emulator, in a private copy of the tree.

| What the bugs break | Planted | Caught |
|---|---|---|
| The switch (rule 6) | 5 | 5 |
| The chooser: the three slot rules, ties, the night-before rule, the lanes (rule 1; rulings 1 to 4) | 47 | 47 |
| The stored facts: the 20-day moves, the marked stocks, the not-trusted stocks | 22 | 22 |
| The lines' words (rules 2 and 11) | 31 | 31 |
| The catalogue's own checks | 18 | 18, one of them after a new row |
| The stored night and the answer (rules 7 and 9) | 16 | 16 |
| The one function: off, read costs, facts not in, only tonight is chosen, created once (rules 6 to 9) | 49 | 49 |
| One code's word in the model | 1 | 1 |
| The folder's guard: no model, dark, no player, one file takes a database, not mounted (rules 1, 6, 7, 8, 10, 11) | 12 | 12 |
| The named lines in the three older guard tests: without any one of them the guard is red | 5 | 5 |
| The run stop's harness: the cap, the two hosts, the keys, the go, the folder, the pages | 216 | 216, three of them after new rows |
| The rules block, on the emulator: read opened, write opened, the block taken away | 3 | 3 |
| **All** | **425** | **425** |

None crashed and none timed out. Two more plants are controls (below): both survived, as they should.

**The four that survived the run, and what was done.** Each got a row, tests only (commit `4adcdcea0`), and was planted again: all four are now caught.

| Planted bug | Why no row caught it | Now |
|---|---|---|
| The catalogue's check no longer looks at a night's first and second entry | The lane check refuses the same catalogue, so no wrong catalogue passed. No row held the night's own line. | A row holds that line. |
| The harness no longer refuses a folder inside the main checkout by its name | The walk up for a `.git` folder refuses the real main checkout. | A row uses a made-up main checkout with no `.git`. |
| The harness no longer checks first that the run's folder exists | Making the folder fails a moment later, with the same words. | A row holds that an empty folder of that name is refused before anything beside it is read. |
| The counts page marks both runs of a text when one record could not be read | The row looked at the unread form's own line only. | The row holds that no other line is marked. |

**The rules block.** With its read opened, four rows went red. With its write opened, four rows went red. With the block taken away, the three rows that try every read and write still passed, and only the row that reads the rules file's own words went red. That is the proof that the block equals the default deny, and that deploying it changes nothing live.

Earlier runs, on earlier code, for the history: the first run planted 239 bugs on commit `cd6149616`: 207 killed, 32 survived, none crashed. Every survivor was closed before the next run: a row was added, or the code it sat in could never run and was removed.

Two plants are controls: changes that leave the behaviour the same. They are expected to survive, and they show that the run does not call everything "killed".

## 6. One disclosure: a keyless request left the machine once

During the first planted-bug run, one planted bug broke the guard that refuses every host in a dry run. A test row that makes a request on purpose, to prove the guard refuses it, then really sent it: one empty POST to `api.anthropic.com`, with no key and no body. Nothing was charged and nothing about the game or a player was in it. The row now replaces the process's network with a stub for its whole length, so it can reach nothing whatever is planted (commit `27331d02e`). The real-mode rows run on a stubbed network for their whole file.

## 7. What no read could check

- The model's own reading of each text. That was the paid run, made once on December 24, 2026, after these reads. Its counts are in `docs/audits/20261224_OFFERED_DIRECTIONS_RUN_COUNTS.md`, and the exam's owner reads its print.
- The vendors' real billing of refused calls, and the search's real price. The cap's arithmetic rests on them (build record, section 13).
- The live database. This build never reads it.
