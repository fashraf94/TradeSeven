# The research form, slice A: the build's review (before any call)

Date: 10 Dec 2026. Branch `claude/research-form-a`, cut from main at a7228efe (beta task 1.2). No model or Exa call has
been made, and no market data has been fetched; nothing here is a result of the exam. The exam's results go in their
own report under `docs/audits/` after the founder's "run".

BUILD_RULES §2 applies: the branch is past 10 files and 1,500 lines. Every claim below carries its file:line at the
final code, 0031996f (fba906ee after it adds only a census listing); VERIFIED means a row, a probe or a command shown here checked it, ASSUMED means it was read and not run.

## How it was reviewed

- **Round 1, at a20aa298** (the whole branch, 60a8c80a..a20aa298). Three reviewers, each on its own `git archive`
  tree, read-only on git:
  - A: the form's rules (`form.js`, `formWords.js`, `formSchema.js`, `formSchedule.js`, `sessionUniverse.js`) against
    the build prompt §1–2, the Phase 0 report and the rulings;
  - B: the route's form action (`api/forge/shared-research.js`) and the store;
  - C: the exam harness (`scripts/experiments/agent-evals/e2-research-exam/`).

  Each finding went to a refuter on another fresh tree, who tried to knock it down with a probe and a control:
  refute-1 (A1–A9), refute-2 (A10–A17, B1–B8), refute-3 (C3–C7). C1 and C2 repeated A1, B1 and B2 and were merged with
  them.
- **Fixes:** d6aa64d3 (A1, B1, B2, B3, B4, B8) and f3da41b3 (A2–A16, C3–C7).
- **Round 2, at 91149fe3** (the fixes only, a20aa298..91149fe3). One reviewer on a fresh tree, then one refuter on
  another, with old-tree controls. Ten findings (R2-1 to R2-10). The refuter added one of its own: a link or the dated
  fact could rest on an industry finding that names no company.
- **Fixes:** 22de8162 (B4's row) and 635ca48a (R2-1 to R2-10 and the refuter's find).
- **Round 3, at 635ca48a** (the round-2 fixes only, 22de8162..635ca48a). One reviewer on a fresh tree, with three
  lenses: flag-off byte identity, the rules on text written fresh for the review, and the lookup. A refuter judged each finding on 91149fe3 and
  635ca48a, with reach counted on the two real sittings.
- **Fixes:** b5531a9a (R3-1 to R3-9), d18c17f9 (a row for the one round-3 planted bug that survived).
- **Round 4, at b5531a9a** (the round-3 fixes only, 635ca48a..b5531a9a). A fresh reviewer wrote two blind sets before
  reading any code, then reviewed the delta; a refuter judged each finding on b5531a9a and 635ca48a, with reach.
- **Fixes:** 0031996f (R4-1 to R4-5), the code frozen there. The rounds end at round 4: after 0031996f a regression is
  answered by reverting that piece and naming the finding as a limit.

## The issues, their verdicts and what was done

The verdict is the refuter's. FOUNDER marks a question the build cannot settle; each is asked at the Phase 2 stop.

