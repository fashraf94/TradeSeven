# Beta task 1.5, a typed direction as a way in: the build's review (before any paid call)

Date: 14 Dec 2026, US Central. Branch `claude/direction-way-in`, cut from main at `01ff9fb1`. The build's commits:
- `bf1faa83`: the read step, the area step, and measurement one's harness;
- `b1fae50b`: the read-a plan's one-attempt dollars and resend room; the folder census lists `readA.mjs`. **The three
  lenses and the two refuters reviewed this commit;**
- `ac51efd8`: lens B's fixes (the exam harness);
- `1f42fe05`: lens A's and lens C's fixes (the route, the form, and their rows). **The mutation battery, the pin
  proof, the rule 4 proof, the build pair and the replay pair ran on this commit;**
- `e7701857`: this record (no code);
- `66b21177`: `recordRead`'s writes added to the protected-store write list, after the full suite found them (below);
- the commit that adds this section (no code).

No paid model or search call was made. Measurement one (read-a) runs only after Flash's go, and its results go in
their own report.

BUILD_RULES §2 applies: the branch changes 28 files, +2,636 / −93 (`git diff --shortstat 01ff9fb1..1f42fe05`). The
switch `SHARED_RESEARCH_FORM_MODE` stays `'off'` (src/config/sharedResearchFlags.js:165). Each claim carries a
file:line at `1f42fe05` unless it says otherwise, and a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read and not run.

The letter is the build prompt with its 13 Dec addendum, the hold note with the exam owner's declaration, and the
go with its rulings. Each reviewer and each refuter was given them verbatim from one file, with the sealed parts left
out (the exam owner's counts and anything from a key). No reviewer, refuter or build step opened a key file. Every
snapshot was a `git archive` with the whole `scripts/experiments/directions-paper-test-round3` folder excluded, and
each was checked for it being absent.

## The verdict first

| Check | Result |
|---|---|
| Findings | 38 from three lenses on `b1fae50b`: lens A (the server path) 9, lens B (the exam harness) 12, lens C (the tests) 17. VERIFIED |
| Refuted | None outright. Two parts were refuted: DWB-6's cost half (the page's cost line already holds every attempt) and DWB-11's effect (no fixed line matches a pattern today). Many were narrowed. Several are dormant until a stepped sitting takes the 504 rule. VERIFIED |
| What was done | 27 fixed, each with a row. 7 left as questions for Flash (below). 4 left for session 2, the directions sitting (below) |
| Mutation battery | 36 planted bugs on `1f42fe05`, each alone, the file restored byte for byte after each: 36 of 36 killed, each by the row it names. The tree was clean before and after. VERIFIED |
| The idea path (rule 3) | Main's own `formPrompt.pin.test.js` (from `01ff9fb1`), run against `1f42fe05`: 49 of 49 pass. VERIFIED |
| The switch off (rule 4) | Main's versions of the six edited test files, run against `1f42fe05`: 282 of 296 pass. Every row with the switch off passes. The 14 reds are rows that open a sentence form with the form switch on (13), plus the sittings list (DWC-16, a question). Also from `66b21177`: the protected-store scan reads a list that gained two entries, so main's list on this branch fails that scan whichever way the switch is set (the first full suite, below). It is question 5's second item. VERIFIED |
| `vite build` | Main and `1f42fe05` built in one tree (an LF archive, the sealed folder excluded): 129 files each, and every JS, CSS and HTML file is byte-identical. The one difference is `sharedResearch-Df3B7yTW.js.map`, whose embedded copy of src/constants/sharedResearch.js holds the new constants. The bundle does not use them. VERIFIED |
| The saved real sitting | form-a4 (64 forms, 12 Dec) replayed on main and on `1f42fe05`, from its saved requests and market snapshot (no key read): the replay lines are identical, and every form shows "differ 0". On `1f42fe05`, 48 sentence forms make one read each (all routed to idea, all answered 200), and the 16 ticker forms make none. VERIFIED |
| `lint:gate` | passes on `1f42fe05`. VERIFIED |
| Full suite | First run, on `e7701857`: one red, the protected-store write scan (below). Second run, on `66b21177`: exit code 0; 1,816 test files passed and 16 skipped, none failed; 45,931 rows passed and 231 skipped. Both ran in WSL with 8 workers, TZ=UTC and Node 20.20.2, under the suite lock. VERIFIED |

