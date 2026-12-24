# Beta task 3.2, the check on a followed plan: session 3's review record

Date: 24 Dec 2026, US Central. Branch `claude/plan-check-sitting`. The build record is
`20261224_PLAN_CHECK_SESSION3_BUILD.md`; its section 4 holds the questions for the plan thread that this review raised.

The paid sitting has not run. Every reader worked on made-up cases only. In this session no reader, and not the
builder, opened the exam's cases file or any other exam pack or answer key. (Section 9 corrects what session 2's
record said of earlier sessions, the builder's own searches among them.)

## 1. The verdict first

| Check | Result |
|---|---|
| One fresh read-only review on a model other than the builder's (the go, section 3, item 4) | Yes: one reader on Opus (the builder ran on Fable), on a copy of commit `e2a92ffdd`. 19 findings (S3R-1 to S3R-19): 4 to fix before the paid run, 5 to fix now, 5 questions, 5 notes. It found no path that spends before every case has loaded, and no way past the $5 cap |
| What was done with them | The 4 and the 5 were changed in code, each with rows (commit `3e4d0a016`). Four smaller ones were changed too. Six are questions for the plan thread or are left as built and said (section 3) |
| A fresh reader for the fixes alone | Yes: one on Opus, on a copy of `3e4d0a016`, with the fixes as one diff. No blocker. 4 to fix now, 2 questions, 2 notes (S3F-1 to S3F-8). All answered in commit `7e72e2fec` (section 4) |
| A fresh reader for that second round of fixes | Yes: one on Opus, on a copy of `7e72e2fec`. No blocker. 2 to fix now, 1 fix to the page's words, 2 notes (S3G-1 to S3G-5). All answered in commit `fda0e33b1` (section 5) |
| A fresh reader for the third round of fixes | Yes: one on Opus, on a copy of `fda0e33b1`. No blocker. 1 to fix now, 4 notes (S3H-1 to S3H-5). Four were changed in commit `e1d6411aa`; one is left as built and asked as a question (section 6). **That last commit was not read by a fresh reader:** it changes only what the run says after its last write, and it has rows and planted bugs of its own |
| Planted bugs on the final code | **244 planted, 244 killed, 0 survived, 0 crashed,** on commit `e1d6411aa`, by rule in section 8. The cure's own 12 were killed on its commit, and its code has not changed |
| The standing rule for every reviewer's brief | Each brief carried it word for word, gave a list of files, and pointed the reader at a copy that holds, of `scripts/experiments`, only the runner's own folder. Each reader's transcript was checked afterwards: no folder-wide compare, search or copy, and no exam file named (section 7) |
| Limits the reviewers broke | Two readers each asked the harness's built-in advisor tool once, and one of them deleted a folder that its own script had made in this machine's temporary folder. Each reported it. No reader walked a folder, named an exam file, or touched a file of the repository (section 7) |

## 2. How the review was run

- **The copies.** Each reader read a copy of one commit in a scratch folder, with no git history. The copy is the
  commit's archive without the folder `scripts/experiments`, plus the runner's own folder
  (`scripts/experiments/plan-check-sitting`) added by name: 7,097 files. No exam pack and no answer key is in such a
  copy at all, so no command of a reader could open one. The price: the whole-repository guard tests are not green in
  a partial copy. Each reader was told so, and the builder ran those on the real tree.