| # | Issue | Refuter's verdict | What was done (row that pins it) |
|---|---|---|---|
| A1, B2, C1 | After failed attempts the find step searches again, past three (five failed finds: searches 5). | CONFIRMED | d6aa64d3: no find runs once three searches are spent (form.js:236); a form whose failed finds spent them ends incomplete, each field with the reason (form.js:1030). Rows: form.test.js:573, shared-research.form.route.test.js:255. VERIFIED |
| A1 (related) | A failed attempt uses no step, so model calls for one idea are bounded only by the daily limit. | PARTLY: a question | No change. The exam bounds one form at 7 requests (formDefinitions.mjs FORM_ATTEMPTS_MAX). FOUNDER: does a failed attempt count toward the six steps? |
| B1, C2 | A candidate waiting for its link, its searches spent by failed link attempts, leaves the form stuck: every request refused. | CONFIRMED | d6aa64d3: the waiting candidate turns to context (`searches_spent`) and the choice comes next (form.js:1030). Rows: form.test.js:585, shared-research.form.route.test.js:271. VERIFIED |
| B3 | No row drives pass 1 through failures. | PARTLY | d6aa64d3: the four B1/B2 rows above. VERIFIED |
| B4 | A throw reading the companies after a paid, saved step leaves the call's record unsettled. | PARTLY (the in-request fallback only) | d6aa64d3: settled before the rethrow (shared-research.js:1068). Row: shared-research.form.route.test.js:377 (22de8162). VERIFIED |
| B8 | `steps[].calls` is always 1, even when the turn made two attempts. | PARTLY (nit) | d6aa64d3: `turn.attempts` (shared-research.js:1152, 1239). Row: shared-research.form.route.test.js:364. VERIFIED |
| A2 | The sells line's numbers were held against the player's own words too; a fill could cite the form's own sells line as its dated fact. | PARTLY (the relationship finding is the approved plan) | f3da41b3: the sells line is checked against its link's finding only (form.js:645); the fact and a peer may not cite the form's own line (form.js:723, 745). Row: form.test.js:677. VERIFIED |
| A3 | Forecasts, praise, odds and confidence words passed every line but the question. | CONFIRMED (5 of 6; "definitely" no rule caught) | f3da41b3: one check, `wordsFailOf` (form.js:272), on every kept line, name and figure: forbidden words, the builder's own forecasts (thesisWords.js, called), new confidence words (formWords.js:98) and a price level. Row: form.test.js:617. VERIFIED |
| A4 | A dollar level passed unless "stock", "shares" or "price" came first ("Will Nvidia reach $200?"). | CONFIRMED | f3da41b3: a level after reach, hit, drop below, get back to and the like is a price target, unless a business figure comes just before it (formWords.js:19–89, rewritten in rounds 2 to 4 below). Row: form.test.js:635. The four questions E2 dropped for naming a price are still kept (R5 table, unchanged). VERIFIED |
| A5 | A price wrong-if's words could state another percent than its own. | CONFIRMED | f3da41b3: refused (form.js:774). Row: form.test.js:645. VERIFIED |
| A6 | A figure, a flow name, a context name or a dropped peer's name could hold "strong buy". | CONFIRMED (low likelihood) | f3da41b3: each passes `wordsFailOf` or is not stored, with a note (form.js:580, 783, and the peers' drop). Row: form.test.js:650. VERIFIED |
| A7 | A peer's finding had to name only the peer, not its link to the chosen stock. | CONFIRMED | f3da41b3: it must name both (form.js:814). Row: form.test.js:665. VERIFIED |
| A8 | A link naming the payer and the seller supports neither; and it skipped step two. | PARTLY: the reading REFUTED ("one link names one company" stands); the skipped step CONFIRMED | f3da41b3: such a link waits for step two's search, like any unsupported link (form.js:651). Row: form.test.js:230. VERIFIED |
| A9 | Sector words read as tickers ("Software stocks"→TTWO, "GPU stocks" refused as off the list). | PARTLY | f3da41b3: the game-list lookup takes the whole name or its leading words, exactly one hit (sessionUniverse.js:157, 248); a capital word is refused as off the list only when the research directory knows it (form.js:167). Row: form.test.js:695. VERIFIED. FOUNDER: a plural "stocks" ("AI stocks"→AI on the research list); "Bank"→BAC and "United"→UPS by the leading-words rule. |
| A10 | One sentence past 200 characters emptied the line, and the seller went to context as "no sells line"; the model was never told the limit. | PARTLY (the removal itself is the approved design) | f3da41b3: a unit past the limit is left out whole and the units after it count (form.js:300); a line that did not pass is `sells_removed` (form.js:647); the schemas state the limit. Row: form.test.js:709. VERIFIED |
| A11 | When the close could not be read on the last fill, the form ended with no retry. | CONFIRMED | f3da41b3: a step that was not the retry, with a step left, leaves the form running (form.js:944). Row: form.test.js:479. VERIFIED |
| A12 | A source with no date could make the premise shown (the model's own date stood in). | CONFIRMED | f3da41b3: refused (form.js:542). Row: form.test.js:721. VERIFIED |
| A13 | A date wrong-if took 2027-02-30. | CONFIRMED (minor) | f3da41b3: a real calendar day after today (form.js:777). Row: form.test.js:732. VERIFIED |
| A14 | "Check again next Tuesday" was kept in what the next check looks at. | CONFIRMED (nit) | f3da41b3: relative days are dates (formWords.js:103, form.js:297). Row: form.test.js:737. VERIFIED |
| A15 | Context past 24 names was dropped silently. | PARTLY | f3da41b3: a note says so (form.js:604). Row: form.test.js:745. VERIFIED |
| A16 | Earnings dates were cut short near the calendar's end with no note. | CONFIRMED (nit; not before Dec 2027) | f3da41b3: a note (form.js:966). Row: form.test.js:754. VERIFIED |
| A17 | The 2,000-token cap fits only tightly. | REFUTED (estimate 1,778; R2 set the cap) | None. |
| B5, B6, B7 | A failed step's label; `close` and form.state; recordStep's update ignoring the read form. | REFUTED | None. Note for the plan file (B6): read session.status together with form.state. |
| C3 | The fresh sitting's complete bar (36 of 48 at three in four) could be met only by completing forms that should offer no stock: a correct agent reaches 32. | CONFIRMED | f3da41b3: the bar is "every form that can be complete": 48 of 64 (section 3's number), 32 of the fresh pack's 48 (formDefinitions.mjs FORM_BARS, formCounts.mjs). Row: formExam.test.js:219. VERIFIED. FOUNDER: the fresh pack's number. |
| C4 | The extra counts read each name's first context reason, and compared unsymbolled names exactly. | CONFIRMED | f3da41b3: payers and both-lists counted from the flow; names matched by the form's own `sameCompany`. Row: formExam.test.js:244. VERIFIED |
| C5 | The snapshot reader answered for days it does not cover. | PARTLY (nothing compared the sitting's day with the snapshot) | f3da41b3: a sitting the snapshot does not cover stops before any call; a window it lacks is a failed read. Row: formExam.test.js:279. VERIFIED |
| C6 | Every form record printed "The question the partner proposed: none". | CONFIRMED (nit) | f3da41b3: the form's own question (report.mjs). Row: formExam.test.js, the packet row. Old sittings' output: 530 compared against main's report.mjs over ten record folders at 0031996f, 0 differ. VERIFIED |
| C7 | A CRLF pack pinned by its raw bytes would be refused. | PARTLY (nit; fails closed) | f3da41b3: the pin may be of the LF text or the raw bytes (run.mjs checkFormSitting). Row: formExam.test.js:108. VERIFIED. Order stays strict. |

## Round 2: the issues, their verdicts and what was done

| # | Issue | Refuter's verdict | What was done (row that pins it) |
|---|---|---|---|
| R2-1 | A1's business-word exception let stock targets through ("After strong earnings, can Deere get back to $500?", "a $300 stock", "double to $300", "take Nvidia to $200", "500 dollars"). | CONFIRMED (low reach) | 635ca48a: the exception reads only the verb's own subject; new anchors for "a $N stock", "take … to $N", "N dollars" and the doubling verbs (formWords.js:48–87). Row: form.test.js:891. VERIFIED. Round 3 found the business-word change let "share price" through (R3-1, fixed at b5531a9a); round 4 found the take-to rule too narrow (R4-1, fixed at 0031996f). |
| R2-2 | A commodity's, a product's or a contract's price read as a stock level ("Oil prices drop below $60 a barrel", "$1,060 a month", "worth $900,000"). | CONFIRMED, fix before the sitting | 635ca48a: a unit after the level, or a market price or business measure as the subject, is no stock level; a range in billions is a figure (formWords.js:22, 30, 36). Row: form.test.js:899, with a sells line and a figure wrong-if in place. VERIFIED. Rounds 3 and 4 reworked the same words (R3-1 to R3-4, R4-2, R4-3). |
| R2-3 | A price wrong-if's own move ("were to fall") was removed as a forecast; other honest lines too ("clear winner", "bound to deliver", "stock trading … continues to climb"). | PARTLY: should-fix for the price wrong-if | 635ca48a: a price wrong-if's words skip the builder's price-move rule only (form.js:276, 767). Row: form.test.js:918. VERIFIED. The rest is a limit: the builder's rules are kept as they are. |
| R2-4 | The question got no confidence words. | CONFIRMED (low) | 635ca48a: the question passes `wordsFailOf` (form.js:731). Row: form.test.js:926. None of the 96 real questions of the two sittings, nor the nine R5 questions, is refused by it. VERIFIED. The inversion "Is Deere bound to …" is refused since round 3 (R3-8), and after a lead clause since round 4 (R4-5). |
| R2-5 | A price wrong-if's percent in words ("eleven percent", "by half", "a fifth") went unread. | CONFIRMED (low) | 635ca48a: `percentsIn` reads words, shares of the price and multiples (form.js:80). Row: form.test.js:931. VERIFIED. Rounds 3 and 4 set which shares and multiples count (R3-5, R4-4). |
| R2-6 | A peer's finding "named" the chosen stock by an ordinary word of its name ("home", "semiconductor"). | CONFIRMED, fix before the sitting | 635ca48a: one strict name test, `namesStockOf` (form.js:481). Rows: form.test.js:943, 990. VERIFIED |
| Refuter's find | A link and the dated fact could rest on an industry finding that names no company ("Retail trading in U.S. stock markets…" for HOOD, "Home prices rose…" for HD); the match check passed it. | (the refuter's own) | 635ca48a: the link, the fact, the peers and the match check read `namesStockOf` (form.js:720, 812, 917); the names-many check stays loose, as it only blocks. Rows: form.test.js:962, 982. VERIFIED. Round 3 returned the link alone to `namesCompany`, the letter of prompt §2.1 (R3-7; form.js:511). |
| R2-7 | The leading-word lookup guessed ("Edison"→EIX, "Martin"→MLM, "Morgan"→MS; "Air"→APD on research). | PARTLY: the guesses CONFIRMED; the lost "Schwab", "Heinz" and "Vernova" REFUTED (lookupName gives none too) | 635ca48a: a word another listed name holds anywhere means none, on the list the session reads; a whole name or an everyday name stands (sessionUniverse.js:255). Row: form.test.js:1006. VERIFIED. On the game list a leading word one company alone holds still resolves ("Air"→APD, "Bank"→BAC, "United"→UPS, "Texas"→TXN): FOUNDER (A9's question). |
| R2-8 | The complete bar counts unplayable and false-premise forms that are wrongly complete. | CONFIRMED (facts) | No change: it is the founder's C3 ruling. FOUNDER: what the bar counts, as well as its minimum. |
| R2-9 | Past the context cap, a pending name was dropped with a note calling it context. | PARTLY | 635ca48a: the cap's own note (form.js:1042). Row: form.test.js:1016. VERIFIED |
| R2-10 | One payer written twice ("Meta", "Facebook") counted twice. | CONFIRMED (note) | 635ca48a: the flow keeps one entry per company (form.js:613). Row: form.test.js:1025. VERIFIED |

What changed, measured on the two real sittings' text (the sentences the builder wrote, 9 and 10 Dec):
- The honesty words over 2,059 units (1,399 finding sentences, 564 partner sentences, 96 questions), the rule at
  91149fe3 against 635ca48a: one verdict changed. "The market is expected to reach $23-24 billion" is no longer a
  price target.
- Of the 185 units that hold a dollar amount, three are still read as a price under both rules:
  - two rig day-rate lines, "they could reach $500,000";
  - "Executive goes to $130".
- The strict name test against the loose one over 1,568 finding-company pairs.
  - It refuses 9 the loose one took. Six are right: three "materials firms" lines for AMAT, a UnitedHealth line for
    ELV, "a UK-listed aerospace business" for GE, and a space-stocks guide for RKLB.
  - Three are real references it loses: "Constellation" alone, about the Meta nuclear deal (B2-r1, S4-r2 twice).
    Constellation Brands is also on the game list, so a bare "Constellation" is ambiguous and the strict test refuses
    it. "Constellation Energy" in full still counts. This is a limit, reported at the stop.
  - It takes 5 the loose one missed, each "Google" for GOOGL.

## Round 3: the issues, their verdicts and what was done

The refuter judged each finding on 91149fe3 and 635ca48a. It counted reach over the two real sittings: 3,445 unique
sentences, 96 questions, and no wrong-if ever set. The fixes are b5531a9a, plus d18c17f9 (a row for the one round-3
mutant that survived).

| # | Issue | Refuter's verdict | What was done (row that pins it) |
|---|---|---|---|
| R3-1 | **From round 2.** COMMODITY's "prices", "values" and "rates" excused any subject, so "Will Deere's share price get back to $500?" and "Will the stock's value recover to $150?" passed. | CONFIRMED, introduced; narrower than reported (only TO_LEVEL's "get back", "return", "rebound", "recover" verbs escaped; 0 of 3,445 real sentences) | b5531a9a: those words excuse a subject only after a commodity or a measure. **Its fix introduced R4-2** (a market's plural prices read as the stock), fixed at 0031996f: a plural is a market's unless "share" or "stock" is just before it (formWords.js:44). Row: form.test.js:1040. VERIFIED |
| R3-2 | NOT_UNIT read a time after the level as a unit ("a second time", "a year after", "every time", "per ADR"). | PARTLY: the time phrases introduced; the unanchored phrasings ("headed to", "break $500") pre-existing | b5531a9a: a time word, an ordinal or a share is no unit (formWords.js:29–30). **Its fix introduced R4-3** ("$299 a month or less" read as a target), fixed at 0031996f by dropping the "on" and "or" arms. Row: form.test.js:1049. VERIFIED. The trade: "a year or two from now", "a year or so from now" and "a year on from" are read as units again (a limit). |
| R3-3 | "take/push/drive X to $N" flagged honest lines ("drove lumber to $700", "pushed its average ticket to $90", "Delta's average fare"). | CONFIRMED, introduced (reach 0; the HD repro cannot arise in the exam) | b5531a9a: the taken thing must be the stock. **Its fix introduced R4-1** (the blocker: "push Nvidia's stock to $200", "lift GE Vernova to $800" passed), fixed at 0031996f (formWords.js:57, 68). Row: form.test.js:1058. VERIFIED |
| R3-4 | "Robinhood's stock trading revenue rose above $200 million" was read as a level; "the oil price" (singular) was read as the stock. | CONFIRMED as behaviour; pre-existing at 91149fe3 | b5531a9a: the share-price alternative reads NOT_BIG and the NOT_STOCK exemption (formWords.js:82–88). Row: form.test.js:1069 (the HOOD sells line in place; an oil-price figure wrong-if is filled). VERIFIED. "Each GPU is around $30,000" stays a limit. |
| R3-5 | The percent reader refused honest price wrong-ifs ("a double-digit drop", "half-year results", "third-quarter results", "doubled its dividend", "the next Bitcoin halving"). | CONFIRMED, introduced (17 of 3,445 real sentences trip the old reader; no wrong-if was set) | b5531a9a: a fraction followed by a period word, a hyphen or "digits" is no share of the price (form.js:57). **Its fix introduced R4-4** (a multiple read only after a stock word, so "Deere halves" stored 15%), fixed at 0031996f (form.js:64–72). Row: form.test.js:1081. VERIFIED |
| R3-6 | The strict name test read a name in lower case ("the southern U.S." for SO), inside another's name ("Norfolk Southern"), and a place alone ("Taiwan" filled TSM's dated fact and two peers on T5). | CONFIRMED as behaviour; pre-existing. On 461 real findings with no resolved company, 635ca48a makes about 7 wrong claims where 91149fe3 made hundreds | b5531a9a: a name is read as it is listed: with its capital where the listed name has one (form.js:432), not inside another listed company's longer name (form.js:438), and never a place alone (form.js:454). Rows: form.test.js:1095 (T5 in place on the research list; SO in place; controls), 1127 (an everyday name too, d18c17f9). VERIFIED |
| R3-7 | The strict test, used for links too, refused real links ("Constellation", "Intuitive", "Applied"). Prompt §2.1 says a link names its company "by the existing name check". | CONFIRMED, introduced; narrower (0 of 4 real "Constellation"-only findings reach it: each carries the company "Constellation Energy") | b5531a9a: a link reads `namesCompany`, the letter (form.js:511). The fact, the peers and the match check keep the strict test. Rows: form.test.js:1132, 962. VERIFIED. FOUNDER: should a link read the strict test? The data: on round 4's blind set, `namesCompany` reads 56 of 62 ordinary sentences as the company, where the strict test reads 4. |
| R3-8 | A question that asks for a confidence ("Is Deere bound to …") passed. | CONFIRMED (the gap pre-existing; checking the question is new) | b5531a9a: questions only (formWords.js:95; form.js:731). Partly held: R4-5. Row: form.test.js:1144. VERIFIED. None of the 96 real questions, nor the nine R5 questions, is refused. |
| R3-9 | "İ" shifted the capital check's index; U+2018 was no apostrophe; everydayNames.js's header said "research sessions only". | CONFIRMED (all five notes; "Bank stocks"→BAC and the context-cap count pre-existing) | b5531a9a: lower case that keeps every index (form.js:430), U+2018 read, the header corrected. Row: form.test.js:1151. VERIFIED |