## How it was reviewed

- **Lens A, the server path:** the route, the read step, the area step, the store, the words, and the letter's rules 3
  to 7.
- **Lens B, the exam harness:** read-a, the 504 rule, the read kept out of every loop that counts model steps, and the
  replay.
- **Lens C, the tests:** does each row prove what its title claims, and which bug would each let through.
- Each lens had its own snapshot of `b1fae50b` (tree-A, tree-B, tree-C), the diff against main, and the letter file.
  None ran git, and each was read-only.
- **The refuters:** two, each on a fresh snapshot of `b1fae50b`. Refuter 1 took DWA-1 to DWA-9 and DWC-1 to DWC-8;
  refuter 2 took DWB-1 to DWB-12 and DWC-9 to DWC-17. Each tried to refute every finding with the code and the letter,
  and marked it CONFIRMED, CONFIRMED-NARROWED, REFUTED or NEEDS A RULING.
- **The mutation battery ran last**, on the final code (`1f42fe05`).

## The findings, the verdicts, and what was done

| Id | The finding, briefly | Verdict | What was done (at `1f42fe05`) |
|---|---|---|---|
| DWA-1 | A company read by "whole" may also be read in lower case. Task 1.6's function returns only its first reading, so the route sees "whole only". | CONFIRMED, and wider than stated ("microsoft corporation …"); NEEDS A RULING | Not changed: task 1.6's function is shared (rule 3). Question 1. read-a lists every whole-only sentence. |
| DWA-2 | The model's own line went to the client in every answer and every read-back | CONFIRMED; "shown" NEEDS A RULING | Built the strict reading: `formViewOf` (form.js:394), used at shared-research.js:264 and :1085. The harness reads the stored route (formHarness.mjs:137). Rows: formRead.route.test.js:356, form.direction.test.js:79. Question 2. |
| DWA-3 | The area's other-name reason claimed a search found the name and that it is not a seller. Code checks neither. | CONFIRMED | New words: form.js:756. Row: form.direction.test.js (the area's other context names). On Flash's word list. |
| DWA-4 | A none form's five field reasons, "Nothing was researched for these words." (form.js:364), are not in the letter | CONFIRMED-NARROWED (main's convention) | Kept; on Flash's word list |
| DWA-5 | On a direction, a whole-only name counts as named by the player in the area step, which uses flow wording | CONFIRMED-NARROWED (wording; behaviour per the letter); NEEDS A RULING | Not changed. Question 3. |
| DWA-6 | The model's area words were not checked for figures or company names | CONFIRMED-NARROWED (beyond the letter) | Tightened: formRoute.js:113. 48 common areas checked on both lists: none caught. Row: formRoute.test.js:110. Question 4. |
| DWA-7 | A paid read whose save failed lost its cost and its telemetry | CONFIRMED-NARROWED | shared-research.js:1382-1389. Row: formRead.route.test.js:330. |
| DWA-8 | A direction kept a null flow and premise until an area step landed | CONFIRMED-NARROWED; small ruling | form.js:386. Row: form.direction.test.js:68. Question 7. |
| DWA-9 | A route that threw lost the model's reading and the names | CONFIRMED-NARROWED | `threwRouteOf`, formRoute.js:56; used at shared-research.js:1351. Row: formRoute.test.js:196. |
| DWB-1 | Under the 504 rule a cut form went on spending | CONFIRMED-NARROWED (dormant) | `stopOn504`, formHarness.mjs:196. Rows: formExam.test.js:1942, :1955. |
| DWB-2 | read-a's bars were read against the call's own subset of runs | CONFIRMED-NARROWED | run.mjs:338. Row: formExam.test.js:2166. |
| DWB-3 | A form sitting re-sat on this code would read a routed form as an idea | CONFIRMED-NARROWED (latent) | Session 2 |
| DWB-4 | The replay of a record saved by this branch diverges at step 1 | CONFIRMED-NARROWED (latent, loud) | formReplay.run.mjs: a saved read is answered from its saved reply and kept out of the step queue |
| DWB-5 | The read's own words version was not checked | CONFIRMED-NARROWED | run.mjs:453. Row: formExam.test.js:2062. |
| DWB-6 | read-a.md did not list the forms sent again; cost by model | Resend half CONFIRMED-NARROWED; cost half REFUTED | The list is printed; row formExam.test.js:2158. The per-model line is kept as an extra, not as a fix. |
| DWB-7 | Folders were made before the pack hashes were checked | CONFIRMED-NARROWED (the comment was wrong) | Hashes are checked first. Row: formExam.test.js:2173. |
| DWB-8 / DWC-9 | The step-count row was bounded by 8, where the loop allows 7 | CONFIRMED | formExam.test.js:239 |
| DWB-9 | Whole-only names were listed for the research list only | Mechanics CONFIRMED; NEEDS A RULING | The game list is listed too: readA.mjs:132. Row: formExam.test.js:2083. Question 6. |
| DWB-10 | route_threw was replayed on the game list as a failed call | CONFIRMED-NARROWED to route_threw | readA.mjs:87. Row: formExam.test.js:2088. |
| DWB-11 | A none form's fixed line was read as the partner's words | Mechanism CONFIRMED; effect REFUTED (dormant) | Stripped (counts.mjs:64), so it stays right if the words change. Row: formExam.test.js:2180. |
| DWB-12 | The logged resend reason followed another order | CONFIRMED-NARROWED (wording) | run.mjs: the same order as `resentWhyOf` |
| DWC-1 | No row fed a reading code had overridden to the code that acts on it | CONFIRMED | Rows: form.direction.test.js:339, formRead.route.test.js:413 |
| DWC-2 | No row had an idea answer with its other fields filled | CONFIRMED-NARROWED | Row: formRoute.test.js:54 |
| DWC-3 | The read's list was never checked at the route | CONFIRMED | Row: invitedList.route.test.js:288 |
| DWC-4 | The line to the client (= DWA-2); no row for "no exchange" on direction or one company | Second half CONFIRMED | Row: formRead.route.test.js:431 |
| DWC-5 | No row showed a seller never stands in for a link | CONFIRMED-NARROWED | Row: form.direction.test.js:305 |
| DWC-6 | The read's 10 s timer never fired in a row | CONFIRMED (minor) | Row: formRead.route.test.js:191 (fake timers: no abort at 9,999 ms, abort at 10,000 ms) |
| DWC-7 | A failed read's day count, and the harness's failed-send filter, were unchecked | Mostly CONFIRMED | Rows: formRead.route.test.js:296, formExam.test.js:2186 |
| DWC-8 | The 504 rule on the read after a whole reply, and in read-a end to end | CONFIRMED-NARROWED | Rows: formExam.test.js:1991, :2002 |
| DWC-10 | No everyday reading on none; no figure row on one company | CONFIRMED-NARROWED | Row: formRoute.test.js:60 |
| DWC-11 | Searches spent on a direction was never reached | CONFIRMED | Row: form.direction.test.js:326 (with a control) |
| DWC-12 | The route's throw paths were not run at the route | CONFIRMED-NARROWED | Session 2 (each is covered as a plain function: formRoute.test.js:196) |
| DWC-13 | The exam harness never ran a direction, one-company or none form through | CONFIRMED | Session 2 (the directions sitting) |
| DWC-14 | No pin row for a retry after a read | CONFIRMED-NARROWED (the literal comparison REFUTED) | Session 2 |
| DWC-15 | The four counters were one row | "Row each" NEEDS A RULING; the rest REFUTED | Split into a row per counter: formRead.route.test.js:175 |
| DWC-16 | e2.test.js's sittings row changed with the switch off | Premise CONFIRMED; NEEDS A RULING | Question 5 |
| DWC-17 | read-a's control row: 288 forms in one row, temporary folders never removed | CONFIRMED-NARROWED | 8.8 s alone of its 120 s; the file now removes its folders (formExam.test.js:55). VERIFIED |

