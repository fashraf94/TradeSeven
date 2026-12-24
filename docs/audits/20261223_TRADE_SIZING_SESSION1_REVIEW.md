# Sizing a paper trade (beta task 6.2), session 1: the rule at the choice. Review record

Dec 23, 2026. Branch `claude/trade-sizing`. The code reviewed is `75a534029`; the build record beside this one
(`docs/audits/20261223_TRADE_SIZING_SESSION1_BUILD.md`) says what was built. $0: no model call outside the reviewers
themselves, no search, no vendor call, no read or write of the live database, no request to the live site.

Every count below is from a run or from a reviewer's own report, read by the builder: VERIFIED unless a line says
otherwise. Claims about the code are cited line by line in the build record.

## 1. The verdict first

| What | Verdict |
|---|---|
| Did any reviewer find a wrong size on input the scan and a book can give? | **No.** Four fresh reviewers. Three worked every figure of the examples with arithmetic of their own and matched. One ran 200,000 random inputs twice and found no size over a limit. One rebuilt the rule as it stood before the fixes and compared 40,000 records made by the scan's own functions: 23,256 sized, no difference |
| Findings | 37 in four reviews. 4 of them make three questions for Astra or the founder; the other 33 are fixed in the code or the tests, or written down as a known limit. Section 3 |
| Did anything block? | No. All four said "ready after fixes, nothing blocks" |
| Planted bugs, by the reviewers | 120 planted on the code each saw: 75 killed, 45 got through, none crashed. Every one that got through has a row now, or is accounted for in section 6. Section 5 |
| Planted bugs, on the final code | 254 planted, one at a time: 247 killed, 7 got through, none crashed. Of the 7, five are shown to change nothing and two show no difference on 300,000 random books. Section 6 |
| What nobody checked | Section 7 |

## 2. Who reviewed, and how

Four fresh sessions on Sonnet 5.6, as the task prompt orders. Each was a new session with no view of the build chat.
Each was read-only on the repository and worked in its own snapshot: the whole tree of the commit under review, with
its line endings as committed, in a folder outside the repository. None could write to the branch. No web tool, no
model or vendor call, no network.

Each was handed the two pages of the letter word for word (the task prompt of Dec 22; the rulings and the go of
Dec 23) and the accepted Phase 0 report. The builder's own readings of the rulings were listed apart and marked as the
builder's, not the letter's, with the instruction to judge by the letter.

| Reviewer | Commit seen | Its lens |
|---|---|---|
| A | `6b35acd29` | The rule against the letter, ruling by ruling; the worked examples by its own arithmetic |
| B | `6b35acd29` | Hostile inputs: what gets a size that should not, what throws; random inputs against the limits |
| C | `6b35acd29` | The tests' honesty: rows that prove nothing, rows narrower than their titles, the guards, the fixtures |
| D | `b70c89167` | Round two: the fix commit alone, with its diff. Each fix against the code; anything that was right and is now wrong |

Every reviewer planted bugs of its own, one at a time, with the same script: put the change in, run both test files,
record killed or survived, put the file back. A run that crashes or runs out of time is taken again and never counted
as a kill.

The build was checked by building: what the app ships was built at the base and at the head and compared file for
file (build record, section 13).

## 3. The findings, and what was done

### Reviewer A: the rule against the letter

| Id | Finding | Done |
|---|---|---|
| TSA-1 | The stop band and the target are judged on the signal close, not on the price paid (ruling 6 with A2; ruling 8) | Kept as built and held by tests. **Question 1** |
| TSA-2 | The same setup, already in the book as a chosen plan, could be sized again and take a second 20% | Fixed: `book_holds_this_setup` |
| TSA-3 to TSA-5 | Rows missing: the cap on the new trade's own stressed loss; a size exactly at a limit; exactly one dollar; a volume or a book dated after the signal night | Rows added |
| TSA-6 | Each limit of the answer had lost the `usd` of the accepted shape | Fixed |
| TSA-7 | A check that says it passed, beside no target or a target not above the close, was sized. Free cash above equity was accepted | Fixed: `levels_unusable`; `book_unknown` |

A could not tell four things because the records were not in its snapshot: the plain words on A5 being provisional,
P1's difference from the practice book, the search before the one-word edit, and the Phase 0 disclosure. All four are
in the build record now (sections 6, 3, 11 and 16).

### Reviewer B: hostile inputs

| Id | Finding | Done |
|---|---|---|
| TSB-1 | The same as TSA-1, with the target half spelled out | **Question 1** |
| TSB-2 | The band's stated distance was never checked: a missing one, or another stop's, was believed and handed on to the book | Fixed: `stop_band_unknown`, saying why |
| TSB-3 | A missing or contradicting target was sized | Fixed, as TSA-7 |
| TSB-4 | A setup with no id was sized, and its record could not have been read back | Fixed: `setup_unreadable` |
| TSB-5 | A report said to be known, with a date that cannot be read, was taken for unknown and sized | Fixed: `report_unreadable` |
| TSB-6 | The rule threw on: prices near the largest number; being asked with nothing; a symbol that is not text; odd failure codes; odd bar dates | Fixed, each. Not handled: an input whose fields throw when read (build record, known limit 11) |
| TSB-7 | Whether a check is owed, said with a word other than true or false, was silently read as "not owed" | Fixed: `plan_health_unknown` |
| TSB-8 | Smaller: a corrupt setup answered "not asked"; an allowance of zero accepted; a bar date that is not text accepted; a size above about 70 million shares that the book's own conversion would not hand back | Fixed, each |