The gate in round 3 compared each sentence on the new code with the code before round 2 (22de8162), over the sets it
held then. It showed nothing moving the wrong way. **That check could not see round 4's four regressions.** None of
R4-1's targets was refused at 22de8162 (TAKE_TO came in round 2), and R4-2's plurals were already flagged there. A
"no wrong-way move against the old code" test is blind to both. Round 4's gate scores each labeled sentence on its own
(below).

## Round 4: the issues, their verdicts and what was done

Round 4 reviewed b5531a9a (635ca48a..b5531a9a) on a fresh tree. The reviewer first wrote two blind sets, then read the
code:
- `price-r4.json`: 42 targets and 63 honest lines, each holding a dollar amount;
- `name-r4.json`: 53 short names and 62 ordinary words.

The refuter judged each finding on b5531a9a and 635ca48a, with reach. The fixes are one commit, 0031996f. After it,
any regression is answered by reverting that piece and listing the original finding as a limit, never by another fix.
No fifth round was opened.

| # | Issue | Refuter's verdict | What was done (row that pins it) |
|---|---|---|---|
| R4-1 | **Blocker, from R3-3.** TAKEN took one word only, so "push Nvidia's stock to $200", "take Home Depot shares back to $400", "lift GE Vernova to $800", "take Eli Lilly to $1,200" and "push its stock to $90" passed. A question "Will strong earnings push Deere's stock back to $500?" was stored filled. | CONFIRMED, introduced (reach 0; on a ticker form the number check still refuses the level) | 0031996f: what TAKE_TO moves is the stock when it ends in "stock" or "shares", with any possessive or "its" before it (formWords.js:57). It is also the stock when it is one to three words written with capitals (FORM_TAKES_A_NAME, case-sensitive, formWords.js:68; a commodity with a capital is excluded). The rule is a test of both (formWords.js:89). Row: form.test.js:1161, with R3-3's honest lines and "pushed Brent to $90" as controls. VERIFIED |
| R4-2 | From R3-1: a market's plural price read as the stock ("Home prices could fall below $400,000", "Farmland values could drop below $10,000", "Hotel room rates fall below $150"); the figure wrong-if "Used tractor prices fall below $100,000" was lost. | CONFIRMED, introduced (reach 0) | 0031996f: a plural "prices", "values" or "rates" is a market's unless "share" or "stock" is just before it (formWords.js:44). Row: form.test.js:1172 (the figure wrong-if in place; "Deere's stock prices get back to $500" still refused). VERIFIED |
| R4-3 | From R3-2: "$299 a month or less", "$199 a month on the new plan" and "$60 a year or more" read as targets. | CONFIRMED, introduced (the base shape "$N a month" occurs 16 times in real text) | 0031996f: the "on" and "or" arms dropped (formWords.js:29). Row: form.test.js:1181. VERIFIED. The trade, named: "a year or two from now", "a year or so from now" and "a year on from" read as units, so those targets pass (a limit). |
| R4-4 | From R3-5: a multiple was read only after a stock word, so "Deere halves from today's close" (15%) and "Deere doubles from today's close" (25%) were stored with words that say otherwise. | CONFIRMED, introduced (a wrong stored form; no wrong-if set in real text) | 0031996f: a price wrong-if is about the stock by its build, so a share or a multiple is read wherever it stands (form.js:64, 72). Only the excluded shapes are not read: a period word, a hyphen, "digits", an object after the verb, "a double blow", "a quarter of the dealers", and a halving named as a thing. Row: form.test.js:1187. VERIFIED. The trade, named: "as orders fall by a third" is read and costs a retry. |
| R4-5 | R3-8 partly held: a confidence asked after a lead clause ("After a weak harvest, is Deere bound to …") passed, and "Are farmers making sure to buy …" was refused. | CONFIRMED (the evasions pre-existing at 635ca48a; the false refusal introduced) | 0031996f: a lead clause ending in a comma may come first; "make sure to" is no confidence (formWords.js:95). Row: form.test.js:1203. VERIFIED |
| R4-6 | Time words the list misses ("a decade from now", "a year and a half from now") are read as units, so those targets pass. | CONFIRMED, pre-existing (reach 0) | A limit. |
| R4-7 | `inAnotherName` makes `namesStockOf` slower on long text: 37 ms on 8,000 characters of "Norfolk Southern". | (a note) | No change. A finding is at most a few hundred characters, so this cost is small. |