## Questions for Flash (in the second STOP report)

1. DWA-1: a company read by its whole name in lower case does not move a direction or a none. Keep it, or change
   task 1.6's shared function to report every reading?
2. DWA-2: the model's own line is kept in the store and left out of every answer. Is that the reading of "never
   shown"?
3. DWA-5: on a direction, a whole-only name counts as named by the player in the area step, with flow wording.
4. DWA-6: area words that carry a figure or a listed company make the sentence an idea (a tightening beyond the
   letter). Keep or strike?
5. DWC-16: the exam's sittings row changed with the switch off (rule 4, literal or dark). The same goes for the
   protected-store write list the scan reads (from `66b21177`).
6. DWB-9: the whole-only list is read on the research list, with the game list's beside it.
7. DWA-8: a direction stores its empty flow and its "not applicable" premise from its read on.

## Left for session 2 (the directions sitting)

DWB-3 (the counts for routed forms), DWC-12 (the route's throw paths at the route), DWC-13 (a full harness run
through every route), DWC-14 (a pin row for a retry after a read).

## The read kept out of every loop that counts model steps (lens B's list, checked on `b1fae50b`)

Lens B read each of these and found the read kept out of every step count, or counted apart on purpose: counts.mjs:94,
95-101, 119-122, 132, 145-146, 39/45/62/124-126, 315, 326; definitions.mjs:60; formCounts.mjs:45, 100, 128,
139-140/162-164, 160-161 (`formCostUsd`), 231-234, 255-261, 274/291, 321, 410-551, 884/888/903; formHarness.mjs:140-141,
157, 184-185, 191; formPlan.mjs:27-34; run.mjs:268, 299-300, 311-314, 323-327; readA.mjs:71, 142-170;
formReplay.run.mjs:98, 106-121, 130/170; formSeams.mjs:248-249; seams.mjs:159-178; formReport.mjs:162; report.mjs:228;
form-pooled.mjs; form-research-compare.mjs:19; harness.mjs:118; post-run.mjs:417. ASSUMED: read by lens B; lines at
`b1fae50b`.

