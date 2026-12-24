# Sizing a paper trade (beta task 6.2), session 2: the price paid, the fill, the window, the count. Review record

Dec 24, 2026. Branch `claude/trade-sizing-fill`. The code reviewed first is `f15a362722e0bc36ff21517664b2fd2ce9229d93`;
the fixes are `25718404a14989925e5eacd2138e681d2b105800`; the second look's fixes and rows are `c882a9e0941037fa37d8151abb0d986a2f0b740c` and `07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`; the final code is `07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`. The build
record beside this one (`docs/audits/20261224_TRADE_SIZING_SESSION2_BUILD.md`) says what was built. $0: no model call
outside the reviewers themselves, no search, no vendor call, no read or write of the live database, no request to the
live site.

Every count below is from a run or from a reviewer's own report, read by the builder: VERIFIED unless a line says
otherwise. Claims about the code are cited line by line in the build record.

## 1. The verdict first

| What | Verdict |
|---|---|
| Did any reviewer find a wrong size on input the scan and a book can really give? | **One, in the window, and it is fixed.** Two reviewers found, each alone, that two fills opening higher could take the room of a third plan that took no fill that morning: A11's "room freed that morning is not handed out again". Each fill alone was right; the check of the fills together let it through. Fixed with a second check, section 3. At the choice and in a single fill, none of the six found a wrong size |
| Astra's figures | Reproduced by the reviewers with arithmetic of their own: the three cases at a price paid of $100.20 (8.1337% away, Follow it only; 3.0938% away, 79.737186 shares; $4.80 against $5.20, Follow it only), the exact 8% at $100.20 and $92.184, and the 20% example (24.875522 shares) |
| Findings, first reviews | 38 in six reviews. 27 are fixed in the code or the tests. 1 is written into the build record for tasks 6.4 and 7.1. 10 are questions for Astra or the founder (nine questions; four of the ten were also partly fixed). Section 3 |
| Second look at the fixes | Two fresh reviewers. Both: the fixes hold, nothing blocks. 11 findings: 6 fixed, 1 partly fixed, 2 written into the build record for task 7.1, 1 left as a known limit, and **1 put to Astra with no rule changed: on a book already full on a limit, a window's fills are refused together over a rounding remainder of millionths of a dollar, in about a quarter of the windows measured (question 1).** Section 4 |
| Did anything block? | No. Every first reviewer said "ready after fixes", and both second-look reviewers said the fixes hold. One of the two asks for a ruling before task 7.1 uses the window (question 1) |
| Planted bugs, by the first reviewers | 103 planted on the code each saw: 70 killed, 33 got through, none crashed. Every one that got through has a row now, or is accounted for in section 7 |
| Planted bugs, on the final code | 589 planted, one at a time: 574 killed, 15 got through, none crashed. Ten of the 15 are shown to change nothing, three touch only dollars shown and change no answer on 300,000 made-up inputs, two take out a guard that no built case reaches. Section 7 |
| Did a reviewer break a limit of the task? | No folder-wide command was run over `scripts/experiments`, no measurement file was opened, nothing was written to the branch. The reviewers' own notes of what they did beside the brief are in section 9 |
| What nobody checked | Section 8 |

## 2. Who reviewed, and how

Fresh sessions on Sonnet 5.6, as the task prompt orders: six on the build, two on the fixes. Each was a
new session with no view of the build chat. Each was read-only on the repository and worked in its own snapshot: the
whole tree of the commit under review, with its line endings as committed, in a folder outside the repository. None
could write to the branch. No web tool, no model or vendor call, no network.

