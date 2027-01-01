# Build record: a followed plan keeps four facts from the moment it is followed, and why the pattern on the row waits

**Date:** Thursday, December 31, 2026, 4:47 PM CT. **Branch:** `claude/plan-pattern-state`, a draft pull request on Hold, cut from `origin/main` at `bebe97ef26a3ea5d8d5605a5e433585088bf73b0` (pull request 1277 is in it; fetched at the start and again before this record). **The code is frozen at** `d24ce1cc57a52d4440e054537c761ac394e169dd`; the commit after it adds this record and nothing else. **Cost:** $0. No model call, no paid command, no live database, no request to the live app.

"The page" is the plan thread's build page of December 31, 2026, 2:57 PM CT. "The rulings" are the ten of its answer of 3:24 PM CT the same day. Every line cited below was read at the frozen commit in this session (VERIFIED), unless it says otherwise.

| Asked | Result |
|---|---|
| Part 2: the four facts kept at the follow | **Built.** One new field, `atFollow`. No switch, no read more, and a follow never fails because of it (section 2) |
| Part 1: the pattern's state on the short row | **Not built. It waits on one answer.** Ruling 6 says to stop if the reads add a step that waits on another, and they do; ruling 9 says Part 2 is then built and Part 1 waits (section 5) |
| The four answers of section 4 | Given, with file and line (section 1) |
| Guard files changed | **Two.** The update panel's own guard, by ruling 1; and ONE line in the scan's guard, by ruling 2's second way. Every line is in section 3 |
| Nothing under `archetypeRead`, `archetypeSentence`, `setupScan` | **Not one byte, but that one guard line.** `scripts/experiments` and `sharedResearch/modelTurn.js`: untouched |
| The review | The change reached 18 files, so the review of `BUILD_RULES.md` section 2 took the single reader's place, once: 12 findings, none graded important (4 small, 8 notes); 11 CONFIRMED, 1 REFUTED; 5 mended in one round, the rest written down (section 6) |
| Planted faults | Mine: 5 of 5 caught on the frozen code, each undone by editing back. The review's own: 26 in the reader's copy (section 7) |
| Lint gate, build, full suite | **All three passed** on the frozen code, on Linux with Node 20: lint gate and build exit 0; the full suite, once, exit 0: 74,951 tests passed, none failed, 231 skipped, in 2,200 test files (16 more skipped) |
| Not run | The rules suite on the emulator, any picture, a preview, and all of Part 1 (section 9) |

## 1. The four answers of section 4

**1. Which read feeds the short rows, and can it reach the archetype's read through a door that exists?** Yes, through the update panel's door.

- The short rows come from the Plans tab's one read, `readPlansTab` (`api/_utils/directionPlans/tab.js:190`), which makes each followed row at `tab.js:236`. The route hands it the panel's rule for a row's last check (`api/forge/shared-research.js:1833`).
- The panel's door already passes on the archetype's read (`api/_utils/planUpdates/source.js:43`), and the panel's own reader calls it (`api/_utils/planUpdates/reader.js:157`). So Part 1 needs no new importer of `archetypeRead`, only one more name on the route's import, which the panel's guard counts.

**2. Does every followed plan have a direction row?** No.

- A row is stored when a form finishes complete, in that same save, and never again (`api/_utils/sharedResearch/store.js:763`; the route hands the builder at `shared-research.js:1530`). A form that finished before rows were stored has none, and neither has one whose builder threw.
- The follow already reads the form's session whole, inside its transaction (`api/_utils/ideaPlans/store.js:103`), and the row is on it. So the "Follow until" day costs no read.

**3. Can the follow reach the family and the sector fund through doors that exist?** The sector fund yes; the family and the list's version each needed a name added to the panel's door.

- The sector fund: the panel's door already passes the lookup on (`planUpdates/source.js:32`). It is a lookup in a list, with no read.
- The list's version, `LIST_VERSION` (`api/_utils/dailyBars/list.js:61`): the scan's own door already exports it (`api/_utils/setupScan/source.js:15`). The panel's door now takes it from there (`planUpdates/source.js:38`).
- The family, `familyOfArchetype` (`api/_utils/archetypeRead/families.js:273`): the panel's door, which already imports that folder, now passes this one more name on (`planUpdates/source.js:48`).

**4. What is `horizon` reserved for?** Nothing written.

- It is one of nine fields written as null by name (`api/_utils/ideaPlans/model.js:91`, written at `:225`). The header groups it with `storyType` and names no task for it (`ideaPlans/model.js:48` to `:49`). The plan file's record says only that it is reserved (`docs/audits/20261216_PLAN_FILE_SESSION1_BUILD.md:77`).
- So the facts go in a new field of their own, `atFollow` (ruling 4). `horizon` is as it was.

