# Sizing a paper trade (beta task 6.2), session 2: the price paid, the fill, the window, the count, and Astra's rulings of 24 December. Review record

Dec 24, 2026. Branch `claude/trade-sizing-fill`. The code reviewed first is `f15a362722e0bc36ff21517664b2fd2ce9229d93`;
the fixes are `25718404a14989925e5eacd2138e681d2b105800`; the second look's fixes and rows are `c882a9e0941037fa37d8151abb0d986a2f0b740c` and `07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`; the final code of those reviews is `07f49d76cb9a06286fd596aaa33c2473b1b5e8c9`. **Parts 1 and 2 (Astra's rulings of
24 December) came after, the same day, with planted bugs and a fresh review of their own: section 10. The final code
of Part 2 is `0da86753bf1a2c4afc7e43106fecd1723fcd3d12`.** **Part 3 (Astra's review of session 2, her four changes
before the merge) came after that, with planted bugs and a fresh review of its own: section 11. The final code of
Part 3 is `b071931c688cad2eada37bf87c0e07ba4820cc30`.** **Part 4 (Astra's review of Part 3, her questions 25 and 24,
the last planned round) came on Dec 25, with fresh readers and planted bugs of its own: section 12. The final code
now is `c1b59f8ee237723ba26637aab36a5652b36d6013`.** The build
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
| **Parts 1 and 2 (the rule at v0.3 and v0.4): the fresh review** | One fresh session on Sonnet 5.6: "ready after fixes. Nothing blocks." Every figure of Astra's table for the rule reproduced with scripts of its own. Nine findings: 4 fixed, 2 put as questions, 3 kept as built and stated. Its own 25 planted bugs: 23 caught, 2 got through, both closed with a row. **Section 10** |
| **Parts 1 and 2: the builder's planted bugs** | Before the review: 84 on Part 2's lines, all caught after three rounds (the first caught 76 of 83). On the final code: 104, of which 103 were caught and the one that got through is closed with a test block. The reviewer's own, run again on the final code: 24 of 24 caught. **Section 10** |
| **Part 3 (the rule at v0.5): the fresh review** | One fresh session on Sonnet 5.6, two looks. Changes A and C held under every probe. It got round changes B and D as first built, and in its second look round an older protection of Part 2. Eight findings by its own grades (6 confirmed, 2 ungraded): 5 fixed, 2 kept as built and stated, 1 a limit put to Astra as question 24. **The last fix was seen by no reviewer. Section 11** |
| **Part 3: the builder's planted bugs** | On the final code: 177 planted, 176 caught, 1 got through, none crashed. The one changes no answer any more. **Section 11** |
| **Part 4 (the rule at v0.6): the fresh readers** | One fresh reader on Sonnet 5.6, as the page asks: no finding above MINOR, and no plan given money against Astra's rulings. 5 findings by its own grades, each confirmed by a second fresh reader told to refute it: 4 fixed, 1 stated. A second look at those fixes, beyond the page: 5 findings; second readers 4 CONFIRMED and 1 PARTLY; 3 fixed, 2 kept as built and stated. The second look's fixes were read by no reader. **Section 12** |
| **Part 4: the builder's planted bugs** | On the final code: 61 planted, 60 caught by failing rows, 1 got through, none crashed. The one changes no answer. **Section 12** |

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

**Since then all sixteen are answered,** by Astra's page of 24 December and by the plan thread; the build record's
section 11 has each answer and what was done with it. The questions open now are its 17 to 23; two of them (22 and 23)
came out of the fresh review of section 10.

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
  section 7 and the full suite ran on them. (The fresh reviewer of Part 2 was handed them later, and read the code that
  holds them: section 10.)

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

## 10. Parts 1 and 2 (Astra's rulings of 24 December): the planted bugs and the fresh review

Added Dec 24, 2026, after sections 1 to 9 were written. Those sections describe the review of the code of
`07f49d76c` (the rule at v0.2) and are left as they were. This section covers what came after: Part 1 (`8ed70f2c7`,
v0.3), Part 2 (`bfd38dafb`, v0.4), the fixes of the fresh reviewer's findings (`a45f9742d`) and one more test block
(`8dceb0cc7`). The final code is `0da86753b`.

### The verdict first

| What | Verdict |
|---|---|
| The fresh review the plan thread asked for | One fresh session on Sonnet 5.6, read-only, on a snapshot, with a file list. Its verdict, word for word: **"ready after fixes. Nothing blocks."** |
| Astra's figures | **Every figure of her table for the rule reproduced by the reviewer with scripts of its own,** the two "today" figures among them: with the reservations taken out, the grids refuse 6,564 and 5,578 windows. It found no two sentences of Astra's page that cannot both be built |
| Did it find a wrong size? | **Not on records as the rule makes them. On a record changed after the choice, yes:** a plan whose record was changed handed its part of the opening half hour to the stock's other plan (P2R-1). Fixed |
| Its findings | Nine. 4 fixed in the code or the tests (one of them in part: what the rule cannot see is a carry for task 7.1). 2 put as questions with nothing changed in the rule (questions 22 and 23). 3 kept as built and stated in the build record |
| Its planted bugs | 25 planted on the code it saw: 23 caught, 2 got through, none crashed. Both that got through have a row now, and so has the one that only a row about the file's own text caught |
| The builder's planted bugs, before the review | 84 on Part 2's lines. All caught after three rounds: the first caught 76 of 83, and each of the seven that got through got a row |
| The builder's planted bugs, on the final code | **104 planted on `a45f9742d`, one at a time: 103 caught, 1 got through, none crashed. The one that got through got a test block (`8dceb0cc7`) and is caught now. No line of the rule changed after that run** |
| The reviewer's own planted bugs, run again by the builder on the final code | 24 of its 25, on the code of `8dceb0cc7`, the run holding the suite lock: **all 24 caught.** The 25th (X15) no longer finds its line, which a fix rewrote; the same change planted on the new line is the builder's R-18: caught |
| What no reviewer saw | **The fixes of the reviewer's own findings.** They were checked by 20 planted bugs of their own, by the whole battery run again and by the full suite. The plan thread asked for one reviewer; no second was called |
| What the reviewer did not check, in its own words | The count on real prices; the Linux suite, the lint gate and the build; three large test files line by line; the two older commits as commits (it read the code that holds them) |