Each was handed the three pages of the letter word for word (the task prompt of Dec 22; the rulings and the go of
Dec 23; Astra's review of session 1 and the go for session 2 of Dec 23). The builder's own readings were listed apart
and marked as the builder's, not the letter's, with the instruction to judge by the letter. Each was told to plant
bugs of its own, one at a time, and to count them killed, survived or crashed. Each was given a list of this build's
files, and told not to walk, search or copy the experiments folder as a whole: it holds other builds' exam packs and
keys.

| Reviewer | Lens | Its own checks, beside reading |
|---|---|---|
| S2A | Ruling 1: the money answer on the price paid, and exactness | 5,851 built cases at the exact 3%, 8% and one-to-one and one decimal step either side, against a whole-number oracle of its own: no verdict differed. 4,000 made-up setups at an unchanged price and tier: the choice and the fill agreed on every one |
| S2B | Rulings 2 and 3: the report date, and the 20% for one stock | Astra's 20% example with whole-number arithmetic of its own. Every symbol of the research list against the symbol form. The report table row by row |
| S2C | The check at the fill | 3,287 fills after real choices on changed books: none above its chosen size. One mixed book worked by hand with fractions of its own: every ceiling, the size and the binding limit matched, and eight variants more |
| S2D | Several plans in one window | Every order of the plans and of the positions for two windows; 6,701 made-up windows, the combined sums against exact arithmetic of its own: no mismatch |
| S2E | The offline count, and "nothing the app runs imports them" | A recount of its own on made-up prices matched every cell. The count's result checked for adding up, table by table. Nine cut nights: nothing after the cut changed an answer |
| S2F | Unknown and unreadable inputs, the answers' shapes, the tests' honesty | Probes of every answer's shape; 1,028 sized cases through JSON and back; an instrumented test run that found a row whose check never ran |
| S2G, second look | The fixes in the window | 60,000 made-up windows of its own (40,738 kept, 2,869 refused): the second check always implies the first, and a plan that takes no fill changes no other answer. A sweep of 25,600 windows on each of four books, which found S2G-1 |
| S2H, second look | The fixes in the rule, the fill and the count | 40,000 made-up setups of the pullback's levels and 20,000 of the Diversifier's, each chosen, written out, read back and filled unchanged: no difference in size, band side or target check |

## 3. The first reviews: the findings, and what was done

"Fixed" means in the code or the tests of `25718404a`, with a row that fails without it. The row is named.

### Reviewer S2A: ruling 1

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2A-1 | minor | A target that passes exactly could be shown with a reward one last digit under the risk: the two shown numbers came from floating differences | **Fixed.** The verdict is the exact check; at a tie the two are shown as the one number they exactly are. Row: "at a tie the reward and the risk are shown as the one number they exactly are" |
| S2A-2 | minor | Two fixture inputs still did not agree: the order rows' low sat above their close, and a changed close left the dollar volume as it was. The three edge fixtures themselves agreed | **Fixed.** Both are made to agree, through the fixture's own builder. No figure moved |
| S2A-3 | minor | Three plants of its own got through: a band tie on the close with a cost; the target's tie when only the band ties; an unknown close check | **Fixed.** Three rows, among them "a stop exactly 8% under the close is a tie the scan passes, and with the cost counted it is too far" |
| S2A-4 | minor, a note for 7.1 | The price paid is the exact product, and the engine's own floating product can sit a last digit from it. The tie value handed to the book is in the answer, not in the record | **Written into the build record,** section 3: never test the two for equality; read `stop.forBook` from the stored answer |
| S2A-5 | question | A stored band reading that is missing or contradicts the levels still refuses | **Question 13.** Read as a record that contradicts itself (ruling 10), not as the scan's band deciding the money |

### Reviewer S2B: rulings 2 and 3

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2B-1 | should fix, or a question | The check of the fills together gave a refused or cut plan's room to the others | **Fixed,** with S2D-1 below |
| S2B-2 | minor | No row stopped the 20% from matching a symbol by how it begins (`BRK` and `BRK-B`). The code was right | **Fixed.** Row: "one stock is one symbol, to the letter" |
| S2B-3 | minor, or a question | A report date on a day that is no session, between the signal night and the entry, is read as before the entry and sized | **Question 8.** Built to the table's letter and held by a row; the builder recommends the other reading |
| S2B-4 | minor | A setup whose id names another stock than its symbol was sized, and the 20% followed the symbol | **Fixed.** The id is held to the record: no size, and the id is the field named. Row: "an id that names another stock, another night or no family contradicts its record" |

### Reviewer S2C: the fill

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2C-1 | should fix, or a question | The fill matched the book's record of the plan by name and stock only. A stored setup changed after the choice could fill on another stop: 62.093603 shares where the chosen setup was refused | **Fixed.** The record carries the stop and the target it was chosen on, and the fill holds them to the setup's own. Row: "the record must be the one the choice made" |
| S2C-2 | should fix, or minor | The opening half hour's reading carried no date, so another day's reading was taken | **Fixed.** The reading says its session, and it must be the entry session. Row: "a reading of the opening half hour says whose it is". **Question 9** asks Astra to confirm the added field |
| S2C-3 | minor | The chosen size and the cash claim were taken on the record's word: a record edited in two fields at once filled double | **Fixed.** The claim must be the shares at the planned price paid, and free cash with the claim given back must not pass the equity. Rows: the one above, and "free cash is part of equity, and so is free cash with the plan's own claim given back" |
| S2C-4 | minor, a test gap | Nothing pinned a fill price with more than two decimals | **Fixed.** Row: "the price paid is the actual one, to its last digit" |
| S2C-5 | minor, a test gap | A record with no option could fall back on one handed in | **Fixed.** Row: "the option is the one the plan was chosen with, read from the book's record" |
| S2C-6 | minor, a test gap | Free cash above the equity was not tested at the fill | **Fixed,** in the free-cash row above |
| S2C-7 | minor | The fill can answer `not_asked` and `locked` as well as a size and Follow it only, and its description named two | **Fixed** in the description, and in the build record's table of answers |
| S2C-8 | question | What the fill's record carries for task 7.1 | The rule's version and the target are in both records now. The rest is **question 12** |

### Reviewer S2D: the window

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2D-1 | should fix | The check of the fills together gave back the reservation of every plan handed in, also of one that took no fill. Two fills that opened higher could then commit on a third plan's room; and with the third plan handed in for another session, the book was left over the 3% | **Fixed.** A second check on every limit: what the fills take above their own plans' reservations must fit in the room no plan had a claim on before the window. A plan that takes no fill, or is not handed in, stays counted at what it reserved. Rows: five ways the third takes no fill; the third left out or cut to one share; the same on the 3%; and two properties over 435 made-up windows |
| S2D-2 | question | The two liquidity caps are for one order: two plans in one stock take twice the cap | **Question 2** |
| S2D-3 | question | A failed check of the fills together refuses every sized fill, also one that did not cause it | **Question 1** |
| S2D-4 | minor, test gaps | Three plants of its own got through: an open position under a plan's name; a plan carrying a book of its own; names compared without case | **Fixed** by rows, among them "only a CHOSEN plan of the window is replaced by its fill" |

### Reviewer S2E: the count, and purity

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2E-1 | should fix | An app file could reach the rule through the count's door, and this task's tests stayed green | **Fixed.** Row: "the offline count's door is no way in for the app": no file outside the count's own folder imports from it |
| S2E-2 | should fix | The count's report did not say what decides "Sized": the empty book, the plan taken as not checked, no report date known. Its first column read as if the product sizes nothing. The two cost cases do not bracket the product | **Fixed.** The report's head now says each, and why the cost is unknown. The build record's own wrong line ("in the product today, nothing is sized") is corrected |
| S2E-3 | should fix, tests only | A "not trusted" date after the signal night could leak in unnoticed. The code was right | **Fixed.** Row: "a "not trusted" date AFTER the signal night is not asked about" |
| S2E-4 | minor, tests only | The report's tables were weakly pinned: a table of the wrong option or kind of case would pass | **Fixed.** A tally with every cell different, and the whole report text held |
| S2E-5 | question | The scan's guard gained three paths where Phase 0 spoke of one line. One comment said "never the store", which was not literally so. A row title did not name the additions | The comment is reworded and the title extended; no entry changed. **Question 3** |
| S2E-6 | minor | The count's door passed on four names the count does not use | **Fixed.** Dropped |
| S2E-7 | question | The sizes' spread of Phase 0's question 10 is not reported | **Question 7.** The go for session 2 says "Counts only" |

### Reviewer S2F: unknown inputs, shapes, the tests' honesty

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2F-1 | should fix | A row over made-up windows never reached its check: no window of that kind was made | **Fixed.** The made-up windows now hold that kind, and a row counts that every kind is reached |
| S2F-2 | should fix | The same door as S2E-1 | **Fixed,** as S2E-1 |
| S2F-3 | should fix | The fill's description left out two answers | **Fixed,** as S2C-7 |
| S2F-4 | minor | A reason's `limits` was a list of words for one reason and of records for another | **Fixed.** Words in both; the stocks of a 20% row are a list of their own |
| S2F-5 | question | The cash floor rests on the caller's free cash | Partly fixed (S2C-3). The rest is **question 11** |
| S2F-6 | minor | The records carried no rule version and no cash figure | The version is in both records. The cash figure is **question 12** |
| S2F-7 | question | A report said to be unknown, with a date beside it, is sized | **Question 10** |
| S2F-8 | minor | A fact's own window was handed on unchecked: a value that is no date could make the answer unwritable | **Fixed.** Only a date is handed on |
| S2F-9 | minor | On absurd inputs an answer could show an infinity. No size was wrong | **Fixed.** Shown as unknown |
| S2F-10 | minor | A list of plans with a gap in it was accepted | **Fixed.** A gap is a plan with no name |

## 4. The second look at the fixes

Two fresh sessions on Sonnet 5.6, each in its own snapshot of the fix commit (`25718404a`). Each was handed the letter
word for word, the six first reviews' reports as they were written, the builder's list of what was fixed and how, and
the count's result. S2H looked at the rule, the fill and the count; S2G at the window. Both were asked three things:
does each fix do what its finding asked, did any fix break a correct answer, and what do planted bugs of your own show.

Both said the fixes hold and nothing blocks. Eleven findings between them:

| What was done | How many | Which |
|---|---:|---|
| Fixed, in the code or the tests | 6 | S2H-1, S2H-2, S2H-3, S2H-7, S2G-2, S2G-4 |
| Partly fixed, with a question beside it | 1 | S2H-4 (question 14) |
| Written into the build record for task 7.1, with a question each | 2 | S2H-5 (question 15), S2G-3 (question 16) |
| Left as it is and written down as a known limit | 1 | S2H-6 |
| Measured again and put to Astra, no rule changed | 1 | **S2G-1 (question 1): on a full book a window's fills are refused over a rounding remainder** |

The fixes for the second look are in `c882a9e09` and `07f49d76c`. Two of them change code the rule runs: a setup's
family is held to the scan's form, and the distance shown when the price paid is exactly the stop is nothing. One adds
a line to the head of the count's report. One changes a comment (the window's header). The rest are rows. No fresh
reviewer looked at these last changes: the battery of section 7 ran on them, and the full suite.

