# Beta task 5.3, the fact sheet: the review record

Date: Tuesday 22 Dec 2026, US Central. Branch `claude/fact-sheet`. The build record is `docs/audits/20261223_FACT_SHEET_BUILD.md`.

Every reviewer was a fresh session on Sonnet 5.6. None had written the code, and each had the build prompt word for word. Each worked
on its own `git archive` copy of a named commit. None touched the branch, a database or the network. A finding is SERIOUS when a wrong or misleading fact could
reach a reader, when a rule of the prompt is broken, or when data the jobs can store would stop the sheet.

| Round | On | Who | Found |
|---|---|---|---|
| 1 | `5ef3b2f42`, the first build | A, the prompt line by line. B, the fence, the plan and leaks. C, the tests, with planted bugs | A and B: 17 in all, six of them serious. C: 12, six of them serious, all gaps in tests or the guard |
| 2 | `4f140f04e`, with round 1's fixes | D, a refuter: each finding and each fix. E, a cold read of everything | D: every finding confirmed, each fix right for the case it was made for, and 6 new, three of them serious. E: 17, three of them serious, one the same as D's |
| 3 | `5b1a0cc7d`, with round 2's fixes | F, a fresh pass on everything. G, the tests again, with its own planted bugs | F: 5, one of them serious. G: 15 missing tests, three of them serious; no wrong fact in the code |
| 4 | `94618ad6c`, the final code | H, a fresh pass on everything | Nothing serious. 8 small points, seven of them about what the records say |
| After | The older trees and the final one | I and J, refuters: every finding from round 1's tests to round 4 | 61 of 68 stood, 7 fell. Nothing new that is serious; one small missing test |

## Round 1: A and B

| Id | Grade | Finding | Done |
|---|---|---|---|
| R1 | SERIOUS | A plan written again after the night: some of its wakes were not found, so "a check is owed" had the wrong first night and reasons | Fixed: first said as not known, then (round 2) every check date's wake is looked for, so none is lost |
| R2 | SERIOUS | A stop in the small hours after the night, before the night's own run, turned "owed" into a known "no" | Fixed: a wake withdrawn on the night because its plan ended was open on it |
| R3 | SERIOUS | A later run that wrote its wakes and was cut off before its night made a false "no" | Fixed: the same wakes are looked for whatever has happened since |
| R4 | SERIOUS | A heads-up made, withdrawn and made again after the night changed the night's answer | Fixed |
| R5 | MINOR | A plan written again before the night and stopped after it loses its next check | Kept as a named limit: nothing stored says when it was set |
| R6 | SERIOUS | The archetype may not see whose report a plan waits on, but could work it out from the id of the wake in `from` | Fixed: a wake is named by its collection only |
| R7 | MINOR | Another plan's broken wake made this plan's answer "not known" | Fixed |
| R8 | MINOR | A wake with no reason stopped the whole sheet | Fixed: it is said as unreadable |
| R9 | MINOR | The form's read of the schedule starts the day after it was made, so the reason said too much | Fixed: the words |
| R10 | MINOR | A peer's report on a closed day before the plan's first session was never looked for | Fixed |
| R11 | SERIOUS | The next report date passed over the answers kept in the facts of every wake | Fixed |
| R12 | MINOR | On a split's night task 5.1's own move is a number beside a null one | Kept: section 2 says copied. It is a question for the plan thread |
| R13 | MINOR | A known split was given the reason "splits unknown" | Fixed |
| R14 | MINOR | Two other stored places hold report dates | Kept, and named in the build record §4 |
| R15 | MINOR | "One of the 228" was said of nights before that list last changed | Fixed: known only from that day, which a test pins |
| R16 | MINOR | `read` gave this code's versions, not the documents' | Fixed |
| R17 | MINOR | `splitAnswersUnknown` is not in the prompt's table | Kept, and named in the build record §4 |

## Round 1: C, the tests

It planted 66 bugs in the code: 37 were caught and 29 lived, some of them equal to the right code. It planted 5 in what the import guard should
stop, and none was caught. By the time it reported, the code had moved on. Each gap was checked against the newer code:

| What no test held | Done |
|---|---|
| A peer's report date shown as the stock's | A row |
| A "not trusted" date that is the night, or the window's first session | A row, on four nights |
| A write, a delete, a renamed writer, a store read under another name, the clock read through `Intl` | The guard now pins the names `reader.js` imports, bans the writing calls by the parser, and lets no other file wait for anything |
| A closed wake that is broken | Rows (with round 2) |
| A night in January 2027 | Two rows, across the turn of the year |
| The nearer of two report dates | A row |
| The order of splits and of wakes | Two rows |
| Both reads of the schedule made on one day | A row |
| A plan written again and then stopped | A row |
| The error for a fact dated after the night | A row |
| Smaller edges: a split on the first session kept, peers named only in `known`, a read that ends on the night | A row each |
| The practice run's plant had no control | It has three now, and ends with an error when a check fails |