### Who reviewed, and how

One fresh session on Sonnet 5.6 (`claude-sonnet-5-6`), named P2R: a new session with no view of the build chat,
22 minutes, 46 commands. Read-only on the repository. It worked in a snapshot of `bfd38dafb` outside the repository,
with the line endings as committed. No web tool, no model or vendor call, no network.

It was handed, word for word: the task prompt of Dec 22; the rulings and the go of Dec 23; Astra's review of session 1
and the go for session 2; the plan thread's page of Dec 24, 11:05 AM Central; and Astra's page of Dec 24 with the plan
thread's "Part 2's go". The builder's own readings were listed apart and marked as the builder's, with the
instruction to judge by the letter. It was given two diffs (everything since the last commit a reviewer had seen,
`25718404a`, which holds the two code commits no reviewer saw in session 2; and Part 2 alone), the builder's 84
planted bugs with their results, and a script to plant its own.

**The file list, and the experiments folder.** The reviewer got a list of this build's files and was told to open
nothing else unless an import line of a listed file names it. Its snapshot held no `scripts/experiments` folder but
the offline count's own eight files, each copied by name, and the two files the count's door imports by name
(`setup-scan-2026/files.mjs` and `setup-scan-2026/offline.mjs`: not this task's, not under review, needed for the
count's test to load). No name holding "cases.", "answer_key" or "KEY_SOURCES" was in the snapshot, the names matched
as they are written. This task's own made-up fixture `tradeSizingCases.js`, with a capital, was in it: the build
record's question 21.

### Its own checks, beside reading

| Check | What it found |
|---|---|
| Astra's table, by scratch scripts of its own | 41.064804 and 41.064804; 41.064804 and 50.47343 when one opens higher; 60.797015 alone; $2,900.568 of planned loss, $1,999.98 of it held before; 74.641108 and 37.280135 at $100.41 and $100.42; two $5,000 orders: the first fills $5,000 and the second has no room; plans of 60 and 40: 30 and 20, and 20 still when the first is broken or left out; Saturday 13 June: `report_unreadable`; a made-up family and a `ct1` id on Trend Follower levels: `family_not_supported`; a $125 target beside a $108.40 average: `levels_unusable`, naming the target |
| The two full grids of 25,600 windows | 0 and 0 refused. With the four reservations taken out of today's rule: **6,564 and 5,578**, Astra's "today" figures |
| The two grids with room to spare ($135 and $136 stops), all 25,600 windows each | 0 and 0, with the reservations and without. The test file runs every fifth mark of these two |
| The scan's name for the Contrarian's levels rule, moved to a made-up v0.2 in the snapshot and put back | The rule sized the new version at once and refused a plan chosen under the old one (P2R-2) |
| What the rule file imports | About 30 more modules through the scan's list of families, the nightly prices' reader and store among them (P2R-9) |
| The untouched snapshot | 342 rows pass: 293 in the five quick files, 3 grid rows, 46 of the count |

### The findings, and what was done

| # | Its severity | The finding | What was done |
|---|---|---|---|
| P2R-1 | Should fix | **A peer record that is wrong hands its part of the opening half hour to the other plan.** Astra: "The denominator includes every plan reserved before the window, including any that fail, shrink or are omitted." With plans of 60 and 40 shares: the first plan's record changed to name another entry session, or to say 1 share with its old claim, was refused for its own fill, and the second plan then filled 40, not 20 | **Fixed, the stricter way.** Every chosen plan's claim is held to its shares at its planned price paid: a record that says another claim cannot be read, and no plan of the book is sized or filled beside it. In a window, a plan handed in whose record names another entry session than its setup's is refused as before, and the stock's other plans are not filled either: each says `book_position_unusable`, naming the record, because `record_names_another_entry_session`. **Not closed, and it cannot be in the rule:** the same record on a plan that is not handed in. A row holds that this is so, and it is a carry for task 7.1 (build record, section 3, carry 10) |
| P2R-2 | Should fix, or a question | **A version the scan moves to is sized at once, with no review.** Astra: "An unfamiliar family or incompatible version gets Follow only until explicitly supported." The rule reads the three pairs from the scan's list as it stands; only one test row holds them letter for letter | **The code is kept, the comment made true, and it is question 22.** The plan thread's page orders it this way: "Read the names from the scan's own constants, do not type them again." The builder's recommendation is in the question: type the three pairs in the rule, with a row that holds them equal to the scan's |
| P2R-3 | Question, carry | **A plan already filled leaves the group.** With the first plan written as an open position, the second fills 40, not 20: a filled record says neither its entry session nor its window | **Stated, and it is question 23.** The rule asks for the book as it stood before the window, and says so in its header now. Build record, section 3, carry 8 |
| P2R-4 | Minor | **Test gaps:** two of its planted bugs got through (whether a reading is known was no part of what is compared; a session the market closes early, refused as a known report date), one was caught only by a row about the file's own text, and the two grids with room to spare run at every fifth mark | **Three rows added,** one for each of the three bugs. The grids with room to spare stay at every fifth mark in the test; all 25,600 windows of each were run by the builder's scratch script and by the reviewer: 0 and 0 |
| P2R-5 | Minor | **`fillWindowOf` can throw where `fillTradeOf` refuses:** an opening reading whose count is a big-number value | **Fixed.** The window no longer writes the caller's values out to compare them; it makes words of its own. Rows for a big-number count, a count as text and a value that holds itself |
| P2R-6 | Minor | **One stray plan blocks the whole stock:** two good plans and one with no reading all answer `opening_volume_unknown` | **Kept, as the stricter reading.** Astra: "Missing, stale or irreconcilable opening data means `opening_volume_unknown` for the affected stock." Stated in the build record, section 10, row 63 |
| P2R-7 | Minor, question | **One record of an older shape makes the whole book unusable,** in any stock | **Kept.** A position is never skipped. No such record exists: nothing calls the rule. Carry 9 for task 7.1: bringing older records up to date is the caller's |
| P2R-8 | Minor | A record with no option answers `option_unknown`, not `plan_unusable` | **Kept and stated** (build record, section 10, row 64). The refusal names the option either way |
| P2R-9 | Nit | A comment on the daily volume's row said "not being filled here" where the code counts the plans not handed in; the rule file, headed PURE, imports about 30 more modules through the scan's list | **The comment is fixed. The imports are stated** in the code, in the build record's known limits, and in question 22, which would take them out again |

The reviewer also said the Contrarian's count was not verified by it: no test holds 8,148, 6,429, 0, 2,560 and 2,718,
and it opened no measurement file. That is right: those figures come from the count's run on the saved file, which
the builder ran (build record, section 8), and they equal Astra's.

### The reviewer's planted bugs

25 planted on `bfd38dafb`, one at a time, against the five quick test files: **23 caught, 2 got through, none
crashed.**

| Its id | The change | Result then | Now |
|---|---|---|---|
| X01 to X07 | The stock's group and the reservations: only peers of the same family counted; peers' dollars taken as their rounded claims; only the last peer in the share-out; the stressed loss a share not capped; the exposure divided by a price one part in a million low; peers matched on the book's marks session; the opening shares rounded down to hundreds first | Caught | All seven run again on the final code: caught |
| X08 | A session the market closes early is refused as a known report date | **Got through** | A row: the day after Thanksgiving and Christmas Eve are trading sessions and are placed like any other. The builder's R-20 plants the same change on the final code: caught |
| X09 to X12 | The calendar not asked for a date before the entry; a missing levels rule in the scan's record passes; a Contrarian target within a cent of the average accepted; any version accepted | Caught | All four run again on the final code: caught |
| X13, X14 | A claim above, or a cent under, the shares at the price believed | Caught | Both run again on the final code: caught |
| X15 | Whether a reading is known is no part of what the window compares | **Got through** | A row: a reading said not to be known beside a known one of the same count are two readings. The line was rewritten by the fix of P2R-5; the builder's R-18 plants the same change on the new line: caught |
| X16 to X18, X20, X22 | Plans with no reading left out of the comparison; the refusal of a window names stocks for the 20% only; the combined daily volume forgets the plans not handed in; a reading need not name the entry session; open positions counted as peers | Caught | All five run again on the final code: caught |
| X19 | The daily volume's second check (room that another plan claims) dropped | Caught, **only by a row that reads the file's own text** | A row by behaviour: a fill far within the stock's allowance that takes room another plan claims is refused. The builder's R-19: caught, by two rows |
| X23 to X26 | X19 again another way; the freed room judged against the whole pool; a later entry session on the plan's own record accepted; readings compared only where a stock has more than two plans | Caught | All four run again on the final code: caught |

### The builder's planted bugs

Each planted in this worktree, one at a time, by a script that writes the changed line, runs the test files that
cover the file, and writes the file's own bytes back; a control with no bug in runs first and must be green. Every run
held the suite lock, so none ran beside another chat's suite. A bug counts as caught when a row fails; none crashed or
ran out of time.

| Run | On | Planted | Caught | Got through |
|---|---|---:|---:|---|
| The first | Part 2's code before it was committed | 83 | 76 | Seven, below |
| The second, after rows for the seven | The same, with the rows | 84 (one added) | 83 | One of the seven again: the first row written for it did not reach it |
| That one, alone, after another row | | 1 | 1 | None |
| The grid: no reservation is a ceiling, against the grid test | | 1 | 1 | None. **The two grid rows fail with 6,564 and 5,578 windows refused: Astra's "today" figures** |
| **The final battery, after the review's fixes** | `a45f9742d` | **104** | **103** | One, below |
| That one, alone, after a block was added to its row | `8dceb0cc7` | 1 | 1 | None |

The 104 are the 84 of before (three found their lines again after the fixes moved them) and 20 on the lines the
review's fixes wrote: the claim held for every chosen plan (6), the record that names another entry session (8), the
readings told apart (3), and the reviewer's three (X08, X15, X19) planted again on the final code. By ruling: question
1, 19; question 2, 25; question 3, 12; question 4, 10; the confirmations, 17; the version, 1; the review's fixes, 20.

**The eight that got through, and the row each got.**

| The planted bug | Why it got through | The row now |
|---|---|---|
| A null target always accepted for the Contrarian | No row had a Contrarian record with no target beside an average above its close | Such a record is `levels_unusable`, naming the target; and one whose stored close check agrees with its missing target stays `no_target` |
| A chosen plan need not say its entry session | Every fixture's plan said it | A chosen plan with no entry session, or no window, makes the book unreadable |
| Another session's plans counted in the combined daily volume | No window held a plan of another session in the same stock | One does, and its dollars are not charged to this window |
| The combined daily volume takes the largest of two readings | No window had two readings of one stock's dollar volume | One does: the smaller is used |
| The two versions swapped on the filled position | The choice and the fill were always of one version in the tests | A plan chosen under an earlier version: the filled record says each in its own place |
| A version change alone cancels the choice | The same | The same row: the plan is filled |
| The answer's plan says today's version | The same | The same row: the answer's plan says the version it was chosen under |
| Only the first of a stock's other plans is refused beside a record that names another entry session (final battery) | The row's stock held two plans, and the one to refuse stood first | A stock of three plans: both others are refused; and the stray as the plan that stands first |

### Between the runs

- A full run takes about a quarter of an hour, so each ran in the background while the records were written. Nothing
  else was run in the worktree, edited or committed while a run had a file changed.
- After the fixes of the review, three of the 84 planted bugs no longer found their lines. Each was pointed at the
  same change on the new line before the final battery, so none was dropped.
- The final battery ran on `a45f9742d`. The one row block added after it changes a test file only; the one bug it
  was written for was run again and is caught. No line of the rule changed after the final battery.

### What the reviewer did beside the brief

Read from its own report and from its transcript, command by command (46 commands).

- **No folder-wide command over `scripts/experiments`.** It read the count's own files by name, ran the count's test
  file, and searched its two diffs.
- It opened nothing under the measurements folder, no outcome file, no secret file, and used no network.
- It ran two read-only `git show` commands against the repository, of named files, to check that the files it had
  changed in its snapshot were back as committed. Read-only git was allowed by its brief.
- It wrote scratch scripts into its snapshot's own review folder, and renamed them when done so that the row that reads
  every file name stays green. It made, and removed, four changed copies of this build's files beside the originals in
  its snapshot. Its snapshot's rule, fill, window and count files and the scan's levels file compare equal to the
  commit, byte for byte (checked by the builder).
- It did not run the count, and wrote nothing to the repository.
- It did not take the suite lock for its planted-bug runs; its brief did not ask it to. None of its results was a
  crash or a timeout. Every one of its planted bugs that still finds its line was run again by the builder on the final code, the run holding the lock: all caught (the table above).

### Not checked by anybody, after Part 2

- **The fixes of the reviewer's findings** (`a45f9742d`, and the test block of `8dceb0cc7`) were seen by no fresh
  reviewer.
- **The Contrarian's count was recounted by no reviewer.** The builder's count and Astra's were made apart and agree
  in every figure.
- **Whether a caller can keep the promises the rule now leans on:** the book handed in is the one before the window;
  every chosen plan's record is as the rule made it; a record's entry session is its setup's. Those are task 7.1's, and
  are written out as carries in the build record, section 3.
- **A book with a real history.** Every book in the tests is made up.
- **The three questions that would change code** (17, 22 and 23) are built one way and held by rows; nobody could check
  which way they will be ruled.

## 11. Part 3 (Astra's review of session 2, the rule at v0.5): the planted bugs and the fresh review

The plan thread's Part 3 page asks for: "Planted bugs for each change, undone by editing back. One fresh reviewer on
Sonnet 5.6, given a **file list**." Both were done. The code the reviewer read first is
`aff72fdecd491c5e3a728de67895da5a304135a2`; its findings were fixed in `a594ec6fb7b4fa9f5d1a9d0a37c872fdd48e9ae3`,
which it then looked at again; the one finding of that second look was fixed in
`b071931c688cad2eada37bf87c0e07ba4820cc30`; the final code is `b071931c688cad2eada37bf87c0e07ba4820cc30`.

### The fresh review

**Who and how.** One fresh session on Sonnet 5.6, with no earlier context, read-only on a snapshot of the commit
outside the repository (LF line endings; of `scripts/experiments` only the count's own eight files and the two files
its door names, each put there by name). It was given the two letters word for word (Astra's review and the plan
thread's Part 3 page), a list of 18 files by name, the diff against the Part 2 head, and the three rule files as they
were before. It was told: no git, no network, no install, no search over the snapshot as a whole, never to list,
search, copy or compare `scripts/experiments`, and no file whose name holds `cases.`, `answer_key` or `KEY_SOURCES`.
It could write probe tests of its own in the snapshot and had to delete them.

**Its verdict, first look:** changes A and C held under every probe it ran. Change B could still be got round with
Astra's own $8 million and $5 million case. Change D handled her case as written and had an edge.

**Its findings, by its own grades.** Six findings: four it marked CONFIRMED by a probe it ran, two it gave no grade
(wording, and comments).

| | Its finding | Its grade | What was done |
|---|---|---|---|
| P3R-1 | **Change B got round.** Her case, with the second plan handed in under another symbol on its setup (its id and its record in the book unchanged). That plan failed alone and took its $5 million reading out of the stock's readings with it; the first plan filled its $7,510.05 again. The same grouping held the opening half hour's readings | CONFIRMED | **Fixed.** A reading is held against every stock its plan is said to be of: the setup's symbol and the stock the setup's id names. Rows for the day's reading and for the opening half hour's, each shown red on the code as first built (the first plan sized, $7,510.05; and 60 shares where the stock's other reading allowed 30) |
| P3R-2 | **Change D, an edge.** A chosen record whose id is of another form AND whose symbol is changed: the id names no stock, so only the stock now written in the symbol was refused, and the stock the record had left got 40 shares again | CONFIRMED, edge case | **Fixed, the stricter way.** A chosen plan whose id is no setup's id cannot be read: no setup of any stock is sized or filled beside it. An id's stock must be a symbol. Rows at the choice and in the window, handed in and not, shown red on the code as first built |
| P3R-3 | A record named for two reasons (its name used twice, and its symbol not its id's) was named twice in the reason | CONFIRMED, minor, no money moves | **Fixed:** named once. A row |
| P3R-4 | Change B refuses more than the letter across entry sessions: a plan of another entry session, not in the book, handed in with another reading, refused the stock's two valid plans | CONFIRMED, low | **Kept as built, and stated** (build record, section 20, change B). One call of the window is one entry session; the refusal is on the safe side and needs a window put together wrongly |
| P3R-5 | Two readings that both say "not known", for different reasons, count as one reading: each plan gives its own reason and not `readings_differ`. Fields outside the reading are not compared | No grade ("wording only"; no money moves) | **Kept as built, and stated** (the same place). The opening half hour's reading has been told this way since Part 2 |
| P3R-6 | Two comments outside the changed lines were no longer true: the window file's header said the two volume limits are each plan's own; a fixture's comment said the rule reads its three families from the scan | No grade | **Both corrected** |

It also named what no row held (its findings 1 to 4: rows added for 1 to 3), which assertions are controls and not
guards (the "legitimate null" rows: they pass on the old code too, as controls should), and one thing that is no gap
(the new test file moves only the setup version; a changed levels rule is held by rows that were there).

**What it checked and found sound** (its own words, shortened). Change A: every wrong target it tried was refused for
both families at the choice and at the fill (the next double either side of the high, the high moved by one double,
a missing, text or NaN high, a null or missing target). It swept 30,000 records made by the scan's three levels
functions: none was `levels_unusable`, and all 14,802 null targets gave `no_target`. Change C: every altered setup
version, levels rule or missing scan record was refused for all three families; changing the scan's own version, the
list's or the not-trusted list's alone still sizes. Change D: a changed symbol, handed in or not, refuses the stock it
left, and a third stock fills. Change B: her case, and an odd value on any plan handed in, refuse the stock, and other
stocks go on.

**The second look, at the fixes.** The same reviewer, on a new snapshot of `a594ec6fb`, with the diff of the fixes,
asked to break them: to run its own probes again, to get money past changes B and D another way, to find an honest
input now refused, a new row that would pass with its fix taken out, and a comment the fixes made false.

Its verdict: "findings 1, 2 and 3 are fixed as reported. I found one more hole of the same kind as finding 1, in the
entry-session protection, which the fix did not touch." Two findings, both graded CONFIRMED.

| | Its finding | Its grade | What was done |
|---|---|---|---|
| P3R-7 | **The protection for a record of another entry session (Part 2) told the stock's plans by the symbol of the setup handed in.** The 60 and 40 fixture; the first record's entry session changed, and the symbol of the setup handed in for it changed as well. The second plan was sized 40 shares ($4,020.02), where the control gives 20. It needs two changes and it predates Part 3 | CONFIRMED | **Fixed** in `b071931c6`: such a plan is held against the stock its id names too. A row, red before the fix (40 shares) |
| P3R-8 | **Limits of D and B that remain, which the records cannot show:** a record whose id and symbol are both rewritten to the same other stock (the stock it left gives its other plan 40, not 20); a chosen record written as an open position (the same); a setup handed in whose id and symbol both say another stock (its reading is that stock's: the same as not handing the plan in) | CONFIRMED; "I don't think the record can reveal them" | **Not built; stated** (build record, section 20, change D), and the first put to Astra as question 24. The second has been in section 3 since Part 2. The third is held by rows as it is |

What it ran again, and what each answers now: finding 1, the second plan's symbol set to `ELSE`, `fixt`, undefined,
empty or `FIXT ` (a space after): the first plan now says `daily_volume_unknown` because `readings_differ`, the other
stock fills its 74.726616 shares. Finding 2, all four ids with the symbol `ELSE`, handed in or not: the fixture's
stock and the other stock both say `book_position_unusable`. Finding 3: the record is named once.

What it tried and found sound. For change B: one handed-in symbol or id changed alone never let the stock's other
plan fill, in either order of the plans, with the larger reading or the smaller, for the day's reading and for the
opening half hour's; the same for a plan handed in twice under a second id, and for a window of three plans. For
change D: changing only a record's symbol, or only its id, either refused the stock or left the second plan at its
20 (odd family parts, another night, a share class, a third stock, a record twice). The builder's belief that the
book record's symbol need not be a third link held in everything it tried. Honest inputs: 28 records made by the
rule itself all passed the id check, share classes among them (`BRK-B`, `BF-A`, `B2-C3`) and four signal nights; a
window of five plans in four stocks with one reading a stock filled all five. The new rows, by reading (it changed no
code, so it planted nothing this time): each part of the fix has at least one row that would fail without it, and it
named which assertions are controls. Comments: the one that finding P3R-7 made untrue, corrected with the fix.

It ran five of the listed test files (165 of 165 rows passed) and the rule's own test file without its block that
walks the tree (135 passed, 6 left out on purpose, so that nothing walked `scripts/experiments` this time).

**No reviewer saw the fix of P3R-7.** It is three lines in the window. It was checked by its row, shown red on the
code before it, and by four planted bugs of its own, all caught (below).

**The same mistake looked for everywhere else, by the builder.** P3R-1 and P3R-7 were one mistake in two places: plans
grouped by a symbol that can be changed without the id. Every other comparison, filter or grouping by a symbol in the
three rule files was then read, one by one:

| Where a symbol is used | Why a changed symbol moves nothing |
|---|---|
| The setup asked about, in every answer | Its id must begin with its own signal session and its own symbol, or the setup cannot be read and has no size. So the symbol of every sized answer is the stock its id names |
| The plan's own record at its fill | Must equal the setup's symbol, or `plan_unusable` |
| The book's chosen plans: the 20% of one stock, the stock's share of both volume limits | Change D holds each one's symbol to its id first. Beside one that differs, no setup of either stock has a size |
| The rows of the check of the fills together (the 20% and both volume limits) | A stock has a row only where one of its fills has a size, and a fill has one only where no chosen record touching its stock differs from its id |
| The two readings, and the plans of another entry session, in a window | Held against both stocks: the symbol handed in and the stock the id names (P3R-1, P3R-7) |
| An open position, in the 20% of one stock | Its id is held to no form: a limit the build record states. It takes no part of either volume limit |

**That reading asked about symbols only, and that was too narrow.** (Written after these records were first pushed, at
`213d46d05`.) The other field that puts a chosen plan in a stock's window is its entry session. An outside look at the
finished work, by another model than the fresh reviewer, pointed to it. The builder then changed one field of the first
plan's record at a time, on the final code, in the 60 and 40 fixture. After three of the changes the second plan is
answered as if it were the stock's only one (40 shares, where the control gives 20):

- the entry session, where the plan is left out of the window, or is handed in with a setup whose sessions cannot be
  read;
- the state written as open;
- the record gone from the book.

The table, and what the rule could do about the first, are in the build record, section 20, under question 25. Nothing
was built for it: Astra's sentence names the symbol. It is not one of the fresh reviewer's findings, which stay eight.

**What the reviewer did beside the brief.** One of this build's own test rows walks the whole tree to list who
imports the rule, and that row's expected list names one file under `scripts/experiments`. Running that row walked
that folder inside the snapshot, where only the ten named files are. The reviewer said so itself; it listed, opened
and printed nothing there. Its three probe files of the first look were deleted, and it changed no file. In the second
look it left that block out, deleted its one probe file, and changed no file.

### The planted bugs

One at a time, on the working tree, under the lock that keeps other chats' full runs off the machine; each undone by
writing the file's bytes back, and the three rule files checked to be as they were after every run. A control run
first, with nothing planted. A planted bug is "killed" when at least one row goes red.

| Run | On which code | Planted | Caught | Got through | Crashed or timed out |
|---|---|---:|---:|---:|---:|
| 1. Part 3's own 55, and seven of Part 2's whose lines had changed | `aff72fdec`, the four changes as first built | 62 | 60 | 2 | 0 |
| 2. The fixes' own 15, and 12 of the first run's again | The fixes of the first look, before their commit | 27 | 24 | 3 | 0 |
| 3. The three that got through run 2, each with a row now | `a594ec6fb` | 3 | 3 | 0 | 0 |
| **4. The whole list, once, on the final code** | `b071931c6` | **177** | **176** | **1** | **0** |

The final list of 177 is Part 2's 104 (ten of them moved to the line that now does the same work) and 73 of Part 3:
12 for change A, 13 for change B, 10 for change C, 19 for change D, 15 for the fixes of the first look and 4 for the
fix of the second. (Run 1 had 20 for change D. The twentieth, caught then, sat on how an id that names no stock was
treated; the first look's fix replaced that, and the planted bugs of the fix stand in its place.)

**The one that got through on the final code changes no answer.** It is one of Part 2's (Q2-25): in the check of the
fills together, take the LARGEST of the stock's daily readings and not the smallest. Part 2's rows caught it, because
two readings could reach that check then. Change B refuses a stock with two readings before any of its plans is sized,
so every fill of a stock that reaches the check carries the same reading, and the largest and the smallest are one
number. The line is left as it was, as a safeguard.

**What got through on the way, and what was done.** Four, each closed with a row:

- A wrong stop beside a wrong target, only the stop named (A-12). No row had both wrong at once.
- The book still used in the answer beside a record of another stock (D-05). The plan was refused all the same; the
  row now holds that the answer shows no book.
- A plan under two names not itself told that its stock's readings differ, for the day's reading (F-11) and for the
  opening half hour's (F-15). The plan was refused all the same, for its setup; the rows now hold the reason too.

### The four new tests on the old code

Run under the same lock: the rule's three files as `e74ab1c3b` has them put in place, the new tests run, and the new
files put back byte for byte (their hashes after were their hashes before). Run twice: once when the four changes
were built, and once more on the tests of `a594ec6fb`, after the first look's fixes. The second run: exit code 1; 4 test files failed; 19 rows
failed, 232 passed. (The one row block added after it, for P3R-7, was shown red on the code just before its fix.) Each of Astra's four tests is among the red rows, on its first assertion, with her figure:

| Test | The old code gave |
|---|---|
| A, the Trend Follower's row | `[ 'sized', 74.726616 ]` where `[ 'follow_only', null ]` is expected |
| A, the Diversifier's row | `[ 'sized', 74.707356 ]` |
| A, at the fill | `tf1: [ 'sized', 74.726616 ]` |
| B | the first plan's `74.726616` shares and `7510.05` dollars where no size is expected |
| C, four rows | `[ 'sized', 74.726616 ]` on `ct-setup-v0.2`, on `ct-setup-v2` and for the Trend Follower; `[ 'sized', 74.707356 ]` for the Diversifier |
| D | `[ 'FIXT', 'dv1', 40, [] ]`: the second plan filled 40 shares |

The other red rows hold the new version, the nine imports, the typed list, and the fixtures' ids of the scan's form.

### Not checked by anybody in Part 3

- **The fix of P3R-7** (three lines in the window), by any reviewer. Its row, its planted bugs and the full suite are
  the check on it.
- **Question 24's case,** beyond the reviewer's measurement of it: a record rewritten whole, id and symbol alike, to
  another stock.
- **Question 25's case,** beyond the builder's own measurement of it: a chosen record whose entry session is changed,
  and whose plan is left out of the window.
- **A caller.** Nothing calls the rule, so nobody has seen what a real caller hands it: how task 7.1 stores a chosen
  plan, or where it takes the two readings from.
- **The planted bugs against the whole suite.** Each ran against this build's own test files, not every test of the
  repository.


## 12. Part 4 (Astra's review of Part 3, questions 25 and 24, the rule at v0.6): the fresh readers and the planted bugs

The plan thread's Part 4 page asks for: "One fresh reader on Sonnet 5.6, read-only, on a `git archive` copy of the
commit, with a file list, Astra's review word for word and this page. It reads the two checks and the corrected
fixtures. It may not use the app's built-in advisor. Each finding it grades goes to a second fresh reader told to
refute it, as the build rules require." And: "Planted bugs on the two new checks: at least eight, each caught by a
failing row." Both were done. The code the reader read is `9b0e34ca84ff742990d7d651ce8a024fb780f715`; its findings were
fixed in `789a250718df5a5c0eda3364789af4710a9914cc`. Those fixes changed the rule after the reader had read it, so one
more fresh reader was asked to read the fixes alone (the page does not ask for it); what it found was fixed in
`c1b59f8ee237723ba26637aab36a5652b36d6013`. The final code is `c1b59f8ee237723ba26637aab36a5652b36d6013`.

### The verdict first

| What | Verdict |
|---|---|
| Did any reader find a plan given money against Astra's rulings? | **No.** The fresh reader: "I found no MAJOR finding and no sizing violation inside Astra's scope." The second look: "I found no plan that gets more shares than before, and no true window refused" |
| The fresh reader's findings, by its own grades | **5: 1 MINOR and 4 NOTE.** Each went to a second fresh reader told to refute it: **5 CONFIRMED, 0 refuted.** 4 fixed in the code or the tests; 1 stated as outside the ruling, and the case its second reader added was built the stricter way |
| The second look's findings, by its own grades | **5: 2 MINOR and 3 NOTE.** Each went to a second fresh reader told to refute it: **4 CONFIRMED and 1 PARTLY** (the behaviour confirmed; that it goes beyond Astra's words, refuted); none refuted whole. 3 fixed in the code, the tests or the comments; 2 kept as built and stated |
| A true window refused by the fixes | **None found.** One second reader ran 2,430 honest windows of its own on the code before and after the fixes: the answers were the same to the byte, and no plan lost a fill |
| Planted bugs, on the final code | **61 planted on the final code, one at a time: 60 caught, each by a failing row; 1 got through, and it changes no answer; none crashed.** The six the page names are among the caught. One of the 60 was written badly at first (it named a variable that does not exist, so it was caught by a thrown error and not by a changed answer): written again as a real change and run alone, 144 rows caught it |
| The `advisor` tool, a subagent, or the web, used by any reader | **None,** by a count of each reader's own tool calls |
| What no reader read | **The fixes of the second look** (`c1b59f8ee`): one list put in order, rows, and five lines of comment. Their rows, their planted bugs and the full suite are the check on them |

### Who read, and how

Every reader was a fresh session on Sonnet 5.6 with no earlier context, read-only, on a copy of the commit made with
`git archive` outside the repository, with Linux line endings. Each copy was checked against its commit by the hashes
of the 134 files under the rule's folder and the calendar's three files: none differed, before or after. Each was
given Astra's review word for word, the plan thread's Part 4 page word for word, the diff, and a list of files by
name. Each was told: change nothing; no model call; never the `advisor` tool, by name; no subagent; no web; no folder
walk; nothing under `scripts/experiments`; no file whose name holds `cases.`, `answer_key` or `KEY_SOURCES` (the
build's own fixture `tradeSizingCases.js` apart, by name); nothing under the measurements folder.

| Reader | The copy | Its tool calls, counted from its own record | `advisor`, subagent, web |
|---|---|---|---|
| The fresh reader | `9b0e34ca8` | 20 shell commands, 2 file reads | 0, 0, 0 |
| Five second readers, one a finding | `9b0e34ca8` | 8, 14, 12, 11 and 12 shell commands | 0, 0, 0 each |
| The second look at the fixes | `789a25071` | 14 shell commands | 0, 0, 0 |
| Five second readers, one a finding | `789a25071` | 8, 13, 11, 9 and 11 shell commands; the second of them also one tool search and one wait on its own test run | 0, 0, 0 each |

No command of any reader named `scripts/experiments` or the measurements folder. Their reports are saved word for
word outside the repository, and the tables below are taken from those files.

**What the readers did beside the brief.** The fresh reader left four scratch files in its copy's `_review` folder,
renamed so that the copy's tests pass, and said so. It also said that its plain test runs "may have written their
default cache through the `node_modules` link into the real `node_modules/.vite`", and that it had not checked. Every
second reader wrote its scratch files outside its copy. One second reader of the second look
(finding 2) ran its 42 test runs in the background and waited on them, and said: "I did not diff the copy afterwards
to check it is unchanged." The builder did: 134 files hashed after the last reader had finished, none differing.

### The fresh reader's findings, and what was done

Its verdict: "I found no MAJOR finding and no sizing violation inside Astra's scope." Checked and found right, in its
own words, shortened: both conditions of the comparison are built at the choice, at the own fill and for every chosen
record of the stock; one field of the first record set to every date from December 2025 to January 2028 and to odd
values, 804 values, plan left out and handed in, "none gave the other plan any shares"; the kept calendar answers stay
correct; the two fixtures "were put right and the check was not loosened"; "I found no answer that was right at the
previous commit and is wrong now."

| | Its finding | Its grade | The second reader, told to refute | What was done |
|---|---|---|---|---|
| P4R-1 | **No row held the "joined the window" half of question 25.** A record whose entry session is the setup's own and whose id names another night. The rule refused it; a change that let it through passed every row | MINOR | **CONFIRMED, MINOR.** The changed rule sized 24.875522 and 74.621892 shares where the real rule refuses | **Rows added:** at the choice, at another plan's fill, and with its own plan left out. The same change is planted now, and caught |
| P4R-2 | **An other plan already refused for its own reason did not name the plan with no record.** Astra: "with the offending ID named" | NOTE | **CONFIRMED, NOTE.** No money either way. The header and one row's title said "each naming it", which was untrue of such a plan | **Built.** Such a plan names it beside its own reasons, in the fixed order. Rows |
| P4R-3 | **A header comment was untrue,** and the older protection can name a true record: it also fires where the setup handed in carries a signal session that is not its id's night | NOTE | **CONFIRMED, NOTE.** It errs to no money: 10,368 windows tried, no fill other than 30 and 20 | **The header corrected,** and the build record's lines that described that reason by the plan's own record |
| P4R-4 | **A missing reservation whose plan is handed in with neither a usable symbol nor a usable id for its stock** still gives the other plan 40. By the letter's "identified by its setup symbol or ID", it says, nothing identifies the stock: "I don't consider it a breach of the ruling" | NOTE | **CONFIRMED, NOTE, outside the ruling.** And a case of its own, not in the finding: the reservation missing, the plan handed in under its stock's symbol with the id of ANOTHER record of the book. The other plan got 40, or 30.76923 | **The finding: stated,** as outside Astra's words (build record, section 21). **The second reader's case: built the stricter way** for a record of another stock: "no record" is read stock by stock. For a record of the same stock it is stated, with why |
| P4R-5 | **The exported comparison passed on a night that is null,** for the first session the calendar holds. No caller in the rule can reach it | NOTE | **CONFIRMED, NOTE.** 720 calls of the rule's own doors sized nothing | **Fixed:** a night that is no date is refused. Rows |

The fresh reader also named two cases that still give the other plan 40, "both outside this round", each with two
fields changed: the entry session moved and the state written as open (question 23); and the entry session and the
id's night changed together so that they agree, with the plan left out. Both stay with task 7.1's reconciliation.

### The second look at the fixes, and what was done

One more fresh reader read the fixes alone, on a copy of `789a25071`, with the first reader's report beside the
letters. Its verdict: "I found no plan that gets more shares than before, and no true window refused. I found one new
order dependence, one test gap and some comment problems." Checked and found right, in its words, shortened: 1,502
made-up windows and 325 subset and order runs "gave output identical to before the fix and independent of order"; a
fuzz of 5,067 usable windows with changed ids, symbols, records and books: "No plan got more shares than before the
fix." "Nothing threw."

| | Its finding | Its grade | The second reader, told to refute | What was done |
|---|---|---|---|---|
| P4S-1 | **The answers depended on the order the plans were handed in,** in one list: the plans with no record, inside `causes`, where a plan that had a size stood beside one plan of the older protection and two plans with no record. The fixes had introduced it | MINOR | **CONFIRMED, MINOR, "at the low end".** Only that list's order: no size, no answer, no `ids`, no `because` differs. All 24 orders gave 2 outputs; the code before the fixes gave 1 | **Fixed:** the plans are named in the order of their ids. A row hands the four plans in all 24 orders and expects one answer |
| P4S-2 | **Four changed lines no row would catch a change to:** a position that is no object, positions that are no list, the order of the names beside a plan's own reason, and a plan's two own causes kept when a third is added | MINOR | **CONFIRMED, MINOR.** "This is a test gap only." Each of the four changes passed all seven rule test files, run and not reasoned (42 runs); none changed a share count: two turn a refusal into a thrown error, two change only what a reason holds. One overstatement of the finding put right: a null position is read for its id only where it stands before the matching record | **Rows added** for all four: positions that are no list; a position that is no object; two plans with no record beside a plan's own reason, handed in three orders; a plan's two own causes with a third beside them. Each change is planted now (S-02 to S-05), and each is caught by a row |
| P4S-3 | **Two comments made untrue by the stricter reading:** they said a plan with no record always answers `plan_not_chosen`. One handed in under another position's id answers in other words | NOTE | **CONFIRMED, NOTE.** It named three more lines of comment that overstated: a locked plan names nothing; beside an unreadable position no why is said; and "By one of the two it is a plan of this window" | **All five corrected** |
| P4S-4 | **The stricter reading stops an honest plan of another stock:** a plan that HAS a record, handed in with only its setup's symbol changed to another stock's, stops that stock's plan | NOTE | **PARTLY.** The behaviour is as said. Refuted: that it goes beyond Astra's words. "The plan's setup symbol is OTHR, and the book holds no record of it in OTHR", and the same input comes from a real plan of that stock whose record is missing: there the code before gave the other plan the whole 50 shares. Honest windows: 2,430 tried, none refused, answers the same to the byte | **Kept as built, and stated** (build record, section 21, among what was built stricter) |
| P4S-5 | **Two fields changed can still give the other plan shares, and this is not new:** the reservation gone and the plan handed in under the id of another position of the SAME stock (30.76923 shares, or 40 under an open position's id) | NOTE | **CONFIRMED, NOTE.** "It takes two faults together." With one thing wrong, Astra's sentence holds. Its own remark: the comment's "that is question 23's" did not account for the open position's case | **Stated** in the build record, section 21, as what question 24 does not reach, and put as a question in the stop report. **The comment corrected** |

### The planted bugs

One at a time, in a scratch copy of the commit outside the repository (never the repository's own files), under the
lock that keeps other chats' full runs off the machine. Each is undone by writing the file's bytes back, and the three
rule files' hashes are checked to be as they were after the run. A control run first, with nothing planted: 313 rows
pass. A planted bug counts as caught when at least one row goes red.

| Run | On which code | Planted | Caught | Got through | Crashed or timed out |
|---|---|---:|---:|---:|---:|
| 1. Questions 25 and 24 as first built | `9b0e34ca8` | 38 | 36 | 2 | 0 |
| 2. With the fixes of the fresh reader's findings | `789a25071` | 56 | 55 | 1 | 0 |
| **3. The whole list, once, on the final code** | `c1b59f8ee` | **61** | **60** | **1** | **0** |

The final list of 61: 26 on question 25 (P4-01 to P4-26), 13 on question 24 (Q24-01 to Q24-13), 17 on the fixes of
the fresh reader's findings (R-01 to R-17) and 5 on the fixes of the second look (S-01 to S-05).

**The six the page names, each caught by failing rows on the final code:**

| The page's words | Planted as | Rows that went red |
|---|---|---:|
| "the trading-day half removed" | P4-01: the session before alone is asked | 5 |
| "the previous-date half removed" | P4-02: any trading day passes | 8 |
| "the check skipped for a plan left out" | P4-03: the check of every other chosen record skipped | 5 |
| "the check skipped at the choice" | P4-04: the check of the other records skipped at the choice | 1 |
| "question 24's refusal skipped" | Q24-13: skipped altogether; Q24-01: skipped for the plans that had a size | 2; 1 |
| "question 24 refusing an unrelated stock" | Q24-02: an unrelated stock's plans are refused too | 8 |

**The one that got through changes no answer** (P4-24): take the night from the setup's signal session field and not
from its id. A setup whose id and signal session disagree is refused as unreadable before the comparison is asked, so
the two are the same date wherever the line is reached.

**One planted bug was badly written, and is said here.** P4-25 as first written named a variable that does not exist.
Five test files then failed to run and five rows of the sixth went red: it was counted as caught in all three runs,
by a thrown error and not by a changed answer. It was written again as a real change of the answer (the kept calendar
day loses its session before) and run alone on the final code: 144 rows went red. The 60 above counts it by that
second run.

**What got through on the way, and what was done.** Run 1: P4-09 (a record off its session is named, and the book is
read all the same): rows added, caught since. Run 1 and after: P4-24, above.

### The new tests on Part 3's code

Run in a scratch copy of the final commit, outside the repository, with the three rule files as `6d876cd83` (Part 3's
head) has them put in their place and Part 4's tests and fixtures kept. Exit code 1; 3 test files failed; 16 rows
failed, 297 passed. Astra's figures are among the red rows, each on its first failing line:

| The row | Part 3's code gave |
|---|---|
| A reservation moved to Saturday June 13, its plan left out | `[ 'FIXT', 'dv1', 40, [] ]`: the other plan filled 40 shares, where no fill and the record's name are expected |
| A reservation moved to Thanksgiving (2026-11-26) | The same 40 |
| Her second figure, the first reservation moved to 2026-06-12 | `{ answer: 'sized', reasons: [] }` where `follow_only` is expected |
| A record and a setup moved together to a Saturday, at its own fill | `shares: 74.726616`: filled whole on a book marked for that day |
| Question 24 | Red on its first line: the reason's name is not in Part 3's code. Measured by a scratch script on that code: the other plan filled 40 |

The other red rows hold the new version, the comparison and its words, the reasons' new fields, and one report row
whose made-up setup was no setup of the scan's.

### Not checked by anybody in Part 4

- **The fixes of the second look** (`c1b59f8ee`), by any reader: one list put in order, rows, five lines of comment.
- **The cases that take two things wrong at once,** beyond the readers' own measurements of them: the reservation
  gone and its plan handed in under the id of another position of the same stock; the entry session moved and the
  state written as open; the entry session and the id's night changed together, with the plan left out.
- **Astra's own list of 490 dates.** It was not handed over. Her two counts were reproduced from the final code by a
  scratch script: 490 signal dates with a complete schedule; the comparison accepts the correct entry of each and no
  other date; the session-before comparison alone admits 222 closed dates. The 490 is held by a test row; the 222 is
  the script's, and no row holds it as a number (the weekend and holiday rows and planted bug P4-01 hold what it
  stands for).
- **A caller.** Nothing calls the rule, so nobody has seen what a real caller hands it.
- **The planted bugs against the whole suite.** Each ran against the rule's own six test files, not every test of
  the repository.
- **The count's history, by a reader.** The count ran once on the final code and its 662 cells were compared by
  script. No reader opened a measurement file.
