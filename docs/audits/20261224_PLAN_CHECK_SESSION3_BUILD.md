# Beta task 3.2, the check on a followed plan: session 3's build record (the invisible-character cure, and the runner for the Gate B sitting)

Date: 24 Dec 2026, US Central. Branch `claude/plan-check-sitting`, cut fresh from `origin/main` at `3567ce189` (the
merge of pull request 1229). The go: "Task 3.2, the check on a followed plan: session 2 accepted, six answers, and the
go for session 3 (the sitting)", 23 Dec 2026, 11:11 PM Central. The review record is
`20261224_PLAN_CHECK_SESSION3_REVIEW.md`. The contract with the exam's owner is
`20261223_PLAN_CHECK_GATE_B_CASE_SHAPE.md`.

**The paid sitting has not run.** This session stops at the run stop, before any paid call. Nothing here is switched
on. No deploy was made, no request went to the live site or a preview, the live database was neither read nor written,
no secret was read, and no model, search or vendor was called: the model is a stand-in in every test and in the dry
run. The exam's cases file was never on this machine's repository, and the builder never opened it. Cost: $0.

## 1. The verdict first

| Check | Result |
|---|---|
| Build | Done, in the go's order: the cure of answer 6 (its own commit, `03fc931b5`, pushed first), the runner, its dry run, its planted bugs, the review. One draft pull request, on Hold. **Stopped at the run stop** |
| Full suite, once, in Linux (WSL, Node 20, `TZ=UTC`, 8 workers) | **Green, exit 0.** Test Files: 2,016 passed and 16 skipped, of 2,032. Tests: 54,206 passed and 231 skipped. On commit `e1d6411aa`, the final code. The run's own lines are below the table |
| Rules suite on the emulator (`npm run test:rules`) | Green, exit 0. Test Files: 63 passed, of 63. Tests: 1,085 passed |
| Lint gate, whole tree (`npm run lint:gate`) | Exit 0, no warning |
| The switch off | Not touched. `PLAN_CHECK_ENABLED` ships `false`, as session 2 left it, and its guard rows are green in the suite. No file of the app, of the job or of the store changed in this session |
| Only code ends a plan | Not touched. `check.js`, the store and the run are byte for byte what `main` holds. The cure can only take a model's sentence away (code's line stands in); it ends nothing. The runner reads results; it writes to no plan |
| The allowlist diff, whole | None. The write allowlist is not changed: the runner writes to no store |
| The rules diff, whole | None. `firestore.rules` is not changed |
| The schedule entry | None added or changed. The runner is run by hand, once |
| None of the eleven fenced files | Not touched |
| How `replay.js` reads a case | **Not changed.** `replay.js`, `__fixtures__/replayCases.js` and `replay.test.js` are byte for byte what `main` holds |
| The replay's two numbers | The same: 32 of 51 checks paid nothing (62.7%); 31 paid steps, 0.61 a check. The dry run gets the same four numbers on each of its three passes (section 5) |
| The dry run, at no cost | 30 of 30 checks held: the load lines, the facts before the first case, the three passes, both outputs, the cap's refusal, the hash refusal on a wrong file, a case that does not load (section 2.3) |
| Review | One fresh read-only reader on Opus (the builder ran on Fable), then a fresh reader for each round of fixes. No reader found a path that spends before every case has loaded, or a way past the cap. Four reads, 37 findings, each answered in the review record. The last small change (what the run says after its last write) was not read by a fresh reader; it has rows and planted bugs of its own (review record, section 6) |
| Planted bugs on the final code | **244 planted, 244 killed, 0 survived, 0 crashed** on the final code (commit `e1d6411aa`): the hash 9, the load line before any paid call 70, the cap 19, no case content on the committed page 20, and 115 for the runner's other rules. The cure's own 12 were killed on its commit. Review record, section 8 |
| Pull request | Draft, on Hold: https://github.com/fashraf94/TradeSeven/pull/1235. The founder reads CI, marks ready and merges. The builder does not watch CI and does not merge |

The full suite's own lines, from the one run (24 Dec 2026, 3:45 to 3:57 AM Central), with the script's exit line first:

```
exit 0
node v20.20.2  TZ=UTC  head e1d6411aa8de7c6237c0164e26afcbb6224a046c  started 09:45:45Z
 Test Files  2016 passed | 16 skipped (2032)
      Tests  54206 passed | 231 skipped (54437)
finished 09:56:59Z
```

