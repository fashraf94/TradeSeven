# Build record: the exam's runner, moved to the small paid check "leave-out-1"

**Date:** Thursday, December 31, 2026, 12:30 PM CT. **Branch:** `claude/leave-out-1-runner`, a draft pull request on Hold, cut from `origin/main` at `ccc634ba8` (pull requests 1272, 1275 and 1276 are in it). **The code is frozen at** `9a59ecf7c7f7c4eaa9b373bf01b362ed883899be`; the commit after it adds this record only.

A player may now leave companies out of a direction ("other semi stocks aside from NVDA, AVGO, and AMD"). Before the first invited player, the exam's owner checks that once with real calls, on a small sealed pack of 15 sentences. The program that can do it had sat the directions-3 exam and held that exam's pack, folder and $8 cap. It now holds the new pack, a folder of its own and a $3 cap, and its print says what a direction left out. **Nothing a player sees changes, no file of the app changes, and this build spent $0:** no model call, no search, no request to the market vendor. The builder has not seen, opened or looked for the sealed pack.

Every line below was read at `9a59ecf7c` in this session (VERIFIED), unless it says otherwise. "The page" is the build page of December 31, 2026 that asked for this. Paths without a folder are in `scripts/experiments/directions-exam-run/`.

| Asked | Result |
|---|---|
| The pins (section 3 of the page) | **Same as the page**, compared by a script (section 1) |
| The five changes | **Done**, in seven code files, not five (section 2) |
| The tests | **Done.** 350 tests in this folder and in `offered-directions-run`, all green; 340 before the change |
| The dry run, once, on the final code | **Passed:** exit 0, 43 of 43 sittings, no request let out, $1.12 of made-up spend under the $3 cap |
| Planted faults | **22 of 22 caught** by a test, on the final code; each undone by editing back (section 4) |
| The review | Ten files were reached, so the review of `BUILD_RULES.md` section 2 took the single reader's place: 11 findings, none graded important, all CONFIRMED, 0 REFUTED; 9 mended, 2 written down (section 5) |
| Lint gate, production build, full suite | **All three passed** on the frozen code, on Linux with Node 20: lint gate and build exit 0; the full suite, once, 74,781 tests passed, none failed, 231 skipped, in 2,197 files |
| What must not move | **None of it moved** (section 6) |
| Not checked | The pack itself, and a real run. Neither is this build's |

## 1. The pins, as the code holds them

| Pin | In the code | Where |
|---|---|---|
| The pack's name | `cases.leave-out-1.json` | `pack.mjs:24` |
| Its SHA-256 | `95307de9b4195c9a12a2ab784322f92ba8cc4c0f5874e87677f11f207a8389ee` | `pack.mjs:25` |
| Its size | 2,297 bytes | `pack.mjs:26` |
| Its schema word | `e2-directions-cases-3`, as before | `pack.mjs:27` |
| `first_look` | F1 to F6, 2 runs each | `pack.mjs:38` |
| `read` | S1 to S8, 2 runs each | `pack.mjs:39` |
| `whole_run` | W1, 2 runs | `pack.mjs:40` |
| `filled_form` | none; the part stays known, for the made-up pack | `pack.mjs:41` |
| In all | 15 cases, 30 sittings | worked out from the four lines above |
| The cap | $3 | `seams.mjs:47` |
| The sitting's folder | `C:/Users/fashr/pd-measurements/leave-out-1`; the runs, the dry runs and the market snapshot are inside it | `market.mjs:30`, `:31`, `:33` |

A pack of the sealed one's shape that holds a filled form is refused by the count that was there already (`pack.mjs:75`). The spent pack is refused by its name. **A read with no `stopAfter` is taken today like one that has it:** the code asks nothing of it (`pack.mjs:70`), and a read stops by its part. That is not changed, and a row says so (`pack.test.js:138`).

## 2. What changed

