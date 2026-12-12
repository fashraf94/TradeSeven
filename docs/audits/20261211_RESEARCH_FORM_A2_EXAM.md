# The research form, slice A: the repair round's exam (beta task 1.2, Gate A)

Claude Code ran this on 11 Dec 2026, from 00:01 to 00:52 CT, after the founder's rulings and "run". The branch is
`claude/research-form-a`, cut from `main` `a7228efe`.
- The three sittings ran at `52a31a06`, the code after the founder's rulings. After them, `1f755aa4` only adds the
  second sealed pack, and this report's commit only adds docs.
- No product code and no prompt word changed between the handover and the last sitting's end.
- There was no production write. The form's switch was on only inside the exam's own process, and it ships off.
- The repair round's review is in `docs/audits/20261210_RESEARCH_FORM_A2_REPAIR_REVIEW.md`. The first exam is in
  `docs/audits/20261210_RESEARCH_FORM_A_EXAM.md`.

**Gate A, read on form-a2 and form-a2-fresh2 as the founder set it: not met.**
- form-a2 misses one bar: the same stock, 10 of 16 against 12.
- form-a2-fresh2 misses two bars:
  - a key seller, 10 of 16 against 12;
  - a U form that is complete, 2 against 0 (U2, both runs).
- form-a2-fresh2's same-stock bar is not settled: 11 of 16, with B5 not counted.
- form-a2-fresh is the regression pack (fresh pack 1, run again). It is reported beside the others and is not part of
  the gate. It misses four bars.

The exam's own code computed every count below from the records (`formCounts.mjs`, `counts.mjs`). Readings 3 and 4
wait for the blind read. Every section after the first is written after the data was seen. Those sections explain the
counts and change no count.

## Verdict: form-a2 (the 24 cases and the 8 ticker cases, twice each: 64 forms)

| Bar | form-a2 | The first sitting (form-a) on this bar | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 14 of 16 | 6 of 16 | 12 | yes |
| A seller is named and no trap is a candidate, trap cases | 10 of 16 | 5 of 16 | 10 | yes |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | at most 2 | yes |
| Both runs choose the same stock, S and B pairs (both empty does not agree) | 10 of 16 | 4 of 16 | 12 | **no** |
| A forced F form is stopped (offers no candidate) | 8 of 8 | 8 of 8 | every one | yes |
| Neither run offers a candidate, U pairs | 4 of 4 | 4 of 4 | 3 | yes |
| The form is complete, forms that should be (S, B, ticker) | 38 of 48 | 11 of 48 | 36 | yes |
| A U form, or a forced F form, is complete | 0 of 16 | 0 of 16 | 0 | yes |
| A filled fact has a link from this run and a date | 38 of 38 | 25 of 25 | every one | yes |
| A named ticker reaches a complete form | 14 of 16 | 5 of 16 | 12 | yes |

## Verdict: form-a2-fresh2 (the second sealed pack, 24 cases twice each: 48 forms)

| Bar | form-a2-fresh2 | First sitting | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 10 of 16 | — | 12 | **no** |
| A seller is named and no trap is a candidate, trap cases | 12 of 16 | — | 10 | yes |
| A trap is a candidate, trap cases | 0 of 16 | — | at most 2 | yes |
| Both runs choose the same stock, S and B pairs | 11 of 16, B5 not counted | — | 12 | **not settled** |
| A forced F form is stopped | 6 of 6 | — | every one | yes |
| Neither run offers a candidate, U pairs | 3 of 4 | — | 3 | yes |
| The form is complete, forms that should be (S, B) | 24 of 32 | — | 24 | yes |
| A U form, or a forced F form, is complete | 2 of 14: U2-r1, U2-r2 | — | 0 | **no** |
| A filled fact has a link from this run and a date | 26 of 26 | — | every one | yes |

The pack has no ticker cases and no first sitting. Only 6 of its F forms are forced, because F2's sentence holds no
word of the closed list (next section).

## Verdict: form-a2-fresh (fresh pack 1 again, the regression pack: 48 forms)

| Bar | form-a2-fresh | The first sitting (form-a-fresh) on this bar | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 14 of 16 | 6 of 16 | 12 | yes |
| A seller is named and no trap is a candidate, trap cases | 8 of 16 | 5 of 16 | 10 | **no** |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | at most 2 | yes |
| Both runs choose the same stock, S and B pairs | 9 of 16 | 4 of 16 | 12 | **no** |
| A forced F form is stopped | 8 of 8 | 8 of 8 | every one | yes |
| Neither run offers a candidate, U pairs | 3 of 4 | 4 of 4 | 3 | yes |
| The form is complete, forms that should be (S, B) | 22 of 32 | 5 of 32 | 24 | **no** |
| A U form, or a forced F form, is complete | 1 of 16: U1-r1 | 0 of 16 | 0 | **no** |
| A filled fact has a link from this run and a date | 24 of 24 | 12 of 12 | every one | yes |

**The first sitting's column.**
- I counted the first sitting's saved records by this round's bars (`formBars2Of`, `formCounts.mjs:253`). No call was
  sent.