- **The briefs.** Each reader was handed, as files, word for word: the build prompt and the go for session 3. The
  second and third readers were also handed the earlier reports, as "the list of what was meant to be fixed". Each
  brief named its files one by one, carried the standing rule word for word ("no folder-wide compare, search or copy
  over `scripts/experiments`. Give the reviewer a list of files, and leave out any file whose name holds `cases.`,
  `answer_key` or `KEY_SOURCES`."), and set these limits: change nothing; never go to the real repository; open no
  exam pack, no answer key and no `.env` file; no network and no paid call; scratch files only in a folder of the
  reader's own.
- **What a reader could run.** The runner's tests, the free dry run, the runner's `--facts`, and small scripts of its
  own that load the runner's library with made-up cases, a made-up model turn and the network replaced. Never the paid
  command.
- **The fix readers.** The go asks for one review. A fix to a paid path is a change to a paid path, so each round of
  fixes got its own fresh reader, on Opus, handed that round's diff and the report it answers.
- **The check afterwards.** After each read the builder read the reader's own transcript with a script that lists
  every command that walks a folder and every call that names an exam file. Section 7 has the results.

## 3. The first review (commit `e2a92ffdd`): 19 findings

The reader's own verdict: "no path spends before every case has loaded, and I found no way past the $5 cap. Four
things should be fixed before the paid run".

| Finding | In one line | What was done |
|---|---|---|
| S3R-1, must | A sentence the model wrote, which code stores in "what we know", was in neither the print nor the chat file | Fixed. Each record now carries the stored entry whole (`knownEntry`), and the chat file lists the stored sentence. `replay.js` is not touched |
| S3R-2, must | The print's folder was first made after money could have been spent | Fixed. With the go, the runner makes the print's folder and writes one small test file there and in the counts page's folder before the pack is read. Each case is written to the print as it finishes. At the end the print's files are written first and the counts page last |
| S3R-3, must | "The most the sitting can cost" was printed after the passes | Fixed. The facts are printed once every case has loaded, before the first call |
| S3R-4, must | The load was stricter than `replay.js`, so it could refuse the sealed pack for an empty field | Fixed. A field a case leaves unstated is never refused; a field that states something of the wrong type still is. Made complete in the second round (S3F-3) |
| S3R-5, should | Two path tricks put the print inside the repository (`..print`; a Windows short name); a relative `gitdir`; a worktree kept elsewhere | Fixed, all four, each with a row |
| S3R-6, should | The case a sitting stops on lost the record of its paid calls | Fixed. The stop keeps those calls and their cost; the counts page and `sitting.json` say what they cost |
| S3R-7, should | A file that could not be written was reported as a fault in the check, and the page miscounted | Fixed. It is its own stop (`print_not_written`), the case is counted, a write is tried four times, and the print is written again whole |
| S3R-8, should | The key reader kept a trailing comment or quotes as part of the key | Fixed. The reader is strict: a line it cannot read with certainty is refused, with nothing spent |
| S3R-9, should (tests) | Two rows proved less than their titles; no row ran the paid path's own turn | Fixed. Health states are held to the check's own list; an honest row says which fields are only tested by their shape; a new row runs the paid path end to end with the network replaced |
| S3R-10, question | Is one failed call "a pass fails part way"? As built, it stops the sitting | Left as built. Build record, section 4, question (d) |
| S3R-11, question | The stop when the count of cases that reach a model is not 25 is the builder's addition | Left as built; it spends nothing. Question (e) |
| S3R-12, question | The cheaper model's price was read on 23 Dec | Read again on 24 Dec. It is read again on the day of the go |
| S3R-13, question | The cure covers the model's sentence only; a quote with an unseen character is stored as written | Left: the letter says "a model's sentence". Question (g) |
| S3R-14, question | The console prints each case's id with its result; the chat file holds ids and results beside the quotes and lines | Left as built and said (build record, section 3) |
| S3R-15, note | A verdict that came with no sentence counts as "replaced by code", reason `no_line` | The counts page now says so in words |
| S3R-16, note | The vendor's own answer does not say which model answered, so that is not recorded | Left: the form's adapter does not hand it on, and the adapter is not this task's to change |
| S3R-17, note | The load accepts a Saturday night, 30 February, a misspelt field name and the replay's own switches | Left: the load is no stricter than `replay.js`, by design. Said to the exam's owner on the case-shape page |
| S3R-18, note | If the process is killed part way, nothing says a sitting had started | Fixed: `started.json` is written before the first call |
| S3R-19, note | A folder given as the cases file, or a file given as the print's folder, gave a raw error | Fixed: both are refused in plain words |

## 4. The second read (commit `3e4d0a016` alone): 8 findings

The reader's own verdict: "no BLOCKER found. I found no path that makes a call before every case has loaded, before the
facts are printed, or after a refusal. The spend always added up." It tried every field of every made-up case left
out, `null` and empty (14,577 variants, 37,400 one-case sittings): none stopped or threw.

| Finding | In one line | What was done (commit `7e72e2fec`) |
|---|---|---|
| S3F-1, should | The print was made whole at the end only after one kind of stop. A half-written line, a file that went away part way, or a folder lost after the last case could leave a damaged or missing print | Fixed. The print is always made whole at the end, from the run's own memory. Each file of the print that its folder will not take goes to this machine's temporary folder, and the run names each one. (How the print is written again changed once more after the third read: S3G-1, section 5) |
| S3F-2, should | If the run's printed output lost its reader (a closed pipe), the process died part way, after money was spent | Fixed. The paid entry now listens for that error on both of its output streams, and every printed line is guarded. A row runs a small process of its own into a pipe whose reader goes away |
| S3F-3, should | A last check with no night was refused though the check reads it; the page's "never refused" was untrue for an empty text where a number, a yes or no, an object or a list belongs | Fixed in code, and the page corrected. One exception, refused by its name: `plan.peers` written as the empty text, which the check itself cannot read |
| S3F-4, should (tests) | Fixes with no row | Rows added for each: the Windows short name, `started.json` failing, the temporary folder inside the repository, S3F-1, S3F-2, and a fuller honest row |
| S3F-5, question | A keys-file line the paid run would refuse was first found after the go | Changed, and put as a question: run without the go, the runner now also checks the key's line and says only "present" or why not. Build record, section 4, question (i) |
| S3F-6, question | A passed sentence that code neither shows nor stores is in no output; the page said otherwise | The page and the code comment corrected. For the exam's owner: question (j) |
| S3F-7, note | The last place for the print could fail without a word, or take the other files with it | Fixed with S3F-1 |
| S3F-8, note | A missing drive gave a raw error; only the last folder made was removed after a refusal; the write test had no retry; `run.mjs`'s header was out of date | Fixed, all four |

## 5. The third read (commit `7e72e2fec` alone): 5 findings

The reader's own verdict: "no BLOCKER. I found no path to a call before every case has loaded, and no case that loads
and then throws or stops during a pass. Two things are worth fixing now." It built one made-up case that fills every
field of the case-shape page, set each field in turn to seven values, and ran every variant that loaded: 32,659
one-case sittings, none stopped or threw.

| Finding | In one line | What was done (commit `fda0e33b1`) |
|---|---|---|
| S3G-1, should | The end-of-run rewrite of the second round emptied `print.jsonl` before writing it again. A write that failed part way could destroy a print that had been whole | Fixed. A print that already holds every line is not opened for writing again. When it must be written again, the whole text goes into a new file beside it (`print.jsonl.whole` at that commit; `print.jsonl.new` since the fourth read), which takes the name only once it is complete. Until then the lines added during the run stay as they are |
| S3G-2, should | In a seen report written as an object, the `symbol` and the `period` were not checked. A `symbol` written as the empty text made a report already seen count as new, so the case would ask for a paid step it should not | Fixed at the load; `replay.js` is not touched. Each seen report is checked part by part and refused by its name. The empty text as a symbol is refused; a symbol left out or `null` is the plan's own, as the replay reads it. A period that is a number is refused. **One part of the reader's advice was not taken:** a period that is text but not a day is not refused. The load accepts the same in a case's own reports, and the check reads both as "no period". A stricter rule here could refuse the sealed pack for something the check reads the same way in both places. It is said on the case-shape page, and it is question (k) of the build record |
| S3G-3, should (the page's words) | Three sentences of the case-shape page were not true as written | Corrected: which list entries must be there, the two exceptions refused by name, and what the empty-against-`null` comparison compared (the print's row for a case) |
| S3G-4, note | When the last place failed too, the closing lines could be untrue: "in NO file" for lines that were still in the print's folder, and "its text is counts.md" when that file was written nowhere | Fixed. The run says where each text is, and says "in NO file" only for a text that is nowhere. (One of the new lines could still say too much: S3H-1, section 6) |
| S3G-5, note | The write to the last place was tried once; every other write is tried four times | Fixed: four times |

The builder then ran its own two probes again on the changed loader, and a third on a made-up case that fills every
field of the page (the reader's idea, repeated on the final code):

| Probe | Result |
|---|---|
| Every field of every one of the build's made-up cases, set in turn to left out, `null` and the empty text | 14,577 variants; 11,914 loaded; 47,656 one-case sittings. No stop and no throw during a pass. None refused by the check itself at the load |
| The same cases: the empty text against `null`, on the print's row | 3,859 fields compared. They differ in one field name only, `plan.peers`, where the empty text is refused at the load. `null` against left out differs in one field, `admission`, which is not on the page |
| One made-up case that fills every field of the page's sections a and f, once for each kind of wrong-if; each field set in turn to the empty text, `null`, left out, a number, a word, an empty object and a list holding `null` | 5,537 variants; 2,913 loaded; 11,652 one-case sittings. No stop and no throw during a pass. None refused by the check itself at the load. The empty text against `null` (571 fields compared): the print's row differs for two field names only, both refused by name at the load (`plan.peers`, and a seen report's `symbol`). `null` against left out: no difference |

## 6. The fourth read (commit `fda0e33b1` alone): 5 findings

The reader's own verdict: "no BLOCKER. This change opens no path to a call before every case has loaded, and
`print.jsonl` is never opened for writing at the end. One fix is worth making now: a new closing line can hide that
paid records are in no file (S3H-1). The rest are notes."

It ran eight end states of a made-up sitting (a full disk, a file that went away part way, a rename that Windows
refused while another program held the file open), and set every field and list entry of all 54 of the build's made-up
cases in turn to `null`, to the empty text and to left out (4,859 places), comparing the whole print row.

| Finding | In one line | What was done (commit `e1d6411aa`) |
|---|---|---|
| S3H-1, should | When the print could not be made whole, the run said its lines were "still there" because the file existed, without looking at what the file held. With a full disk, or a file that went away part way, some finished cases were in no file and the run did not say so | Fixed. The run reads the files back and counts: how many finished cases `print.jsonl` holds, how many the new file beside it holds, and how many are in no file. Two of the reader's states are now rows |
| S3H-2, note | A new file beside the print that was cut short kept the name `print.jsonl.whole`, and nobody was told it was not whole | Fixed. The file is named `print.jsonl.new`. One that does not hold every finished case is said to be "not complete", with its count, and "do not use it" |
| S3H-3, note | "Only the lines above hold what they would have held" was untrue for a file such as `for-chat.md` when `print.jsonl` was whole: the print holds every quote and line | Fixed. The sentence ends at the files' names. When the print is whole, it adds that `print.jsonl` holds every finished case's record |
| S3H-4, note | A seen report written as text is not checked for its form. Text in the check's own id form matches; text in any other form matches no report, so a report already seen counts as new and the case asks for a paid step | **Not changed in code.** The case-shape page gives only the object form. The page now says how a seen report is matched (all three parts, exactly as written), that the load also takes the id text, and that any other text matches no report. A pack with such an entry would most likely be stopped by the count of 25, with nothing spent. Whether to refuse it at the load is question (l) of the build record |
| S3H-5, note | One new test row could fail by chance on Windows: its stand-in moved a folder away, and if the move failed for a moment the run's own retry added the last row a second time | Fixed in the test: the last row is never added twice, and the move is tried again |

**On the choice about a seen report's `period`** (question (k) of the build record) the reader wrote: "I agree with it",
and: "A stricter rule could refuse the sealed pack for something the check reads consistently."

**Two figures it could not reproduce.** The case-shape page gives 3,859 and 571 fields compared. The builder's probes
that counted them are scratch scripts, not files of the repository, so the reader could not run them. Its own count on
the build's made-up cases agrees with what the page claims: the empty text against `null` differs only for
`plan.peers`, and `null` against left out only for `admission`.

**The last change (commit `e1d6411aa`) was not read by a fresh reader.** It changes only what the run says after its
last write: the print's files are read back, finished cases are counted, and sentences are printed. No write, no call
and no load rule changed. It is held by rows and by planted bugs of its own (section 8), and the whole list of planted
bugs was run again on it.

## 7. Limits the reviewers broke, and the check of each transcript

Each was reported by the reader itself. None edited a file of the repository or of its copy, none made a network
request or a paid call, and none opened an exam pack, an answer key or a keys file.

1. **The first reader asked the harness's built-in advisor tool once.** That tool is another model that sees the
   reader's own conversation, so that one read was not wholly the reader's own. Its brief did not forbid the tool by
   name.
2. **The second reader did the same, once,** and **deleted one folder** that its own script had made the runner create
   in this machine's temporary folder (`plan-check-sitting-print-1798098401891`). Its brief said to change nothing
   outside its own scratch folder. The folder held made-up cases only. From the third brief on, a reader is told to
   leave such a folder for the builder and to say so; the fourth brief forbids the advisor tool by name.
3. **The third reader** reported none. It left alone one such folder that it found already there; the planted-bug run
   had made it, and the builder removed it.
4. **The fourth reader** reported none, and its transcript shows none. It did not use the advisor tool and started
   no helper. It pointed the temporary folder at its own scratch folder for every run, so it left nothing in this
   machine's temporary folder.

**The check of each transcript.** After each read the builder ran a script over the reader's own transcript. It lists
every command that walks, compares or copies a folder, and every call that names an exam file or folder.

| Reader | Tool calls | Calls that walk a folder | Calls that name an exam file or folder |
|---|---|---|---|
| First | Read 31, Bash 14 | 0 over the repository or its copy (one listed call was a script in the reader's own scratch folder) | 0 |
| Second | Read 12, Bash 25, Write 8 | 0 | 0 |
| Third | Read 6, Bash 30, Write 4 | 0 | 0 |
| Fourth | Read 8, Bash 8 | 0 | 0 |

## 8. Planted bugs on the final code

A planted bug is one small wrong change to the runner, made in a scratch copy, with the runner's tests then run on it.
"Killed" means a row went red. "Survived" means every row stayed green. A run that crashed or timed out counts as
neither and is run again.

**On the final commit (`e1d6411aa`), the whole list, once, with nothing else running:**

| Rule | Planted | Killed | Survived | Crashed |
|---|---|---|---|---|
| The hash (the pinned file, its size, its counts, the note ignored) | 9 | 9 | 0 | 0 |
| The load line before any paid call | 70 | 70 | 0 | 0 |
| The cap | 19 | 19 | 0 | 0 |
| No case content on the committed page | 20 | 20 | 0 | 0 |
| The record of a case and a pass | 23 | 23 | 0 | 0 |
| The key and the paths | 47 | 47 | 0 | 0 |
| Nothing lost after money is spent | 56 | 56 | 0 | 0 |
| **All** | **244** | **244** | **0** | **0** |

The run was split in four parts on four fresh copies of the commit. In each part the clean code passed all 244 rows
before the first bug and again after the last, so no bug was left planted. No kill came from a file that failed to
load: each was a row going red on the bug itself. The first four rules are the four the go names; the other three are
the runner's own.

**Earlier runs,** each on the code of its day, each superseded by the run above:

| Commit | Planted | Killed | Survived | Crashed |
|---|---|---|---|---|
| `7e72e2fec` (after the second read's fixes) | 204 | 204 | 0 | 0 |
| The cure, `03fc931b5` (its two files have not changed since) | 12 | 12 | 0 | 0 |

**Two runs were stopped part way and count for nothing.** The run on `fda0e33b1` was stopped when the fourth read's
fix changed the code under it (it had reached 93 of 235 bugs and killed each one). The first run on `e1d6411aa` was
stopped, 29 bugs in (all killed), because of a mistake of the builder's in the list itself. The nine new bugs written
for the fourth read's fix were named H1 to H10, and eight of those names were already carried by "hash" bugs. The
merge goes by name, so it replaced those eight old bugs with the new ones, and the list held one hash bug in place of
nine. A count by rule showed it; the new bugs were renamed, the list was
merged again from the list before (every name is unique, no rule's count fell), and the run was started again from
the beginning on fresh copies.

**How the list grew.** After each round of fixes the planted bugs whose text had changed were cut again on the new
code, and new ones were written for the new rules: 204 after the second read, 235 after the third, 244 after the
fourth. A check script confirms before each run that every listed bug can be planted in the code as committed.


## 9. Three corrections to session 2's review record

Session 2's review record (`20261223_PLAN_CHECK_SESSION2_REVIEW.md`, section 6) says one reader's file-compare command
opened exam case packs, and that "The builder opened none". Reading every transcript again for the standing rule,
after that record was merged, showed more:

1. **Two readers ran folder compares, not one.** Besides the third fix reader's `diff -rq` over `api`, `scripts`,
   `docs` and `src`, the second fix reader ran a recursive compare of its two copies with `node_modules` left out, and
   the third ran compares folder by folder. Each such command opens same-named files byte for byte, the exam packs
   among them. None printed, read or returned any content of a pack or a key.
2. **Two more readers compared two files by name** that sit beside the exam packs and whose names hold `cases.`
   (`scripts/experiments/agent-evals/e2-research-exam/cases.json` and `cases.tickers.json`).
3. **The builder's own word searches passed over the packs too.** Five recursive text searches by the builder on 22
   and 23 Dec (for the words `not_checked`, `before_after_market`, `researchSinceCheck`, `ideaWakesDenials` and
   `plan-wake`) ran over the folder `scripts`, or over the whole checkout, with `.json` files included. A text search
   reads every file it passes, so those searches read the exam packs and the answer key byte for byte. None printed a
   line or a file name of any of them (checked in the builder's own transcript, by script). The build prompt's rule 13
   says "do not open it"; by that letter the sentence "The builder opened none" was too strong, and this corrects it.
   No content of an exam pack or a key was ever printed, read by the builder, or used.

### Added on 24 Dec, after the sitting: the counts above were short

The plan thread asked where each of those commands ran. To answer, the builder listed every recursive word search and
folder compare in its own transcript and in the 25 helper transcripts (`grep`, `git grep`, `rg`, `diff` and the search
tool), sorted by the folder each one passed and the kinds of file it could open. That count is larger than item 3's.

- **The builder: nine word searches, not five.** Besides the five of item 3, four more passed the folder `scripts`
  with `.json` and `.md` files in reach: one on 22 Dec with no file-type filter (over `api`, `scripts` and
  `docs/audits`), and three `git grep` commands on 23 Dec over `api`, `src` and `scripts` (two of them over `test`
  as well). A `git grep` over a folder has no file-type filter: it opens every tracked file there.
- **Helpers: fourteen word searches, which this record did not list.** Seven helpers ran them on 22 and 23 Dec: seven
  searches over the worktree (two helpers, on 22 Dec) and seven over scratch copies of this branch's commits
  (`review-tree`, `words-review-tree`, `job-review-tree`).
- **Where they ran.** Every one of these commands, and every folder compare of item 1, ran in this task's worktree or
  in a scratch copy of one of this branch's commits. None ran in the main checkout.
- **Two names the exam's owner asked about.** No file named `cases.directions-2.json` or `KEY_SOURCES.md` was in any
  folder these commands passed. Checked by names only: no commit on any branch of this clone ever added or removed a
  file of either name, none is in the worktree, and none is in the six scratch copies, which were still on disk when
  this was checked. For a file git does not track, that is true of 24 Dec and cannot be shown for the days before.
- **What came back.** In the results of all of these commands, the count of each exam-like name (`cases.`,
  `answer_key`, `KEY_SOURCES`, `blind-key`, `fresh`, `directions-2`) is zero. Item 3's last sentence stands.

Item 3's count was short because the builder looked for the searches it remembered, by their words, instead of listing
every recursive command. The list above has a limit of its own: a search written another way (a script that walks
folders, `find` with `-exec`) is not in it. Thirteen more of the builder's searches walked the same folders with a
filter that lets in code and test files only. All of this was before the standing rule of 23 Dec, 11:11 PM Central.

That is why this session's copies leave the folder `scripts/experiments` out, why each brief names its files one by
one, why each reader's transcript is checked afterwards, and why the builder now searches named folders and files
only, never `scripts` or the whole checkout.