## 2. What Part 2 does

When a player follows a plan, the plan now also keeps one field, `atFollow`, written with the plan in the follow's own transaction:

```
atFollow: {
  family:     'tf1' | 'dv1' | 'ct1' | null,
  sectorFund: { fund: <the fund's symbol> | null, listVersion: <the list's version> } | null,
  until:      { day: 'YYYY-MM-DD', from: 'wrong_if_date' | 'next_report' | 'three_months' } | null
}
```

| Fact | Where it comes from | When it is null |
|---|---|---|
| `family` | The pattern family of the archetype the plan itself keeps (`plan.archetype`, `ideaPlans/model.js:214`), by `familyOfArchetype` as it is exported today (`planUpdates/reader.js:104`) | The plan keeps no archetype, or that archetype has no pattern |
| `sectorFund.fund` | The stock's sector fund, as the nightly prices' list names it (`planUpdates/reader.js:105`) | The list gives that stock none (a stock it does not hold, a fund itself). `listVersion` still says which list was asked |
| `sectorFund` | | The plan names no stock |
| `until` | The form's stored row, read from the session the follow already holds, by the rule the screen reads it by (`api/_utils/directionPlans/followUntil.js:33`) | The form keeps no row. Nothing is made up for it |

The rules of the page, and where each is held:

- **Each fact is null when it is not known, and never guessed.** Each is worked out on its own: one that throws is null and the others stand (`planUpdates/reader.js:102` to `:108`). A row with no end keeps what the screen shows today, three months from the row's own day, with the source `three_months` (`followUntil.js:38`; ruling 5).
- **A follow never fails because of them.** The plan's folder calls the handed rule inside a guard: a rule that throws, or answers anything but a plain record, leaves the whole field null and the plan is made as before (`ideaPlans/model.js:165` to `:173`, used at `:232`). Rows: `api/_utils/ideaPlans/model.atFollow.test.js:72`, `api/forge/shared-research.plan.route.test.js:450`.
- **No read more.** The rule reads no store. A follow makes five reads, all inside its transaction: the form's session, its research record, the plan, the counter and the event record. One row holds exactly that list, every channel (`shared-research.plan.route.test.js:470`). The page allowed one read more; none is used.
- **The field is not sent with a plan.** It is on the list of fields cut from every plan answer (`api/_utils/directionPlans/pageCheckDay.js:37`; rows `pageCheckDay.test.js:68` and `shared-research.plan.route.test.js:484`).
- **The copy of a player's data shows it,** leaf by leaf, under the field's own name (`api/_utils/playerExport/model.js:191`, `:203`; row `playerExport/model.test.js:318`).
- **The follow's answers, its limit of five and its event record do not change.** The event record of a follow that kept its facts is the record of one whose rule failed (`shared-research.plan.route.test.js:497`). The limit is checked where it was (`ideaPlans/store.js:121`).
- **No switch.** Nothing in the app reads the field. A plan followed before this build has no such field at all, and none is filled in: that is a write to the live database and waits for the founder's own go.

How it is wired: the route hands the rule to the follow's save (`shared-research.js:1669`), the save passes it to the plan's maker (`ideaPlans/store.js:96`, `:117`), and the rule itself is the update panel's (`planUpdates/answer.js:34`). So the plan's folder loads nothing of the panel's, the scan's or the archetype read's. Loaded on Linux, the route takes one project file more than on main, `followUntil.js`; the middle load time of nine fresh processes was 424.3 ms against 421.7 ms on main (measured at `46aa20f22`; only comments changed in product files after it).

**What the screen shows as "Follow until" for a plan without a row (ruling 5).** Nothing. Such a plan's row has no span (`api/_utils/directionPlans/row.js:476`), and both the board and the plan's page leave the line out when there is none (`src/components/CommandCenter/sections/PlanBoard.jsx:48`, `PlanPage.jsx:291`). The row still says its risk and its next check. The plan keeps `until: null`.

## 3. Guard files: every line changed