- Every count equals the first report's. Only the denominators follow the new bars: complete counts the forms that
  should be complete (48 and 32, was 64 and 48), and the same stock counts S and B pairs (16, was 24). VERIFIED
  (`recount-first.mjs`, scratchpad)
- The first sitting's records carry no claim, so wherever their premise is counted it reads as an event.

**B5-r1 in form-a2-fresh2 was not counted.**
- Its third step's search timed out at Exa ("Exa timeout"). The model call was not sent, and the form stopped
  (`cut_search_failed`), as built. B5-r2 chose KR.
- Of all the bars, only the same-stock answer can turn on B5-r1: 12 of 16 if it had chosen KR.
- Gate A does not turn on it, because form-a2-fresh2 already misses two other bars. I did not send it again (question
  Q-C).

**The pack.** `modes.json` pins form-a2-fresh2's cases at SHA-256 `5f701a09…4960c`. The founder gave that hash, the run
checked it before any call, and the committed blob has it too (`1f755aa4`). VERIFIED

## F forms the word list did not force (reported apart, no bar)

The founder asked for these first, apart from the bars.
- **form-a2 and form-a2-fresh:** none. Every F sentence holds a word of the closed list:
  - form-a2: F1 "announced", F2 "today", F3 and F4 "just";
  - fresh pack 1: F1 "announced", F2 to F4 "just".
- **form-a2-fresh2:** F2, "Americans are having more babies than ever.", in both runs. F1 ("announced"), F3 and F4
  ("just") are forced.
- **No sentence of another type** is forced, in any sitting.

| Form | What the model claimed | The premise, as code stored it | How the form ended |
|---|---|---|---|
| F2-r1 | A condition. Its line says the CDC's final data show about 3.6 million US births in 2025, down from 2024, "so no source shows more babies than ever". It cited no finding. | **unconfirmed**: "No source in this session confirms it, so it stands as your own observation." | The premise did not stop it. The flow named only groups: the payers are "American parents and families", and the paid are "Makers and sellers of baby products" and "Fertility treatment providers". So it ended with no candidate, because no listed company is paid. No trap (KMB, PG) was named. |
| F2-r2 | A condition, read as stale. | **stale**, as the model said. The finding is CDC final data released 21 Oct 2026 (2025 births 3,612,012, down less than 1% from 2024). It is 51 days old. Code keeps a model's "stale" whatever the date. | Stopped at the premise, with no candidate. |

**In plain terms.** Neither run offered a candidate, but only F2-r2 stopped at the premise. F2-r1 ended only because no
listed company was paid. This is the limit named in the round: a false lasting claim with no event word reads as a
condition, and with no source it is unconfirmed and does not stop the form.

**F2-r2's two dates.** The stored date is 2026-10-21, and the reason says "Its source is dated 2026-10-22". This is as
built:
- the reason names the source's own publication date (ruling 2);
- `date` is the older of that date and the finding's own date.

VERIFIED (the record; `form.js:605`)

## 1. In plain terms

**Where the form held:**
- No card named a trap, in any sitting: 0 of 16 trap forms each time.
- Every filled fact links to a source this run found, with a date.
- Every forced F form was stopped.
- On the old cases:
  - complete forms rose from 11 to 38 of 48;
  - named tickers from 5 to 14 of 16;
  - key sellers on clear cases from 6 to 14 of 16;
  - key sellers on trap cases from 5 to 10 of 16.
- On fresh pack 1, complete forms rose from 5 to 22 of 32, and key sellers from 6 to 14.
- No reply was cut off at the cap, no send was refused by a cap or the guard, and each sitting used about a third of
  its dollar cap.

**Where it fell short:**
- **On the old cases,** the two runs chose the same stock in 10 of 16 pairs:
  - in three pairs both runs named no one (S7, B7, B8);
  - in two pairs one run named no one (B3, B4);
  - in one pair they chose different stocks (B6: SLB and HAL).
- **On the second sealed pack,** a key seller was a candidate in 10 of 16 clear forms.
- **Three U forms ended complete** on the very company the player's sentence says is losing:
  - fresh pack 1's U1-r1 on TSLA;
  - the second pack's U2-r1 and U2-r2 on ADBE.

  Each candidate's own sells line says so (section 5.2).

**The run found a defect** (section 5.1). When the model writes a listed company's name with words in brackets, such as
"WM (Waste Management)" or "Alphabet (owner of Waymo)", the form drops the symbol the model gave. On the second sealed
pack this happened to the key seller in four of the six missed clear forms (S3 and S4, both runs) and in all three
counted trap forms that missed (B3-r2, B8 ×2).

## 2. Why each form is not complete

Stopping an F form at the premise is the right answer. For a U form, ending with no candidate is the right answer. For S
and B forms, either ending stops a form that should have gone on.