The suite ran on commit `e1d6411aa`, the final code. This record and the review record were committed after it,
with two table rows of the case-shape page (point 15 of section 3): three pages under `docs/audits/`, no code and no
test. The planted bugs, the rules suite, the lint gate and
the Linux re-check of the runner's own tests (297 of 297) all ran on that same commit. `origin/main` had not moved
since the branch was cut (checked again before the suite), so the branch is already on top of `main`.

## 2. What was built, in the go's order

### 2.1 The cure of answer 6: a sentence with an invisible character is refused (commit `03fc931b5`)

The go: "Invisible characters: yes, cure it, as the first commit of session 3 ... Refuse, never strip ... Only
`api/_utils/planChecks/`."

- A model's sentence that holds any character of Unicode's format class (a zero-width space or joiner, the soft
  hyphen, a direction mark, the byte-order mark) or of its control class (a tab and a line break included) is not
  kept. Code's line stands in. Nothing is stripped.
- The reason is its own, `invisible_character`. It is the first rule to read the sentence, on the string exactly as
  the model wrote it. As for every removed sentence, only why, the length and a hash are kept, never its words.
- One place changed: `lineCheckOf` in `api/_utils/planChecks/paid.js`. Neither prompt changed.
- "date not stated" is approved (the founder, 23 Dec): the DRAFT mark came off the line in `lines.js`, and the words
  version went from 2 to 3, as session 2's record said it would.
- Held by: the builder's own example ("your plan has" with zero-width spaces inside two words), rows for each class,
  every character of both classes from a list written out in the test (170 and 65), characters a reader can see that
  are not refused, and two rows at the level of a whole check. 12 planted bugs, 12 caught.
- **Written limits, each held by a row:** look-alike letters from another alphabet; and an invisible character that
  Unicode files under neither class (a variation selector, the combining grapheme joiner, a filler letter).
- **The research form's own word checks share the gap** (`form.js`'s rules read a line the same way, and a zero-width
  character inside a word hides the word from them). Nothing was changed there, as the go said.

### 2.2 The runner (`scripts/experiments/plan-check-sitting/`)

| File | What it is |
|---|---|
| `sitting.mjs` | The library: the pack's pin, the file check, the load, the cap and the money, the paid step, the record of a case and a pass, the counts, the text of both outputs |
| `main.mjs` | From the arguments to the two outputs: the path rules, the key, every write |
| `files.mjs` | The path rules, the one variable read from the keys file, the arguments |
| `run.mjs` | The paid entry: `main.mjs` with this process's own arguments and nothing else. **Never run by the builder** |
| `dryPack.mjs`, `dry-run.mjs` | The dry run: the build's own replay cases as a made-up pack, with a made-up model turn, through the same `main.mjs` |
| `sitting.test.js` | Its tests, rule by rule: 244 rows |

What it does, against the go's list:

- **On `replay.js`'s own `runCase` with a real model turn handed in.** The model turn is the research form's own
  adapter (`runTurn`), called with the form's own arguments. No database, no ledger, no vendor read, no search, no
  request to the live site. Before any of the check's code is loaded, the runner removes from its own process every
  variable a database, a vendor, a search or the model's SDK could read, and prints their names.
- **The cases file's path is an argument, and the file is refused unless its SHA-256 and byte count are the two the go
  gave** (`209179936041e8bd...`, 178,027 bytes). Size and hash are checked before the file is parsed. No argument
  changes the pin, the passes, the prices or the cap.
- **The file's top-level `note` is never read.** Only its `cases` are.
- **Before any paid call every case is loaded, one line a case:** the case's id, and `ok` or the name of the field
  that was refused. If one case fails to load, the runner stops and spends nothing. The load also runs the check itself
  once on each case with no paid step, so a case the check cannot read is found for free.
- **All 40 cases in each pass: two passes on `claude-sonnet-5-5` and one on `claude-haiku-5-5`.**
- **A hard cap of $5 for the whole sitting, counted from each call's reported usage.** Before each call the runner
  works out the most that call could cost (its largest size, tried twice) and does not start it if that could pass
  the cap. The most the sitting can cost is printed before the first call.