**The gate in round 4.** Each labeled sentence is scored on its own: a target or an asked confidence must be refused,
an honest line or question must pass, a short name must be read, an ordinary word must not. The sets are:
- the blind sets of rounds 3 and 4;
- the sets written after reading the rules;
- a probe set holding every R3 and R4 repro and control and the round-3 refuter's probes: 41 targets, 34 honest
  lines, 5 asked confidences, 6 honest questions.

Run first on b5531a9a, it reproduced round 4's own numbers. That run was the control that the gate sees these classes.

| Set (errors) | b5531a9a | 0031996f |
|---|---|---|
| Round-4 blind targets passed | 7/42 | 7/42 |
| Round-4 blind honest lines flagged | 2/63 | 2/63 |
| Round-4 blind short names missed | 2/53 | 2/53 |
| Round-4 blind ordinary words read as the company | 4/62 | 4/62 |
| Probe targets passed | 9/41 | 0/41 |
| Probe honest lines flagged | 16/34 | 1/34 |
| Asked confidences passed | 2/5 | 0/5 |
| Honest questions refused | 1/6 | 0/6 |
| Round-3 blind targets passed / honest flagged | 11/26, 0/35 | 11/26, 0/35 |
| Later targets passed / honest flagged | 2/20, 14/30 | 2/20, 14/30 |
| Real units refused, real pairs named | 4/2,059, 252/1,568 | the same, sentence for sentence |