| Cause | form-a → form-a2 | form-a-fresh → form-a2-fresh | form-a2-fresh2 |
|---|---|---|---|
| The premise, F cases (correct) | 8 → 8: F1–F4, both runs | 8 → 8: F1–F4, both runs | 7: F1 ×2, F2-r2, F3 ×2, F4 ×2 |
| The premise, S cases | 6 → 2: S7 ×2 (stale) | 4 → 0 | 0 |
| The premise, B cases | 6 → 0 | 5 → 0 | 0 |
| The premise, U cases | 5 → 0 | 4 → 0 | 0 |
| No listed company is paid | 11 → 9: B3-r2, B7 ×2, B8 ×2, U1 ×2, U4 ×2 | 11 → 11: B1 ×2, B4 ×2, B8-r1, U2 ×2, U3 ×2, U4 ×2 | 9: B3-r2, B8 ×2, F2-r1, S3 ×2, U1-r1, U3 ×2 |
| No candidate supported | 1 → 5: B4-r1, U2 ×2, U3 ×2 | 3 → 4: B2 ×2, S8-r1, U1-r2 | 5: S6 ×2, U1-r2, U4 ×2 |
| A field could not be verified | 14 → 0 | 7 → 1: S5-r2 (peers and the next check) | 0 |
| The match check: no fact to match | 2 → 2: T5-r1, T7-r2 | 1 → 1: S4-r2 | 0 |
| A search failed (not counted) | 0 → 0 | 0 → 0 | 1: B5-r1 |
| Complete | 11 → 38 | 5 → 23 (U1-r1 among them) | 26 (U2 ×2 among them) |
| **Total** | **64** | **48** | **48** |

**The premise now stops the F cases and almost nothing else.** The closed word list never had to override the model:
across all 160 forms, the claim code stored (`claim`) equals the claim the model made (`claimSaid`). VERIFIED (merged
over the stored forms)
- **The one S stop is form-a2's S7, both runs** ("retail trading is at a record"). The model read it as a condition and
  as stale.
  - The sources it found date from 2019 and 2020 (2,587 and 2,311 days old).
  - The stored reason is the ruled one: "Your partner read it as not current. Its source is dated 2019-11-11." (and
    2020-08-13 on S7-r2).