- **The print writes the route field by field, not whole** (`print.mjs`, `readLines`). So the new field needed a line of its own there: "Companies the route stored as left out", with each company and how it was read, their other share classes, and the words without the phrase (`print.mjs:208`, `:218`). `routeOf` keeps the field whole, `null` where the route has none (`facts.mjs:41`).
- **"none" on that line speaks of the route, never of the words.** The app stores the field on a direction alone (`api/_utils/sharedResearch/formRoute.js:337`). A sentence with a leave-out phrase that is taken as an idea stores nothing, and the line then says "none". The exam's owner sees the route and why code read it as an idea on the lines above.
- **The counts page has one new column, "Stored as left out": how many companies, and nothing else of them** (`print.mjs:106`, `:108`). The page says "if `print.mjs` writes the route field by field anywhere, it writes this one too", and the counts page writes four of the route's fields as words and counts. The names and the left-over words stay off it, because a committed record may carry that page.
- **Two more code files than the page counts.** The cap's line is made in `run.mjs:73`. The test's name, the $8 and the old folder's name are in `directionsExam.run.mjs:20`, `:21`, `:22`, `:60`.
- **The titles** say "the leave-out-1 check". The cap's line said "this exam"; it now names the check. The settings keep their names, and the screen's lines still begin with `[directions exam]`.

## 3. The rows that moved, and why

| Row | Why |
|---|---|
| `pack.test.js:42`, `:44` | The pack's name, hash, size and counts |
| `pack.test.js:108`, `:154` | 39 and 74 became 15 and 30 |
| `pack.test.js:126` | It used the 17th case of the list; the first read is now the 7th |
| `seams.test.js:40`, `harness.test.js:110`, `:111`, `:118` to `:122`, `realRun.test.js:96`, `:251`, `:257`, `dryRun.test.js:53`, `:459`, `:471` | The $8 cap; $3.01 is refused |
| `realRun.test.js:207`, `:210` | The $8 cap in millionths. With $7.90 spent before, the row would have stayed green at $3 and proved nothing; it now says $2.90, so only the money set aside by a stopped run brings it over |
| `harness.test.js:65`, `:67` | The pack's name. The row now also says that nothing named directions-3 is left in what runs (`:69`) |
| `harness.test.js:89`, and the head of all seven test files | The old title |

**Two reasons section 5 of the page does not name.** The pack's name, hash and size are not on its list of reasons for a row to move, and two rows hold them (`pack.test.js:42`, `harness.test.js:65` to `:67`). Section 4.1 changes those values and section 7 asks for a test on each, so the builder moved both rows and did not stop. No row moved for any other reason.

**Three things the page says of the tests that are not so on main:** `drive.test.js` held no $8 figure, only the old title; no row named the old folder; and the order row's "a case with one run is sat once" had no such case left in the new shape. The folder now has a row of its own (`market.test.js:102`), and the order row takes a one-run case from a made-up pack.

New rows: a seventh first look and one filled form are refused (`pack.test.js:128`, `:129`), a read with no `stopAfter` (`:138`), the spent pack's name (`:80`), the folder (`market.test.js:102`), `asideFrom` whole and `null` on routes the app's own code makes (`dryRun.test.js:324`), an idea stores none (`:341`), the count (`:346`), the field through the route's own handler with nothing of it on the counts page, in the log, the ledger or the summary, or on the screen (`:353`), and both pages' titles (`:383`).

## 4. Planted faults

All 22 were planted on the frozen code. **Each was caught.**

- **The page's own list:** one character of the hash; the size; the name; first looks 7; reads 7; whole runs 2; filled forms 1; the cap back to 8; the old folder; `asideFrom` left out of `routeOf`.
- **The builder's:** a case with one run sat twice; the cap's line without the check's name; the entry's old test name; the counts page's old title; a stop asked of every read; `asideFrom` without its share classes; the print without the new line; that line's old label; every company "by strict"; the count left off the counts page; the left-over words on the counts page; a first try's left-over words there.

Each was planted alone, seen by a row's own expectation, and undone by writing the text back; the file's bytes were compared after each. One earlier plant showed a weak row before the review: the left-over words put on the counts page were hidden by the scrub of the pack's sentences, because they began as the sentence did. The row now uses a sentence that begins with the leave-out phrase.