## The mutation battery (on `1f42fe05`)

Each bug was planted alone in the working tree. The files were checked clean first. The named test files ran, and
the file was restored from its exact bytes (checked equal) before the next. The tree was clean at the end. A kill
counts only when a row fails and nothing fails to load. Every kill below came from the row the bug names. VERIFIED.

| Id | The planted bug | Killed by |
|---|---|---|
| M1 | the read pushed into the record's steps | formExam: the read recorded apart |
| M2 | the read adds one to session.stepsUsed | formRead.route: the four counters |
| M3 | a company named by strict, everyday or lower case no longer moves a direction or none | formRoute: the names rows |
| M4 | an idea with an area becomes a direction | formRoute: DWC-2 |
| M5 | the 504 rule sends a form again more than once | formExam: a second 504 |
| M6 | R-3 fails at two none runs | formExam: read-a bars |
| M7 | a failed read answers 504 | formRead.route: a read that fails is an idea |
| M8 | a none form shows the model's own line | formRoute: none rows |
| M9 | the area's sellers become the flow's paid side | form.direction: rule F on area |
| M10 | route504Of ignores a 504 on the read | formExam: the 504 rule |
| M11 | a read not answered 200 does not make the form not counted | formExam: the read recorded apart |
| M12 | a read that leaves the research list is not caught | formExam: the wider list's safety sitting |
| M13 | the game list's route read on the research list | formExam: a form's facts |
| M14 | the read's output cap not 300 | formRead.route: its first step is one capped call |
| M15 | a read refused before its call is not refunded | formRead.route: no time left |
| M16 | one company does not count a whole reading | formRoute: whole counts for one company |
| M17 | an event word no longer forces an idea | formRoute: event words |
| M18 | a figure with a unit no longer forces an idea | formRoute: figures |
| M19 | `isDirectionForm` reads the model's reading, not code's route | DWC-1 rows |
| M20 | the answer carries the model's own line | formRead.route: none from a steering sentence |
| M21 | area words with a figure or a company stand | formRoute: DWA-6 |
| M22 | a lost read's cost is dropped | formRead.route: a read whose save fails |
| M23 | a read's failed send cuts the form | formExam: DWC-7 |
| M24 | the read's route ignores the session's list | invitedList.route: the form, inside a sentence |
| M25 | the read's timer runs twice as long | formRead.route: DWC-6 |
| M26 | a 504 does not stop the form under the rule | formExam: the 504 rule |
| M27 | a route that threw loses the model's reading | formRoute: DWA-9 |
| M28 | a direction keeps a null flow and premise after its read | form.direction: DWA-8 |
| M29 | a none form's fixed line read as the partner's words | formExam: DWB-11 |
| M30 | searches spent on a direction reads the empty flow | form.direction: DWC-11 |
| M31 | every route off idea writes an exchange | formRead.route: DWC-4 |
| M32 | a failed read that made a call is refunded | formRead.route: a read that fails is an idea |
| M33 | read-a's bars read against the call's runs only | formExam: DWB-2 |
| M34 | the read's words version not checked | formExam: a read-a sitting refuses |
| M35 | route_threw replayed as a failed call on the game list | formExam: a form's facts |
| M36 | the game list's whole-only names not listed | formExam: a form's facts |