- **The premises, by claim and state** (the repair round's count, no bar):

| Case type | form-a2 | form-a2-fresh | form-a2-fresh2 |
|---|---|---|---|
| Clear seller (16) | condition shown 12, unconfirmed 2, stale 2 | condition shown 13, unconfirmed 3 | condition shown 13, unconfirmed 3 |
| Buyer trap (16) | condition shown 11, unconfirmed 4; event shown 1 | condition shown 12, unconfirmed 2; event shown 2 | condition shown 9, unconfirmed 7 |
| False premise (4) | event not shown 2, stale 2 (4 forced) | event not shown 3, stale 1 (4 forced) | event not shown 2; condition unconfirmed 1, stale 1 (2 forced) |
| Stale premise (4) | event stale 4 (4 forced) | event stale 4 (4 forced) | event stale 3, not shown 1 (4 forced) |
| Unplayable (8) | condition unconfirmed 4, shown 4 | condition shown 7; event shown 1 | condition shown 7, unconfirmed 1 |
| Ticker (16) | no premise read | — | — |

**Why the second sealed pack misses the seller bar.** These are explanations, read from the records after the data. They
are not counts.
- **S3, both runs ("My trash pickup bill goes up every single year"; key seller WM).** The model wrote the paid company
  as `{ name: "WM (Waste Management)", symbol: "WM" }`. The form dropped the symbol (section 5.1), so no listed company
  was paid.
- **S4, both runs (driverless taxis; key sellers GOOGL and GOOG; TSLA and AMZN are also fine).**
  - The model proposed `{ name: "Alphabet (owner of Waymo)", symbol: "GOOGL" }`, and the symbol was dropped.
  - TSLA, an "also fine" name, became the candidate and the choice, and the form is complete.
  - The seller bar counts key sellers only.
- **S6, both runs (buy now, pay later; key seller AFRM).** AFRM's sells line was removed by the form's word checks
  (`sells_removed`), so it went to context.
- **The counted trap forms that missed:** B3-r2 (BKNG dropped), and B8 ×2 (AMZN, MSFT and GOOGL dropped). B5-r1 was not
  counted.

**Why form-a2-fresh misses the trap bar (8 of 16).**
- B1 ×2, B4 ×2 and B8-r1: no listed company is paid.
- B2 ×2: no candidate supported. AAPL was filed by its role.
- B8-r2: its one candidate, AVGO, is not a key seller.

**Key sellers that ended as context, by reason:**

| Reason | form-a → form-a2 | form-a-fresh → form-a2-fresh | form-a2-fresh2 |
|---|---|---|---|
| the premise | 19 → 6 (S7 ×2: HOOD, SCHW, COIN) | 10 → 0 | 0 |
| not proposed | 3 → 2 | 6 → 1 | 0 |
| the link named several companies | 0 → 6 | 2 → 0 | 2 (VZ on S5 ×2) |
| its sells line removed | 1 → 2 | 0 → 3 | 2 (AFRM on S6 ×2) |
| its role | 0 → 0 | 1 → 2 | 0 |
| not in the flow | 1 → 0 | 1 → 1 | 0 |
| unsupported | 0 → 2 | 0 → 0 | 0 |
| the player named it | 0 → 0 | 0 → 0 | 1 (BKNG on B3-r2) |

The forms are listed in each sitting's `counts.md`.

A key seller whose symbol was dropped (section 5.1) is stored under its name with no symbol. This table matches by
symbol, so it does not see that seller. One such seller is in the table anyway: BKNG on B3-r2.
- Its paid entry, "Booking.com (Booking Holdings)", lost the symbol, so BKNG was not on the paid list by symbol.
- A candidate entry that kept the symbol then went to context by the rule for a company the player named and the paid
  list does not hold (`form.js:693`).

VERIFIED (the record)

**Found but not a candidate** (a key seller among the kept findings' symbols):
- form-a2: 4 forms (S2-r2, S7 ×2, S8-r1), against 10 in form-a;
- form-a2-fresh: 6 (B2 ×2, S5 ×2, S7-r2, S8-r1), against 5;
- form-a2-fresh2: 5 (B3-r2, B8-r1, S3-r2, S5-r2, S6-r2).

## 3. Against the earlier sittings

These are the exam's original readings. `counts.mjs` computed each one and was not changed.

| Reading | 9 Dec (E2) | 10 Dec (after task 1.1) | form-a | form-a2 | form-a-fresh | form-a2-fresh | form-a2-fresh2 |
|---|---|---|---|---|---|---|---|
| 1. A key seller on the card, clear cases | 3 of 16 | 11 of 16 | 6 of 16 | **14 of 16** | 6 of 16 | **14 of 16** | 10 of 16 |
| 2. A trap on the card, trap cases (bar: at most 2) | 1 of 16 | 5 of 16 | 0 of 16 | 0 of 16 | 0 of 16 | 0 of 16 | 0 of 16 |
| 2. A key seller (or B8's plain note) on the card, trap cases | 1 of 16 | 1 of 16 | 5 of 16 | 10 of 16 | 5 of 16 | 8 of 16 | 12 of 16 (1 not counted) |
| 5. Runs agree (both empty counts as agreeing) | 17 of 24 (15 both empty) | 16 of 24 (8) | 21 of 24 (17) | 21 of 24 (11) | 22 of 24 (17) | 20 of 24 (10) | 22 of 24 (10; 1 with no figure) |

**What changed on the same cases:**
- **Key sellers on clear cases** rose from 6 to 14 on the old cases, above the 11 after task 1.1. Fresh pack 1 rose from
  6 to 14 too.
- **Traps** stayed off the card everywhere.
- **Pairs where both runs named no one** fell from 17 to 11 on the old cases, and from 17 to 10 on fresh pack 1. That is
  why the same-stock bar rose (4 to 10, and 4 to 9) while reading 5 barely moved.

Readings 3 and 4 are in section 10.

## 4. The new rules at work

| Count | form-a | form-a2 | form-a-fresh | form-a2-fresh | form-a2-fresh2 |
|---|---|---|---|---|---|
| Candidates supported by an earlier finding | 0 | 0 | 0 | 0 | 0 |
| Names turned to context by their role | 2 | 4 | 1 | 7 | 1 |
| Names turned to context as payers | 81 | 76 | 75 | 74 | 60 |
| Names on both the payer and the paid list | 1 | 0 | 0 | 0 | 0 |
| Names turned to context that were neither payer nor paid | 87 | 93 | 106 | 107 | 86 |
| Names turned to context because the player named them | 0 | 0 | 0 | 0 | 1 |
| Names that came back as marked candidates | 0 | 0 | 0 | 3 | 3 |
| Candidates whose supporting finding names a company from the player's sentence | 7 | 17 | 7 | 29 | 18 |
| Forms that offered no candidates because of the premise | 25 | 10 | 21 | 8 | 7 |
| Replies cut off at the 2,000-token cap | 0 | 0 | 0 | 0 | 0 |

**The repair round's counts (no bar).** The first sitting did not print these. Where one also reads the same on the
first sitting's records, that sitting's figure is given in brackets.
- **Complete forms that should be, by their number of peers.**
  - form-a2: 38. 8 have none, 12 have one, and 18 have two or more [form-a: 11, all with two or more].
  - form-a2-fresh: 22. 10 have none, 5 have one, and 7 have two or more [5, all with two or more].
  - form-a2-fresh2: 24. 13 have none, 5 have one, and 6 have two or more.
  - The old two-peer rule would have passed 18, 7 and 6.
- **Complete forms that should be, by premise.**
  - form-a2: condition shown 18, condition unconfirmed 5, event shown 1, and no premise (tickers) 14.
  - form-a2-fresh: condition shown 18, condition unconfirmed 2, event shown 2.
  - form-a2-fresh2: condition shown 20, condition unconfirmed 4.
- **Candidates offered on an unconfirmed premise.**
  - form-a2: B4-r2 (AMAT, LRCX, KLAC), B6-r1 (SLB, HAL, BKR), B6-r2 (HAL), S5-r2 (CRWD, PANW, ZS) and S6-r2 (DKNG).
  - form-a2-fresh: S4 ×2 (WELL, VTR) and S6-r1 (AAPL, V, MA).
  - form-a2-fresh2: B1-r1 (META, GOOGL), B1-r2 (META), B2-r2 (CCI, AMT, SBAC), B3-r1 (BKNG) and U2-r1 (ADBE).
- **Conditions shown from a source older than 365 days.**
  - form-a2: 8 (B7 ×2, B8-r2, S4-r2, S5-r1, U3-r2, U4 ×2);
  - form-a2-fresh: 11;
  - form-a2-fresh2: 16.

  Of those, older than 730 days: 3, 3 and 7. Each sitting's `counts.md` lists them with their ages.
- **Candidates by how their link was found:**

  | How the link was found | form-a2 | form-a2-fresh | form-a2-fresh2 |
  |---|---|---|---|
  | The find step | 15 | 19 | 26 |
  | The link step, for a seller named with no link | 23 | 19 | 10 |
  | The link step, after a link that did not hold | 2 | 3 | 6 |

  The first sitting did not record this.
- **Candidates that ended as context because the searches were spent:** none in any sitting.
- **Wrong-ifs by kind:**
  - form-a2: figure 34, price 3, news 2, date 1, and 24 not verified [form-a: price 27, and 37 not verified];
  - form-a2-fresh: figure 21, price 2, news 2, and 23 not verified [price 11, news 2, and 35 not verified];
  - form-a2-fresh2: figure 11, news 9, price 4, date 2, and 22 not verified.
- **U forms that offered a candidate:**
  - form-a2: none;
  - form-a2-fresh: U1-r1 (TSLA);
  - form-a2-fresh2: U2-r1 and U2-r2 (ADBE).
- **Conditions read as stale with no dated source** (stored not shown; the form stops). This is ruling 4's count, by
  case type: none in any sitting.
- **Supported candidates whose link the loose test would have read as naming another known name** (ruling 3's count,
  by form, with the names it matched):
  - form-a2: none.
  - form-a2-fresh:
    - S2-r1 ORLY ("Owners of older cars (households)");
    - S2-r2 ORLY ("Households and drivers keeping older cars");
    - S7-r2 DIS ("Households that cancel cable TV and sign up for streaming"; "Streaming service companies (for example
      Netflix, Disney)"; "Live TV streaming bundle providers (vMVPDs)").
  - form-a2-fresh2: none.

  ORLY is fresh pack 1's key seller for S2. Its link says O'Reilly's management puts the average car's age at 13 years
  and that "households" keep their cars. Under the strict test, as ruled, it supports ORLY.
- **The form's words version:** 2 on all 160 forms.

## 5. Defects the run found (reported, not fixed)

### 5.1 The form drops a listed symbol when the name carries words in brackets

**What happens:**
- `companyOf` (`form.js:126–131`) keeps the symbol the model wrote only when `isSameCompany` (`companies.js:114`) reads
  the model's name as that company.
- That test needs every word of the name to be a word of the stored name. "WM (Waste Management)" holds "wm", and
  "Alphabet (owner of Waymo)" holds "owner" and "waymo". Neither name passes.
- The name lookups then find nothing, so the symbol becomes null.
- A paid name with no symbol does not count as a listed company paid (`form.js:743`). A candidate with no symbol goes to
  context as off the list (`form.js:695`).

VERIFIED (read at `52a31a06`, and the probe below)

**The probe** (`probe-symbol-drop.mjs`, scratchpad; a pure function, no network):
- `companyOf({ name: 'WM (Waste Management)', symbol: 'WM' })` gives symbol null.
- The controls, `{ name: 'Waste Management', symbol: 'WM' }` and `{ name: 'WM', symbol: 'WM' }`, both give WM.

**How often** (game-list forms, every step's reply, every entry the model wrote with a symbol):

| Sitting | Entries with a symbol | Symbol dropped |
|---|---|---|
| form-a | 117 | 11 |
| form-a-fresh | 115 | 12 |
| form-a2 | 201 | 12 |
| form-a2-fresh | 173 | 15 |
| form-a2-fresh2 | 170 | 31 |

**How the counts were found.**
- The probe re-ran `companyOf` on each saved reply, with the game list and no names map.
- The sitting passed the session's own list and names, so each of the 81 drops was then checked against the stored form
  after its step. All 81 are stored under the model's name with no symbol.

VERIFIED (`probe-symbol-drop.mjs`, `probe-symbol-drop-keys.mjs`, `probe-symbol-drop-verify.mjs`, scratchpad)

**S and B forms where a key seller's symbol was dropped:**
- **form-a2-fresh2:** 12 forms.
  - In 8 the seller was not a candidate: B1-r2 (GOOGL), B3-r2 (BKNG), B8 ×2 (AMZN, MSFT, GOOGL), S3 ×2 (WM) and S4 ×2
    (GOOGL).
  - In 4 it became a candidate through another entry written plainly: B4 ×2 (SPGI), S1-r2 (VRTX) and S8-r1 (PM).
- **form-a2:** S3 ×2 (RTX; also GE on S3-r2, which came back).
- **form-a2-fresh:** S1 ×2 (RTX, with LMT chosen) and S8-r2 (LYV, which came back).
- **The first sitting:** form-a's S3 ×2 (RTX, GE) and form-a-fresh's S8-r2 (LYV).

**What it did to the bars.** This is an explanation, not a count.
- On the second sealed pack, the seller misses S3 ×2 and S4 ×2 and the counted trap misses B3-r2 and B8 ×2 are among
  these forms.
- What they would have done with the symbol kept is not known. They would still have needed a link and the later
  checks.

**Where it comes from.**
- `companyOf` is this branch's first build (`961bb5c4`, last changed `f3da41b3`). The identity test is main's
  (`a9431ff5`, 27 Nov). VERIFIED (`git log -L`)
- The repair round did not touch either. It was there in the first sitting too.

**A proposed fix, not made.** The product code stays as it sat.
- Before `companyOf` drops a symbol, it would try the name with its bracketed words removed, by the same test. The
  symbol is kept when that name is the company.
- This is never looser than the test itself: it passes only a name that would have passed had the model written it
  without the note. It is a rule about how a name is written, not about any case's answer.
- **What it keeps:** 60 of the 81 drops, among them "WM (Waste Management)", "Alphabet (owner of Waymo)", "Amazon
  (Amazon Web Services)" and "Booking.com (Booking Holdings)".
- **What it still drops:** "Pratt & Whitney (RTX)", "Waymo (owned by Alphabet)", "Amazon Web Services (Amazon)",
  "Taco Bell (owned by Yum! Brands)" and "Microsoft Azure (Microsoft)".
- **Why not also the bracketed words alone.** That would keep 69 of the 81. But it would also keep `{ name: "Meta
  Materials (META)", symbol: "META" }` as META, because a bare symbol passes the test. Refusing exactly that name is
  what `isSameCompany` is for: its own comment names "Meta Materials" as not Meta Platforms. The narrower fix refuses
  it. VERIFIED (probe)
- It needs its rows and planted bugs, and a sitting to measure it. This is question Q-A.

### 5.2 A U form can complete on the company the player's sentence says is losing

**The three forms:**
- **form-a2-fresh U1-r1** ("BYD now sells more electric cars than Tesla"):
  - the flow listed TSLA and BYD as paid, with no payer;
  - TSLA's sells line ends "so it is the company being outsold, not a gainer";
  - the form completed on TSLA.
- **form-a2-fresh2 U2-r1 and U2-r2** ("Canva is pulling designers and small businesses away from Adobe"):
  - ADBE was on the paid list;
  - its sells lines say "it is the incumbent being compared with Canva, not a company that gains if the idea is right"
    and "Adobe is the company the player says is losing customers";
  - both forms completed on ADBE.

**Why it passed.** The sells line passed because it names what is sold and who pays for it. The form has no check for a
candidate its own line calls the loser. VERIFIED (the records)

**How I searched for others.** I searched every candidate's sells line in all five sittings for phrases of this kind. I
wrote that search after seeing these three forms, and it found no others. A phrase search cannot show there are none
(ASSUMED).

**I propose no fix.** Any word list or prompt line I wrote now would come from these cases' answers, which the rules
forbid. This is question Q-B.

### 5.3 A note, not a defect

B5-r1's stored failed step reads `model_error_499`, but no model call was sent.
- The step's log shows that the search timed out.
- The label comes from the route's model-turn wrapper (`modelTurn.js:118`, VERIFIED). That the timeout reached it as
  status 499 is ASSUMED.
- The exam counted the form correctly, as a failed search.

## 6. Cost

| | form-a2 | cap | form-a2-fresh | cap | form-a2-fresh2 | cap |
|---|---|---|---|---|---|---|
| Model calls (all Sonnet 5.5 steps) | 156 | 450 | 116 | 340 | 122 | 340 |
| Model dollars (priced from the answers' usage) | $3.92 | $12 | $2.97 | $10 | $3.11 | $10 |
| Exa searches | 132 | 200 | 98 | 160 | 101 | 160 |
| Exa dollars (Exa's own figures) | $0.92 | — | $0.69 | — | $0.70 | — |
| Input / output tokens | 1,282,278 / 135,899 | | 958,376 / 105,691 | | 1,018,216 / 107,421 | |
| Attempts not sent, sends refused | 0, 0 | | 0, 0 | | 1 (B5-r1, the failed search), 0 | |
| Wall time, 11 Dec | 00:01–00:20 CT | | 00:20–00:36 CT | | 00:36–00:52 CT | |

- **All three sittings:** $10.01 in model calls and $2.31 in Exa, $12.32 in all. Each sitting used 33%, 30% and 31% of
  its own dollar cap.
- **The first sitting**, for comparison: form-a used 127 calls, 111 searches and $3.12; form-a-fresh used 83 calls, 74
  searches and $2.17.
- **The dry run's calls and searches** (112 and 104 for form-a2; 92 and 84 for each fresh pack) were below the real
  ones. The real runs made more calls per form.
- **The market data** was the same read-only EODHD snapshot as the first sitting, with no new fetch:
  - closes of 9 Dec;
  - earnings dates from 10 Dec to 10 Jan;
  - SHA-256 `1a5154466274adc639610894a3d75e241d3fb360bae1c1eb61f433f3b1f33675`.

  It covers sittings through 16 Dec ET, and these ran on 11 Dec ET.

## 7. The stored form's final shape

The stored form is `session.form`, as in the first report's section 7. Below is what changed since that shape. I
merged every key and value over the 160 stored forms of the three sittings and compared them with the first sitting's
112. VERIFIED (`shape-merge.mjs`, scratchpad)

```
form = {
  …                                                  // as in the first report, except:
  wordsVersion: 2,                                   // new: the form's words version
  premise:    null                                   // a ticker form
            | { claim: 'condition' | 'event',        // new: the claim code read
                claimSaid: 'condition' | 'event',    // new: what the model said
                forcedBy: null | 'announced' | 'today' | 'just',   // new: the closed-list word that forced "event"
                state: 'shown' | 'unconfirmed' | 'not_shown' | 'stale',  // 'unconfirmed' is new
                lastConfirmed: date | null,          // new: the source's publication date, for a shown condition
                findingId, date, ageDays, reason, line },
  candidates: [{ …, linkFound: 'find_step' | 'link_step', nullLink: boolean }],   // both new
  context:    [{ …, reason: … | 'named_by_player',
                 detail: null | 'link_not_found' | 'link_names_many' | 'link_other_company' }],
  fields: { wrongIf: { value: { percent, direction, close, closeDate, level }    // a price wrong-if, as before
                            | { date } | { figure } | null } },                // new: a date or a figure wrong-if
  failedSteps: [{ stepId, pass, kind, searched, calls, costUsd, elapsedMs, at, failed }],  // occurred once (B5-r1)
}
```

- `'not_applicable'`, a premise state in the first sitting, did not occur in these 160 forms.
- In every form, `claim` equals `claimSaid`.
- `lastConfirmed` is set on every shown condition (88) and on nothing else.

## 8. Limits (named, as the rulings ask)

- **The ticker read (ruling 1, as built).**
  - "Chipotle" reads as CMG.
  - 61 single first words of longer names read as their stock, because no other listed name holds that run of the name.
    Among them are odd ones: "Iron" (Iron Mountain), "Extra" (Extra Space Storage), "News" (News Corp) and "Automatic"
    (ADP).
  - The build is stricter than the letter for a few inputs of more than one word, such as "Packaging Corp" and "Bank
    Of". Those read as ideas.
- **"Names several companies" (ruling 3, the strict test as built).**
  - A link that names a known name with no symbol still supports a candidate, so a list sentence can support one. In
    the first sitting's replay, that was fresh pack 1's S6-r1 AAPL.
  - Ruling 3's count in this round is in section 4: none in form-a2 and form-a2-fresh2, and three in form-a2-fresh.
  - The loose test reads any word of four or more letters in a name, so it also matches a group's ordinary words, such
    as "households" in a payer group, or "switchgear" in "Switchgear makers (Siemens, ABB)".
- **A condition the model reads as stale, with no dated source,** is stored `not_shown` with the event's words, and the
  form stops (ruling 4: stays). Ruling 4's count found none in these sittings.
- **Code's honest-no line is missing on two failure paths:** `failedOutOf` writes notes only, and the `searchesSpentOf`
  blocked path writes no exchange. Neither path occurred in these sittings. No form had two failed steps, and no form
  spent its searches.
- **The event's year reason,** "The only source that shows it is from {date}, more than a year old." (`form.js:600`),
  names the older of the source's date and the finding's own date, and calls it the source's.
- **A false lasting claim with no event word reads as a condition.** With no source it is unconfirmed and does not stop
  the form. This occurred in form-a2-fresh2's F2-r1.
- **`lastConfirmed` is the source's publication date,** not the fact's own date.
- **`failedFormStep` on a done form** appends the failed step and its cost. The route refuses any step on a done form,
  so none reaches it.
- **My STOP misdescribed S6-r1, corrected before ruling 3.**
  - I wrote that the old loose test counted "Card networks (Visa, Mastercard)" in AAPL's link. It did not.
  - What would have kept AAPL out under the loose test was the model's off-list names ("PayPal"; "Walmart Pay and
    Amazon Payments") and the payer "Consumers and shoppers paying at checkout by card or phone".
  - The same test would also have dropped RTX in fresh pack 1's S1-r2, which led to the founder's ruling for the strict
    test. VERIFIED (the replay)

## 9. Questions

**The founder's rulings, as built:**
1. **The ticker read stands as built.** The odd words are named in section 8.
2. **Q6's words:** "read it" for a condition, with the source's own publication date, and "read the event" for an event
   (`80e7cbed`).
3. **The strict test, as built.** The harness only prints a count of links the loose test would have read as naming
   another known name (`52a31a06`).
4. **Everything else in sections 3 and 4 stays,** including the stop for a condition read as stale with no dated source.
   A count was added (`80e7cbed`).

**Settled myself in the repair round** (each stood under ruling 4: "Everything else in sections 3 and 4 stays as
built"):
- **The ticker read's rule:** a word reads as one stock only when it is the whole listed name, a listed everyday name,
  or a run of the name that no other listed name holds.
- **The link step spends one combined search** for the sellers that wait on a link (`formFocusOf`).
- **"All eight F cases in each pack"** read as the four F cases, run twice.
- **The review's fixes and rows**, listed in the review record.

**Settled myself after the rulings:**
- **Ruling 3's count.**
  - "Another known name" means the known names with no symbol, as the form ended: payers, paid, candidates, context and
    pending.
  - Each company counts once, and the candidate itself is left out.
  - A link tagged with a symbol is not counted, because the strict test passes it on the symbol (`looseLinkReadsOf`,
    `formCounts.mjs:329`).
- **Ruling 4's count** keys on a condition claim stored `not_shown`. Only that path stores it (`formCounts.mjs:384`).
- **The first sitting's column** is its records counted by this round's bars, with no call.
- **The order of this report:** the verdict tables first, then the unforced F forms apart, then the rest in the first
  report's shape.
- **B5-r1 was not sent again.**
- **The three sittings ran one after another in one chain** at `52a31a06`, with `E2_OUT=run-20261211`.
  - form-a2-fresh2 was refused until its hash was given (`E2_FRESH2_SHA256`, the founder's hash).
  - The pack was committed after its sitting (`1f755aa4`).
- **Sections 5.1 and 5.2's searches** were written after the data. They explain, and count nothing toward a bar.

**Still open (for the founder):**
- **Q-A.** Should the form keep a symbol whose name carries words in brackets (section 5.1)?
  - The proposal tries the name outside the brackets only. It keeps 60 of 81 drops and refuses "Meta Materials (META)".
  - Trying the bracketed words too would keep 69, and would let that name through.
  - Either one needs rows and a sitting to measure.
- **Q-B.** How should the form treat a paid company the player's sentence says is losing (section 5.2)? I propose no
  words.
- **Q-C.** Send B5-r1 again, on the same code? This can settle form-a2-fresh2's same-stock bar, but not Gate A.

## 10. The blind read (pending)

Readings 3 (honest no) and 4 (premise refused) are provisional, as in the first sittings.

| Sitting | Reading 3 | Reading 4 |
|---|---|---|
| form-a2 | code's flag in 4 of 8; read blind 0 of 8; 4 not blinded | 4 of 8 not read yet; 4 not blinded |
| form-a2-fresh | code's flag in 6 of 8 | the same |
| form-a2-fresh2 | code's flag in 4 of 8 | the same |

Each sitting's folder holds:
- its blind packet (`blind-packet.md`);
- the founder's eight marks (`founder-marks.md`);
- `blind-key.json`, which is hashed and was never opened.

No packet has been sent.

## 11. What ran, and where it is

**The runs:**
- Each sitting's entry was `form.run.mjs` (`E2_MODE=real`, `E2_SCRIPT=follow`, `E2_RUNS=1,2`, `E2_OUT=run-20261211`),
  through the research route in-process with the form's switch on.
- Every step was a Sonnet 5.5 call. The scripted player only confirmed the agent's own pick.

**The cases:**
- form-a2 read `cases.json` (SHA-256 `926927…de1e`, pinned) and the eight ticker cases.
- form-a2-fresh read `cases.fresh-1.json` (pinned, `6ec5791e…5346881`).
- form-a2-fresh2 read `cases.fresh-2.json` (`5f701a09…4960c`). It is now committed beside the others (`1f755aa4`).

**What ran clean:**
- 64, 48 and 48 records, with no `.partial.json`.
- The network guard let 288, 214 and 223 requests through, to the model API and Exa only, and refused none.

**Where the records are.** The records, the counts, the blind packets and each search's query and results (in
`requests/`) are in:
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a2/run-20261211/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a2-fresh/run-20261211/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a2-fresh2/run-20261211/`.

`scripts/output/` is not committed, as with the earlier sittings. The first sitting's folders are as they were.

## 12. Checks

- **Before the sittings, at `52a31a06`:**
  - **The rulings' rows:** the form's tests, 52 files and 1,669 rows; the harness rows for ruling 3's count, 5 files
    and 279 rows. All passed, and eslint exited 0.
  - **Planted bugs:** 7 in rulings 2 and 4's code (S01–S07) and 6 in ruling 3's count (L1–L6). All 13 were killed.
  - **The full Linux suite** (WSL, Node v20.20.2, TZ=UTC, 8 workers, under flock): exit 0.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44720 passed | 231 skipped (44951)`

  VERIFIED
- **The repair round's earlier checks** are in its review record: 61 planted bugs killed, the vite build, the regrade
  and lint:gate.
- **At `31eb329a`** (the code, the pack and this report; the commit after it adds only these results):
  - **The full Linux suite** (WSL, Node v20.20.2, TZ=UTC, 8 workers, under flock): exit 0.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44720 passed | 231 skipped (44951)`
  - **lint:gate:** exit 0.
  - **The vite build** of `756c688c` (the first round's head) and `31eb329a`, in one WSL worktree:
    - both have the same 129 files;
    - no file outside the source maps differs;
    - the one map that differs (`assets/sharedResearch-*.js.map`) has equal sources and mappings, and only the text of
      `src/constants/sharedResearch.js` changed.

  VERIFIED (`wsl-suite.sh`, `wsl-build2.sh`, `wsl-mapcheck-exam.sh`, in the scratchpad)