## Round 2: D and E

| Id | Grade | Finding | Done |
|---|---|---|---|
| E1 | SERIOUS | In the days after a report, the reason said the schedule "listed no report", though it had listed the one just past | Fixed: `no_report_ahead` |
| E2 | SERIOUS | An open wake with no opening read as a known "no" | Fixed: unreadable |
| D1, E3 | SERIOUS | A heads-up made again twice: the second time writes over the read the first one kept, and a past night's report date changed | Fixed: that place is not read |
| D2, E5 | SERIOUS | The plan's check date moved: the wake of the old date was no longer looked for, and the newer report date it held was lost | Fixed: a check date's wake is looked for on every day since the plan was followed |
| D3, E8 | SERIOUS by D, MINOR by E | A check closed for the night itself: the night's sheet said "owed" before it and "not owed" after it | Kept: "check pending" is read as still pending. It is a question for the plan thread (build record §10) |
| D4 | MINOR | A request pushed out of its record of ten, with its wake still open, can make `since` too late | Kept as a named limit. It takes ten later answers, and that wake still open on the night asked for |
| D5 | MINOR | The job's very first run, cut off: a later night changed that night's sheet | Fixed |
| D6, E13 | MINOR | "No stored document holds it" is too wide | Fixed: "the sheet reads" |
| E4 | MINOR | A closed wake with no closing stopped the whole sheet | Fixed: unreadable |
| E6 | MINOR | The sector fund could come from another stock's risk facts | Fixed |
| E7 | MINOR | A wake open since before the night says "owed" though the night's own run is not finished | Kept: it was owed. That its reasons may not be all of them is a named limit |
| E9 | MINOR | One broken bar or risk fact stops that stock's sheet | Kept as a named limit: an error is better than a guess |
| E10 | MINOR | A volume of 0 is "not known" | Kept: task 5.1's own rule |
| E11 | MINOR | The same as R12 | Kept, a question |
| E12 | MINOR | A "not trusted" date is shown on a night before that list was made | Kept: the prompt has the list decide, and it guards the night's own prices |
| E14 | MINOR | The practice script said it planted a later night. It plants a bar and a split | Fixed: the words |
| E15 | MINOR | No test held the list of refusals | A row |
| E16 | MINOR | `read` does not carry the plan's own version number or the wakes' | Kept, and listed (build record §4): the plan's number changes with a later write. The wakes' would not, and is left out |
| E17 | MINOR | The wakes' reader reads all of that player's open wakes | Kept: they are that one player's, and no other plan's reaches the sheet |

E also worked out the stock part by itself, from the raw documents, for 600 random nights and stocks with gaps, splits, late starts and unanswered nights: no
difference from the sheet. D ran 700 random histories of the wake job; what differed is D3, D5 and nights that rightly became "not known".

## Round 3: F and G

| Id | Grade | Finding | Done |
|---|---|---|---|
| F1 | SERIOUS | A plan followed long after its form's check date had passed. The job opens a wake for that old date, but the sheet looked only at days from the follow on. Once the wake was closed, "a check is owed" turned to a known "no", and the report date it held was lost. Round 2's own fix had brought this in | Fixed: the form's own check date, which never changes, and the plan's are looked for by name |
| F2 | MINOR | For a plan followed on a Saturday, Monday's sheet said it "was followed on the night itself" | Fixed: the reason's words |
| F3 | MINOR | A report before the open on the night itself is still given as the next one | Kept as a named limit: two of the three places that hold the dates keep no time of day |
| F4 | MINOR | The limit about ten requests was told too mildly | Fixed in the build record |
| F5 | MINOR | Figures were still to be filled in | Filled |

F worked out the plan part by itself for 500 plans and nights, and the next check and health for 90: no difference. It also ran 1,536 random nights as built
that night against the same built later: no difference.

G planted 152 bugs of its own, on every function. The tests caught 123 and let 29 live: 14 make no difference for anything the jobs store,
and 15 were gaps. Each of the 15 has a row now, and each is among the builder's planted bugs. The three serious ones: the next check of a plan
followed on the night itself; a weekend follow read on the Monday; and the range across a split on the night. The code was right in all three.

## Round 4: H

**Nothing serious.** It ran the folder's tests (188 pass), the calls in the build record's §9 as they are written, and 60 random plans through the wake job: 147
wakes made, none that the sheet would not look for.