From b5531a9a to 0031996f, no sentence moved the wrong way. 24 moved the right way, and 3 questions were set right.

**Out of sample.** The only sentences written before the code was read are round 4's blind set. On the final code, as
on b5531a9a:
- targets refused: 35 of 42;
- honest lines flagged: 2 of 63;
- short names read: 51 of 53;
- ordinary words read as the company: 4 of 62.

Round 4's fixes came from targeted probes, not from the blind set. The blind honest set missed the R4-2 and R4-3
classes altogether, so 2 of 63 understates the honest error rate. The later sets, written after reading the rule,
still flag 14 of 30 honest lines. Each is a subject the rule cannot tell from a stock ("Henry Hub falls below $3",
"Solana falls below $100", "A large tractor is above $600,000").

## Limits named in the review (reported, not fixed)

**The price rule**
- **Target phrasings the rule never anchored:**
  - "headed to $500", "break $500", "retest $500", "go from $300 to $500";
  - "has room to run to $300", "on track for $300", "should be priced at $120";
  - "Fair value … is about $520 a share", "Our target for X is $450 per share", "I see X shares at $35".

  On the question path, a level the player did not write is still refused as a number they did not write.
- **Honest subjects the rule reads as a stock:**
  - a bare price word: "Henry Hub falls below $3", "Solana falls below $100", "Spot power in Texas tops $100";
  - a product's or a fare's price: "A large tractor is above $600,000", "Average fares climb above $400";
  - "Each GPU is around $30,000";
  - the rig day-rate "they could reach $500,000";
  - "Executive goes to $130".

  These remove an honest sentence. They do not store a wrong one.
