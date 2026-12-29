# Plain plan ideas, Part B: review record

Branch `claude/plain-plan-lines`, code at `cf7fa041c`. Reviewed Dec 28, 2026 (US Central). The build has [its own page](20261228_PLAIN_PLAN_IDEAS_PART_B_BUILD.md).

## 1. Verdict

| Question | Answer |
|---|---|
| How much review? | Twelve rounds. 32 fresh readers, each on its own `git archive` copy, read-only; every finding went to a fresh checker asked to refute it. |
| How many findings? | 205, by the readers' own grades: 21 HIGH, 60 MEDIUM, 124 LOW. |
| How many held? | 201 CONFIRMED, 4 REFUTED (LA-3, LF-14, LP-5, LT-3). Counted by one script from the saved reports and verdicts; no finding is without a verdict. |
| Did any finding touch the money, the go, the fill step or what is stored today? | The first round found the stage's writes had no time limit and a reservation's answer could be lost; both were fixed in that round. From the fourth round on, nothing in the money, the go or what is stored. No finding in any round touched the fill step. |
| What were most findings about? | The number rule: how a figure's unit, sign and money are read. Each fix was the next round's regression risk, so the rounds went on until a round asked only for what the last fixes broke found no line wrongly passed. |
| How did it end? | Round 10: one reader, four findings, one HIGH (a line wrongly passed), fixed. Round 11: one reader, three findings, **no line wrongly passed**; all three are good lines wrongly refused, kept as stated limits and pinned by rows. No code changed after round 10's commit but comments and test rows. Then the first stop. **Round 12** read the last commits, made from the page of Dec 28 (the three rule changes and the exam harness's commit): one reader, six findings (two HIGH, one MEDIUM, three LOW), all six confirmed by a fresh checker. **The two HIGH ones can let a wrong amount of money be read. Both are what the letters say, so no code was changed: they are questions for the exam's owner now.** Three are stated limits with rows of their own; the last was a comment's count and is corrected. |
| What stays open? | **Three questions for the exam's owner, to settle before the held-out pass** (the build record's section 13.4): MF-1, MF-3, and one of the builder's own about the other places the rule leaves unread. In each a wrong amount of money can be read. On MF-1 and MF-3 what is built is what the letters say. The other findings kept on purpose are in section 4, each named, with the answer of Dec 28 where one was given. **All three were answered that evening. The answers, what was built on them and round 13 (one reader, five findings, all confirmed) are in the build record's section 17; the counts on this page stop at round 12.** |

## 2. How it was done