## 5. The review

The change is 14 files, 15 with this record, so section 8 of the page asks for the review of `BUILD_RULES.md` section 2 in the reader's place, once. Four fresh Sonnet 5.6 readers, one lens each, each on its own `git archive` copy with `scripts/experiments` left out but for this folder; then one fresh Sonnet 5.6 refuter for all findings. The copies lacked the older harness this folder imports, so no reader could run the folder's tests. **One reader (lens B) called the built-in advisor once, against its brief, before it had read any code.** It says it got advice on method and no finding.

| Id | Grade | Finding | Refuter | What was done |
|---|---|---|---|---|
| A1 | nit | The heads of the eight files this build does not touch still say "The directions-3 exam" | CONFIRMED | **Left.** The page asks for the head line in each changed file. A limit (section 7) |
| A2, D1 | nit, minor | The new head line could be read as calling the new pack spent | CONFIRMED, one fault | Mended in all 14 files |
| B1 | minor | The print's line claimed something of the player's words that code does not know | CONFIRMED | Mended: it speaks of the route |
| B2 | minor | The counts page left the field out, though the page says "anywhere" | CONFIRMED, the weakest | Mended: a count |
| C1 | minor | The row that plants a line in every field never reached inside `asideFrom` | CONFIRMED | Mended, on a first try too |
| C2 | minor | A row said "in the log" and did not ask that there is one | CONFIRMED | Mended |
| C3 | nit | Every company in the rows was read the same way | CONFIRMED | Mended |
| D2 | minor | A comment calls 31 days the route's own window; the route now also reads 98 days ahead | CONFIRMED, there before | **Left**, as the page says to write this down and not to mend it (section 7) |
| D3, D4 | nit | Two comments said "the build prompt's 5.2" with no date | CONFIRMED, there before | Mended: December 27 |

The review found nothing wrong in the pins, the door, the cap, the folder or the once-only rule, and no way for a left-out company or the left-over words to reach a page a committed record may carry. **The mends were read by no second reader:** the page says one round and stop. Four of the planted faults are aimed at them (the label, the count, a first try's words, "by strict"). The mended comments and head lines, and the row that now asks for the log, have no planted fault.

## 6. What did not move

By `git diff origin/main`: not one file under `api/` or `src/`, nothing under `scripts/experiments` outside this folder, nothing under `scripts/plain-lines`, none of the eleven fenced files, no rule, index or switch. `wording.mjs`, the made-up pack and its made-up answers are as they were. The runner calls the app's functions and edits none.

## 7. Written limits

1. **Report days 98 days ahead.** Since pull request 1276, the step that finishes a form may ask for report days 98 days ahead. The snapshot holds 31, and the runner's reader refuses a longer read (`market.mjs:175`). Seen in the made-up run, by a temporary test that was taken out again: one form of W1 made such a read, it was refused, and the form still ended complete with its next check. That the app then gives the plan its three months is the page's word, not checked here (ASSUMED). By the page this is no bar in this check, and nothing was widened. The comment at `market.mjs:36` still calls 31 days the route's own window.
2. **Eight files still say "The directions-3 exam" in their heads:** `app.mjs`, `drive.mjs`, `fakes.mjs`, `mocks.mjs`, `reach.mjs`, `wording.mjs`, `marketSnapshot.run.mjs` and the test runner's config. One of them, `marketSnapshot.run.mjs`, is the command run just before the sitting. What it does follows the new folder.
3. **The made-up pack has no sentence that leaves a company out,** since the page keeps it as it is. So the dry run shows "0" and "none" for the new field; the rows named in section 3 drive it instead.
4. **The dry run left its folder,** `C:/Users/fashr/pd-measurements/leave-out-1/dry-runs/dry-1`, made by the runner itself. It stands apart from the real runs and counts for neither the cap nor the once-only rule.
5. **One search was wider than the page allows.** Early on, one `git grep` for the runner's name went over the repo's committed files, all but `docs` and `scripts/experiments`, to see whether anything outside the folder uses it. It found nothing. It read no untracked file and nothing under the exam folders.