### Reviewer C: the tests' honesty

| Id | Finding | Done |
|---|---|---|
| TSC-1 | The property row "the reasons come in the rule's order" proved only that the answer is the same twice | Fixed: it compares with the rule's own list and counts the mixes met in another order |
| TSC-2 | The cap on the new trade's stressed loss was untested | Rows added |
| TSC-3 | The 600 made-up cases never reached a held share capped at its price, a new share capped at its price paid, or a book near its joint limit; "removing a limit" loosened few limits | The generator was rebuilt with those cases made on purpose; a census row; three rows that each loosen one joint limit |
| TSC-4 | Rows missing: each limit's per-share figure; the order of unusable ids; exactly one dollar; an option named like a built-in word; the words for a check owed; no entry session shown | Rows added |
| TSC-5 | A scan record that contradicts itself was sized | Fixed, as TSA-7 and TSB-2 |
| TSC-6 | The header said every reason is named, while early returns hid some | Fixed: a stale window that is also not trusted names both; a bad book with a bad position names both; the header says what is not checked |
| TSC-7 | A "next report" date already past counts as known and outside the exposure; nothing is stated | Kept: it is the letter of A8. **Question 2** |
| TSC-8 | The guard rows were narrower than their titles | Rewritten: they read the rule through the repository's lexer, walk every folder, and hold that no other file's code so much as names the rule. What still gets past: build record, known limit 12 |
| TSC-9 | The second arithmetic the tests use shares its way of reading a number with the rule; one row's tolerance was looser than its comment | The comment now says so; the row holds the nearest number exactly |
| TSC-10 | The fixture's due and sale sessions were not the calendar's; nothing produces `checkOwed` or the report date today | The sessions are the scan's own for that night; the rest is known limits 6 and 13 |
| TSC-11 | A held share count with more than six decimals was rounded to the nearest | Fixed: such a position is unusable |
| TSC-12 | Stale words in the header of `plannedLoss.js` and in `plannedLoss.test.js` | The test's title now says who imports the rule. `plannedLoss.js` is left as written (ruling 2) and noted in the build record, section 15 |

C also confirmed: the change to `fills.js` is exactly the word `export`; the change to `plannedLoss.test.js` is one
named addition and loosens nothing; no test holds a count of lines or a hash of the text of `fills.js`.

### Reviewer D: the fix commit

| Id | Finding | Done |
|---|---|---|
| TSD-1 | A check that says it passed, beside a target nearer than the stop, was still sized (ruling 8) | Fixed. The comparison allows one part in a billion, because the scan's check is exact on the stop its rule works out and this rule reads the stop as stored. 160,000 scan-made records at an exact tie are all still sized |
| TSD-2 | A tie word was believed without looking at the distance, and the book was handed 3% or 8% for a stop that was at neither | Fixed: `stop_band_unknown`, because the tie is not at a bound |
| TSD-3 | "Already in the book" was tested with one position only | Rows added: this setup second in the list; a name that only begins like it |
| TSD-4 | A list of bars with a hole in it threw | Fixed: out of order |
| TSD-5 | The date checks were weakly tested, and the 31st of June passed | Fixed: a date is a day the calendar has; held month by month |
| TSD-6 | Five cheap ways past the guard rows | One closed (a build or coverage folder below the top is now walked). Four kept as known limit 12 |
| TSD-7 | A refused answer could still hand the book a distance that had been compared with no stop | Fixed |
| TSD-8 | Two property rows could pass while proving nothing | Fixed: they count what they moved; one title and comment now say what the row holds |
| TSD-9 | Two comments said more than the code | Reworded |
| TSD-10 | The same stock held under another setup still leaves the new setup its own 20% | **Question 3** |

D also confirmed, fix by fix, that each change of the fix commit does what the builder said, and that the counts
written in the property file are true.

## 4. For Astra and the founder to rule

Three questions, in the build record's section 8: the band and the target on the signal close or on the price paid
(TSA-1, TSB-1); a report date already past (TSC-7); one setup or one stock for the 20% (TSD-10).

## 5. The reviewers' planted bugs

On the commit each reviewer saw:

| Reviewer | Planted | Killed | Got through | Crashed |
|---|---|---|---|---|
| A | 26 | 18 | 8 | 0 |
| B | 25 | 15 | 10 | 0 |
| C | 29 | 14 | 15 | 0 |
| D | 40 | 28 | 12 | 0 |
| All | 120 | 75 | 45 | 0 |

