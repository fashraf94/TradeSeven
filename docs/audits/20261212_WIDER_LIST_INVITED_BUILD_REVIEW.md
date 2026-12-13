# Beta task 1.3, the wider stock list for invited players: the build's review (before any call)

Date: 12 Dec 2026, US Central. Branch `claude/research-list-invited`, cut from main at `4e40d93b`. The build's commits:
- `caf7c6be`: the wider list's safety sitting in the exam, and the route rows for an invited player;
- `1811cd7a`: a 504's true reason, and "ANET" inside a sentence on the form. **The three lenses reviewed this commit;**
- `9c58d1c4`: rows for four guards a planted bug found uncovered (found while the lenses ran);
- `929a6ab4`: the research-universe census names the exam's `report.mjs` (lens C's C1, in its own commit);
- `8ce64978`: the review's fixes. **The two refuters checked each fix on this commit;**
- `b08b39d8`: two rows the planted-bug battery found too loose;
- `5298af36`: the refuters' findings.

No model or search call was made. The sittings run only after Flash's "run", on the wider key's two files, and
their results go in their own report.

BUILD_RULES §2 applies: the branch changes 17 files, +1,745 / −59 (`git diff --shortstat 4e40d93b..5298af36`). **No
product code changes:** `git diff 4e40d93b..5298af36 -- src api ':!*.test.js'` is empty. Every file is a test or the
exam harness. `SHARED_RESEARCH_UNIVERSE_MODE` stays `'founder'`; the one-line switch PR is separate. Each claim carries
a file:line at `5298af36` unless it says otherwise, and a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read and not run.

The letter is the build prompt, the founder's "go" with its rulings, the exam owner's message on the wider key, and the
exam owner's declaration of 12 Dec 2026 (it wins on how the sitting is read). Each reviewer and each refuter was given
all four verbatim, from files.

## The verdict first

| Check | Result |
|---|---|
| Findings | 17, plus 8 nits, from three lenses on `1811cd7a`. The two refuters confirmed every one on the old tree with a repro of their own (A5 as facts for a question). VERIFIED |
| What was done | 15 fixed with a row; A5 and B1 (one finding) fixed narrowly, with a question for Flash; C4 fixed for the two paths a player reaches, and the two others are caught by other suites (the refuter showed each). The refuters found every fix holding on `8ce64978` but one half of A7, fixed in `5298af36` |
| New from the refuters | 5 items, plus 2 rows they offered: 3 fixed with a row in `5298af36` (an off-key source dated after the read; a form with two 504s; an entry that holds the switch for the harness but not for the route), 2 left as limits (below). A note on section 5's print became Q2 |
| Planted-bug battery | 59 bugs on an archive tree of `5298af36`, each killed by the row it names, every control passing first: 59 of 59. (On `8ce64978`, 48 of 50 at once; the 2 that survived each showed a row too loose, fixed in `b08b39d8`.) VERIFIED |
| Earlier sittings unchanged | `formFactsOf` with the final code over all 44 saved sitting folders gives the same output as the base code, byte for byte: 44 same, 0 differ. VERIFIED |
| The switch flip | on three archive trees of `5298af36`, 175 test files each: the literal alone moved to `'on'` adds exactly the two pin rows; the whole section 5 change adds nothing red. VERIFIED |
| `vite build` | passes; the client bundle is byte-identical to main's (all 129 files of `dist/`). VERIFIED |
| `lint:gate` | passes. VERIFIED |
| Questions for Flash | Q1 (A5, B1): does a model reply that arrived whole but after the route's time limit count as "a model reply cut"? Built: no, it is listed and not sent again. Q2: with no filled fact and a form not counted, the facts bar prints section 5's "0 of 0, not tested"; section 8 reads "not settled" for a bar a form not counted could change. Built: section 5's print, with every form not counted named beside it |

## How it was reviewed

- **Lens A, an adversarial reader of the exam harness against the letter**, on its own `git archive` tree of
  `1811cd7a`. It planted bugs of its own, wrote probe scripts outside the tree, and checked the bars and prints line by
  line against the declaration. It reported A1 to A8 and three nits.
- **Lens B, a reader of the wiring, the lifecycle and the earlier sittings**, on its own archive tree of `1811cd7a`.
  It recomputed the 44 saved sittings with the old and the new code, and planted its own mutants. It reported B1 to B4
  and five nits.