### Reviewer S2H: the fixes in the rule, the fill and the count

Its verdict: "the fixes hold after changes. Nothing blocks." It found no correct record refused: 40,000 made-up
setups of the pullback's levels (29,107 sized) and 20,000 of the Diversifier's beside a held position and another plan
in the same stock (15,131 sized) were each chosen, written out, read back and filled unchanged, with no difference in
size, band side or target check.

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2H-1 | should fix, tests only | The new row for "the risk is nothing when the price paid is the stop" passed with the fix taken out: its stop was a round number, where the fix changes nothing | **Fixed.** The row now also holds a stop the rule works out exactly and stores a last digit under (10.163658505 and 10.163658504999999). The distance shown there is nothing too, where it had been a last digit above nothing |
| S2H-2 | should fix | The count's report never said its answers are the choice's, not the fill's | **Fixed.** A line at the report's head, "The moment", held by the row that holds the whole report |
| S2H-3 | minor, a test gap | The row that holds the whole report did not pin which cost cases a table's lines are gathered from | **Fixed.** Each cost case of the hand-written tally has a reason, a limit and a stated code of its own |
| S2H-4 | minor | An id that names no family the scan has is still sized | **Partly fixed.** The family is held to the scan's form (a word with no underscore, as the scan reads an id). Which families the scan has is not asked: **question 14** |
| S2H-5 | question, or a note for 7.1 | A stored plan changed consistently (its option, its shares and its claim together) fills above the chosen size; the record's version is not read at the fill | **Written into the build record** (what task 7.1 must store): the stored record is the rule's truth. The version is **question 15** |
| S2H-6 | minor, display only | Near a tie that is not exact, a failed target can show a reward equal to the risk. Seen on targets built to mirror the stop | **Left, as the reviewer advised, and written down** as a known limit: the two figures are for show, the verdict is the exact check |
| S2H-7 | minor, a test gap | No row held "a ceiling past what a number holds exactly shows no dollars" | **Fixed.** In the opening half hour's row |