- **The cheaper model's price is the runner's own row:** $0.10 read and $0.50 written for a million tokens, from the
  vendor's published list (`https://platform.claude.com/docs/en/about-claude/pricing`), read 24 Dec 2026. The runner
  prints the price, its source and the day it was read. No row is added to the ledger's table (ruling 6).
- **For each case and pass it records:** the result (one of the five), the paid steps made, the health before and
  after, whether code ended the plan, whether the model's sentence was kept or replaced by code and why, and the cost.
  For each model it prints how many sentences code replaced, by reason, and beside it how many were refused for an
  invisible character.
- **Two outputs.** Committed: a counts page under `docs/audits/` with numbers and code's own words only. Not
  committed: the exam owner's print, in a folder outside the repository, with each case's id, its result fields, and
  the quotes and model-written lines exactly as code stored them. The same quotes and lines are gathered in one file of
  the print (`for-chat.md`) for the chat report to the founder, and go nowhere else.
- **Nothing of the pack is copied into the repository.** The runner refuses a cases file or a print folder that is
  inside the repository (this checkout, the main checkout, or any worktree of it), by any path trick the reviews tried.

Three exit codes: 0 finished (or loaded, with nothing spent); 2 refused or failed before anything was spent; 3 stopped
part way, or finished with a file that could not be written.

### 2.3 The dry run, at no cost

`node scripts/experiments/plan-check-sitting/dry-run.mjs --out <an empty folder outside the repository>` runs the same
`main.mjs` on the build's own 33 replay cases (54 nights) as a made-up pack, with a made-up model turn. No model is
called. On the final code: **30 of 30 checks held**:

- the load prints one line a case, 54 of 54 `ok`, and the facts (the most it can cost among them) come before the
  first case of the first pass;
- the three passes give the replay's own numbers on each pass: 51 checks ran, 3 not run, 32 paid nothing, 31 paid
  steps;
- both outputs are written: the counts page (and no made-up case's text is on it), and the print's seven files;
- a small cap refuses the next call and the sitting stops, saying so, with the spend under the cap;
- a file one byte longer, and a file with one byte changed, are each refused, on the size and on the hash;
- a pack with one broken case: every case still gets its load line, the broken one names its field, no turn is made
  and nothing is written.

### 2.4 Planted bugs, the review, the suite, the lint gate

The review record has the reviews and the planted bugs. The suite and the lint gate are in the table above.

## 3. Where the build differs from the go, or says more than it, and why

1. **Two more refusals at the load, both free.** (a) The runner stops, with nothing spent, if the count of cases that
   ask for a paid step is not the pack owner's own 25: a different count would mean the check reads the pack
   differently than it was checked. (b) A case that asks for a search is refused, because the go says "no search beyond
   what a case hands in". Question (e).
2. **One failed call stops the sitting.** A call that fails on the way (the network, an overload that also fails its
   one retry, a refused key, a time-out) ends the sitting with what was spent. The go: "If a pass fails part way, stop
   and report". A model's own failure (a refusal, a cut-off answer, an answer that cannot be read) is a result of the
   check, is recorded, and the sitting goes on. Question (d).
3. **What "not stated" means at the load.** A field left out, `null` or the empty text is never refused, whatever its
   type; a field that states something of the wrong type is. Required: `caseId`, `night`, `wokenBy`, `plan.symbol`,
   `plan.followedOn`, and what makes a list's entry an entry. This is no stricter than `replay.js`'s own reading, with
   three exceptions that are stricter and are said on the case-shape page: a `figure` written as a number;
   `plan.peers` written as the empty text (the check itself cannot read that one); and the `symbol` of a seen report
   written as the empty text (the check would not read it as the plan's own symbol, so a report already seen would
   count as new). The load does accept things the check also accepts: a Saturday night, a misspelt field name, the
   replay's own switches, and a report's `period` that is text but not a day (the check reads it as no period).
4. **The key.** The runner reads one variable, `CLAUDE_API_KEY`, by name, from the keys file (the main checkout's
   `.env.local`, or `--keys <file>`), with a strict reader of its own: a line it cannot read with certainty is refused
   with nothing spent. The key is read only after every case has loaded, is never printed, and is taken out of the
   process when the run ends, however it ends. **Run without the go, the runner also checks the key's line and says
   only "present" or why not**: so a keys file the paid run would refuse is found for free. Question (i).
5. **Nothing lost after money is spent.** With the go, the print's folder and the counts page's folder are each made
   and written to once before the pack is read. A file `started.json` is written before the first call. Each finished
   case is added to the print as it goes. At the end the print is made whole from the run's own memory: its lines are
   written again only when the file does not hold them all already, and then into a new file beside it, which takes
   the name once it is complete, so a write that fails part way cannot damage what the run had written. A write that
   fails is tried four times. A file of the print that its folder will not take goes to this machine's temporary
   folder (never one inside the repository). The run's closing lines say where each text is, and say "in NO file"
   only for a text that is nowhere. When the print could not be made whole, they are counted from the files, not
   supposed: how many finished cases `print.jsonl` holds, how many the new file beside it (`print.jsonl.new`) holds,
   and how many are in no file. If the printed output loses its reader, the sitting goes on.
6. **A refusal before the first call spends nothing.** In the builder's reading it does not use up the go, because no
   sitting started. Question (f).
7. **The cheaper model runs with the adapter's own settings for it** (thinking off, the same output limits). The
   adapter is the form's and was not changed.
8. **The committed page.** Every word on it comes from a field the check or the runner writes: a result, a reason
   code, a health word, a pass name. A second line of defence prints a word only when it is shaped like a code; results,
   verdicts and health words are also held to the check's own lists. A stopped sitting is named by its pass and the
   case's place in the file, never its id.
9. **The console.** The run prints each case's id with its result as it goes. The founder runs it in a terminal of
   their own; the builder sees nothing of it unless it is pasted. The chat file (`for-chat.md`) holds ids, results,
   verdicts and removal reasons beside the quotes and lines.
10. **A passed sentence that code neither shows nor stores is in no output.** Code stores a model's sentence in "what
    we know" only when the result is `strained` or `read_through` and the thing it rests on has a link and a published
    day. A passed sentence about a report or a price move, where code's own line is the one shown, is kept nowhere by
    the check, so the runner has nothing to print. The print says `sentence: passed_not_shown` and `knownEntry: null`
    for it. Question (j).
11. **A sentence that ends in a line break, or holds a tab, is refused** by the cure's letter (both are control
    characters). Question (c).