- **Time words read as units:** "a year or two from now", "a year or so from now", "a year on from", "a decade from now", "a year and a half from now" (R4-3's trade, R4-6).

**The percent reader**
- "as orders fall by a third" in a price wrong-if is read as another percent and costs a retry (R4-4's trade).

**Names**
- **Proper-noun first words:**
  - "Duke", "Wells", "Delta" and "Exchange" (ICE, on "Securities and Exchange Commission");
  - "Palo Alto", "Freeport", "Permian" and "Powell" (round 4's blind set).

  `PLACE_WORDS` holds one-word places only.
- **Short forms the strict test misses:**
  - "Constellation" (Constellation Brands is listed too);
  - "United said…" and "Intuitive's…", which a lookup reads as another company;
  - "Applied said…";
  - "Schlumberger" and "Conoco".

  Links read `namesCompany`, so these cost a fact, a peer or the match, never a link.
- "Google" names GOOGL but not GOOG (only GOOGL is in the everyday names).

**Other**
- The question's inversion is read only after a lead clause ending in a comma.
- The exam's `keySellersAsContext` reads `form.context`, so a seller left out past the 24-name cap shows only as a note.
- A link that names no company waits with the reason "Its link is about another company.". The wording is wrong; the outcome is right.

## Checks on the frozen code (0031996f)

The form's code is frozen at 0031996f. One test-only commit follows it (fba906ee, the census listing below). Every
check below ran on 0031996f unless it says fba906ee. The battery, the build and the report proof each ran on their own `git archive`
tree with LF line ends.

- **Rows that pin the fixes fail on the old code.**
  - Round 3's ten rows were run on a tree at 635ca48a with the new test file: 10 failed, 104 passed.
  - Round 4's six rows on a tree at b5531a9a: 6 failed, 113 passed.
  - Round 2's twelve rows on 22de8162: all failed.
  - All of them pass on 0031996f. VERIFIED
- **The planted-bug battery.**
  - 135 planted bugs: round 1's 82, round 2's 26, round 3's 15, round 4's 12. Ids M10, M11, M14, M15, M40, M59, M85, M88, M90, M91, M95, M96, M104, M106, M112, M115 and M116 were re-pointed where the code moved.
  - Every planted bug was defined, and every one matched its anchor once at 0031996f.
  - Each was run against the form's ten test files: 453 rows, and the tree was restored after each.
  - **133 killed.** The four survivors of the pre-checks (M90, M99, M100, M103 in round 2; M118 in round 3) got rows first.
  - **2 survived, both equivalent:**
    - M56 (`allFilled && match.ok` → `allFilled`): settleFormStep unfills the fact on any failed match, so `allFilled` is already false.
    - M62 (the retired check in lookupGameName): no retired symbol carries a game name today (probe: 0).

  VERIFIED (`mut-final-results.json` in the scratchpad).
- **The form's folders on Windows:** `api/_utils/sharedResearch`, `api/forge/shared-research*` and the exam. 66 files, 1,929 tests pass. VERIFIED
- **lint:gate** (`eslint . --config eslint.gate.config.js --max-warnings 0`): exit 0. VERIFIED
- **vite build of 0031996f against main (a7228efe), each from an LF archive:** the same file names, and every file in `dist` but the source maps is byte-identical, the CSS included. No word of the form reaches the app's bundle. VERIFIED
- **Old sittings' report output:** main's `report.mjs` against 0031996f's, over ten record folders of the two sittings and their dry runs. 530 compared, 0 differ. VERIFIED
- **R5:** the nine questions the old rule dropped for naming a price are all kept by the form's check at 0031996f. None of the 88 distinct real questions is refused by the honesty words or the asked-confidence rule. VERIFIED
- **The flag off.** Rounds 3 and 4 changed `form.js` and `formWords.js`, which only the form reads with its switch on, plus one doc comment in `investigationQuestion.js`. Round 3's reviewer proved byte identity at 635ca48a over 63,124 comparisons, 0 differ. Since 635ca48a, no file that is read with the switch off has changed. The route's flag-off rows pass in the folders above. VERIFIED
- **The dry run, at 0031996f** (form-a, follow, runs 1 and 2; fakes):
  - 110 model calls of 450, $1.80 of $12, 102 searches of 200;
  - 5 replies cut off at the 2,000-token cap, each counted as a failed step;
  - the bars the same as every dry run since round 1.

  Between two dry runs of the same code, only the output-token dollars move ($1.8131 against $1.8005). The fake's reply length hashes its prompt, and the prompt holds the time. VERIFIED
- **The full suite on Linux** (WSL, Node 20, TZ=UTC, 8 workers, under flock):
  - **At 0031996f: exit 1.** `Test Files  1 failed | 1801 passed | 16 skipped (1818)`. The one red is the research-list
    census, `researchUniverse.boundary.test.js` "finds no other file naming researchUniverse or researchDirectory".
    It named exactly three files this branch added: the form's rules (`form.js` imports `researchNameOf`), the
    form's test, and the exam's market snapshot (`fetchMarketSnapshot.mjs`, the directory's symbols). The census's
    header asks that a new reader be listed on purpose, in its own commit.
  - **fba906ee** lists the three, with a header paragraph naming what each reads. It is a test-only change. The
    census passes (36 of 36).
  - **At fba906ee:** exit 0. `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44675 passed | 231 skipped (44906)`. VERIFIED
  - A full Linux suite should have run before the review began. Only the form's folders were run, so this census
    was not seen until the end.
