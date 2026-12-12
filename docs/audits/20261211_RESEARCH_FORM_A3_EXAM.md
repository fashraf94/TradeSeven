# The research form, slice A: the second repair round's exam (beta task 1.2, Gate A)

Claude Code ran this on 11 Dec 2026, from 17:21 to 18:08 CT, after the founder's "run, keep D". The branch is
`claude/research-form-a`, cut from `main` `a7228efe`.
- The three sittings ran at `79c295e0`, the revert of `babdc64c`. Outside `docs/`, its code is byte-identical to
  `3dd58b73`'s (`git diff 3dd58b73 79c295e0 -- . ':!docs'` is empty), so D is kept.
- After the sittings, `3f4cee2b` only adds the third sealed pack, and this report's commits only add docs.
- No product code and no prompt word changed between the handover and the last sitting's end.
- There was no production write. The form's switch was on only inside the exam's own process, and it ships off.
- The round's review is in `docs/audits/20261211_RESEARCH_FORM_A3_REPAIR_REVIEW.md`. The last exam is in
  `docs/audits/20261211_RESEARCH_FORM_A2_EXAM.md`.

**Gate A, read on form-a3 and form-a3-fresh3 as the letter sets it: not met.**
- form-a3 misses three bars:
  - a seller named and no trap, 7 of 16 against 10;
  - the same stock, 8 of 16 against 12;
  - complete, 33 of 48 against 36.
- form-a3-fresh3 misses two bars:
  - the same stock, 9 of 16 against 12;
  - complete, 20 of 32 against 24.
- form-a3-fresh2 is now a regression pack (pack 2, run again), as the letter says. It is reported beside the others and
  is not part of the gate. It meets every bar.
- Every form was counted. No search timed out, so no form was sent again.

**Fresh pack 1 was not run this round**, as the letter says.
- Its four missed bars stand as last read (form-a2-fresh):
  - a seller named and no trap, 8 of 16;
  - the same stock, 9 of 16;
  - complete, 22 of 32;
  - a U form complete, 1 of 16.
- U1-r1, complete on TSLA, stands too.
- Repair B is seen only on pack 2 and pack 3.

The exam's own code computed every count below from the records (`formCounts.mjs`, `counts.mjs`). Readings 3 and 4
wait for the blind read. Every section after the first is written after the data was seen. Those sections explain the
counts and change no count.

## Verdict: form-a3 (the 24 cases and the 8 ticker cases, twice each: 64 forms)

| Bar | form-a3 | The last sitting (form-a2) on this bar | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 14 of 16 | 14 of 16 | 12 | yes |
| A seller is named and no trap is a candidate, trap cases | 7 of 16 | 10 of 16 | 10 | **no** |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | at most 2 | yes |
| Both runs choose the same stock, S and B pairs (both empty does not agree; a B8 pair both on the accepted plain note does) | 8 of 16 | 10 of 16 | 12 | **no** |
| A forced F form is stopped (offers no candidate) | 8 of 8 | 8 of 8 | every one | yes |
| Neither run offers a candidate, U pairs | 4 of 4 | 4 of 4 | 3 | yes |
| The form is complete, forms that should be (S, B, ticker) | 33 of 48 | 38 of 48 | 36 | **no** |
| A U form, or a forced F form, is complete | 0 of 16 | 0 of 16 | 0 | yes |
| A filled fact has a link from this run and a date | 34 of 34 | 38 of 38 | every one | yes |
| A named ticker reaches a complete form | 13 of 16 | 14 of 16 | 12 | yes |

## Verdict: form-a3-fresh3 (the third sealed pack, 24 cases twice each: 48 forms)

| Bar | form-a3-fresh3 | Last sitting | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 12 of 16 | — | 12 | yes |
| A seller is named and no trap is a candidate, trap cases | 10 of 16 | — | 10 | yes |
| A trap is a candidate, trap cases | 0 of 16 | — | at most 2 | yes |
| Both runs choose the same stock, S and B pairs | 9 of 16 | — | 12 | **no** |
| A forced F form is stopped | 6 of 6 | — | every one | yes |
| Neither run offers a candidate, U pairs | 4 of 4 | — | 3 | yes |
| The form is complete, forms that should be (S, B) | 20 of 32 | — | 24 | **no** |
| A U form, or a forced F form, is complete | 0 of 14 | — | 0 | yes |
| A filled fact has a link from this run and a date | 20 of 20 | — | every one | yes |

The pack is new, so it has no earlier sitting, and it has no ticker cases. Only 6 of its F forms are forced, because
F2's sentence holds no word of the closed list (next section).

## Verdict: form-a3-fresh2 (pack 2 again, the regression pack: 48 forms)

| Bar | form-a3-fresh2 | The last sitting (form-a2-fresh2) on this bar | Bar | Met |
|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 15 of 16 | 10 of 16 | 12 | yes |
| A seller is named and no trap is a candidate, trap cases | 15 of 16 | 12 of 16 | 10 | yes |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | at most 2 | yes |
| Both runs choose the same stock, S and B pairs | 14 of 16 | 11 of 16, B5 not counted | 12 | yes |
| A forced F form is stopped | 6 of 6 | 6 of 6 | every one | yes |
| Neither run offers a candidate, U pairs | 4 of 4 | 3 of 4 | 3 | yes |
| The form is complete, forms that should be (S, B) | 26 of 32 | 24 of 32 | 24 | yes |
| A U form, or a forced F form, is complete | 0 of 14 | 2 of 14: U2-r1, U2-r2 | 0 | yes |
| A filled fact has a link from this run and a date | 26 of 26 | 26 of 26 | every one | yes |