What got through, and what was done:

| Reviewer | Got through | Done |
|---|---|---|
| A | The cap on the new trade's stressed loss (3 plants); exactly one dollar; a size exactly at a limit; a volume and a book dated later (2); the start of the 61 bars when more are handed in | A row for each. The last one got through a second time on the fix commit and its row was made stricter |
| B | Exactly one dollar; the boundary at the largest whole number; a sale on the entry session; the date form's two anchors; the stressed cap (2); facts that say they are not usable (2); stale marks beside a bad field; positions that are not a list | A row for each. One became the rule: the sale must be after the entry session. The boundary plant changes nothing (section 6) |
| C | Nine real gaps in rows (one of them is the same sale on the entry session); one plant that changes nothing; two boundary plants; three where no difference could be found | Rows for the nine. Of the other six, two are killed now and four are left: section 6 |
| D | Five that change whether a size is given (this setup second in the list; a name matched by its beginning; bars past the 61st; a bar date that is only text; day 00 or 32). Six that change only what the answer says. One that removed a check that can never fire | A row for each of the eleven. The check that can never fire was taken out of the rule |

## 6. The battery on the final code

Every planted bug from every source was kept in one list and run again each time the rule changed. A plant is one
change to the rule's text. The script puts it in, runs both sizing test files, records it as killed (a row went red)
or as got through (every row green), puts the file back and checks the file's hash. A run that crashes or runs out
of time is run again and is never counted as killed.

| Where the plants come from | Plants |
|---|---|
| The builder, before any review | 79 |
| Reviewer A | 26 |
| Reviewer B | 25 |
| Reviewer C | 29 |
| The builder, on the lines the first fixes added | 38 |
| Reviewer D | 39 |
| The builder, on the lines the second fixes added | 18 |
| All | 254 |

Two plants were retired because their change became the code: one of the builder's 80 and one of reviewer D's 40 each
removed a clause that can never fire, and both clauses were taken out of the rule. Where a fix rewrote the line a
plant changes, the plant was cut again to make the same change on the new line (25 plants). Three were turned round
when a fix made their change the rule: they now put the old behaviour back.

| Run | Code | Planted | Killed | Got through | Crashed |
|---|---|---|---|---|---|
| The builder's 80, first run | `7d5b67585` | 80 | 75 | 5 | 0 |
| The same, after five rows | `6b35acd29` | 80 | 80 | 0 | 0 |
| After the first fixes | `b70c89167` | 198 | 187 | 11 | 0 |
| After the second fixes | `c153c7a44` | 254 | 244 | 10 | 0 |
| **The final code** | `75a534029` | 254 | 247 | 7 | 0 |

**What the last two runs showed.** A fix can weaken an older row. Of the ten that got through after the second fixes,
three had been killed one run earlier: the new check on the target's distance was covering for the older check that
a target must be above the close, wherever the stop was sound; and the new calendar check was covering for the two
ends of the date form. Each got a row of its own (commit `75a534029`, tests only; the rule is byte for byte the rule
of `c153c7a44`), and the whole list was run once more on that commit.

**The 7 that still get through,** and why each is left:

| Plant | The change | Why it is left | How that is known |
|---|---|---|---|
| Two plants, the same change (reviewers B and C) | A size of exactly the largest whole count of millionths of a share is refused | It is refused either way: the next check, that the book's own share conversion hands the count back, already refuses that one count | Read, and run on that count |
| Two plants, the same change (the builder and reviewer D) | Any two digits are taken for a month | The calendar check refuses every month outside 01 to 12 | Run: 8,000,000 texts, 2,182,400 of them let through only by the planted form, 0 answers differ |
| One plant (reviewer C) | The dollars already used under a limit are scaled by the limit's own fraction | Only the budget and the daily volume have a fraction, and neither has anything used. For the rest the fraction is one | Read |
| One plant (reviewer C) | The position's dollars are shown from a plain floating product | No difference found | 300,000 random books, all sized: 0 differences |
| One plant (reviewer C) | The planned loss and the loss at the stop are shown from plain floating products | No difference found | The same 300,000 |

The first three change nothing an answer can show. The last two are not proven equal: no input was found on which
they differ. They touch only dollars shown beside a size and never the size, a limit or a reason. The commit message
of `75a534029` counts all seven as changing nothing; this table is the exact account.

## 7. Not checked by anybody

- **The check at the fill, several plans in one window, the offline count.** Session 2. Not built.
- **A real stored setup, a real book.** No stored setup was read ($0, and the fence on outcomes). A player's book does
  not exist yet. Every input is a fixture or was made by the scan's own pure functions on made-up levels.
- **The rule under its callers.** Tasks 6.4 and 7.1 do not exist.
- **The words of the two records.** No fresh reader reviewed them. Every citation in the build record was resolved by
  a script from the text it cites, on the final tree.
- **The full suite on Windows.** It ran on Linux, as CI does.
- **Astra's review.** The go orders it twice. It has not happened yet; the page for Astra is in the stop report.