- **Isolation.** Every reader and every checker got its own extraction of `git archive <commit> -- . ':(exclude)scripts/experiments'`, a list of the files to read, and the go's letter word for word. In round 12 the copies held one folder more, the exam harness's own, by the names of its committed files (section 6). They were read-only on git, were told to walk no folder, and were forbidden the built-in advisor by name.
- **Readers:** Sonnet 5.6, fresh in every round. **Checkers:** fresh too, one per reader, given the reader's report and the code, and asked to refute each finding. A checker started as soon as its reader finished.
- **Counts** are by the readers' own grades and the checkers' own verdicts, taken from the saved reports by a script. Where a checker graded a finding differently from its reader, the reader's grade is the one counted.
- **Fixes** were made after each round, with rows that fail on the code before the fix, and the next round read the fixes.
- **Mutation check.** The planted bugs of every round that still fit the code were run again on the last commit before the first stop that changes behaviour; the last commits have their own, and the 260 earlier ones of the five rule files that still fit were run again on the final code: 258 caught; the other two are the two already shown to change nothing (the build record's section 11).
- **Build.** An explicit production build ran on the final head in Linux (the build record's section 12).

## 3. The rounds

| Round | Read at | Readers | Asked for | Findings | HIGH | MEDIUM | LOW | CONFIRMED | REFUTED | Answered in |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `a1fc77a71` | LA, LB, LC, LD, LE, LF | Six lenses: prompts, logs and the event record; what is stored; a refused or missing line; what a player reads; the spend record and the cap; the tool | 48 | 4 | 14 | 30 | 46 | 2 (LA-3, LF-14) | `276bf3606` |
| 2 | `276bf3606` | LG, LH, LI | The first round's fixes: the number rule, the stage, the tool | 19 | 2 | 5 | 12 | 19 | 0 | `793001140` |
| 3 | `793001140` | LJ, LK, LL | The second round's fixes: the number rule, the stage, the tool | 23 | 3 | 7 | 13 | 23 | 0 | `a02c4f5d8` |
| 4 | `a02c4f5d8` | LM, LN | The third round's fixes: the number rule, the tool | 19 | 4 | 4 | 11 | 19 | 0 | `261b743dd` |
| 5 | `261b743dd` | LO, LP, LQ | The fourth round's fixes: the number rule (two readers), the tool | 18 | 2 | 3 | 13 | 17 | 1 (LP-5) | `9140909b5` |
| 6 | `9140909b5` | LR, LS, LT | The fifth round's fixes: the number rule (two readers), the tool | 19 | 2 | 5 | 12 | 18 | 1 (LT-3) | `e9e9f253b` |
| 7 | `e9e9f253b` | LU, LV, LW | The sixth round's fixes: the number rule (two readers), the tool | 13 | 1 | 6 | 6 | 13 | 0 | `6fdf78b28` |
| 8 | `6fdf78b28` | LX, LY, LZ | The seventh round's fixes, and good lines wrongly refused as well as lines wrongly passed: the number rule (two readers), the tool | 19 | 0 | 6 | 13 | 19 | 0 | `716662ff5` |
| 9 | `716662ff5` | MA, MB, MC | The eighth round's fixes: the number rule (two readers), its tests | 14 | 0 | 7 | 7 | 14 | 0 | `cdd1fda2a` |
| 10 | `cdd1fda2a` | MD | Only what the ninth round's fixes broke | 4 | 1 | 1 | 2 | 4 | 0 | `27623c60f` |
| 11 | `27623c60f` | ME | Only what the tenth round's fixes broke | 3 | 0 | 1 | 2 | 3 | 0 | `06fe2b4c0` |
| 12 | `40e9993e2` | MF | The last commits: the three rule changes and the exam harness's commit | 6 | 2 | 1 | 3 | 6 | 0 | `cf7fa041c` |
| All | | 32 readers | | 205 | 21 | 60 | 124 | 201 | 4 | |

What each round's answer changed, in short:

1. **Round 1.** The number rule: a figure or a day only when the stored text holds the same value, counted once for each time it stands there; a day's parts are no free figures; numerals that are no plain digits; weekday names. The stored record says whether the clause keeps every number and day. The stage: every write bounded by the step's deadline; money set aside by a reservation whose answer was lost is released. The guards: every line of the route that names the plain lines pinned word for word. The tool: the exam owner's file opened before the first call and written form by form; "outside the repository" judged by real paths; a line typed ahead is never the go.
2. **Round 2.** A figure is its value, its sign and its unit, named one way however it is spelled. The refusal asks for the same unit. The tool: a go typed while the records were being read is thrown away; a form the tool fails on after its call answered keeps what was paid for; a cap under one call's most is refused.
3. **Round 3.** One principle for the number rule: nothing written against a figure is left unread; what the code does not know it keeps as written. Every dash is a dash; a leading decimal; money that is no dollar is compared.
4. **Round 4.** What is written against a number is read to its end: money after a size, a money code standing apart, the coin of a money. The tool's notes for a form whose block cannot be built.
5. **Round 5.** Further spellings: whose coin it is, a sign joined to the figure, a size after its money, a minus joined to money.
6. **Round 6.** No word in the place of a unit or of money is dropped because more is written against it; an abbreviation's point ends nothing.
7. **Round 7.** The reading after a figure became one loop with a stated table of what is read at each place, and one test that walks the whole table.
8. **Round 8.** The readers were also asked for good lines wrongly refused. Of the 19 findings, seven were lines wrongly passed (closed), six were good lines wrongly refused (let through), three were weak tests and three were wordings in the tool. The tool's guard row now also refuses `eval`, `Function` and `globalThis` in the tool's code.
9. **Round 9.** Four things the eighth round's own fixes broke were put back; five further rare spellings; five gaps in the tests.
10. **Round 10.** One HIGH: a currency code after a dollar amount was thrown away, so a stored amount in one dollar let a plain amount in another pass. Fixed: after the dollar, three capitals are read as written.
11. **Round 11.** No code change. The limit that round 10's fix brings is stated in full in the rule's head and pinned by 29 rows.
12. **Round 12.** One reader on four commits: rule changes 1, 3 and 5 and the exam harness's commit. Its brief held the page of Dec 28 word for word as the standard. 6 findings, all confirmed; none in rule change 3 and none in the harness's commit. No line of code was changed. Two are questions for the exam's owner (MF-1, MF-3), three are stated limits with rows of their own (MF-2, MF-4, MF-5), one was a comment's count (MF-6). Commit `cf7fa041c`, rows and comments only.

## 4. Confirmed and kept on purpose, each named

Every confirmed finding not listed here was answered in its round's commit.

| Finding | What stays | Where it goes |
|---|---|---|
| LC-5 | Common written numbers were not on the go's closed list. **Ruled on Dec 28:** thirteen to nineteen are added (`bb9df3b08`); "one", "third" and the fraction words stay off it | Answered |
| LC-6 | Weekday names are refused. Relative day words ("next week") still pass: they are no number, month or weekday | Answered: as built |
| LM-5, LO-5 | For the row's rule a number in words is read with its unit, sign and money. For the refusal it passes by the same word alone, as the go's letter has it | Answered: as built |
| LG-6 | The verb forms "sells off", "pulls back", "breaks out" pass on purpose; the list's head says so, with a row for each | Answered: agreed, as built |
| LR-6 | Whose money it is, written before a money sign ("Hong Kong $50"), was read as the sign's money alone. **Ruled on Dec 28:** before a dollar sign a closed list is part of the figure now (`40e9993e2`). Before another sign ("Swiss €50") nothing says whose, as before | Answered |
| LX-6 | After a joined unit that is not all letters and then a point, nothing is read | A stated limit; it costs today's words |
| MA-3 | Money written before the first of two sizes may be the second's, so the second is held as unsure, a count too | A stated choice; it costs today's words |
| MB-6, MD-2 | A number the figure field writes in digits where the text writes it in words, with another sign, or with more against it than the text does, is two numbers for the row | A stated limit; it costs today's words on the row and the sheet |
| MD-3 | A year and an amount written as a range are held like two amounts, the first unsure | A stated limit; it costs today's words |
| ME-1, ME-2, ME-3 | After a dollar amount, three capitals the code did not know were read as written, also behind "in" or "of", behind words with a capital, and past a point after the size. **Ruled on Dec 28:** a closed list of money codes tells which dollar from what is measured (`d0a5028e4`), as far as the reading of money goes | Answered |
| LB-2 | A plan followed while the call is still running never gets its plain lines | Answered: accepted as built; today's words show |
| LB-3 | The route word `company` is also sent for any plan whose company the research did not put forward, a typed idea among them. The effect is only the stricter rule for the lines | The plan thread |
| LD-3 | A company written with a small first letter is capitalised on the card | The plan thread |
| LH-2 | Past second 27.75 nothing is stored, not even the `missing` record | A stated choice: the step's answer never waits |
| LE-1 | The second call is not in the shadow log | Answered: to settle in the switch's own pull request |
| LE-4 | "Second 26.5" is counted from a start read after the gate and the sign-in check, a moment after the request's own start | Answered: accepted as built; the stage's own deadline at second 28 bounds it |
| LE-5 | A run's room check does not count the plain call's set-aside | Answered: to settle in the switch's own pull request. The call itself still goes through the spend record and the cap |
| LE-6 | A refused plain call is not in the month's refusal count | Answered: to settle in the switch's own pull request |
| LE-7 | A second guard table, the copy pin, was extended for the approved small line | Answered: accepted |
| LF-3 | The route's tests use a real listed company as the plan's company, with made-up stored lines and the code-written price line about it. No stored form's text is used | Answered: it may stay; that line is code's, not the model's |
| MF-1 | "CDN" after a dollar amount with a size is on no list, so "$5 billion CDN" is $5 billion and a plain "$5 billion" passes. The reader graded it HIGH; the checker would say MEDIUM | **A question for the exam's owner** (the build record's section 13.4, item 1): the ruling names what is on the list and gives no leave to add |
| MF-2 | A country's word before three capitals that are no money code goes with them: "$5 billion Canadian ARR" is $5 billion, as "$5 billion Canadian revenue" always was. The reader graded it MEDIUM; the checker would say LOW | A stated limit: the ruling keeps "the same reach as today", and code cannot tell where a thing is earned from whose dollar it is |
| MF-3 | A figure field that says the amount bare lets the bare dollar past the refusal, whatever money the test's text says. The row and the sheet keep today's line; the card shows the clause, with the exact stored test under it. The reader graded it HIGH; the checker would say MEDIUM | **A question for the exam's owner** (section 13.4, item 2): the go allows what the "text, figure or day" holds. It was so before these commits |
| MF-4 | Against a stored "CAD $50 million" no line that keeps the amount passes, however it writes it | A stated limit, the cost of the build's own addition to rule change 5; it costs today's words |
| MF-5 | A company's ticker that is a money code too, right before a dollar sign, is read as whose dollar it is | The same |

## 5. Every finding, by round

The titles are the readers' own words.

### Round 1

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LA-1 | MEDIUM | CONFIRMED | The "what the call is given" rows cannot see a leak of the read step's typed-derived fields. |
| LA-2 | LOW | CONFIRMED | No row stops a stored plain line from going into another prompt built in the route or in other folders. |
| LA-3 | LOW | REFUTED | The log row misses a print split over two lines. |
| LA-4 | LOW | CONFIRMED | The import reader misses a dynamic import written with backticks. |
| LB-1 | MEDIUM | CONFIRMED | The stage's two writes have no time limit, and the step's answer waits for them |
| LB-2 | LOW | CONFIRMED | A plan followed while the call is still running never gets its plain lines |
| LB-3 | LOW | CONFIRMED | (the reader was unsure) The route word `company` is also sent for a typed idea or area |
| LC-1 | HIGH | CONFIRMED | A day's parts let any matching figure through, percents and counts included. |
| LC-2 | HIGH | CONFIRMED | The row says "keeps all" for a clause that dropped the day. |
| LC-3 | MEDIUM | CONFIRMED | Numbers inside the company's own name count as the stored test's numbers. |
| LC-4 | MEDIUM | CONFIRMED | Numbers written with non-ASCII number characters are not seen at all. |
| LC-5 | MEDIUM | CONFIRMED | (a gap in the letter; the code follows the go). Common written numbers are not on the closed list. |
| LC-6 | MEDIUM | CONFIRMED | A day the stored test does not hold passes when it is not a figure or a month. |
| LC-7 | LOW | CONFIRMED | The honesty rules read the line with the company's name still in it. |
| LC-8 | MEDIUM | CONFIRMED | A stored day written in words with its year can never be "kept" by month and day. |
| LC-9 | LOW | CONFIRMED | The row rule compares bare values, so units and size letters can be dropped. |
| LC-10 | LOW | CONFIRMED | `plainViewOf` does not check the record's schema. |
| LC-11 | LOW | CONFIRMED | Plain forms of listed words are missing from the closed list. |
| LC-12 | LOW | CONFIRMED | `yourself` and `yourselves` pass while `you`, `your` and `yours` are refused. |
| LC-13 | LOW | CONFIRMED | A stray apostrophe after the last word is shown. |
| LD-1 | HIGH | CONFIRMED | The row and sheet can show a clause that dropped the stored number. |
| LD-2 | MEDIUM | CONFIRMED | A clause with a stray leading or trailing mark passes the checks and is shown oddly joined. |
| LD-3 | LOW | CONFIRMED | A company written with a small first letter is misspelt on the card. |
| LD-4 | LOW | CONFIRMED | The plain question's first letter is not checked. |
| LD-5 | LOW | CONFIRMED | A stored day written with its year in words is not "the same day" as month and day. |
| LD-6 | LOW | CONFIRMED | Table cells with no render test. |
| LE-1 | MEDIUM | CONFIRMED | The second model call is never written to the shadow log. |
| LE-2 | MEDIUM | CONFIRMED | The step's answer now waits on two transactions that have no deadline. |
| LE-3 | LOW | CONFIRMED | A reservation that commits but whose answer is lost is never handed back. |
| LE-4 | LOW | CONFIRMED | "Second 26.5" is counted from a t0 later than the request's start. |
| LE-5 | LOW | CONFIRMED | A run's room check does not count the plain call. |
| LE-6 | LOW | CONFIRMED | A refusal of the plain call is not counted in the month's refusal count. |
| LE-7 | LOW | CONFIRMED | (the reader was unsure) A second guard table was extended besides the flag pin guard. |
| LE-8 | LOW | CONFIRMED | Points with no row that would fail. |
| LF-1 | HIGH | CONFIRMED | A bad `--out` folder is found only after the money is spent, and the whole print is lost. |
| LF-2 | MEDIUM | CONFIRMED | The "outside the repository" check can be passed, and the exam owner's file is then written inside it. |
| LF-3 | MEDIUM | CONFIRMED | (the reader was unsure) on the letter. A new test uses a real listed company as the plan's company, with a stored question, stored tests and code-written plain lines about it. |
| LF-4 | MEDIUM | CONFIRMED | (test cannot fail). No test proves that `--cap` reaches the calls. |
| LF-5 | MEDIUM | CONFIRMED | (test cannot fail). The offered direction's id in the tool is untested. |
| LF-6 | LOW | CONFIRMED | A marked symbol's form that gets no plain lines is not marked. |
| LF-7 | LOW | CONFIRMED | Forms the cap never ran are counted as refusals and as "today's line". |
| LF-8 | LOW | CONFIRMED | (the reader was unsure) on the paste. The founder can lose a whole sitting before the go. |
| LF-9 | LOW | CONFIRMED | The print's pins do not cover the rules. |
| LF-10 | LOW | CONFIRMED | Mistyped symbols are dropped without a word. |
| LF-11 | LOW | CONFIRMED | "Holds a number" counts digits in the company's own name. |
| LF-12 | LOW | CONFIRMED | "As written" is not verbatim. |
| LF-13 | LOW | CONFIRMED | Missing refusal rows. |
| LF-14 | LOW | REFUTED | Real company names as "another company" in kettle filler. |

### Round 2

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LG-1 | HIGH | CONFIRMED | A percent sign or a size written apart from its figure is not read as joined to it. (LC-9 is not closed for these spellings.) |
| LG-2 | HIGH | CONFIRMED | A minus sign is not read, so minus five and five are one number. |
| LG-3 | MEDIUM | CONFIRMED | One stored number spelled two ways in the text and the figure field is held twice. A good clause can then never be "keeps all". |
| LG-4 | MEDIUM | CONFIRMED | A number in words that the test holds twice is asked for once. (LD-1 is closed for digits only.) |
| LG-5 | MEDIUM | CONFIRMED | The refusal lets a plain line strip what is joined to a stored figure, which can make another number. |
| LG-6 | LOW | CONFIRMED | Two small gaps in what the fixes claim. |
| LG-7 | LOW | CONFIRMED | Good lines marked as dropping or adding a number. |
| LH-1 | LOW | CONFIRMED | A keeping write that was never started is logged as if it might still land. |
| LH-2 | LOW | CONFIRMED | Past second 27.75 no record is stored, not even the `missing` one or a price test's code line. |
| LH-3 | LOW | CONFIRMED | A header claim about the turnstile is false. |
| LH-4 | LOW | CONFIRMED | The fixture guard reads a list it builds itself. |
| LH-5 | LOW | CONFIRMED | Test gaps that remain (part of first-round LE-8). |
| LI-1 | MEDIUM | CONFIRMED | A `GO` typed before the go question is shown can still be taken as the go. |
| LI-2 | MEDIUM | CONFIRMED | A tool error after the model has answered loses the paid lines, leaves the call out of "calls made", and prints a false sentence about the money. |
| LI-3 | LOW | CONFIRMED | If the closing part cannot be appended, the counts page is not even tried, and a complete pass reads as stopped. |
| LI-4 | LOW | CONFIRMED | A pass that stops early says nothing about the money. |
| LI-5 | LOW | CONFIRMED | A cap too small for one call is accepted, and the go is still asked. |
| LI-6 | LOW | CONFIRMED | The rules hash does not cover all the rules that decide a line. |
| LI-7 | LOW | CONFIRMED | Guard rows that would still pass with the fault in place. |

### Round 3

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LJ-1 | HIGH | CONFIRMED | (LG-1 not closed). Spaced `pp`, `bp` and `mm` are not read as units. |
| LJ-2 | HIGH | CONFIRMED | (LG-1 and LG-2 not closed). Only the ASCII hyphen joins a unit, and U+2010 and U+2011 are no minus. The shape rule lets both characters through. |
| LJ-3 | HIGH | CONFIRMED | by the brief's scale (a go ruling to the letter); small harm. A size word joined to its figure is no longer a word of the line. |
| LJ-4 | MEDIUM | CONFIRMED | The multiplication sign is not read as "times". |
| LJ-5 | MEDIUM | CONFIRMED | Sharing a unit can turn a count or a money amount into a percent or a size it never was. |
| LJ-6 | MEDIUM | CONFIRMED | A leading decimal point is dropped, so `.5%` is read as 5%. |
| LJ-7 | MEDIUM | CONFIRMED | Cents answer for dollars. |
| LJ-8 | MEDIUM | CONFIRMED | Two stored days with the same month and day in different years are kept by one day with no year. |
| LJ-9 | LOW | CONFIRMED | Missing rows. I found no row that cannot fail because of the fixes, and no expected value computed by the code under test. Rows to add, each in `numbers.test.js` with a door row in `check... |
| LK-1 | LOW | CONFIRMED | (LH-4, not fully closed). The fixture guard never reaches two of `formRouteOf`'s returns. |
| LK-2 | LOW | CONFIRMED | One `SPEND_NOT_CLOSED` line still says the sweep closes money that the unanswered write may close. |
| LK-3 | LOW | CONFIRMED | The job rows do not hold the clock their title names, and the OFF row does not show that any form was filled. |
| LL-1 | MEDIUM | CONFIRMED | When the closing part cannot be written, the exam owner's file says the pass stopped early. (LI-3, half closed) |
| LL-2 | MEDIUM | CONFIRMED | (reached only through a tool fault). A call that was cut off or failed is reported as "answered" if the tool then fails. (LI-2) |
| LL-3 | LOW | CONFIRMED | If both end writes fail, the screen says the counts are on the counts page. |
| LL-4 | LOW | CONFIRMED | The progress line says "(no call)" for a form whose call was made and paid. |
| LL-5 | LOW | CONFIRMED | A form the tool failed on is missing items the go requires, although the tool has them. |
| LL-6 | LOW | CONFIRMED | Text typed or pasted before the go question, without its Enter, is not thrown away. (LI-1 corner) |
| LL-7 | LOW | CONFIRMED | Any failure in `onRow` is reported as "the file could not be added to". |
| LL-8 | LOW | CONFIRMED | "Forms that get plain lines" leaves out forms the tool failed on. |
| LL-9 | LOW | CONFIRMED | The row that keeps `RULE_LOADS` complete misses ordinary import lines. |
| LL-10 | LOW | CONFIRMED | The write guard can be passed by a simple rewrite. |
| LL-11 | LOW | CONFIRMED | Missing rows. Each of these would be worth adding: |

### Round 4

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LM-1 | HIGH | CONFIRMED | Money written after a size is never read, so euros or yen pass as dollars |
| LM-2 | HIGH | CONFIRMED | (LJ-7 not closed). A money sign with a space between it and the figure is dropped |
| LM-3 | MEDIUM | CONFIRMED | A currency code before a figure is read for four codes only |
| LM-4 | HIGH | CONFIRMED | A unit with "/" or "+" after it, written apart from its figure, is lost whole |
| LM-5 | HIGH | CONFIRMED | A number in words has no unit, sign or money |
| LM-6 | MEDIUM | CONFIRMED | to HIGH (LJ-7 not closed). "50 US cents" is read as 50 dollars |
| LM-7 | MEDIUM | CONFIRMED | The "longer word is no unit" choice also drops money and sizes |
| LM-8 | LOW | CONFIRMED | "minus-5%" is read as plus 5% |
| LM-9 | LOW | CONFIRMED | A day's number swallows a one-letter size or a times sign after it |
| LM-10 | LOW | CONFIRMED | Missing rows |
| LN-1 | MEDIUM | CONFIRMED | A form's block that cannot be built drops every stored item and the paid lines. (A second defect behind the LL-5 and LL-7 fixes.) |
| LN-2 | LOW | CONFIRMED | A form for which no call was started is printed with "the route word sent". |
| LN-3 | LOW | CONFIRMED | The file's head says something will tell which way the file is unfinished. In one ending nothing does. |
| LN-4 | LOW | CONFIRMED | Three sentences about unbuilt blocks can be untrue. |
| LN-5 | LOW | CONFIRMED | "Not run" counts a form whose call was made and paid. |
| LN-6 | LOW | CONFIRMED | A price form that the tool failed on reads as if the model wrote no test. |
| LN-7 | LOW | CONFIRMED | The new file-system row can still be passed. (LL-10 is closed for its examples only.) |
| LN-8 | LOW | CONFIRMED | The same row turns red for a harmless change. |
| LN-9 | LOW | CONFIRMED | The load row still misses two ways of writing a load. (LL-9 is closed for its three forms.) |

### Round 5

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LO-1 | HIGH | CONFIRMED | Cents or pence named with whose they are ("50 Canadian cents") are never read (LM-6 not closed) |
| LO-2 | MEDIUM | CONFIRMED | A sign joined to a figure ends the reading, so the unit or money after it is lost |
| LO-3 | MEDIUM | CONFIRMED | "pounds sterling" reads as no money, though "sterling" is on the list (LM-1 closed for its examples only) |
| LO-4 | LOW | CONFIRMED | "hundred" or "dozen" after a figure leaves the figure bare, so the refusal passes a value the test does not hold |
| LO-5 | LOW | CONFIRMED | A bare number word keeps a stored hyphened fraction (UNSURE whether the known "third" question covers it) |
| LP-1 | HIGH | CONFIRMED | (rare writing). A size written after money that stands apart is left unread, and the row shows it dropped |
| LP-2 | MEDIUM | CONFIRMED | A next word that holds a digit is dropped whole, so "bn/FY27" loses its "bn" (LM-4 not fully closed) |
| LP-3 | LOW | CONFIRMED | A minus before a money sign that stands apart is lost |
| LP-4 | LOW | CONFIRMED | Several unit spellings the fixes added have no row |
| LP-5 | LOW | REFUTED | Two assertions in the new table cannot fail |
| LP-6 | LOW | CONFIRMED | A comment promises what line 459 does not do |
| LP-7 | LOW | CONFIRMED | Values are kept and tested that nothing reads |
| LQ-1 | LOW | CONFIRMED | A price form the tool failed on says its test is code's in one ending only (LN-6, closed for its example). |
| LQ-2 | LOW | CONFIRMED | If the fault behind an unbuilt block is in the number reader, the run dies at its end with no counts page and no money on the screen. (UNSURE that it can happen.) |
| LQ-3 | LOW | CONFIRMED | The load row does not see a called load on a line that begins with a block comment (LN-9, closed for its examples). |
| LQ-4 | LOW | CONFIRMED | The file-system row can still be passed (LN-7, closed for its examples). |
| LQ-5 | LOW | CONFIRMED | The note can hold less than the tool holds, against its own sentence. |
| LQ-6 | LOW | CONFIRMED | A form with no call still says a line was "written by the model". |

### Round 6

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LR-1 | HIGH | CONFIRMED | A money or coin word with "/…" or "+" joined to it is dropped, when it stands after a size or after whose it is |
| LR-2 | HIGH | CONFIRMED | After money, anything that is not a plain known coin or size is dropped ("1.2 EUR bn/year", "1.2 EUR mio") |
| LR-3 | MEDIUM | CONFIRMED | A money sign with a slash before another figure is dropped whole ("50 €/100 kg") |
| LR-4 | MEDIUM | CONFIRMED | A point after a short size ends the reading, so the money after it is lost ("1.2 bn. euros") |
| LR-5 | LOW | CONFIRMED | A unit kept as written, written once after two figures, is not shared even as "unsure" |
| LR-6 | LOW | CONFIRMED | Whose money it is, written before a money sign, is not read ("Hong Kong $50") |
| LS-1 | MEDIUM | CONFIRMED | A two-word unit or money whose second word carries a slash is dropped whole, and the row shows the bare figure |
| LS-2 | MEDIUM | CONFIRMED | "50 British Pounds" (capital P) is read as a bare 50, so LO-3 is not closed for it |
| LS-3 | MEDIUM | CONFIRMED | Money after "in" or another short listed word is dropped, and the head comment says only a longer word does that |
| LS-4 | LOW | CONFIRMED | A dash used as punctuation after a number in words makes the next word its "unit" |
| LS-5 | LOW | CONFIRMED | The head comment says anything before another figure is this figure's own; the code drops it when it has no letter and no % |
| LS-6 | LOW | CONFIRMED | Some new entries have no row that would turn red without them |
| LT-1 | LOW | CONFIRMED | The guard's stand-in page repeats a step that can fail, so the guard itself can throw. |
| LT-2 | LOW | CONFIRMED | One flag serves two builds: the screen can say the page below holds no counts when it holds them. |
| LT-3 | LOW | REFUTED | A price-kind lookup is now made eagerly; a fault there would cost every part of the note, the model's paid words included. |
| LT-4 | LOW | CONFIRMED | A call that was cut off still says its lines were "written by the model". |
| LT-5 | LOW | CONFIRMED | The load checks now miss a load that has a comment joined against `import` (new blind spot in the rule-file row). |
| LT-6 | LOW | CONFIRMED | The `flag` pin is passed by a second, computed key, and then a file can be written over. |
| LT-7 | LOW | CONFIRMED | A row's title says the stand-ins hold "nothing else"; for the counts page it does not check that. |

### Round 7

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LU-1 | HIGH | CONFIRMED | After "half a …", a unit kept as written is thrown away, and the row shows a bare "half" |
| LU-2 | MEDIUM | CONFIRMED | Once a size and its money are both read, nothing after them is read ("1.2 billion euro cents") |
| LU-3 | MEDIUM | CONFIRMED | After money, a word of three capitals is read as money and then thrown away ("1.2 EUR MIO") |
| LU-4 | MEDIUM | CONFIRMED | LR-4 stays open when the money after the abbreviation's point starts with a capital ("1.2 bn. CHF") |
| LV-1 | MEDIUM | CONFIRMED | The first of two joined figures still gets no unit and no money when it is written 1900 to 2099 without a comma |
| LV-2 | MEDIUM | CONFIRMED | Money written once after two figures does not reach the first one when a kept unit stands on both, or when the money sits inside a kept unit |
| LV-3 | MEDIUM | CONFIRMED | After an abbreviation's point, a money code in capitals or a money sign is still dropped ("1.2 bn. EUR", "5 mio. €") |
| LV-4 | LOW | CONFIRMED | No row at the row level would fail without the LR-3, LS-5 or LR-5 fix |
| LV-5 | LOW | CONFIRMED | Three of the four arms of `beginsWithMoney` have no row |
| LV-6 | LOW | CONFIRMED | The comment on reading after money leaves out "only when no unit was read before the money" |
| LW-1 | LOW | CONFIRMED | No row fails if the fix's "were the closing counts made" conditions are taken out. |
| LW-2 | LOW | CONFIRMED | "written by CODE" can stand over a price line that code did not write. |
| LW-3 | LOW | CONFIRMED | A third file can still be written with the file-write rows green, through a second import of `node:fs`. This predates the fixes. |

### Round 8

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| LX-1 | MEDIUM | CONFIRMED | Money written once after (or before) two figures of different sizes never reaches the other figure |
| LX-2 | MEDIUM | CONFIRMED | A capital "Mio" before the money is read as whose money it is, so the money does not reach the first figure (LV-2 is not closed for this spelling) |
| LX-3 | MEDIUM | CONFIRMED | A percent after a part of a whole is never read ("two thirds of a percent") |
| LX-4 | LOW | CONFIRMED | A range that does have "between" or "from" still leaves an amount from 1900 to 2099 as a year (LV-1 is only partly closed) |
| LX-5 | LOW | CONFIRMED | The new bar on shared money units throws away the size too |
| LX-6 | LOW | CONFIRMED | After a joined unit that is not all letters and then a point, nothing is read |
| LX-7 | LOW | CONFIRMED | Past an article, any short noun is now the number word's unit |
| LY-1 | MEDIUM | CONFIRMED | A contraction after a number is read as its unit |
| LY-2 | MEDIUM | CONFIRMED | Past an article, any short noun now changes a number in words (new, from the LU-1 fix) |
| LY-3 | MEDIUM | CONFIRMED | "1.2 to 1.5 billion" and "1.2 billion to 1.5 billion" are called different |
| LY-4 | LOW | CONFIRMED | In a year-like range, writing the money on both numbers is refused (new) |
| LY-5 | LOW | CONFIRMED | In the same range, a figure field naming the first number makes the stored text fail against itself (new) |
| LY-6 | LOW | CONFIRMED | A coin followed by EPS, DPS or FFO now reads those letters as money (new) |
| LY-7 | LOW | CONFIRMED | A new row passes with its fix taken out, and its title gives the wrong cause |
| LY-8 | LOW | CONFIRMED | A row labelled LU-1 cannot see the LU-1 fix |
| LY-9 | LOW | CONFIRMED | "THE WHOLE CLASS" is not the whole class, and the head comment says it is |
| LZ-1 | LOW | CONFIRMED | A price form the tool failed on is told "code writes its line", even when code cannot write it. |
| LZ-2 | LOW | CONFIRMED | The counts line "the plain test, written by" counts forms whose own header says nothing was written. |
| LZ-3 | LOW | CONFIRMED | A load through `eval` still gets past the row on what the tool loads and the write rows. |

### Round 9

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| MA-1 | MEDIUM | CONFIRMED | A joining phrase outside the closed "about" list still leaves the first figure in dollars or with no unit (LX-1 not closed for near kin) |
| MA-2 | MEDIUM | CONFIRMED | A money code, or a sign standing apart, before the SECOND figure breaks the join |
| MA-3 | MEDIUM | CONFIRMED | Money written before a first figure now reaches a count of another size |
| MB-1 | MEDIUM | CONFIRMED | A short capital word before the money now loses the money after a size |
| MB-2 | MEDIUM | CONFIRMED | A field number with another money or unit counts as "said again", so the row drops it |
| MB-3 | MEDIUM | CONFIRMED | Three capitals after money written before the figure are still read as a second money |
| MB-4 | LOW | CONFIRMED | "EUR'm" and "GBP'm" are read as contractions, so money and size vanish |
| MB-5 | LOW | CONFIRMED | "half the oil & gas" still gives the number a unit |
| MB-6 | LOW | CONFIRMED | A field that says the text's number in words again as digits still makes the text fail itself |
| MC-1 | MEDIUM | CONFIRMED | The minus clause of the "rises" test has no row that can fail |
| MC-2 | LOW | CONFIRMED | In a year-like "between", "the smaller number first" has no row |
| MC-3 | LOW | CONFIRMED | THE CLASS still leaves out kinds the code tells apart, and says it has each one (LY-9 is only partly closed) |
| MC-4 | LOW | CONFIRMED | No row for "what is joined to its front" when the field repeats a number |
| MC-5 | LOW | CONFIRMED | Parts of the LX-4 fix have no row |

### Round 10

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| MD-1 | HIGH | CONFIRMED | A currency code after "$" is now thrown away, so "$5 billion HKD" equals "$5 billion" |
| MD-2 | MEDIUM | CONFIRMED | A figure field that spells the unit differently makes the stored text fail its own row |
| MD-3 | LOW | CONFIRMED | "from 2025 to more than …" now turns the year into an unsure amount |
| MD-4 | LOW | CONFIRMED | A contraction on an all-capitals or mixed-case word is now a unit |

### Round 11

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| ME-1 | MEDIUM | CONFIRMED | After the dollar, three capitals behind "in" or "of" (or behind capital words) are now read as money, so "$1.2 billion of ARR" no longer equals "$1.2 billion" |
| ME-2 | LOW | CONFIRMED | A month between the dollar amount and the capitals is now swallowed, and the door refuses that month |
| ME-3 | LOW | CONFIRMED | After a dollar amount that ends a sentence, the next sentence's three capitals are now read as its money |

### Round 12

| Finding | The reader's grade | The checker's verdict | The reader's own title |
|---|---|---|---|
| MF-1 | HIGH | CONFIRMED | A stored "$5 billion CDN" may now be written as US dollars |
| MF-2 | MEDIUM | CONFIRMED | A country word after the size is thrown away with an off-list abbreviation |
| MF-3 | HIGH | CONFIRMED | A bare figure field still lets the bare dollar through the refusal |
| MF-4 | LOW | CONFIRMED | For a stored "CAD $50" no plain line that keeps the figure can pass the door |
| MF-5 | LOW | CONFIRMED | A ticker that is also a money code now changes the dollar |
| MF-6 | LOW | CONFIRMED | A comment in the new test counts wrongly |

## 6. Notes on discipline, and what the checkers corrected

- **Round 5:** one reader (LP) used `grep` and `wc` on its copy, against the brief. Its findings were checked like any other.
- **Round 9:** one checker made one wide search; the harness saved its result outside the review folder and it was not opened.
- **Round 10:** the reader was cut off when the app closed and was resumed under the same brief. It read 8 files and searched 4 times; its checker read 9 and searched 11 times. No flag on either.
- **Round 11:** the reader read 7 files and searched 3 times; its checker read 7 and searched 7 times. No flag on either.
- **Round 12:** the reader made 35 reads and 21 searches; its checker made 26 and 25. No flag on either. Their copy of the tree held the one folder of the exam harness, its 23 committed files by name, and no other folder of `scripts/experiments`.
- **A correction of the builder's own, in round 12.** A note of the builder's, and the comment above one test row, said that a line whose row keeps today's words is shown nowhere. MF-3 showed that the card does show it. The comments and the build record's section 7 are corrected; no code depended on the note.
- **The go's saved copy.** The copy of the go given to the readers of rounds 1 to 6 began with three lines of a system notice about pull request 1254 that arrived with the message. They are no part of the go. From round 7 on the copies leave them out, with a marked note.
- **Checkers' corrections in round 9.** Five sub-claims inside confirmed findings were wrong and were not acted on: a row-level example in MA-2, and a variant of it that cannot pass the door; MB-5's example has no article; part of MB-6 is weak on the go's letter; one sentence of MC-3 about what the code reads; one example in MC-5 that does not show the gap. The findings themselves held.
- **Could not be checked by a reader.** How Node's line reader behaves at the founder's own Windows terminal, and the Up-arrow history at the go question (round 4, the tool's reader). The tool's tests stand a terminal in.
- **A late find by the builder, not by a reader.** The go's section 1 asks for the unapproved draft "as a second view on the build's local page". Until the closing checks it existed only as a render test. The local page was built before the pull request was opened (the build record's section 12).

## 7. What the review did not cover

- A real answer of the model: no call was made, so no reader saw a real plain line. The held-out pass and the exam are for that.
- The direction of a plain test (falls stays falls): code does not judge it, by the build prompt's own word.
- The real app in a browser with the switch on.