| Id | Grade | Finding | Done |
|---|---|---|---|
| H1 | MINOR | Between checks, a report date the job read anew is kept nowhere, so the form's older one is shown, with its age. The records did not say so | Named as a limit |
| H2 | MINOR | "Owed on the night all the same" holds for a check owed since an earlier night, not for one first due that night | The sentence and a test's title say so |
| H3 | MINOR | The limit about ten requests was still told too mildly | Fixed in the build record |
| H4 | MINOR | A broken open wake that names no plan makes the owed check "not known", yet a report date it holds can be shown | Named as a limit: no job writes one. The code was left as reviewed |
| H5 | MINOR | The job keeps its answers in more places than the two the record named | Fixed in the build record, with why the others are left out |
| H6 | MINOR | The steps to fill the plan's empty slot would fail as written | Fixed in the build record |
| H7 | MINOR | The reader asks for all of that player's open wakes, and the record did not list it as a difference | Listed (build record §4) |
| H8 | MINOR | A "not trusted" span is cut at the night without saying so | Said in the build record §2 |

After this pass only tests and the two records changed.

## The refuters

BUILD_RULES asks that every finding go to a reviewer told to refute it. D did that for R1 to R17: all 17 stood. Two more fresh sessions did it for
the rest, most of them by running the case on the older tree and on the final one, some by reading only.

| Who | Findings | Stood | Fell |
|---|---|---|---|
| D | R1 to R17 | 17 | 0 |
| I | The 32 of D, E, F and H, with those two sessions both found counted once | 32 | 0 |
| J | The 21 of C's report, taken line by line, and G's 15 | 29 | 7 |

**What fell.** Each planted change lives, but nothing the jobs store today can show it: the order of wakes (the reader sorts their ids first); a plan
written exactly twice; peers named only in `known`; a sector fund taken from another night's risk facts; a cut tested only for the archetype;
a wake made again after its plan ended; and a next check with no rule. Four of the seven have a row all the same, and the code of a fifth is gone.

**Grades they changed.** I holds E2 to be MINOR: only a damaged wake shows it. J holds that a plan followed on the night itself would lose its health
through G's gap, so it was easier to reach than G said.

**What they made right.** I found four of these records' statements wrong or short (D4, E7, E16, and a heads-up made again, build record §8), now
corrected. J found one new gap, MINOR: no test had two unanswered nights, so a list cut to its first would have passed. The row has two now, and
two missing sessions. Both cuts were planted, and both are caught.

**Left as it is.** J could not prove that one of G's 14 harmless survivors is harmless. If a night's run is cut off and run again, and the vendor gives another
date the second time, two reads of one day disagree, and the sheet gives the nearer date. Neither refuter found anything new that is serious.

## The builder's planted bugs

Each is planted alone in a throwaway copy, the folder's tests run, and the file is put back. "Caught" means a test failed because of it.

| On | Planted | Caught | Not caught |
|---|---|---|---|
| `5ef3b2f42` | 86 | 83 | 3, each a missing test. Each has one now |
| `4f140f04e` | 111 | 109 | 2, each a missing test. Each has one now |
| `5b1a0cc7d` | 137 | 137 | none |
| `94618ad6c`, the final code | 154 | 154 | none |

## The random run

320 random histories of the wake job on the final code, 5,395 nights, each night's sheet as built that night against the same night built again at the end.
No report date changed, and the owed check changed only where the night's own check had closed the wake. As a control, 15 histories on
the older `4f140f04e` found 11 changed report dates, and 163 answers to "is a check owed" that turned to "not known" on nights no check had closed. The first form of the
run had no plan followed after its form's check date, which is why it missed F1. It has them now.

## The rulings' changes (22 Dec 2026)

The plan thread's six rulings are in the build record, §11. Three changed the code (`63ffcea23`): the tier's word on no cut sheet, the two lists of 120 moves off the sheet,
and the empty slots on no cut sheet. One fresh session on Sonnet 5.6, K, read only that diff, with the rulings word for word, and ran it on a stock with and without a plan and on two
funds, each with full, missing and short risk facts, for all three readers.

**Nothing serious.** Its small points:

| Id | Grade | Finding | Done |
|---|---|---|---|
| K1 | MINOR | The model's header still said a risk fact is there exactly as stored | Fixed |
| K2 | MINOR | No row for the tier's limits on a fund's sheet, one with no plan, or one whose risk facts are short or give no tier. Four planted bugs lived | A row, on all of them |
| K3 | MINOR | No row for the two lists on a fund's sheet, or beside a move restated across a split. Two lived | Added to a row |
| K4 | MINOR | No row that a cut is frozen all the way down, or that a stored sheet is left as it was. Three lived | In K2's row |
| K5 | MINOR | The rule for an old empty slot was held for the stock part only. One lived | Added to a row, for the plan part |
| K6 | MINOR | A filter in the builder no longer did anything | Taken out |

**Planted bugs:** 24 by the builder on `63ffcea23`, all caught. Then those and K's ten on `9c815a8bb`: 34, all caught. The prompt for these changes asks for one reviewer, so
no refuter was sent after K's points. K2 to K5 were shown by running; K1 and K6 are plain to read.