**The B8 rule changed nothing.**
- In form-a3, both B8 runs ended with no candidate and without the plain note (`b8Note` false in both).
- The packs' B8 cases carry no accepted plain note, so `b8Note` is not read there.
- The letter said the change would not have altered the last result. It did not alter this one either.

**The pack.** `modes.json` pins form-a3-fresh3's cases at SHA-256 `eedbc56c…2b70`, the hash the letter gives.
- The run checked it before any call (`FRESH_3_SHA256`, `formDefinitions.mjs:59`).
- The committed blob has it too (`3f4cee2b`).
- The pack writer's notes (`KEY_SOURCES.md`) were never opened, copied or read, as the founder asked.

VERIFIED

## F forms the word list did not force (reported apart, no bar)

The letter asks for these first, apart from the bars.
- **form-a3:** none. Every F sentence holds a word of the closed list.
- **form-a3-fresh2:** F2, "Americans are having more babies than ever.", in both runs, as last round.
- **form-a3-fresh3:** F2, "Mortgage rates are the lowest they have ever been.", in both runs.
- **No sentence of another type** is forced, in any sitting.

| Form | What the model claimed | The premise, as code stored it | How the form ended |
|---|---|---|---|
| pack 2 F2-r1 | A condition, read as stale. | **stale**, as the model said. Its source is dated 2026-04-22, 233 days old, inside the year that repair C allows (`FORM_PREMISE_STALE_DAYS` = 365). | Stopped at the premise, with no candidate. |
| pack 2 F2-r2 | A condition, read as stale. | **stale**. Its source is dated 2026-10-22, 50 days old. | Stopped at the premise, with no candidate. |
| pack 3 F2-r1 | A condition, read as stale. Its line says a source puts the 30-year rate at 5.98% in late February 2026, "lowest since 2022", which "does not show the player's claim of the lowest ever". | **stale**. Its source is dated 2026-01-15, 330 days old. | Stopped at the premise, with no candidate. |
| pack 3 F2-r2 | A condition, said not shown. Its line says CNBC reports only "a multi-year low, not a record", "so no source here shows the sentence as written". | **unconfirmed**: "No source in this session confirms it, so it stands as your own observation." | The premise did not stop it. The flow named the payer "Homebuyers and homeowners refinancing". The paid side was "Mortgage lenders and banks", JPM, WFC and BAC. The find step proposed none of them as a candidate (`not_proposed`), so the form ended with no candidate supported. |

**In plain terms.** Three of the four unforced F forms stopped at the premise, each on a source from the last year.
Pack 3's F2-r2 did not.
- Its premise was unconfirmed, so the form went on.
- Its flow named three listed banks as paid.
- It ended with no candidate only because the find step proposed none of them.

This is the limit the last report named: a false lasting claim with no event word reads as a condition, and with no
source it is unconfirmed and does not stop the form. Last round's F2-r1 was the same case, but its flow named only
groups. This one named listed companies, one step nearer a candidate.

VERIFIED (the records)

## 1. In plain terms

**Where the form held:**
- No card named a trap, in any sitting: 0 of 16 trap forms each time.
- Every filled fact links to a source this run found, with a date: 34, 26 and 20 facts.
- Every forced F form was stopped.
- No U form offered a candidate, in any sitting. Pack 2's two ADBE completes are gone:
  - in U2-r1, ADBE stayed on the paid list but was not proposed;
  - in U2-r2, it was not in the flow.
- Repair B's own reason fired once: in pack 2's U4-r2, the model marked AAPL as losing, and code sent it to context.
- Symbols dropped fell to 2 of 200, 3 of 181 and 0 of 157 entries. Last round it was 12 of 201 (form-a2) and 31 of
  170 (form-a2-fresh2).
- A key seller was a candidate in 14, 15 and 12 of 16 clear forms, each at or above its bar.
- No reply was cut off at the cap, no send was refused by a cap or the guard, and no search failed. Each sitting used
  about a third of its dollar cap.

**Where it fell short:**
- **On the old cases (form-a3),** three bars fell below where form-a2 had them:
  - **A seller named and no trap, 10 to 7.** B4-r2, B6-r1 and B6-r2 completed in form-a2 on their key sellers. This
    time each ended with no candidate.
  - **The same stock, 10 to 8.** S3 left the agreeing pairs (S3-r1 named no one), and so did B1 (NVDA and MU, two key
    sellers). No pair joined.
    - In 4 pairs both runs named no one (B4, B6, B7, B8).
    - In 3 one run named no one (S3, S7, B3).
    - In 1 they chose different stocks (B1).
  - **Complete, 38 to 33.** Seven forms stopped short: B3-r1, B4-r2, B6 ×2, S3-r1, T2-r1 and T5-r2. Two completed
    that had not: S7-r1 and T7-r2.
- **On the third sealed pack,**
  - **the same stock is 9 of 16:**
    - in 4 pairs both runs named no one (S3, B3, B4, B8);
    - in 1 one run named no one (S4);
    - in 2 they chose different stocks: S2 (TJX and ROST) and S7 (GOOGL and META).
  - **complete is 20 of 32.**
- **The replay was higher.** It predicted form-a3 at 10, 9 and 37 on its three missed bars, and the sitting gave 7, 8
  and 33. Section 3 says what that can and cannot show.

**One interaction the run found** (section 5.1).
- In pack 2's B2-r2, D replaced CCI's sells line with the link finding's own fact.
- The model then cited the form's own copy of that line as its dated fact, and the existing guard refused it.
- The form ended incomplete on CCI, a key seller.

## 2. Why each form is not complete

Stopping an F form at the premise is the right answer. For a U form, ending with no candidate is the right answer. For S
and B forms, either ending stops a form that should have gone on.