**`api/_utils/planUpdates/planUpdatesImportGuard.test.js`** (the update panel's own; ruling 1). Names are added and counts are raised. Nothing is removed and nothing is loosened.

| Line | Change |
|---|---|
| 80 to 82 | Added to the door's table: two comment lines and `LIST_VERSION: 'setupScan/source.js',` |
| 86 to 87 | Added to the door's table: one comment line and `familyOfArchetype: 'archetypeRead/families.js',` |
| 163 | The names `reader.js` takes: `'LIST_VERSION'` and `'familyOfArchetype'` added to the list |
| 244 | The row's title: "its four functions" is now "its five functions" |
| 252 to 254 | Two comment lines added, and the route's one import line now ends `startDayOf, atFollowOf }` |
| 259 | Added: `expect(route.match(/\batFollowOf\b/g)).toHaveLength(2);` (its import and the follow's save) |

**`api/_utils/setupScan/setupScanImportGuard.test.js`** (the exam owner's one line; ruling 2, its second way). One line added, nothing else:

| Line | Change |
|---|---|
| 79 | Added to the importers' list: `'api/_utils/planUpdates/source.js',` with a comment that the panel's door takes `LIST_VERSION` from this folder's door, as it is exported today |

The importer takes only what that folder already exports. No new export, no product file of that folder touched, no version moved. The row's title at line 71 names fewer importers than its list now holds; it is left as it is, because nothing else in that file may change.

**Not changed:** `api/_utils/dailyBars/dailyBarsImportGuard.test.js`, `api/_utils/archetypeRead/archetypeReadImportGuard.test.js` (its test passes), every guard under `api/_utils/archetypeSentence`, and `api/_utils/researchUniverse.boundary.test.js`.

**Two comments left one name short, as ruling 3 asks.** In `archetypeReadImportGuard.test.js`, lines 31 to 35 and lines 284 to 287 say what the panel's door takes from that folder: the reader, the view and the codes. It now also takes `familyOfArchetype`. The comments are as they were.

## 4. Why ruling 2's first way was closed

Ruling 2 asked for the list's version from its home, `api/_utils/dailyBars/list.js`, through the panel's door, and allowed a name added to the nightly prices' guard. I built that first. A second guard then failed on Linux: the founder's row of beta task 5.1 (`api/_utils/researchUniverse.boundary.test.js:277`) names, by file, every file whose text names that list module, test files included (its list is at `:149` to `:164`). The panel's door and the panel's guard would each have needed a line there. No page names that list, and the founder's ruling of December 21 says to ask before changing a guard list a page does not name.

That is a reason I can name, so I took the way ruling 2 gives for it: the version comes through the scan's door, with the one line in the scan's guard. The line in the nightly prices' guard was taken back; that file is as on main.

## 5. Why Part 1 waits, and the question

Ruling 6: "Ask them together and beside the list's own reads, so the piece adds no step that waits on another. If you cannot do that, STOP and say so". I cannot, through the door that exists. This is from reading the code; no test counted it, because nothing of Part 1 is built.

- **The reads cannot start beside the list's.** A pattern read needs the plan's stock, and the stocks come from the plans query, which is itself one of the list's first reads (`tab.js:213`).
- **Each read is several reads in a row.** Through the door, one call reads the player's archetype of today (`api/_utils/archetypeRead/reader.js:74`), then the family's latest night, then the stock's row (`api/_utils/setupScan/reader.js:47` to `:51`); for the Diversifier it then reads the rows of the other followed plans' stocks (`archetypeRead/reader.js:86` to `:87`).

| Archetype | Reads in a row, for one followed plan | Reads in all, for one followed plan |
|---|---|---|
| Trend Follower, Contrarian | 3 | 3 |
| Diversifier | 3, and 5 when the player follows other stocks | 4, and two more for each other followed stock: the archetype, the night and the row, the player's followed plans, then a night and a row for each other stock |
| An archetype with no pattern | 1 | 1 |

- **The list's own longest path is shorter.** Its first reads are asked together (`tab.js:203`); the longest of them is two in a row, the two run queries (`tab.js:123` to `:127`). A followed plan whose row the first query did not bring adds one (`tab.js:228`), and a recent run adds its forms.

Asked as early as it can be, when the plans query answers, the piece ends 4 reads in a row after the tab's read began for a Trend Follower or a Contrarian, and up to 6 for a Diversifier, where the list itself usually ends after 2. So with the switch on the tab's answer would wait about 2 reads in a row longer, up to 4 for a Diversifier, and no longer for an archetype with no pattern. The ruling calls that read already long on some nights. With the switch off the list would make no read more; that half of the ruling can be held by a test once Part 1 is built.

**How often the Plans tab's read runs (ruling 6).** Not on a timer. The whole tab is read when it opens and when its owner changes; on "Try again"; when the app comes back to the front with no run in flight; after the notice is answered; once a start is answered; when a plan of a run finishes; when a run ends; and after Follow or Stop. Nothing is asked while the app is hidden (`src/hooks/useHubPlans.js:8` to `:13`).

**The question for the plan thread.** Which of these should Part 1 take?

1. **Accept the wait.** Build it through the door as it is; with the switch on the tab's read waits about 2 reads in a row longer (up to 4 for a Diversifier). Written as a limit.
2. **A deadline, as the offered directions have** (1,500 ms, `api/_utils/directionPlans/offers.js:27`). The piece is asked with its own copy of the plans query beside the list's reads; if it is not back in time the rows are drawn without it.
3. **A request of its own from the screen.** The tab's read is as today; the screen asks for the row pieces after it has drawn the rows.
4. **The cheaper read now.** Take the read's pure half and ask the stored rows directly. That is a new importer of both closed folders, so it needs the exam owner's guard lines; ruling 6 says not to.
5. **After the freeze.** Part 1 waits for the cheaper read.

Nothing of Part 1 is in this change: no switch, no line A1 to A7, no screen file, no picture, no read count by a test, and none of its four planted faults. Rulings 7 and 8 stand for when it is built.

## 6. The review

The change is 18 files (898 lines added, 24 removed), so the build rules' review took the place of the page's single reader. It was done once. Three readers, each on its own copy of `46aa20f22` (a `git archive`, without `scripts/experiments`), then one refuter for each reader on a copy of its own, told to refute. All six ran on Sonnet. The one reader that plants faults did so only in its own copy.

| Finding | Grade | What | Refuter | Outcome |
|---|---|---|---|---|
| R1-1 | MINOR | A comment and a test title said the copy made through JSON makes the answer one the store can write. A rule could still answer a record the store refuses. Not reachable through the one real rule | CONFIRMED | Mended: the comment, the title, and one new row that the real rule answers three fixed keys with leaves that are words or null (`api/_utils/planUpdates/atFollow.test.js:41`) |
| R1-2 | NOTE | The kept day and the screen's line differ only for a row dated from 9999-10-01 on | CONFIRMED | Left. No session can hold such a day |
| R1-3 | NOTE | The rule runs before the limit of five is checked, and again on each retry of the transaction. It reads nothing, so nothing is lost | CONFIRMED | Left |
| R2-1 | MINOR | Three comments put quotation marks around words that are not the page's | CONFIRMED | Mended |
| R2-2 | NOTE | "Nothing reads the field yet", in three places, left out the player's copy of their data | CONFIRMED | Mended |
| R2-3 | NOTE | The copy shows `family` and `listVersion`, codes of ours, by the page's letter; the copy's own words for its plans part do not name the three facts (`playerExport/model.js:259`) | CONFIRMED | Left: a question of words, in section 8 |
| R2-4 | NOTE | The scan guard row's title names fewer importers than its list | CONFIRMED | Left: nothing else in that file may change |
| R2-5 | NOTE | No record yet | CONFIRMED | This record |
| R3-1 | MINOR | The row "no read more" compared the transaction's reads alone: a read outside it stayed green (two planted faults) | CONFIRMED | Mended: the row holds every read of the request, each channel |
| R3-2 | MINOR | "Three months from the row's own day" had no row whose time falls on another date than its day | CONFIRMED | Mended: such a row is added (`api/_utils/directionPlans/followUntil.test.js:74`) |
| R3-3 | NOTE | The rows on the list's version compare the door with itself; a wrong version at the door is caught by two guard rows only | CONFIRMED as true; the mend it proposed REFUTED | Left: a row that names the list's module would itself need lines in two guards no page names |
| R3-4 | NOTE | The route's "never fails" row uses a failure the real function cannot produce | REFUTED: no fault; the row tests the outer guard end to end | Left |

Counted from the hand-backs by a script: 4 MINOR, 8 NOTE, no MAJOR. The refuters confirmed 11 and refuted 1, and found nothing new. No fault was found in the product code: after the mends, the only product lines changed are comments.

The readers also checked, by running unless it says otherwise: 2,720 row shapes through the kept day against the screen's line; that the Plans tab's answer holds no `atFollow`, with and without its field list; that no log line prints a stored plan (by reading); that every line in the panel's guard adds and none loosens (by reading); and that the reason of section 4 is true.

**How the readers kept to their limits.** I read all six transcripts with a script. None called the `advisor` tool, none used the network, none wrote outside its own copy, and none opened a closed folder or `scripts/experiments`. Two things were not as briefed: some of them ran searches inside `api` and `src` of their own copies without the exclude flags for exam file names (the copies hold committed files only), and one wrote a scratch test with a shell heredoc. In the copies, guard rows that list the importers under `scripts/experiments` were red, because that folder is not in a copy.

One look, one round of mends, no second look: nobody read the mends after they were made. They are in tests and comments only.

## 7. Planted faults

On the frozen code, in this worktree, each undone by editing the line back and the file's hash checked against before:

| Fault | Rows that went red |
|---|---|
| A guessed sector fund (the market's fund where the list gives none) | 4, the first at `planUpdates/atFollow.test.js:101` |
| A follow that fails on a failed read (the guard rethrows) | 7, in `model.atFollow.test.js`, `ideaPlans/store.test.js` and the route's test |
| Three months counted from the date of the row's time, not its day | 1, in `followUntil.test.js` |
| A read inside the route's rule | 1, the row "no read more" |
| A read before the save | 1, the row "no read more" |

The first two are the page's own for Part 2. The last three are the ones that got through in the review and are caught since the mends. That is five of the six the page allows; Part 1's four were not planted.

The reader's own: 26 faults in its copy of `46aa20f22`. 22 turned a row red. Of the 4 that did not, 3 are the last three rows above, and 1 changes nothing a row could see: the family taken from the session's stamp, which is where the plan's own archetype comes from. The 22 were not planted again on the frozen code; the mends added to the rows and took none away.

## 8. Written limits

1. **The cheaper read for Part 1** (the read's pure half, asked for all followed plans in one step) is for after the freeze, as ruling 6 says.
2. **One rule in two files.** The kept day is read by `followUntil.js`, beside the screen's own reading (`directionPlans/row.js:318`), because `row.js` is pinned by a hash for a held-out pass (`scripts/plain-lines/heldOutPass.js:98`). `followUntil.test.js` holds the two together over a table of rows. Once that pass is over, the function can move.
3. **The family is that of the archetype the plan keeps,** which the server stamped on the form's session when the research was opened. The page says the archetype's id is kept already; this is that id. A player who changed archetype between opening the research and following it keeps the earlier one, here as there.
4. **The player's copy shows two codes of ours** (`family`, `listVersion`), because the page says the copy shows the new field. The copy's own words for its plans part do not name the three facts. Those words are not this build's to write.
5. **The plan's folder does not check that a rule's answer can be written** (finding R1-1). The one rule there is answers nothing the store refuses, and a row holds that.
6. **The list's version has no row against the list's own module** (finding R3-3). Two guard rows hold that the door passes the name on and adds no code.
7. **Plans followed before this change is live keep nothing,** and it cannot be made up later without a write to the live database.
8. **A rule that failed as a whole leaves the whole field null,** not each fact. The real rule cannot fail as a whole: each fact has its own guard.

## 9. Tests, checks, and what was not run

Tests added: three new test files hold 139 tests as the runner counts them (67, 50 and 22). Four test files that were there gained 18 rows (8, 8, 1 and 1), and the panel's guard has one changed row.

| Check | Where | Result |
|---|---|---|
| The six test files the mends touched | Windows, frozen code | 264 passed |
| Lint gate | Linux, Node 20, frozen code | exit 0 |
| Client build | Linux, Node 20, frozen code | exit 0 |
| Every guard and census, and the folders touched | Linux, at `01390d9d1` | 364 files, 24,377 tests passed, 2 skipped, exit 0 |
| **The full suite, once** | Linux, Node 20, `TZ=UTC`, 8 workers, frozen code | exit 0. Test files: 2,200 passed, 16 skipped, of 2,216. Tests: 74,951 passed, 231 skipped, of 75,182. 679 seconds. Nothing failed, so nothing was run again. The runner's own lines are below the table |
| Test-merge with every open pull request | the list from GitHub, 4:45 PM CT, frozen code | Ten are open. Seven merge cleanly (1274, 1094, 1070, 980, 762, 761, 451) and share no file with this change. Three conflict (760, 427, 422), each in files this change does not touch, and each conflicts with main alone |

```
 Test Files  2200 passed | 16 skipped (2216)
      Tests  74951 passed | 231 skipped (75182)
exit code 0
```

**Not run:**

- The rules suite on the emulator. No rules file, store or index changed; its files call none of the changed functions (searched by name).
- Any picture: Part 2 draws nothing.
- A preview. A preview shares the live database, and the page allows no request to the live app.
- All of Part 1.
- The reader's 22 caught faults, again on the frozen code (section 7).

**Fenced files.** None is edited, and none of their functions is called by this change. `src/utils/marketCalendar.js` is not touched.