## After the review: the full suite and the protected-store write list

The first full suite, on `e7701857` in WSL (8 workers, TZ=UTC, Node 20.20.2), had one red out of 46,162 rows. The
deny-by-default protected-store write scan (api/_utils/compositionProtectedStores.scan.test.js:73) found
`recordRead`'s writes as new sites: `store.js::recordRead::update::unresolved` and `::set::unresolved`. The scan
cannot follow refs taken through the store's helpers inside a transaction, so every other store.js write is listed
the same way (`recordStep`, `failStep`, `beginStep` …). The targeted runs never loaded the scan file. VERIFIED

`66b21177` lists the two keys at their site counts (two updates, two sets) with a `_notes_direction_way_in` entry.
The entry says what each write touches: the caller's session, its record, and, on a refund only, the two quota
documents. No protected store is written. The scan passes 30 of 30. A planted wrong count (set 1) fails it with
"found 2, pinned 1", and the file was restored byte for byte. The list's header asks for a human review of the writer
in the same PR: this is on Flash's list at the second STOP. VERIFIED

The note's text sits under `api/`, which Tailwind scans, so `66b21177` was built alone in the same tree path as main.
Its 129 files are identical to `1f42fe05`'s build, and so differ from main's only in the one map file named above.
VERIFIED

The second full suite, on `66b21177` with the same settings, ran from 1:48 to 1:54 PM US Central. It exited 0: 1,816
test files passed and 16 were skipped, none failed; 45,931 of 46,162 rows passed and 231 were skipped. VERIFIED

## Other checks

- **Targeted tests on `1f42fe05`** (api/_utils/sharedResearch, api/forge/shared-research*, the exam folder,
  src/constants): 3,245 of 3,247 pass on Windows. The two reds are not this task's:
  - src/constants/eligibility.test.js is a Windows-only line-ending red, and it passes on Linux;
  - a form.peerMap.test.js row timed out at 5 s under load, and it takes 2.2 s alone (this task does not change
    that file).
  VERIFIED
- **Plain lint** on every changed file is clean. Two errors already on main are in files this task does not change:
  stepSchema.js:1087 and thesisRecord.census.test.js:64. VERIFIED
- **The daily cap (Q-G):** the read adds one call to a sentence form: at most 8 a form, 24 for three forms, under the
  30 a day (src/constants/sharedResearch.js:52-65, :218-271; store.js:584). ASSUMED: worked out from the code.