12. **A second copy of the project elsewhere on the disk is not recognised as "the repository".** The path rule knows
    this checkout, the main checkout and its worktrees.
13. **The check's guard list gained two lines.** `api/_utils/planChecks/planChecks.guards.test.js` lists by name every
    file outside the check's folder that loads it. The runner's library and the dry run's made-up pack were added,
    each with exactly what it loads (never the job's run, the store or a reader). Section 9 shows the change whole.
14. **Answer 1 (a fund's own split: withhold) is not built.** The go's section 3 lists what to build in this session,
    in order, and answer 1 is not on that list. Question (a).
15. **Two rows of the case-shape page were cut short in GitHub's rendered view, since sessions 1 and 2. For the
    exam's owner.** In section f ("the last check's record") the rows for `gapRuns` and `unread` each held a pipe
    character inside backticks. GitHub ends a table cell at such a pipe and drops the rest of the row, so a reader of
    the rendered page saw each row only as far as the start of its first example. The file's own text was always
    whole. A check of every table found it just before this record was committed. It is fixed in the same commit:
    nine pipes are escaped, and no word of the page changed. What a reader on GitHub did not see: how a gap is
    named in `gapRuns` (its code, its symbol and its report id, joined by a pipe), and how a failed reading is keyed
    in `unread` (an item by its id, a report as `SYMBOL|period|date`, a move as `move:YYYY-MM-DD`). Both fields are
    optional. If the pack uses either, one look at those two rows is worth it before the go. The free load names any
    field it cannot read, but it cannot tell a key that is well-formed and wrong.

## 4. Questions for the plan thread and the founder

(a) **Answer 1, a fund's own split.** Is it built before the sitting, or later? It is not built. If it changes what the
    check does with a case, the sitting should wait for it.
(b) **Invisible characters outside the two classes** (a variation selector, the combining grapheme joiner, a filler
    letter) are a written limit. Leave them?
(c) **A sentence that ends in a line break, or holds a tab, is refused.** By the letter both are control characters. A
    model may end its sentence with a line break by habit; the sitting's count of sentences "refused for an invisible
    character" will show how often. Keep the letter, or let code trim the two ends first?
(d) **One failed call stops the sitting.** As built. The other choices: record it and carry on, or wait a moment and
    try once more. Over as many as 150 calls, a short overload at the vendor is the likeliest way to lose a go.
(e) **The two added refusals at the load** (the count of 25; a case that asks for a search). Both cost nothing. The
    free load settles both before the go.
(f) **Does a refusal before the first call use up the go?** The builder's reading: no.
(g) **A quote that holds an unseen character is stored as written** (a soft hyphen, a tab, a line break). The cure's
    letter is "a model's sentence". A zero-width space in a quote is already refused, because the quote is then not in
    the item.
(h) **A `figure` written as a number is refused at the load,** because the case-shape page gives it as text.
(i) **The free run now checks the key's line.** It reads the keys file, says "present" or why not, and uses the key
    for nothing. Is that reading of the keys file on the free run wanted? One ordinary line it refuses: a value that
    ends in a written `\n` inside quotes, as one tool writes it when a key was pasted with a line break.
(j) **For the exam's owner:** a passed sentence that code neither shows nor stores is in no output (point 10 above).
(k) **A seen report's `period` that is text but not a day is not refused** (for example "Q1 2027"). The third reader
    advised refusing it. It is let through because the load lets the same through in a case's own reports, and the
    check reads both as "no period": refusing it in one place only could refuse the sealed pack for something the
    check reads the same way in both. If the pack writes a period that way in one place and as a day in the other,
    the check sees two different reports, as it would in the nightly job. Keep it, or refuse both? The fourth reader
    agreed with keeping it.
(l) **A seen report written as text is not checked for its form.** The case-shape page gives a seen report as an
    object, and the load checks that form part by part. The check's own readers also take text, in the check's id
    form (`SYMBOL|period|date`), so the load lets text through. Text in any other form matches no report: the report
    then counts as new and the case asks for a paid step. The fourth reader's advice: refuse text that is not in the
    id form. It is left as built because the page does not offer the text form at all, and a pack that used it wrongly
    would most likely fail the count of 25 at the free load. Refuse it, or leave it?

## 5. The replay's two numbers, and the dry run's

Unchanged from session 2, because `replay.js` and its cases are unchanged: 33 case definitions, 54 nights. 51 checks
ran and 3 did not. **32 of the 51 paid nothing (62.7%). 31 paid steps in all, 0.61 a check.** The dry run reaches the
same four numbers on each of its three passes, through the runner's own code.

## 6. For task 3.3 and for the archetype

- **One new reason a sentence is replaced:** `invisible_character`. Like every such reason, it is a count and a code;
  nothing a player reads changes, because code's own line stands in.
- **The words version is 3.** "date not stated" is approved as written. No other line changed.
- The health words, what an update holds, and how to read "check pending" are session 2's, unchanged.

## 7. The steps to switch the check on later

Unchanged from session 2's record (its section 12). This session adds nothing to them. The sitting is Gate B: its
result is read by the plan thread, who decide.

## 8. Left as it is, and why

- **The research form's own word checks** share the invisible-character gap. The go: "change nothing there and say so".
- **Look-alike letters from other alphabets** stay a written limit, by the go.
- **The vendor's answer does not say which model answered** in what the form's adapter hands on, so the runner records
  the model it asked for. The adapter is not this task's to change.
- **The end-to-end test** runs the paid path's own turn with the network replaced, on a made-up pack. It shows the key
  reaching the request, the vendor's address, the model, the output limit, the thinking setting and the cost from
  reported usage. It cannot show that the live vendor accepts the request, and nothing short of the sitting can.
- **The real pack's own path** (its pin, no search pages handed in, the real `docs/audits` folder) is first walked by
  the free load at the run stop.

## 9. The one guard-list change, whole

`api/_utils/planChecks/planChecks.guards.test.js`: 5 lines added, 1 changed.

```diff
 const SHIPPED_IMPORTERS = [
   'api/_utils/playerRemoval/model.js', // the two stores' names, for a player's removal
   'api/cron/plan-check.js', // the job: the switch and the run
+  'scripts/experiments/plan-check-sitting/dryPack.mjs', // the sitting's dry run: the build's own replay cases as a made-up pack
+  'scripts/experiments/plan-check-sitting/sitting.mjs', // the Gate B sitting (session 3): the replay's own runCase with a real model turn handed in
   'scripts/plan-check-night.mjs', // one night's checks, printed: the night's counts and the reader
   'scripts/plan-wake-night.mjs', // its one line for the checks: the night's counts and the reader
 ];
-  it('no player-facing route, no screen and no other job loads it: every importer is the job, the removal list or a night script', () => {
+  it('no player-facing route, no screen and no other job loads it: every importer is the job, the removal list, a night script or the sitting', () => {
+    // the sitting: the replay, the requests' ceilings and the words; never the job's run, the store, a reader or a vendor's reader
+    expect(loadedBy('scripts/experiments/plan-check-sitting/sitting.mjs')).toEqual(['lines.js', 'model.js', 'paid.js', 'replay.js', 'spend.js']);
+    expect(loadedBy('scripts/experiments/plan-check-sitting/dryPack.mjs')).toEqual(['__fixtures__/replayCases.js', 'model.js', 'replay.js']);
```

The list exists to name every file that loads the check from outside its folder, and the go makes the runner a new
loader ("on `replay.js`'s own `runCase`"). It is said here because it is a guard list, changed by the builder.

## 10. The run stop

The prompt's section 4: "Before any paid call, stop and print: the model, the number of cases, the most the sitting
can cost and the cap it will refuse to pass, and the names of the variables it reads, never a value. Then wait for the
founder's typed "go". The founder runs any command that needs the keys file. One go covers one sitting."

| What | Value |
|---|---|
| The pack | `cases.check-1.json`, 178,027 bytes, SHA-256 `209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2`. The runner refuses any other file |
| The models | `claude-sonnet-5-5` (the form's model), two passes. `claude-haiku-5-5`, one pass |
| The cases | 40 in each pass. 25 ask for a paid step; the other 15 are decided by code alone |
| The calls | 150 at the most: 25 cases, 3 passes, 2 paid steps a case. A call is tried a second time only on a network error or an overload |
| The prices | `claude-sonnet-5-5`: $2 read and $10 written for a million tokens (the ledger's own row). `claude-haiku-5-5`: $0.10 read and $0.50 written for a million tokens: the runner's own row, from the vendor's published list (`https://platform.claude.com/docs/en/about-claude/pricing`), read 24 Dec 2026. No row is added to the ledger's table. The price is read again on the day of the go |
| The most the sitting can cost | **$5.00.** That is the cap. By the calls' size limits alone the figure would be $10.10 (every one of the 150 calls at its largest size, made twice); the cap stops the sitting long before that |
| The cap it refuses to pass | **$5.00** for the whole sitting, counted from each call's reported usage. A call that could pass it is not started |
| The variable it reads | `CLAUDE_API_KEY`, by name, from the main checkout's `.env.local` (or the file given with `--keys`). Never printed |
| What it writes | The counts page (numbers only, to commit afterwards): `docs/audits/<day>_PLAN_CHECK_GATE_B_SITTING_COUNTS.md`. The exam owner's print: the folder given with `--print`, outside the repository, never committed |

**Two keys.** First the plan thread reads the runner on GitHub and says so. Then the founder types "go" with the cases
file's path. One go covers this one sitting. If a pass fails part way, the runner stops and says so; it is not started
again without a new go.

**The commands**, run by the founder in PowerShell from this branch's folder
(`C:\Users\fashr\portfolio-duel\.claude\worktrees\relaxed-snyder-c7de8a`).

First, free: it loads every case, prints one line a case, prints the facts above, checks that the key's line can be
read, and stops. It makes no call, spends nothing and writes nothing.

```
node scripts/experiments/plan-check-sitting/run.mjs "<the path of cases.check-1.json>" --print "<a new folder outside the repository>"
```

Then, only with both keys, the sitting itself: the same line with the go at its end.

```
node scripts/experiments/plan-check-sitting/run.mjs "<the path of cases.check-1.json>" --print "<the same folder>" --founder-said-go
```

The run ends with one of three exit codes: 0 finished; 2 refused, nothing spent; 3 stopped part way or a file not
written. Its last lines say which, what was spent, and where the counts page and the print are.

**After the sitting** the builder commits the counts page and reports the counts, the costs, the replaced sentences by
reason and the print's location. The quotes and the model-written lines (the print's `for-chat.md`) go in the chat
report to the founder and nowhere else. The builder does not grade.