It also read the first reviews' findings in its lens again, one by one: fixed, except where this table says otherwise,
and it noted that a reason's `because` still passes on the caller's own words (S2F-8's second half), which is written
down as a known limit.

Its planted bugs: 27 planted, 20 killed, 7 got through, none crashed. Two of the seven change nothing (a target read
with a fallback that a sized answer never needs; a poor plant of its own, which it replaced). The other five are the
rows above.

### Reviewer S2G: the fixes in the window

Its verdict: "the fixes hold, and nothing blocks the Hold PR. But S2G-1 should be fixed or ruled on before task 7.1
calls the window." It checked the builder's two claims about the second check and both hold: a window that uses no
freed room is always within its limits (60,000 made-up windows of its own: 40,738 kept, 2,869 refused, no row broke
it), and a plan that takes no fill changes no other plan's answer and no verdict (0 differences in the same windows).

| Id | Their word | Finding | What was done |
|---|---|---|---|
| S2G-1 | should fix, or a question for the founder | On a book that is full on a joint limit, two plans that both open above their planned price are refused together over millionths of a dollar: the room no plan claimed is only a rounding remainder, and each fill may use it. 6,564 of 25,600 windows on a book full on the 3%; 5,578 on one full on the joint stressed loss; none with room to spare. The refused row shows the limit met exactly. Not caused by the fix: the first code refused these too | **Measured again by the builder on the final code, to the same counts, and put to Astra as question 1, to rule before task 7.1.** No rule is changed: each plan beside the others reserved in full, the fills together against every limit, and exact arithmetic are the letter, and A11 gives no rule for cutting. The case is held by a row as built ("a book full on the 3%, and two stocks that both open a cent or two higher"), the file's header says it, and the build record's section 6 has the table |
| S2G-2 | minor, test gaps | Three of its plants got through: exactly the free room was never tested with a fill above its reservation; the "each limit once" half of a first-review fix was unpinned; nothing held that a fill at its planned price is refused with the others | **Fixed.** Three rows: "EXACTLY the room that was free" (kept, and one cent less refused); two stocks over their 20% in one window (the limit named once, both stocks); "a fill at the price it was planned on is refused with the two that open higher" |
| S2G-3 | minor, or a note for 7.1 | The window's cash row adds each fill's exact dollars, and a book keeps whole cents: with each fill's cash rounded up, its case ends the book one cent under its floor | **Written into the build record** (what task 7.1 must store) and put as **question 16**. Run again by the builder: free cash $10,145.31, floor $10,000.00, the two fills $5,008.91 in whole cents against $5,008.90. The row stays exact, as the fill's own check is |
| S2G-4 | minor | The window file's header said a risen equity alone could refuse a window. It cannot | **Fixed.** The header now says what it takes: two fills that each take more of one limit than their own plans reserved |

It read the first reviews' window findings again: the freed-room finding (S2B-1, S2D-1) fixed, and it found no way to
use freed room; the open record and the plan's own book (S2D-4) fixed; the row that never reached its check (S2F-1)
fixed; the reason's shape (S2F-4) fixed; a gap in the list (S2F-10) fixed; the two kept questions unchanged. The counts
in the test's own comment (435 made-up windows: 312 kept, 104 refused, 19 with no fill) matched what it printed from
an instrumented run.

Its planted bugs, all in the window's file: 27 planted, 22 killed, 5 got through, none crashed. Three of the five are
the rows of S2G-2. One (the refused answers sharing one reason record) the builder had already given a row. One is the
known plant that changes nothing: the first check left out of the verdict, which the second check implies.

## 5. For Astra and the founder to rule

The questions are written out in the build record, section 11, and in the stop report's page for Astra. In short:
which fills are refused when a window fails its check together, which the second look showed is common on a full book
and over a rounding remainder (1, to rule before task 7.1); whether the liquidity caps are for one order or
one stock (2); the scan guard's three paths (3); the symbol's form (4); the option read from the book's record (5); a
setup whose close check failed is not judged again (6); the count reports counts, not the sizes' spread (7); a report
date between the signal night and the entry session (8); the opening reading's session (9); a report said to be
unknown with a date beside it (10); how far the rule checks the book's cash (11); what the fill's record carries
(12); a stored band reading that contradicts the levels (13). Three more came from the second look: a family the scan does not have (14); the rule's version on a stored plan (15); the window's exact cash beside a book's whole cents (16).

## 6. The first reviewers' planted bugs

Each reviewer planted in its own snapshot, on the code it saw (`f15a36272`), with the builder's battery tool or its
own.

| Reviewer | Planted | Killed | Got through | Crashed |
|---|---:|---:|---:|---:|
| S2A | 16 | 12 | 4 | 0 |
| S2B | 15 | 13 | 2 | 0 |
| S2C | 18 | 14 | 4 | 0 |
| S2D | 15 | 12 | 3 | 0 |
| S2E | 16 | 6 | 10 | 0 |
| S2F | 23 | 13 | 10 | 0 |
| **All** | **103** | **70** | **33** | **0** |

S2E's ten: three were imports through the count's door, which this task's own tests did not catch (two of them were
caught by another build's census row); seven were gaps in the count's tests.

All 103 were planted again by the builder on the final code, three of them against two sets of test files each, which
makes 106. On the final code: 103 killed, 3 got through (A1.S11, F1.S08, F1.S14), each accounted for in section 7.

## 7. The battery on the final code

Every planted bug of this session was planted again, one at a time, on the final code (`07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`): the
builder's own from before the reviews, the new ones written for each fix, and every reviewer's own list as the
reviewer wrote it. A plant whose line a fix had moved was cut again to the same change (46 were); none was dropped.
Before the run, every plant's text was checked to stand exactly once in the final code: 589 of 589.

The run: four snapshots of the commit, fourteen rounds, each round holding the suite lock, so that no round ran beside
another chat's suite or planted-bug run. A plant is killed when a row fails, gets through when every row passes, and
is crashed when its run times out or breaks. A crash is run again, never counted; there was none.

| Whose plants | Planted | Killed | Got through | Crashed |
|---|---:|---:|---:|---:|
| The builder's, before the reviews | 365 | 358 | 7 | 0 |
| The builder's, written for the fixes | 64 | 62 | 2 | 0 |
| S2A | 16 | 15 | 1 | 0 |
| S2B | 15 | 15 | 0 | 0 |
| S2C | 18 | 18 | 0 | 0 |
| S2D | 15 | 15 | 0 | 0 |
| S2E | 18 | 18 | 0 | 0 |
| S2F | 24 | 22 | 2 | 0 |
| S2G (second look) | 27 | 26 | 1 | 0 |
| S2H (second look) | 27 | 25 | 2 | 0 |
| **All** | **589** | **574** | **15** | **0** |

### The fifteen that got through

| Plant | What it changes | Why no row fails |
|---|---|---|
| B04 | A size of exactly the largest whole number of micro-shares is refused | Changes nothing: such a size is refused either way. Known from session 1 (its review record, section 6) |
| N32, D29 | Any two digits are read as a month | Changes nothing: the calendar check refuses a month outside 01 to 12 all the same. Known from session 1 |
| K47 | The count: a share's tally is of every stock its process holds | Changes nothing: a process loads the prices of its own share of the stocks only |
| T04 | The fill: a reading with no usable value still says its session | Changes nothing: the session of a reading is read only where its share count is usable |
| V03, G2.R05 | The window: the first check is left out of the verdict | Changes nothing: a window that uses no freed room is always within its limits. Held by a row over 435 made-up windows, and by S2G over 60,000 of its own |
| F1.S08 | The fill gives back the claim the record says, not the one it works out | Changes nothing: the plan's own record is taken only when the two are the same |
| H1.H17 | The opened record's target falls back to the stop when there is no target | Changes nothing: a sized answer always has a target |
| H2.R05 | The count's report: the cost a side from the slippage alone, times four | Changes nothing on the tiers the count uses (5 + 15 basis points is 4 × 5, and nothing is nothing). Its reviewer called it a poor plant and wrote another, which is killed |
| C11, C12, C20 | Dollars shown are worked from plain floating products | They touch only dollars shown, never a size, a verdict or a reason. Run on this session's code: 300,000 made-up inputs (205,237 of them sized), each answered by the rule and by a copy with the plant in it, and the whole answers compared. None differs. Not proven equal: a product that lands exactly on half a cent could round the other way. Known from session 1 |
| A1.S11, F1.S14 | The float clamp on the distance handed to the book is taken out | Not shown to be reachable: in 42,084 fills built within three last digits of the 3% and 8% bounds, none where the clamp changes the figure. It is a guard for a case the tests cannot build |

Ten change nothing, shown one by one. Three touch only dollars shown. Two take out a guard that no built case reaches.
None changes a size, a verdict or a reason on any input found.

### Between the two runs

The same battery ran first on the fix commit (`25718404a`), also in rounds under the lock: 528 planted, 504 killed, 24
got through, none crashed. What was done about the 24:

| What | How many | Which |
|---|---:|---|
| A row written, and the plant is now killed | 10 | The stop-tie display on a stop stored a last digit under (U01); a ceiling past what a number holds exactly (U18); the count's report gathering its lines from fewer than all three cost cases (M03); free cash above the equity at the fill, on a book that does not hold the plan (C1.S2C05); a record that says another claim than the rule works out, in a window (F1.S05); the opened record's stop at a tie (F1.S21); two stocks over their 20% in one window (V10); the refused answers sharing one reason record (V18); a run whose second process fails (E5.N11); a run on a file whose two families' planned nights differ (E5.N12) |
| The plant cut again | 1 | N35: a fix had moved the line it changed, so the same change no longer did anything. Cut again to the same bug, it is killed |
| The reviewer's list of tests widened | 1 | F3.G01 (an app file reaching the rule through the count's door): it got through the three test files its reviewer ran, which leave out the rule's own guard row. With that file in the list it is killed |
| In the table above | 12 | B04, C11, C12, C20, N32, D29, K47, T04, V03, F1.S08, A1.S11, F1.S14 |