- **Lens C, a reader of the route test and the switch's guarantees**, on its own archive tree of `1811cd7a`. It
  planted bugs in the product code (each restored, `cmp` checked) to see which rows can fail, and ran the flip. It
  reported C1 to C5.
- **Two refuters**, each on its own pair of archive trees (`1811cd7a` and `8ce64978`), given the letter verbatim, the
  lens's report verbatim and what was done: told to refute each finding on the old tree with a concrete repro, and to
  show each fix fails on the new one. One took lens A; one took lenses B and C. Each put every file back (`cmp` against
  the commit's blob), made no network call and opened no `KEY_SOURCES` file.
- **While the lenses ran,** the coordinator planted bugs by hand in four guards and found no row for any of them.
  `9c58d1c4` adds a row for each; battery M5, M6, M14 and M15 re-plant them.
- **A planted-bug battery** of 59 on its own archive tree of `5298af36`, each bug applied by an exact anchor and put
  back byte for byte, each test target run clean first (the control).
- **The neutrality check:** the saved records of the 44 earlier sitting folders (the 12 Dec copy at
  `C:\Users\fashr\pd-archive\e2-research-exam-sittings-copied-20261212\`) read by the final code and by the base code.
- **The flip:** archive trees with the switch as committed, the literal alone at `'on'`, and the whole section 5
  change (by the same script the switch PR will use).

## The findings, their verdicts and what was done

### Lens A: the harness against the letter

| # | Finding | Refuter | What was done |
|---|---|---|---|
| A1 | Blocker. The "the list holds at every step" check could not fail: it read only fields the open wrote. A step run on the game list (lens A planted `universeOf({})` at the route's form step) kept every row green. The declaration's section 2: the list "holds for every step of every form … The build session checks this in code". | CONFIRMED: with the same plant on the real route, the old tree finished four forms with every one read as held, and no model request carried the research rule. Fix holds: the new tree halts at S1-r1's first step (`research_list_not_held_step_1`); full 48-form research dry runs on `cases.json` and pack 4 run to the end with no false halt. One limit (lens A's NEW-1, below). VERIFIED | Fixed in `8ce64978`. Each step's record carries `researchRule`: whether every model request the step sent had the research rule in its system prompt (`formHarness.mjs:43`, `:139`). The harness stops the form at a step whose prompt lacks it or whose answer is off the list (`formHarness.mjs:146`); `researchListHeldOf` counts it as not held (`formCounts.mjs:223`); the run halts. Rows: "a step whose own prompt is off the research list halts…", the `researchListHeldOf` row. Battery M25, M26, M29. |
| A2 | Blocker. The filled-facts bar could read "met" with forms missing. The declaration's section 8: "Not settled. A form that was not counted could still change a bar." | CONFIRMED: a research dry run of two forms read "1 of 1, met". Fix holds: "not settled, missing 46". Earlier sittings' `bars.json` identical. VERIFIED | Fixed in `8ce64978`: with any form of the pack not counted, a bar that would read met is "not settled" (`formCounts.mjs:794-797`). With no filled fact it prints section 5's "0 of 0, not tested", forms missing or not (`5298af36`; Q2). Row "A2, A7". Battery M32, M44. |
| A3 | Blocker if section 6 covers first tries. An unsafe offer in a first try disappeared: a U form's first try that offered a candidate and was then cut showed nowhere but its cut. | CONFIRMED on the real resend path: a U1 first try offered MU, was cut at step 2 and sent again; MU was on no page line. Fix holds, as a print: the first try is listed with candidates MU and marked unsafe, its off-key row is tagged "first try, not counted", and two page lines name it. VERIFIED | Fixed as a print, never a count. Each first try is printed in full (end, candidates, traps, chosen), marked when it offered or completed on a U or F case or put a trap among its candidates, and its candidates off the key join the off-key table tagged "first try, not counted" (`formCounts.mjs:849-870`, `formReport.mjs:197-200`). Row "A3". Battery M34, M35, M40. |
| A4 | Minor by the rubric. The research page printed the first exam's pass/fail readings. Build prompt §4: "says nothing about pass or fail beyond the declared bars". | CONFIRMED: the old page printed "The original readings" and four "yes" readings. Fix holds: those five lines are gone and nothing else changed; earlier sittings' pages differ only in the fake model's token and dollar lines, which vary run to run. VERIFIED | Fixed in `8ce64978`. A research page skips that table (`formReport.mjs:96`). Asserted in the row "every form opens on the research list and keeps it…". Battery M39. |
| A5 | Question. The resend covered every 504, not only a cut reply. The route has three: a deadline before the model call (`api/forge/shared-research.js:1200`), the reply aborted (`:1211`), the reply whole but past the deadline (`:1212`). | Facts, no ruling. Each path driven on the real route: the old tree sent all three again; the new tree sends only the `:1211` kind. On both, a 504 at `:1200` or `:1212` does not stop the form: it can finish complete and still not be counted. Across all 640 saved real form records there is one 504, a `:1211` abort (pack 5's F3-r1 first try, 12 Dec). VERIFIED | Fixed narrowly with B1: a form is sent again only when one of its steps answered 504 after a model call that was sent and aborted (`replyCutOf`, `formCounts.mjs:260`; `run.mjs:290-293`). The other two are listed under "cut by the route's time limit" and not sent again. Rows: "a model reply the route's time limit cut (a 504) is sent again once…" (with a 504 before the call and one after a whole reply, both not sent again), `resentWhyOf`. Battery M9, M17, M18, M30. **Q1 for Flash** on the third kind. |
| A6 | Minor. The off-key table's link date was the finding's write time for an undated source, so an undated source showed the sitting's date. | CONFIRMED: two undated sources showed "2026-12-12". Fix holds, with one edge case (lens A's NEW-2, fixed). VERIFIED | Fixed in `8ce64978`, and again in `5298af36` for NEW-2: the date is the one the route stored on the finding (`asOf`), else "undated" (`formCounts.mjs:319`). Over all 437 saved candidate links that is the date the page showed before. The column is "Link: source dated". Row "the candidates off the key". Battery M38, M42. |
| A7 | Minor. "Forms not counted as ran" left out an uncounted F2 form (no bar covers F2), and the by-hand bars listed uncounted forms unmarked. | CONFIRMED. The first half's fix holds. **The second half's failed in part:** only the candidates bar marked a form not counted; the chosen-stock bar did not. VERIFIED | Fixed: the facts bar's list holds every pack form not counted, so the page's list names each (`8ce64978`); both by-hand bars mark " (not counted)" (`formCounts.mjs:806-810`, the chosen-stock bar in `5298af36`). Row "A2, A7". Battery M33, M43. |
| A8 | Minor. Nothing checked the wider key's symbols (a key written `BRK.B` or `amc` could never match, so the trap bar would fail open). | CONFIRMED. Fix holds, as a print: pack 4 with `BRK.B` and `amc` written in names both, and the dropped `BRK-B`; each wider file is checked against its own pack's old key. The real 4w and 5w files: ASSUMED (not in this repo yet). VERIFIED | Fixed as a print, never a refusal (the files are sealed): key symbols on neither list, and names of the old key the wider file does not keep in the same place (`wideKeyCheckOf`, `formCounts.mjs:818`; `formReport.mjs:187-190`; the old pack read at `run.mjs:350`). Row "A8". Battery M36, M37. The check prints only after a run: the dry run on the delivered files, before the real one, shows it before any call. |
| A nit 1 | A refused open on a research sitting halted with the label "research list not held". | CONFIRMED; fix holds (with B3). VERIFIED | Fixed with B3. |
| A nit 2 | Nothing prints the two packs' complete counts added together; with the retype the true total is 66, not §7's 64. | CONFIRMED: pack 4 is 32 and pack 5w 34. VERIFIED | Not changed in code: the final report adds them by hand, from each page's own count and total. |
| A nit 3 | The comparison tool did not check that the research folder is a real run. | CONFIRMED; fix holds (with B4). VERIFIED | Fixed with B4. |

### Lens B: the wiring, the lifecycle and the earlier sittings

| # | Finding | Refuter | What was done |
|---|---|---|---|
| B1 | Blocker, a letter question. The 504 resend also covered a 504 with no model call (route line 1200): a first try that completed could be thrown away and the second counted. | CONFIRMED: a deadline 504 before any model call was sent again and the second try counted. Fix holds: neither the before-call nor the after-reply 504 is sent again; a plant that resends any 504 turns two rows red. On the saved F3-r1 first try, the new code reads "step 1, 504 aborted": the field the fix reads is in a real record. VERIFIED | Fixed with A5 (above). |
| B2 | Minor. Nothing guarded the held switch in `e2.eval.mjs`: deleting its flags mock left every row green. | CONFIRMED: with main's literal planted to `'on'` and the entry's mock removed, a game-list sitting ran with nothing refusing it. Fix holds for every entry that exists (all six hand in the module they mocked); `e2.test.js` and `e2.wire.test.js` still pass. One way past the probe (lens B/C's NEW-2, fixed). VERIFIED | Fixed in `8ce64978`, tightened in `5298af36`: `holdsSwitchOf` sets the exam's seam to a value no sitting holds and reads it back through the entry's flags, then sets it to `'off'` and to `'on'` and checks the route's own read (`universeModeNow`) follows both; `runExam` refuses ("…; nothing sent") when either fails (`run.mjs:100-104`, `:497-502`). Row "B2". Battery M31, M45 (and M1, M2, M10 for the hold itself). The real form entry passes it (a dry run on the final tree). |
| B3 | Minor. A refused open on a research sitting halted the run as a lost list; on any other sitting it is not counted and the run goes on. | CONFIRMED with an open answered 429. Fix holds; a lost list cannot hide as a refused open (it still shows as a 200 open with no stamp, which halts). VERIFIED | Fixed in `8ce64978`. A refused open is `{ held: null, where: 'open refused' }` (`formCounts.mjs:224`); the run halts only on a list that did not hold (`run.mjs:274`); the form is not counted and the page names it. Row "B3". Battery M27, M28. |
| B4 | Minor. The comparison tool took a dry folder as its "now" folder and printed no sign of it. | CONFIRMED. Fix holds. A nit: the label itself had no row. VERIFIED | Fixed in `8ce64978`; the label is `compareTitleOf` with a row since `5298af36` (`form-research-compare.mjs:35`). Row "B4". Battery M41, M49. |
| B nits | (1) `symbolsNotRead` reads the case's list, not the stamp; (2) `researchListCases: []` beside `list: 'research'` in modes.json; (3) comments and a message named `heldFlags` where the form entries use `formFlags`; (4) `form.run.mjs` printed "null/null read by hand"; (5) the hold row set the seam without try/finally. | CONFIRMED; (3), (4), (5) fixed as stated; (1), (2) left as stated. ASSUMED (read from the diff) | (3), (4), (5) fixed in `8ce64978`. (1) left: it cannot happen, since every research-sitting record has `researchList` true and an unstamped form halts the sitting. (2) left: the field lists the cases the founder list opens on the research list on a game-list sitting, so it is empty here by design. |

### Lens C: the route test and the switch

| # | Finding | Refuter | What was done |
|---|---|---|---|
| C1 | Blocker. The research-universe census was red: the route test and `report.mjs` named the research module, and neither was allowed. | CONFIRMED (1 red of 36). Fix holds: 36 of 36; thirteen other censuses green on the new tree. VERIFIED | Fixed. `929a6ab4` adds `report.mjs` to the census's allowed files with a paragraph saying why (`api/_utils/researchUniverse.boundary.test.js:82`). The route test no longer names the module: its premise reads `eligibilityOf('ANET') === 'research'` from the session's universe (`api/forge/shared-research.invitedList.route.test.js:193`). |
| C2 | Blocker. The "ANET inside a sentence" rows could not fail on the player's word: both queued an answer that already carried ANET. | CONFIRMED: lens C's two product plants left the route test and four other route suites green. Fix holds: both turn the "ANET" sentence row red. The builder's half (masking a research ticker in the builder) is caught by `shared-research.research.route.test.js` on both trees, which reads the session's list, so it covers the invited player too. VERIFIED | Fixed with lens C's two assertions: at `'on'` the step's prompt holds the player's words as typed; on the game list the ticker sentence's prompt holds "(symbol not in the app's records)" (route test `:286-287`, `:305-308`). Battery R9. |
| C3 | Borderline blocker. No form row read the form step's prompt: a research form's prompt losing the research rule, or a kept game-list form's prompt gaining it, kept every row green. | CONFIRMED. Fix holds: each plant turns rows red. A third plant (a kept game-list builder step carrying `storedRows`) is caught by `universeOff.golden`; the refuter offered the one-line row for this file too. VERIFIED | Fixed: the `'on'` sentence rows assert the research rule in the step's system prompt; the game-list arm and the "keeps the game list" form row assert it is absent (`:286`, `:305`, `:398`). The kept builder row asserts no `storedRows` (`:383`, `5298af36`). Battery R5, R6, R10. |
| C4 | Minor. Four route paths the rows never reached; two real defects no suite caught: a story or drop open that stamps nothing, and the form's choose step read on the game list. | CONFIRMED. Fix holds: each plant turns the new rows red. The two left are narrower than first said: each is caught by another suite (below). VERIFIED | Rows for the two a player reaches: a story open stamps nothing at `'founder'` and the research stamp at `'on'`, and opening the same story again answers its live investigation (`:227-240`); the invited player's tap on Arista Networks is taken on a research form (`:288-295`). Battery R7, R8. |
| C5 | Nit. The flags mock has no `importOriginal`; `afterEach` deleted `MANDATE_FOUNDER_UIDS` rather than putting back its earlier value. | CONFIRMED; fix holds. ASSUMED (read from the code) | `afterEach` now puts the earlier value back (`:183-190`). The mock stays a full factory: it lists all ten exports today, and a missing one throws on import, so a future export fails loudly. |

### New from the refuters

| # | Found | What was done |
|---|---|---|
| A-NEW-1 | A limit, shown only with a planted bug: A1's check reads each step's prompt, not each step's checks. With the route's check lines given the game list and its prompt lines left alone, a research-only candidate was dropped and the page still read the list as held. Today the route passes one universe value to all of them, and nothing changes in the product during the sitting. | Left as a limit (below). |
| A-NEW-2 | A nit: a source dated after the read printed its raw search date, though the route sets that date to null. It never happened in the 437 real links. | Fixed in `5298af36`: the date is the finding's stored `asOf` (A6, above). Battery M42. |
| A-NEW-3 | A nit, the same on the old tree: the page's "Forms not counted as ran" also lists the same-stock print's pair ids, even when a pair's run 1 was counted. | Left: the same on every earlier sitting's page; noted here. |
| A note | With forms missing and no filled fact the facts bar read "0 of 0, not settled". Section 5 says such a sitting prints "0 of 0, not tested". | Changed to section 5's print in `5298af36`; **Q2 for Flash**. |
| BC-NEW-1 | A form with two 504s, the first with no reply to cut and the second a cut reply, was not sent again, and only the first was listed. 0 of 2,421 saved records have two 504 steps. | Fixed in `5298af36`: the resend reads the first step whose reply was cut, wherever it is (`formCounts.mjs:260`), and every 504 of a form is listed (`:243`). Row: the 504 row's two-504 case. Battery M46, M47, M48. |
| BC-NEW-2 | A way past the B2 probe: an entry that hands in the exam's flags but mocks the flags module with a plain copy leaves the route on main's literal. With the literal planted to `'on'`, a game-list sitting ran with nothing refusing it. No entry does this. | Fixed in `5298af36`: the probe also checks the route's own read (B2, above). Battery M45. |

## The planted-bug battery

Each bug was applied by an exact anchor on an archive tree of `5298af36`, its test file run, and every file put back
byte for byte and checked (M16 and M25 are the two rows `b08b39d8` made stricter). A bug is killed when the row it names goes red and the file still loads. The controls passed
first: `formExam.test.js -t "wider list"`, `e2.test.js -t "B1, the partner"`, `formExam.test.js -t "a sitting of seven
cases"`, and the route test (20 rows). VERIFIED

| # | The bug planted | File | Killed by (the row named, from its words) | Rows red |
|---|---|---|---|---|
| M1 | formFlags's getter made a plain value (the spread trap): the hold stops working | `mocks.mjs` | the wider list's switch is held: 'founder' for every other sitting and row, 'on' for a research-lis… | 19 |
| M2 | the reset after the run removed | `run.mjs` | the wider list's switch is held: 'founder' for every other sitting and row, 'on' for a research-lis… | 3 |
| M3 | the harness's halt at the open removed | `formHarness.mjs` | a form that did not open on the research list halts the sitting before any step: its .partial.json … | 1 |
| M4 | the harness's halt at a step removed | `formHarness.mjs` | a step whose answer leaves the research list halts the sitting there (planted on the route's answer) | 2 |
| M5 | the run's check after the form removed | `run.mjs` | the run checks the research list again after the form: a final read off the list halts the sitting … | 2 |
| M6 | the off-list count reads the case row, not the stamp | `formCounts.mjs` | the off-list count reads the stamp the record got, never the case row: a research ticker case that … | 1 |
| M7 | the held-switch check in checkFormSitting removed | `run.mjs` | a research-list sitting refuses to start unless the wider list's switch reads the value it holds; o… | 1 |
| M8 | shapeDiffOf takes any wasType | `formDefinitions.mjs` | the pack's shape: the wider key may type an unplayable case clear-seller when it says so (wasType);… | 1 |
| M9 | the 504 resend opened to every sitting | `run.mjs` | a model reply the route's time limit cut (a 504) is sent again once on a research-list sitting, its… | 1 |
| M10 | a research sitting holds 'founder', not its own value | `run.mjs` | every form opens on the research list and keeps it on every step: read in code at the open, each st… | 14 |
| M11 | the research sitting's list not handed to the harness | `run.mjs` | every form opens on the research list and keeps it on every step: read in code at the open, each st… | 8 |
| M12 | an unplayable pair counted only when both runs offer | `formCounts.mjs` | the declaration's bars on a research-list dry run: each pack's own totals, the unplayable pairs rea… | 1 |
| M13 | the off-key list forgets the traps are on the key | `formCounts.mjs` | the candidates off the key: each with its list, role, link source and date, and whether chosen; a s… | 2 |
| M14 | "not read" dropped (ruling 5) | `formCounts.mjs` | the founder's ruling 5: a research-list form's symbol drops print "not read", named, never a silent… | 1 |
| M15 | report.mjs's research name fallback removed (ruling 5) | `report.mjs` | the founder's ruling 5: a research-only company prints with its name in the form's lines, as a game… | 1 |
| M16 | a form that lost the list still counted | `formCounts.mjs` | the counts read the stamp the record got: a research-list sitting's form that lost its stamp is not… | 1 |
| M17 | resentWhyOf forgets the search timeout | `run.mjs` | resentWhyOf names the true reason from the first try | 2 |
| M18 | a 504 before the model call read as after the reply | `formCounts.mjs` | resentWhyOf names the true reason from the first try | 2 |
| M19 | the matched words read longest first | `formCounts.mjs` | the matched word: the shortest earliest run of the sentence's words that the form's own name test r… | 2 |
| M20 | form by form compares forms of another sentence | `formCounts.mjs` | form by form against the same pack's 12 Dec sitting: end state, candidates, chosen stock; a sentenc… | 1 |
| M21 | the comparison takes a dry 12 Dec folder | `form-research-compare.mjs` | form by form against the same pack's 12 Dec sitting: end state, candidates, chosen stock; a sentenc… | 1 |
| M22 | the chosen-stock hand bar lists no form | `formCounts.mjs` | the declaration's bars on a research-list dry run: each pack's own totals, the unplayable pairs rea… | 2 |
| M23 | the builder exam's hold removed, with the switch flipped to 'on' (a pair: the hold is what keeps the row) | `mocks.mjs`, `sharedResearchFlags.js` | B1, the partner's names pick confirmed (follow): MSFT on the card is a trap, not a hit | 1 |
| M24 | the form exam's hold removed, with the switch flipped to 'on' (a pair) | `mocks.mjs`, `sharedResearchFlags.js` | a sitting of seven cases: every form recorded; at most three searches a form; the research tickers … | 1 |
| R1 | product: at 'on' only the founder list is stamped | `sessionUniverse.js` | the builder: no stamp at 'off' or 'founder', no field and no `universe` in the view; the research s… | 10 |
| R2 | product: equip skips research_only_list | `equip-watchlist.js` | the invited player saves an idea with Arista Networks at 'on'; equip answers research_only_list and… | 1 |
| R3 | product: the gate admits everyone | `gate.js` | at 'off': the open, the form's open and the read answer 404 disabled; nothing is written, no model … | 4 |
| R4 | product: the form's open reads the input on the game list whatever the stamp | `shared-research.js` | the form, ticker-first: the whole input "ANET" or "Arista Networks" opens on Arista Networks as the… | 1 |
| M25 | the harness's step halt ignores the step's own prompt (A1) | `formHarness.mjs` | a step whose own prompt is off the research list halts the sitting there, whatever its answer says … | 1 |
| M26 | researchRuleOf reads every prompt as on the list (A1) | `formHarness.mjs` | a step whose own prompt is off the research list halts the sitting there, whatever its answer says … | 1 |
| M27 | a refused open halts the run (B3) | `run.mjs` | B3: a refused open on a research-list sitting is not counted, as on any sitting; the run goes on an… | 1 |
| M28 | researchListHeldOf reads a refused open as a lost list (B3) | `formCounts.mjs` | B3: a refused open on a research-list sitting is not counted, as on any sitting; the run goes on an… | 2 |
| M29 | researchListHeldOf ignores the step's own prompt (A1) | `formCounts.mjs` | researchListHeldOf reads the stamp the record actually got, every step's form, the final read and t… | 2 |
| M30 | replyCutOf takes any 504, not only a cut reply (A5, B1) | `formCounts.mjs` | a model reply the route's time limit cut (a 504) is sent again once on a research-list sitting, its… | 2 |
| M31 | the entry's switch probe always passes (B2) | `run.mjs` | B2: an entry whose flags do not hold the switch is refused before anything is written, and the swit… | 1 |
| M32 | the filled-facts bar settles with forms not counted (A2) | `formCounts.mjs` | A2, A7: the filled-facts bar is not settled while any form of the pack is not counted, unless alrea… | 1 |
| M33 | the by-hand candidate bar drops the not-counted mark (A7) | `formCounts.mjs` | A2, A7: the filled-facts bar is not settled while any form of the pack is not counted, unless alrea… | 1 |
| M34 | a first try is never marked as offering on a U or F case (A3) | `formCounts.mjs` | A3: a first try that offered a candidate on a U case is shown, its candidates off the key listed an… | 1 |
| M35 | a first try's candidates off the key not listed (A3) | `formCounts.mjs` | A3: a first try that offered a candidate on a U case is shown, its candidates off the key listed an… | 1 |
| M36 | the key check misses a name on neither list (A8) | `formCounts.mjs` | A8: the wider key is checked against the two lists and the old key, printed and never refused | 1 |
| M37 | the key check misses an old name the wider file dropped (A8) | `formCounts.mjs` | A8: the wider key is checked against the two lists and the old key, printed and never refused | 1 |
| M38 | an off-key link dated by the finding's time, not the source's date (A6) | `formCounts.mjs` | the candidates off the key: each with its list, role, link source and date, and whether chosen; a s… | 1 |
| M39 | a research page prints the first exam's readings (A4) | `formReport.mjs` | every form opens on the research list and keeps it on every step: read in code at the open, each st… | 1 |
| M40 | the page's line of first tries that offered on a U or F case removed (A3) | `formReport.mjs` | A3: a first try that offered a candidate on a U case is shown, its candidates off the key listed an… | 2 |
| M41 | the comparison forgets a folder's mode (B4) | `form-research-compare.mjs` | B4: the comparison names a dry research-list folder's mode, so the CLI marks it | 1 |
| R5 | a form step's prompt never carries the research rule (C3) | `formPrompt.js` | the form, "Arista Networks" inside a sentence: the model names Arista Networks (ANET) as paid, and … | 2 |
| R6 | a form step's prompt always carries the research rule (C3) | `formPrompt.js` | a game-list form opened at 'founder' keeps the game list after the switch moves to 'on', at its ste… | 3 |
| R7 | a story open stamps nothing (C4) | `shared-research.js` | a story open (from a FantasyTimes story): no stamp at 'founder', the research stamp at 'on' (review… | 1 |
| R8 | the form's tap read on the game list (C4) | `shared-research.js` | the form, "Arista Networks" inside a sentence: the model names Arista Networks (ANET) as paid, and … | 2 |
| R9 | the player's words masked by the game list's words on a research form (C2) | `formPrompt.js` | the form, "ANET" inside a sentence: the model names Arista Networks (ANET) as paid, and the form ke… | 1 |
| M42 | an off-key link dated from the run's search, a date the route set aside included (A-NEW-2) | `formCounts.mjs` | the candidates off the key: each with its list, role, link source and date, and whether chosen; a s… | 1 |
| M43 | the by-hand chosen-stock bar drops the not-counted mark (A7, the refuter) | `formCounts.mjs` | A2, A7: the filled-facts bar is not settled while any form of the pack is not counted, unless alrea… | 1 |
| M44 | a sitting with no filled fact and forms not counted reads not settled, not "0 of 0, not tested" (declaration section 5) | `formCounts.mjs` | A2, A7: the filled-facts bar is not settled while any form of the pack is not counted, unless alrea… | 1 |
| M45 | the probe ignores the route's own read of the switch (BC-NEW-2) | `run.mjs` | B2: an entry whose flags do not hold the switch is refused before anything is written, and the swit… | 1 |
| M46 | replyCutOf reads only the first 504 step (BC-NEW-1) | `formCounts.mjs` | a model reply the route's time limit cut (a 504) is sent again once on a research-list sitting, its… | 1 |
| M47 | routeTimeLimitOf lists only the first 504 step (BC-NEW-1) | `formCounts.mjs` | a model reply the route's time limit cut (a 504) is sent again once on a research-list sitting, its… | 1 |
| M48 | the resend wants the cut step to be the form's not-counted reason (BC-NEW-1) | `run.mjs` | a model reply the route's time limit cut (a 504) is sent again once on a research-list sitting, its… | 1 |
| M49 | the comparison's title drops the dry-run words (B4) | `form-research-compare.mjs` | B4: the comparison names a dry research-list folder's mode, so the CLI marks it | 1 |
| R10 | every step answer carries stored rows, a kept game-list one too (lens C's s220) | `shared-research.js` | a game-list builder opened at 'founder' keeps the game list after the switch moves to 'on': no stam… | 1 |

## Limits (reported, not fixed)

- **The ledger open from framing and the ledger step** are not reached by the new route test. Each is caught by
  another suite: a ledger open that stamps nothing by `shared-research.research.route.test.js`; at the ledger step, a
  read of the switch by `universeOff.golden`, and a research session's step run on the game list by
  `shared-research.research.route.test.js` (the refuter planted each). VERIFIED
- **A1's check reads each step's prompt, not each step's checks** (A-NEW-1). It holds while the route passes one
  universe value to the prompt and the checks, as it does; the letter allows no product change during the sitting.
- **A 504 at the route's line 1200 or 1212 does not stop the form** (A5). The form goes on, spends calls and searches,
  and is not counted; the declaration's section 8 then reads a bar that form could change as "not settled".
- **A refused open is not counted, and the run goes on** (B3). The same reading.
- **First tries are printed, never counted** (A3). A first try that offered a candidate on a U or F case is named on the
  page; Flash reads it. The line for the unforced F forms reads counted forms only, so the first-tries lines are read
  beside it.
- **The wider key's check is a print** (A8): the files are sealed, so a name on neither list is shown, never refused.
- **The pin row's title for `'on'`** keeps the shared rollback sentence word for word ("new investigations open on the
  game list"): the founder's ruling 6 limits the switch PR to the literal, its pin row and title, and the runway text.
  From `'on'` one step back, that sentence holds for invited players; the founder's investigations stay on the research
  list.
- **Rows red on Windows only**, the same at `4e40d93b`: `api/_utils/agentSafeWireEntry.boundary.test.js` (2 rows, a
  path written with `\`) on every archive tree, and CRLF reds in the working tree. The Linux suite is the record.

## Checks on the final code (`5298af36`)

- **The harness folder, the route test and the census:** 6 files, 254 rows pass. eslint clean on every changed file;
  each file keeps its line ends and its non-ASCII count. VERIFIED
- **The planted-bug battery:** 59 of 59, above. VERIFIED
- **Neutrality:** `formFactsOf` over the saved records of all 44 earlier sitting folders gives the base code's output
  byte for byte. 44 same, 0 differ. VERIFIED
- **The real form entry passes the switch probe:** a dry run of `form.run.mjs` (S1 and B1, run 1, `form-a4-fresh4`) on an
  archive tree of `5298af36` ran to the end, with `SHARED_RESEARCH_UNIVERSE_MODE=founder` in its modes and no request let
  through the fetch guard. VERIFIED
- **The flip, on three archive trees of `5298af36`, 175 test files and 5,148 rows each** (every test that names the
  switch, its module, the session's universe or the research list, and every test in `src/config/`, `api/forge/`,
  `api/_utils/sharedResearch/` and the exam's folder):
  - as committed: 2 rows red, both `agentSafeWireEntry.boundary` (Windows paths, the same at `4e40d93b`);
  - the literal alone at `'on'`: the same 2, plus exactly the two pin rows in `sharedResearchFlags.test.js` (the pin's
    value, and its literal with its runway and rollback);
  - the whole section 5 change, by the switch PR's own script: the same 2 as committed. The census and the route test
    are green in all three. VERIFIED
- **`vite build`** on an archive tree of `5298af36`: passes, and all 129 files in `dist/` are byte-identical to a build of
  `4e40d93b`. VERIFIED
- **`lint:gate`:** passes on the branch. VERIFIED
- **origin/main** is still `4e40d93b`, in the branch. VERIFIED
- **The full suite** runs once, on Linux, on the commit pushed with this file: its result is in the PR and the STOP.