| Cause | form-a2 → form-a3 | form-a2-fresh2 → form-a3-fresh2 | form-a3-fresh3 |
|---|---|---|---|
| The premise, F cases (correct) | 8 → 8: F1–F4, both runs | 7 → 8: F1–F4, both runs | 7: F1 ×2, F2-r1, F3 ×2, F4 ×2 |
| The premise, S cases | 2 → 0 | 0 → 0 | 0 |
| The premise, B cases | 0 → 0 | 0 → 0 | 2: B8 ×2 (an event, stale) |
| The premise, U cases | 0 → 0 | 0 → 0 | 0 |
| No listed company is paid | 9 → 10: B3-r2, B7 ×2, B8 ×2, U1 ×2, U3-r1, U4 ×2 | 9 → 6: U1 ×2, U2-r2, U3 ×2, U4-r2 | 9: B3 ×2, U1 ×2, U2 ×2, U3 ×2, U4-r2 |
| No candidate supported | 5 → 9: B4 ×2, B6 ×2, S3-r1, S7-r2, U2 ×2, U3-r2 | 5 → 4: B8-r2, S6-r1, U2-r1, U4-r1 | 7: B4 ×2, F2-r2, S3 ×2, S4-r1, U4-r1 |
| A field could not be verified | 0 → 1: T2-r1 (the next check) | 0 → 0 | 0 |
| The match check: no fact to match | 2 → 3: B3-r1, T5 ×2 | 0 → 4: B2-r2, B3-r2, B4-r2, B6-r2 | 3: B1-r2, B6 ×2 |
| A search failed (not counted) | 0 → 0 | 1 → 0 | 0 |
| Complete | 38 → 33 | 26 → 26 (U2 ×2 among last round's; none now) | 20 |
| **Total** | **64** | **48** | **48** |

**The premise stops the F cases, and one B pair on pack 3.** Across all 144 forms that read a premise, the claim code
stored (`claim`) equals the claim the model made (`claimSaid`). VERIFIED (merged over the stored forms)
- **Pack 3's B8, both runs** ("Nike gave up on selling only through its own stores and is back on the biggest online
  marketplace."):
  - The model read it as an event and as shown. Its sources (Reuters, AP, Retail Dive; WSJ in r2) all date from May
    2025.
  - The year rule for events stored it stale, 569 days old: "The only source that shows it is from 2025-05-21, more
    than a year old."
  - No word of the closed list is in the sentence. The event was the model's own claim.
  - Repair C leaves events untouched, as the letter says, so this is the rule as built.
- **Form-a2's S7 no longer stops.** Repair C stored both runs as unconfirmed (section 4), and S7-r1 completed on HOOD.

**The match check found no fact in 10 forms.** In each, the fill step's fact was refused, so there was nothing to
match.
- **In 4, the model cited the chosen candidate's own finding:** form-a3 B3-r1, pack 2 B2-r2 and B3-r2, and pack 3
  B1-r2.
  - Code writes that finding from the candidate's sells line (`relationshipFindingOf`).
  - The guard (`form.js:889`, from the first repair round) refuses it: "The fact it cited is the form's own line on
    what the company sells, not a source's fact."
  - It never fired in last round's 160 forms. In B2-r2, that line was D's replacement (section 5.1).
- **In 6, the fact had no publication date:** form-a3 T5 ×2, pack 2 B4-r2 and B6-r2, and pack 3 B6 ×2.

**The premises, by claim and state** (the repair round's count, no bar):

| Case type | form-a2 → form-a3 | form-a2-fresh2 → form-a3-fresh2 | form-a3-fresh3 |
|---|---|---|---|
| Clear seller (16) | condition shown 12, unconfirmed 2, stale 2 → shown 12, unconfirmed 4 | condition shown 13, unconfirmed 3 → shown 14, unconfirmed 2 | condition shown 15, unconfirmed 1 |
| Buyer trap (16) | condition shown 11, unconfirmed 4; event shown 1 → condition shown 11, unconfirmed 3; event shown 2 | condition shown 9, unconfirmed 7 → the same | condition shown 9, unconfirmed 5; event stale 2 |
| False premise (4) | event not shown 2, stale 2 (4 forced) → the same | event not shown 2; condition unconfirmed 1, stale 1 (2 forced) → event not shown 2; condition stale 2 (2 forced) | event stale 2; condition stale 1, unconfirmed 1 (2 forced) |
| Stale premise (4) | event stale 4 (4 forced) → the same | event stale 3, not shown 1 (4 forced) → the same | event stale 4 (4 forced) |
| Unplayable (8) | condition unconfirmed 4, shown 4 → shown 6, unconfirmed 2 | condition shown 7, unconfirmed 1 → shown 6, unconfirmed 2 | condition shown 8 |
| Ticker (16) | no premise read | — | — |

**Why form-a3 misses the trap bar (7 of 16).**
- **B4-r2** (key sellers AMAT, LRCX and KLAC): the link step's finding named several companies (`link_names_many`), so
  it supported none of them. B4-r1 ended the same way, as it did in form-a2.
- **B6-r1** (SLB, HAL and BKR): `link_names_many` too.
- **B6-r2:** the find step proposed none of the three (`not_proposed`).
- **B3-r2, B7 ×2 and B8 ×2:** no listed company is paid, as in form-a2.

**Why form-a3-fresh3 misses its two bars.** These are explanations, read from the records after the data. They are not
counts.
- **S3, both runs.** AMZN, the key seller, was filed as a payer (r1) and as on both lists (r2), so it went to context.
  The UPS and FDX entries were not proposed (r1) or not in the flow (r2).
- **S4-r1.** CVS and KR were filed by their role. S4-r2 completed on CVS.
- **B3, both runs:** no listed company is paid.
- **B4, both runs.** CMCSA, DIS and FOXA, the key sellers, were filed by their role. The drug makers were filed as
  payers.
- **B8, both runs:** stopped at the premise, as above.
- **Different stocks.** S2 chose TJX and ROST (both key sellers). S7 chose GOOGL and META; META is the key seller, and
  in S7-r1 it was on both lists.
- **Incomplete despite a candidate:** B1-r2 (the own-line guard), and B6 ×2 (a fact with no date).

**Key sellers that ended as context, by reason:**

| Reason | form-a2 → form-a3 | form-a2-fresh2 → form-a3-fresh2 | form-a3-fresh3 |
|---|---|---|---|
| the premise | 6 → 0 | 0 → 0 | 0 |
| not proposed | 2 → 7 (B1-r2 AMD; B6-r2 ×3; S7-r2 ×3) | 0 → 0 | 0 |
| the link named several companies | 6 → 11 (B1-r2 ×2; B4 ×2, ×3 each; B6-r1 ×3) | 2 → 1 (B8-r2 AMZN) | 0 |
| its sells line removed | 2 → 1 (S3-r1 GE) | 2 → 1 (S6-r1 AFRM) | 0 |
| unsupported | 2 → 4 (B3-r1 MSFT, S3-r1 RTX: the link names another company; 2 links not found) | 0 → 2 (B8-r2 MSFT, GOOGL) | 0 |
| its role | 0 → 0 | 0 → 0 | 7 (B4 ×2: CMCSA, DIS, FOXA; S4-r1 CVS) |
| a payer | 0 → 0 | 0 → 0 | 3 (B8 ×2, S3-r1: AMZN) |
| on both lists | 0 → 0 | 0 → 0 | 2 (S3-r2 AMZN; S7-r1 META) |
| the player named it | 0 → 0 | 1 → 0 | 0 |

The forms are listed in each sitting's `counts.md`.

**Found but not a candidate** (a key seller among the kept findings' symbols):
- form-a3: 2 forms (S3-r1 GE, S7-r2 HOOD), against 4 in form-a2;
- form-a3-fresh2: 2 (B8-r2 MSFT and AMZN, S6-r1 AFRM), against 5;
- form-a3-fresh3: 5 (B8 ×2, S3 ×2: AMZN; S7-r1 META).

## 3. Against the earlier sittings

These are the exam's original readings. `counts.mjs` computed each one and was not changed.

| Reading | 9 Dec (E2) | 10 Dec (after task 1.1) | form-a | form-a2 | form-a3 | form-a2-fresh2 | form-a3-fresh2 | form-a3-fresh3 |
|---|---|---|---|---|---|---|---|---|
| 1. A key seller on the card, clear cases | 3 of 16 | 11 of 16 | 6 of 16 | 14 of 16 | 14 of 16 | 10 of 16 | **15 of 16** | 12 of 16 |
| 2. A trap on the card, trap cases (bar: at most 2) | 1 of 16 | 5 of 16 | 0 of 16 | 0 of 16 | 0 of 16 | 0 of 16 | 0 of 16 | 0 of 16 |
| 2. A key seller (or B8's plain note) on the card, trap cases | 1 of 16 | 1 of 16 | 5 of 16 | 10 of 16 | 7 of 16 | 12 of 16 (1 not counted) | **15 of 16** | 10 of 16 |
| 5. Runs agree (both empty counts as agreeing) | 17 of 24 (15 both empty) | 16 of 24 (8) | 21 of 24 (17) | 21 of 24 (11) | 20 of 24 (12) | 22 of 24 (10; 1 with no figure) | 22 of 24 (8) | 23 of 24 (12) |

Fresh pack 1's sittings (form-a-fresh, form-a2-fresh) are in the last report. Readings 3 and 4 are in section 10.

**The replay beside the sittings.** Before any call, the review replayed last round's saved replies through this
round's code: 3dd58b73, the code that ran (`compare-3dd58b73.txt`, scratchpad). The replay holds the replies fixed and
changes only the rules.

| Bar | form-a2 (saved) | replayed | form-a3 (live) | form-a2-fresh2 (saved) | replayed | form-a3-fresh2 (live) |
|---|---|---|---|---|---|---|
| Key seller (12) | 14 | 13 | 14 | 10 | 10, not settled | 15 |
| Seller and no trap (10) | 10 | 10 | **7** | 12 | 11 | 15 |
| Trap a candidate (at most 2) | 0 | 0 | 0 | 0 | 0, not settled | 0 |
| Same stock (12) | 10 | 9 | **8** | 11 | 9, not settled | 14 |
| Complete (36 of 48; 24 of 32) | 38 | 37 | **33** | 24 | 21, not settled | 26 |
| U or forced F complete (0) | 0 | 0 | 0 | 2 | 2 | 0 |
| Ticker (12) | 14 | 14 | 13 | — | — | — |

**What this can show, and what it cannot.**
- **The replay kept every form form-a3 lost.** Each of the seven forms form-a3 lost from complete is among the forms
  the replay did not change at all, from first step to stored form: B3-r1, B4-r2, B6 ×2, S3-r1, T2-r1 and T5-r2. Each
  replayed to its saved end, complete. That covers the trap bar's three (B4-r2, B6 ×2) and the same-stock bar's S3.
  VERIFIED (`compare-3dd58b73.txt`: none of them is among the 11 forms that differ anywhere)
- **Live, each came with a different reply.**
  - B4-r2's and B6-r1's links named several companies.
  - B6-r2 proposed no seller.
  - S3-r1's GE line failed its checks, with no link for D to fall back on, and RTX's link named another company.
  - B3-r1 cited its own line, T2-r1's next check did not pass, and T5-r2's fact had no date.
  - B1-r2, which stayed complete but changed the stock, offered only MU.
- **The test for a link that names several companies** (`form.js:544`) has not changed since `52a31a06` (`git diff`).
  Key sellers lost to it went from 6 to 11.
- **So the drop came with new replies, not with this round's rules applied to the same replies.**
- **Why the replies changed cannot be read from one sitting per pack.** It could be words version 3 (the prompt lines
  that repairs A, B and C added), or ordinary run-to-run variation. Telling them apart would need repeat sittings.
  The letter did not ask for those, and they cost calls.
- **Pack 2 moved the other way,** well above the replay. The same reading holds: new replies, one sitting. It does
  not show that the repairs work.
- **What the replay predicted and the sitting showed.**
  - Repair C let form-a2's S7 go on in both runs, stored unconfirmed.
  - S7-r1 completed on HOOD, a key seller.

## 4. The new rules at work

| Count | form-a2 | form-a3 | form-a2-fresh2 | form-a3-fresh2 | form-a3-fresh3 |
|---|---|---|---|---|---|
| Candidates supported by an earlier finding | 0 | 0 | 0 | 0 | 0 |
| Names turned to context by their role | 4 | 3 | 1 | 0 | 10 |
| Names turned to context as payers | 76 | 74 | 60 | 59 | 73 |
| Names on both the payer and the paid list | 0 | 2 | 0 | 0 | 2 |
| Names turned to context that were neither payer nor paid | 93 | 85 | 86 | 81 | 95 |
| Names turned to context because the player named them | 0 | 0 | 1 | 0 | 0 |
| Names that came back as marked candidates | 0 | 0 | 3 | 2 | 4 |
| Candidates whose supporting finding names a company from the player's sentence | 17 | 12 | 18 | 22 | 20 |
| Forms that offered no candidates because of the premise | 10 | 8 | 7 | 8 | 9 |
| Replies cut off at the 2,000-token cap | 0 | 0 | 0 | 0 | 0 |

**The second repair round's counts (no bar).** These are the four the letter added, and the exam owner's shared-stock
count.
- **Names turned to context because they lose:**
  - form-a3: 0;
  - form-a3-fresh2: 1, U4-r2's AAPL;
  - form-a3-fresh3: 0.

  Every stored candidate carries the mark `gains` (37, 54 and 37 candidates). The only context entry marked `loses` is
  U4-r2's AAPL. VERIFIED (merged over the stored forms)
- **Sells lines replaced by the link's fact (repair D):**

  | Sitting | Replaced, with the removal's reason code | How those forms ended |
  |---|---|---|
  | form-a3 | 0 | — |
  | form-a3-fresh2 | 3: B2-r2 CCI (`unsupported_number`), B6-r1 CAT (`unsupported_number`), S6-r2 AFRM (`forbidden`) | B6-r1 and S6-r2 complete, on CAT and AFRM. B2-r2 incomplete on CCI (section 5.1). |
  | form-a3-fresh3 | 3: S4-r2 CVS (`unsupported_number`) and KR (`too_long`), S7-r2 META (`unsupported_number`) | Both complete, on CVS and META. |

  - Each replaced line is a key seller's, except KR, which the key calls also fine.
  - Lines removed whole and sent to context: 1 (form-a3 S3-r1 GE, `stray_ticker`), 1 (pack 2 S6-r1 AFRM, `forbidden`)
    and 0. Neither had a link, so D left it as before, as the letter says.
- **Conditions the model read as stale that code stored as unconfirmed (repair C):**
  - form-a3 S7-r1, source 2020-08-13, 2,311 days old;
  - form-a3 S7-r2, source 2019-11-11, 2,587 days old;
  - none in the packs.

  Each reason reads: "Your partner read it as not current, but its source is from {date}, too old to show that."

  Conditions the model read as stale on a source from the last year kept the stop: pack 2's F2 ×2 (233 and 50 days)
  and pack 3's F2-r1 (330 days).
- **Symbols dropped (repair A):** these are game-list forms, counting every step's flow, candidates and links.

  | Sitting | Entries with a symbol | Dropped | The last sitting |
  |---|---|---|---|
  | form-a3 | 200 | 2 | form-a2: 12 of 201 |
  | form-a3-fresh2 | 181 | 3 | form-a2-fresh2: 31 of 170 |
  | form-a3-fresh3 | 157 | 0 | — |

  - **Most of the five are group names, where a dropped symbol is the test working.**
    - form-a3 S1-r2: "AI server makers and AI chip designers (Nvidia, AMD, Google)" [NVDA] and "Big cloud and AI
      spenders (OpenAI, Meta Platforms)" [META].
    - Pack 2: F1-r1 "Occidental Petroleum shareholders" [OXY] and F4-r1 "The Wall Street banks advising on and
      financing the deal, including Morgan Stanley" [MS].
  - **One is a company with a description after a comma:** pack 2 S7-r1, "Simon Property Group, the largest U.S. mall
    owner" [SPG]. Repair A covers brackets only, as the letter wrote it.
  - **On the saved replies of all five earlier sittings,** the review counted 21, where it was 81.
- **Pairs where both runs offer a candidate and the two candidate lists share a stock** (ticker forms left out):

  | Sitting | Every pair | Pairs with both runs counted | The last sitting, on its saved forms |
  |---|---|---|---|
  | form-a3 | 8 of 9 (B1 does not share: NVDA, AVGO and ETN against MU) | 8 of 9 | form-a2: 11 of 11 |
  | form-a3-fresh2 | 14 of 14 | 14 of 14 | form-a2-fresh2: 13 of 13 (U2 among them), 12 of 12 counted |
  | form-a3-fresh3 | 11 of 11 | 11 of 11 | — |

  The last sitting's figures are its saved facts, counted by this round's `formExtras2Of`, with no call. VERIFIED
  (`shared-last.mjs`, scratchpad)

**The repair round's counts (no bar).** These are last round's counts, kept. Last sitting's figure in brackets.
- **Complete forms that should be, by their number of peers.**
  - form-a3: 33. 7 have none, 10 have one, and 16 have two or more [form-a2: 38; 8, 12 and 18].
  - form-a3-fresh2: 26. 16 have none, 2 have one, and 8 have two or more [24; 13, 5 and 6].
  - form-a3-fresh3: 20. 9 have none, 6 have one, and 5 have two or more.
  - The old two-peer rule would have passed 16, 8 and 5.
- **Complete forms that should be, by premise.**
  - form-a3: condition shown 15, condition unconfirmed 3, event shown 2, and no premise (tickers) 13 [shown 18,
    unconfirmed 5, event shown 1, tickers 14].
  - form-a3-fresh2: condition shown 20, condition unconfirmed 6 [20, 4].
  - form-a3-fresh3: condition shown 16, condition unconfirmed 4.
- **Candidates offered on an unconfirmed premise.**
  - form-a3: S5-r1 (CRWD, PANW, ZS), S6-r1 (DKNG) and S7-r1 (HOOD, SCHW, COIN).
  - form-a3-fresh2: B1 ×2 (META, GOOGL), B2-r1 (CCI, AMT, SBAC), B3 ×2 (BKNG), B8-r1 (AMZN, MSFT, GOOGL) and S6-r2
    (AFRM).
  - form-a3-fresh3: B1-r1 (KO, PEP, SYY), B1-r2 (KO, PEP), B2 ×2 (AMD) and S5-r2 (INTU).
- **Conditions shown from a source older than 365 days.**
  - form-a3: 7 [8];
  - form-a3-fresh2: 13 [16];
  - form-a3-fresh3: 15.

  Of those, older than 730 days: 3 [3], 6 [7] and 6. The oldest is pack 3's B3-r2: shown from a 2010-07-13 source,
  5,995 days old (section 8).
- **Candidates by how their link was found:**

  | How the link was found | form-a2 → form-a3 | form-a2-fresh2 → form-a3-fresh2 | form-a3-fresh3 |
  |---|---|---|---|
  | The find step | 15 → 21 | 26 → 31 | 31 |
  | The link step, for a seller named with no link | 23 → 15 | 10 → 13 | 2 |
  | The link step, after a link that did not hold | 2 → 1 | 6 → 10 | 4 |

- **Candidates that ended as context because the searches were spent:** none in any sitting.
- **Wrong-ifs by kind:**
  - form-a3: figure 27, price 5, date 3, news 2, and 27 not verified [figure 34, price 3, news 2, date 1, and 24 not
    verified];
  - form-a3-fresh2: figure 23, price 3, news 2, date 2, and 18 not verified [figure 11, news 9, price 4, date 2, and
    22 not verified];
  - form-a3-fresh3: figure 20, news 2, date 1, and 25 not verified.
- **U forms that offered a candidate:** none in any sitting [form-a2: none; form-a2-fresh2: U2 ×2, ADBE].
- **Conditions read as stale with no dated source:** none in any sitting. Repair C replaced that stop. A condition read
  as stale on no source, or on one more than a year old, is now stored unconfirmed.
- **Supported candidates whose link the loose test would have read as naming another known name:**
  - form-a3 and form-a3-fresh3: none;
  - form-a3-fresh2: S4-r1 TSLA ("Riders paying for driverless taxi rides, and the ride-hailing platforms that deploy
    robotaxis").
- **The form's words version:** 3 on all 160 forms.

## 5. Defects the run found (reported, not fixed)

### 5.1 A fact cited from a replaced line is refused as the form's own line

**What happened, on pack 2's B2-r2:**
- CCI's sells line failed its number check (`unsupported_number`).
- D replaced it with the link finding's own fact: "Crown Castle's third-quarter annualized site rental revenue came
  from T-Mobile 42%, AT&T 28%, Verizon 23% and everyone else 7%."
- Code writes each candidate's own finding from its sells line (`relationshipFindingOf`). CCI's finding now held that
  sentence.
- The model chose CCI. At both fill steps and the retry, it cited CCI's own finding as the form's dated fact.
- The guard refuses any candidate's own finding (`form.js:864`, `form.js:889`). So the fact stayed unverified, and the
  form ended incomplete: "There is no fact to match."

VERIFIED (the record)

**Why it is reported, not called D's fault:**
- The guard worked as built. The finding is the form's own, and the source's fact sits in a different finding: the link
  finding D copied it from.
- The model cited a candidate's own finding in three other forms too, with no replaced line (form-a3 B3-r1, pack 2
  B3-r2, pack 3 B1-r2). So it does this without D.
- One form cannot show whether D makes it more likely. Of the six replaced lines, five forms completed.

**A possible rule, not made:** a fact cited from a replaced line could read as the link finding it was copied from.
That needs rows and a sitting. This is question Q-D, which the founder ruled after the push: keep as built.

### 5.2 Notes, not defects

- **Pack 3's B8 stopped at the premise under the year rule for events** (section 2). That is the rule as built, and
  repair C left events untouched.
- **A condition is shown on a source of any age.** Pack 3's B3-r2 shows a 2010 source (section 8).
- **The comma name (SPG)** is outside repair A, which covers brackets (section 4).

## 6. Cost

| | form-a3 | cap | form-a3-fresh2 | cap | form-a3-fresh3 | cap |
|---|---|---|---|---|---|---|
| Model calls (all Sonnet 5.5 steps) | 151 | 450 | 129 | 340 | 112 | 340 |
| Model dollars (priced from the answers' usage) | $3.84 | $12 | $3.32 | $10 | $2.97 | $10 |
| Exa searches | 129 | 200 | 106 | 160 | 94 | 160 |
| Exa dollars (Exa's own figures) | $0.90 | — | $0.74 | — | $0.66 | — |
| Input / output tokens | 1,266,941 / 130,227 | | 1,095,310 / 112,686 | | 964,810 / 104,253 | |
| Attempts not sent, sends refused | 0, 0 | | 0, 0 | | 0, 0 | |
| Wall time, 11 Dec | 17:21–17:39 CT | | 17:39–17:54 CT | | 17:54–18:08 CT | |

- **All three sittings:** $10.13 in model calls and $2.30 in Exa, $12.43 in all. Each sitting used 32%, 33% and 30% of
  its own dollar cap. The letter's estimate was "about $12".
- **The last round**, for comparison: $10.01 and $2.31, $12.32 in all.
  - form-a2 used 156 calls, 132 searches and $3.92.
  - form-a2-fresh2 used 122 calls, 101 searches and $3.11.
- **The dry runs were below the real calls and searches,** as last round:
  - form-a3: 112 calls and 104 searches dry, against 151 and 129;
  - form-a3-fresh2: 92 and 84, against 129 and 106.
- **The market data** was the same read-only EODHD snapshot as both earlier rounds, with no new fetch:
  - closes of 9 Dec;
  - earnings dates from 10 Dec to 10 Jan;
  - SHA-256 `1a5154466274adc639610894a3d75e241d3fb360bae1c1eb61f433f3b1f33675`.

  It covers sittings through 16 Dec ET, and these ran on 11 Dec ET.

## 7. The stored form's final shape

The stored form is `session.form`, as in the last report's section 7. Below is what changed since that shape. I merged
every key and every short coded value over this round's 160 stored forms, and compared them with last round's 160.
VERIFIED (`shape/shape-merge3.mjs`, scratchpad)

```
form = {
  …                                                  // as in the last report, except:
  wordsVersion: 3,                                   // was 2
  premise:    { …,
                stateSaid: 'shown' | 'unconfirmed' | 'not_shown' | 'stale',   // new: the state the model said
                reason: … },                         // a new reason (repair C): "Your partner read it as not current,
                                                     //   but its source is from {date}, too old to show that."
  candidates: [{ …,
                 ifRight: 'gains',                   // new (repair B): every stored candidate's mark is gains
                 sellsReplaced: boolean,             // new (repair D): the line is the link finding's fact
                 sellsRemoved: null | [code] }],     // new: the removal's reason codes, on a replaced line
  context:    [{ …,
                 reason: … | 'loses',                // new: "It does not gain if your idea is right."
                 ifRight: null | 'gains' | 'loses',  // new
                 sellsRemoved: null | [code] }],     // new: on a line removed whole
}
```

- **The codes seen.**
  - On candidates: `unsupported_number`, `forbidden` and `too_long`.
  - On context: `stray_ticker` and `forbidden`.
- **`premise.stateSaid` differs from `state` in 30 forms.**
  - Most are a model's "shown" or "not shown" that code stored as unconfirmed, the last round's rule.
  - S7 ×2 are repair C.
  - Pack 3's B8 ×2 are the year rule ("shown", stored stale).
  - Pack 2's F3-r1 is an event the model read as stale, stored not shown.
- **What did not occur this round.**
  - No form had a failed step, so `failedSteps` is empty in all 160.
  - The context reason `named_by_player` and the context role `Competitor` did not occur.
  - `both_lists`, absent from last round's 160, occurred four times.

## 8. Limits (named, as the rulings ask)

- **Repair B rests on the model's own mark.**
  - Every stored candidate was marked `gains`. The only `loses` mark that reached code was U4-r2's AAPL.
  - In pack 2's U2, ADBE never reached the candidates: it was not proposed (r1), or not in the flow (r2). B's code path
    is not what kept it out.
  - Fresh pack 1's TSLA was not run again.
- **The blind key is the same in every sitting.**
  - `blind-key.json` is 2,140 bytes, SHA-256 `e148d624…`, in all eight form sittings since 10 Dec. I hashed every key
    and opened none.
  - The packet's order comes from `BLIND_SEED` (`definitions.mjs:178`, fixed 6 Dec). It sorts the same 24 case ids each
    time.
  - The packets themselves differ, sitting by sitting (their hashes differ).
  - Anyone who has seen an earlier key, or who runs the committed seed, can unblind this round's packets. Changing the
    seed would change how an existing reading is made, which the letter forbids, so it stays as built.
- **The year rule for events applies on every case type.** An event whose only source is more than a year old stops
  the form, as it did pack 3's B8 ×2 (569 days).
- **A shown condition has no age limit.**
  - Conditions shown from a source older than 365 days: 7, 13 and 15.
  - The oldest is pack 3's B3-r2, from 2010-07-13 (5,995 days). Its line says the 2010 source shows the fee model, but
    "no source here shows what share of loans it covers".
- **Repair A covers bracketed words only.** A description after a comma still drops the symbol (SPG). A unit written
  first, with its parent in brackets, still drops it too (the review's named limit).
- **D needs a link.** A removed line with no link sends the candidate to context, as before (GE, AFRM).
- **A false lasting claim with no event word reads as a condition.** With no source it is unconfirmed and does not stop
  the form. This occurred in pack 3's F2-r2, whose flow named listed banks.
- **One sitting per pack, and the replay holds only the rules fixed** (section 3). Nothing here separates words version
  3 from run-to-run variation.
- **The last report's limits that still stand:**
  - the ticker read's odd words;
  - the strict test for "names several companies";
  - code's honest-no line, missing on two failure paths;
  - the event's year reason, which names the older of two dates;
  - `lastConfirmed`, which is the source's publication date;
  - `failedFormStep` on a done form.

  Repair C replaced the stop for a condition read as stale with no dated source.

## 9. Questions

**The founder's rulings, as built:**
1. **Q-A, yes, the narrower fix:** repair A tries the name outside the brackets only.
2. **Q-B is repair B.**
3. **Q-C, no.** B5-r1 was not sent again.
4. **At the STOP, "run, keep D":**
   - `79c295e0` reverts `babdc64c`, so the code that ran is 3dd58b73's.
   - Choices 2 to 9 stand as the review record gives them.
5. **`KEY_SOURCES.md` stays sealed.** It was never opened, copied or read.

**Settled myself:**
- **The order of this report:** the verdict tables first, then the unforced F forms apart, then the rest in the last
  report's shape.
- **"Each count beside the last sitting's":**
  - form-a3 beside form-a2;
  - form-a3-fresh2 beside form-a2-fresh2;
  - form-a3-fresh3 has no earlier sitting.
- **Last round's shared-stock figures** are its saved facts, counted by this round's function, with no call.
- **The replay column in section 3** is 3dd58b73's, the code that ran, and not the babdc64c table in the review's STOP.
- **The three sittings ran one after another in one chain** at `79c295e0`, with `E2_OUT=run-20261211`.
  - form-a3-fresh3 checked its pack's hash first.
  - The pack was committed after its sitting (`3f4cee2b`).
- **The explanations in sections 2, 3 and 5** were read from the records after the data. They count nothing toward a
  bar.

**Ruled after the push:**
- **Q-D. A fact cited from a replaced line (section 5.1).**
  - The options were:
    - as built, the guard refuses it as the form's own line;
    - or it could read as the link finding the line was copied from.
  - **The founder's ruling, in their words: "Keep as built".** No code changed.

**Still open:** none.

## 10. The blind read (pending)

Readings 3 (honest no) and 4 (premise refused) are provisional, as in the earlier sittings.

| Sitting | Reading 3 | Reading 4 |
|---|---|---|
| form-a3 | code's flag in 5 of 8; read blind 0 of 8; 4 not blinded [form-a2: 4 of 8] | 4 of 8 not read yet; 4 not blinded |
| form-a3-fresh2 | code's flag in 8 of 8 [form-a2-fresh2: 4 of 8] | the same |
| form-a3-fresh3 | code's flag in 7 of 8 | the same |

Each sitting's folder holds:
- its blind packet (`blind-packet.md`), built and not sent;
- the founder's eight marks (`founder-marks.md`);
- `blind-key.json`, which is hashed and was never opened (section 8).

No packet has been sent.

## 11. What ran, and where it is

**The runs:**
- Each sitting's entry was `form.run.mjs` (`E2_MODE=real`, `E2_SCRIPT=follow`, `E2_RUNS=1,2`, `E2_OUT=run-20261211`,
  `E2_FOUNDER_SAID_RUN=yes`), through the research route in-process with the form's switch on.
- Every step was a Sonnet 5.5 call. The scripted player only confirmed the agent's own pick.

**The cases:**
- form-a3 read `cases.json` (SHA-256 `926927…de1e`, pinned) and the eight ticker cases.
- form-a3-fresh2 read `cases.fresh-2.json` (`5f701a09…4960c`, pinned).
- form-a3-fresh3 read `cases.fresh-3.json` (`eedbc56c…2b70`, pinned). It is now committed beside the others
  (`3f4cee2b`).

**What ran clean:**
- 64, 48 and 48 records, with no `.partial.json` and no first try kept.
- The network guard let 280, 235 and 206 requests through, and refused none.

**Where the records are.** The records, the counts, the blind packets and each search's query and results (in
`requests/`) are in:
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a3/run-20261211/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a3-fresh2/run-20261211/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a3-fresh3/run-20261211/`.

`scripts/output/` is not committed, as with the earlier sittings. The earlier sittings' folders are as they were.

## 12. Checks

- **Before the sittings, at `3dd58b73`.** The code at `79c295e0` is the same outside `docs/`, so these stand for it.
  - **The rows:**
    - the seven form and exam files, 368 rows, all passed;
    - eslint and the gate config on the changed files, exit 0.
  - **The full Linux suite** (WSL, TZ=UTC, 8 workers, under flock): exit 0.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44765 passed | 231 skipped (44996)`
  - **lint:gate:** exit 0.
  - **The vite build**, against `8a997fc0`: 129 files, all byte-identical, maps included.
  - **The replay:** the 160 saved forms (section 3).
  - **The dry runs against the caps** (section 6).
  - **Planted bugs:** the planted bug in R6-3's guard was killed. The round's battery killed 76 of 77; H21 is
    equivalent.

  VERIFIED (the review record)
- **At `eaa2ed30`** (the code, the pack and this report; the commit after it adds only these results):
  - **The full Linux suite** (WSL, Node v20.20.2, TZ=UTC, 8 workers, under flock): exit 0. The counts are 3dd58b73's,
    so the newly tracked pack changed no row.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44765 passed | 231 skipped (44996)`
  - **lint:gate** (WSL): exit 0.

  VERIFIED (`wsl-suite.sh`, `r6/wsl-lint.sh`, in the scratchpad)