The three others of the fifteen (G2.R05, H1.H17, H2.R05) are from the second look's own lists, which were planted for
the first time in the final run.

## 8. Not checked by anybody

- **The real count was not recounted by a reviewer.** No reviewer opened the saved measurement file; the count's
  figures were checked for adding up, and its code on made-up prices. The builder ran the real count twice, before and after the review fixes, and the two runs agree in every figure (the build record, section 8).
- **No reviewer ran the full suite or anything on Linux.** The builder ran the full suite once, on Linux, on the merged
  tree: the build record, section 13.
- **The engine's own money path.** Whether task 7.1's book can commit exactly the shares the rule gives is task 7.1's;
  one row holds that a size reads back as the same count through the book's own conversion.
- **A book with a real history.** Every book in the tests is made up.
- **The two questions that would change code** (1 and 8) are built one way and held by rows; nobody could check which
  way Astra will rule. None of the ways out named in question 1 is built or tested.
- **The last two commits of code** (the second look's fixes and rows) were seen by no fresh reviewer. The battery of
  section 7 and the full suite ran on them.

## 9. What the reviewers did beside the brief

Read from each reviewer's own report and from its transcript, command by command.

- **No folder-wide command over `scripts/experiments`.** Their recursive searches were pointed at `api`, `src` and
  `test`. S2E read two named files of `scripts/experiments/setup-scan-2026/` that the count's door imports, and searched
  only the count's own folder.
- S2E ran one read-only `git show` of the scan's guard at the base commit, where the brief allowed only the `git diff`
  form. It said so itself.
- Scratch scripts: several reviewers wrote probes into their own snapshots. A probe that names the rule turns the "nothing
  the app runs reads it" row red in that snapshot; they moved or renamed the probes. S2A briefly made, and removed, a
  folder beside its snapshot.
- None wrote to the repository, opened a measurement file, an outcome file or a secret file, or used the network.
- **The second look.** Neither reviewer ran a folder-wide command over `scripts/experiments` (read from both transcripts, command by command). S2H ran one read-only `git show` of four files to compare their bytes, and started its first three planted-bug runs while the suite lock was held by another chat. It said both itself; none of its results was a crash or a timeout, and every one of its plants was run again by the builder under the lock. S2G started its runs only when the lock showed free. It added one print line to a test file in its own snapshot and took it out again: the file compares equal to its backup.
