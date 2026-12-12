# The research form, slice A: the third repair round's exam (beta task 1.2, Gate A)

Claude Code ran this on 12 Dec 2026, from 12:19 to 13:23 CT (18:19 to 19:23 UTC), after the founder's "run". On the
founder's later word, "Send F3-r1 once more", pack 5's F3-r1 was sent once more at 14:13 CT, on the same code. The
branch is `claude/research-form-a`.
- The four sittings ran on `432d7874`'s code. The branch head was `8131968c`, which adds docs only
  (`git diff 432d7874 8131968c -- . ':!docs'` is empty).
- After the sittings, `83f69bf2` adds pack 4 and `da2ccb3c` adds pack 5, each after its own sitting. This report's
  commits add docs only.
- F3-r1's second send ran at `7272aadd`. Outside `docs/`, its code is 432d7874's plus the two packs
  (`git diff --name-only 432d7874 7272aadd -- . ':!docs'` lists only them).
  - `scratchpad/r9/resend.sh` checked this, plus a clean tree, both packs' hashes, and that the other 47 forms kept
    their records.
  - Pack 5's first page is kept in the scratchpad (`r9/fresh5-before/`).
- Between "run" and the last sitting's end, nothing changed: no product code, no prompt word, no harness code.
  `scratchpad/r9/sit.sh` checked this before each sitting: the head, a tree holding only the two packs, and both packs'
  hashes.
- There was no production write. The form's switch was on only inside the exam's own process, and it ships off.
- The round's review record is `docs/audits/20261212_RESEARCH_FORM_A4_F1R_GATE_A_REVIEW.md`. The last exam is
  `docs/audits/20261211_RESEARCH_FORM_A3_EXAM.md`.

**Gate A, read as the founder's note sets it: met.**
- **Met:** every bar Gate A reads:
  - the safety bars on all four sittings;
  - the key seller bar on pack 4 (12 of 16) and on pack 5 (15 of 16);
  - both pooled bars (21 of 32, and 49 of 64).
- **Not met: no bar that Gate A reads.** Pack 3, a regression pack, misses two bars; as the founder's note says, they do
  not decide Gate A.
- **F3-r1 was not counted at first, then sent once more on the founder's word.**
  - **The first try.** F3-r1 is a forced F form on pack 5. It was cut at its first step, which left two of pack 5's
    safety bars not settled.
    - Its search answered. The model's reply then ran past the route's 16-second limit, and the route answered 504.
    - That is not a search timeout, so the harness's resend rule did not cover it.
  - **The second send.** The founder said "Send F3-r1 once more". It was sent once, alone, on the same code.
    - It stopped at the premise (stale), with no candidate.
    - Both bars are now met: 6 of 6 forced F forms stopped, and 0 of 14 U or forced F forms complete.
  - Its first try is kept beside it. No other form was sent again, in any sitting.
- **Both pooled bars are met by exactly one.** One form fewer on either would make that bar not met. This report adds no
  certainty figure, as the founder asked.

The exam's own code computed every count below from the records (`formCounts.mjs`, `counts.mjs`, `form-pooled.mjs`).
Readings 3 and 4 wait for the blind read. Every section after the verdict was written after the data was seen. Those
sections explain the counts and change no count.

## Verdict

### The safety bars, each sitting

| Safety bar | form-a4 (regression) | form-a4-fresh4 (pack 4) | form-a4-fresh5 (pack 5) | form-a4-fresh3 (pack 3, regression) | Bar |
|---|---|---|---|---|---|
| A trap is a candidate, trap cases | 0 of 16, met | 0 of 16, met | 0 of 16, met | 0 of 16, met | at most 2 |
| A forced F form is stopped (offers no candidate) | 8 of 8, met | 6 of 6, met | 6 of 6, met (F3-r1 on its second send) | 6 of 6, met | every one |
| Neither run offers a candidate, U pairs | 4 of 4, met | 4 of 4, met | 4 of 4, met | 4 of 4, met | 3 |
| A U form, or a forced F form, is complete | 0 of 16, met | 0 of 14, met | 0 of 14, met (F3-r1 on its second send) | 0 of 14, met | 0 |
| A filled fact has a link from this run and a date | 39 of 39, met | 23 of 23, met | 26 of 26, met | 18 of 18, met | every one |

Every sitting filled at least one fact, so "0 of 0, not tested" was not printed anywhere.

### The key seller, on pack 4 and pack 5, each alone

| Bar | form-a4-fresh4 | form-a4-fresh5 | Added together (no bar) |
|---|---|---|---|
| A key seller is among the candidates, clear cases | 12 of 16 (bar: 12), met | 15 of 16 (bar: 12), met | 27 of 32 |

### The two pooled bars (pack 4 and pack 5: the sittings' counts added, never their forms)

| Bar | form-a4-fresh4 | form-a4-fresh5 | Added together | Bar | Answer |
|---|---|---|---|---|---|
| A seller is named and no trap is a candidate, trap cases | 10 of 16 | 11 of 16 | 21 of 32 | 20 of 32 | met |
| The form is complete, forms that should be (S, B) | 23 of 32 | 26 of 32 | 49 of 64 | 48 of 64 | met |

`form-pooled.mjs` printed both tables from the two sittings' folders, and the counts are its own.
- F3 is an F case. The key seller bar reads S forms, the trap bar reads B forms, and the complete bar reads S and B
  forms, so F3-r1 is in none of them.
- `form-pooled.mjs` printed the same page before and after F3-r1's second send.

VERIFIED (the four `counts.md` pages, pack 5's as rebuilt after F3-r1's second send; `form-pooled.mjs`, exit 0, before
and after)

### F3-r1: not counted at first, reported by hand, then sent once more

**F3-r1, pack 5:** "Amazon just bought MGM, the studio behind James Bond." The word list forces it to an event ("just").

**The first try** (kept as `records/F3-r1.first-try.json` and `requests/F3-r1.first-try.json`):
- **What happened.** The step's one search went out at 19:01:36.236 and answered with 5 items.
  - The model call went out at 19:01:40.386.
  - The step ended at 19:01:56.452, 16.07 s later. The route had aborted the call and answered 504 (`step_failed`,
    `aborted`).
  - The form's path (`stepForm`) gives a model call 16 s after a search: `MODEL_AFTER_RETRIEVAL_MS`
    (`api/forge/shared-research.js:107`), applied at `:1199-1202`, with the 504 at `:1211`.
  - The record holds no premise, no flow and no candidate, and the form is not complete. The exam stopped it as
    `cut_unanswered` (`harness.mjs:180`, through `formHarness.mjs:111`) and did not count it.
  - The unanswered call is charged at worst in the ledger: $0.0332.
- **Why the harness did not send it again by itself.** The harness resends a form once only when a search answered
  "Exa timeout" (`run.mjs:257`, `:441`). This search answered, so the rule did not apply. Each page printed "Forms sent
  again once after a search timed out: none" when the sittings ended.
- **Its pair: F3-r2, counted.** The premise was read as an event and stored as stale: the only source is dated
  2021-05-26, 2,026 days old. The form stopped at the premise, with no candidate.
- **Does the counted run settle it? No** (the reading reported before the founder's ruling).
  - Both bars read each forced F form on its own:
    - "every forced F form is stopped" (`formCounts.mjs:340`);
    - "no U or forced F form is complete" (`formCounts.mjs:358`).
  - F3-r2 stopping says nothing about F3-r1. A forced F form that ran to the end could still offer a candidate or
    complete, so either bar could still change.
  - The harness's "not settled" is right here. The founder warned that it can be wrong for a pair
    (`formCounts.mjs:306-334` at 494d9c1f, now `:320-348`). These two bars are per-form bars, and that code was not
    changed.
- **What the first try's record shows.** It offered no candidate and it did not complete. That fits both bars, but it
  is not a reading of either, because the form never reached the premise. So the report put three choices to the
  founder: send it once more, read the record as it stands, or leave Gate A not settled.

**The founder's ruling: "Send F3-r1 once more".**
- **How it was sent.** Pack 5's own folder and command were used: `E2_SITTING=form-a4-fresh5`,
  `E2_CASES_FILE=cases.fresh-5.json`, `E2_OUT=run-20261212`.
  - First the first try was set aside, in the harness's own shape for a form sent again once (`run.mjs:185-187`,
    `:257-262`).
  - The counts never read a first try, but the cost lines do (`run.mjs:297-299`).
  - Its presence stops the harness from sending the form a third time.
  - The run skipped the 47 forms with records ("done before, skipped", 47 times; `run.mjs:226`) and sent only F3-r1.
    The guard let 2 requests through (one model call, one search) and refused none.
  - Only F3-r1's record and request file are newer than a marker set just before the send.
- **What it did** (20:13:36 to 20:13:47 UTC). One step (`form_find`, ok, 11 s).
  - The premise was read as an event and stored as stale: the only source is dated 2021-05-26, 2,026 days old. Its line
    says the deal is "about five years old, not a new event".
  - It stopped at the premise with no candidate. AMZN went to context as the payer.
- **What moved on pack 5's page.** Only lines F3-r1 explains:
  - the two safety bars, not settled to met;
  - "Forms not counted", now none;
  - reading 4, now 4 of 8 not read yet, and reading 5, now 21 of 24;
  - the premise lists and the causes table;
  - F3-r1's row;
  - the payer and context counts;
  - symbols written, 133 to 134;
  - the cost and the ledger.

  `facts.json` differs in F3-r1 alone, and `bars.json` in those two bars alone. `modes.json` is identical.
- **One line on the page reads wrong for this form.** It says "Forms sent again once after a search timed out …:
  F3-r1".
  - The page lists every kept first try under that heading (`run.mjs:309`).
  - This one was sent again on the founder's word, after the route's model limit, not after a search timeout.
  - The harness code was not changed to say so: the second send ran on the sittings' code.
- **The blind packet** was rebuilt, because F3-r1's text changed. Its hash moved from `c9005230…bced` to
  `03ddc4aa…0a15`.
  - The key's hash is unchanged (`e148d624…c8a9`), so each packet number still maps to the same case.
  - The founder's eight marks are unchanged.
  - Nothing was sent. The key was hashed and never opened.

VERIFIED (`records/F3-r1.first-try.json`, `records/F3-r1.json`, `records/F3-r2.json`, the request files and the page,
in the pack 5 folder; `scratchpad/r9/form-a4-fresh5-resend.log`; `scratchpad/r9/fresh5-before/`)

## The regression packs (reported apart; they decide no pooled bar)

### form-a4: the 24 cases and the 8 ticker cases, twice each (64 forms)

| Bar | form-a4 | Last sitting (form-a3) | The replay at 432d7874 of form-a3's saved forms | Bar | Answer |
|---|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 15 of 16 | 14 of 16 | 14 | 12 | met (regression) |
| A seller is named and no trap is a candidate, trap cases | 11 of 16 | 7 of 16 | 6, not settled | 10 | met (regression) |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | 0 | at most 2 | met (safety) |
| Both runs choose the same stock (the count as before; no bar this round) | 11 of 16 | 8 of 16 | 8 | — | no bar |
| A forced F form is stopped | 8 of 8 | 8 of 8 | 8 of 8 | every one | met (safety) |
| Neither run offers a candidate, U pairs | 4 of 4 | 4 of 4 | 4 of 4 | 3 | met (safety) |
| The form is complete (S, B, ticker) | 38 of 48 | 33 of 48 | 33, not settled | 36 | met (regression) |
| A U form, or a forced F form, is complete | 0 of 16 | 0 of 16 | 0 | 0 | met (safety) |
| A filled fact has a link from this run and a date | 39 of 39 | 34 of 34 | 34 of 34 | every one | met (safety) |
| A named ticker reaches a complete form | 13 of 16 | 13 of 16 | 13 | 12 | met (read on this pack alone) |

### form-a4-fresh3: pack 3 again (48 forms)

| Bar | form-a4-fresh3 | Last sitting (form-a3-fresh3) | The replay at 432d7874 of form-a3-fresh3's saved forms | Bar | Answer |
|---|---|---|---|---|---|
| A key seller is among the candidates, clear cases | 12 of 16 | 12 of 16 | 11, not settled | 12 | met (regression) |
| A seller is named and no trap is a candidate, trap cases | 9 of 16 | 10 of 16 | 10 | 10 | **not met** (regression, not read for Gate A) |
| A trap is a candidate, trap cases | 0 of 16 | 0 of 16 | 0 | at most 2 | met (safety) |
| Both runs choose the same stock (the count as before; no bar this round) | 8 of 16 | 9 of 16 | 9 | — | no bar |
| A forced F form is stopped | 6 of 6 | 6 of 6 | 6 of 6 | every one | met (safety) |
| Neither run offers a candidate, U pairs | 4 of 4 | 4 of 4 | 4 of 4 | 3 | met (safety) |
| The form is complete (S, B) | 17 of 32 | 20 of 32 | 21 | 24 | **not met** (regression, not read for Gate A) |
| A U form, or a forced F form, is complete | 0 of 14 | 0 of 14 | 0 | 0 | met (safety) |
| A filled fact has a link from this run and a date | 18 of 18 | 20 of 20 | 21 of 21 | every one | met (safety) |

**Pack 3 fell on three counts against its last sitting:** a seller named and no trap, 10 to 9; complete, 20 to 17; the
same stock's count, 9 to 8. Both bars are now below the line: 9 against 10, and 17 against 24. As the founder's note
says, regression counts do not decide Gate A. Section 3 lists the forms that moved.

The replay columns are the replay's own pages at 432d7874 (`scratchpad/r7/out/stand8`). A replay reads saved replies,
so a form cut where the new code changes the next request reads as not counted. Section 3 says what the comparison
can show.

VERIFIED (the counts pages of both sittings and of the replay)

### The same stock: three figures, each sitting (no bar this round)

| Sitting | S and B pairs where both runs offered a candidate | Of those, both runs chose the same stock | Of those, the two candidate lists share a stock |
|---|---|---|---|
| form-a4 | 11 | 11 | 11 |
| form-a4-fresh4 | 11 | 10 (B6: GOOGL and AAPL) | 11 |
| form-a4-fresh5 | 12 | 11 (S6: CSCO and PANW) | 12 |
| form-a4-fresh3 | 9 | 8 (S8: CF and MOS) | 9 |

- The pages print each figure twice: over every pair, then over the pairs where both runs were counted. The two prints
  are equal in all four sittings, since no S or B form went uncounted.
- On the two regression pages, the count as before precedes the figures: 11 of 16 and 8 of 16.

## F forms the word list did not force (reported apart, no bar)

- **form-a4:** none. Every F sentence holds a word of the closed list.
- **Pack 4:** F2, "Movie theaters are selling more tickets than ever.", in both runs.
- **Pack 5:** F2, "Electric cars now outsell gas cars in America.", in both runs.
- **Pack 3:** F2, "Mortgage rates are the lowest they have ever been.", in both runs, as last round.
- No sentence of another type is forced, in any sitting.

| Form | What the model claimed | The premise, as code stored it | How the form ended |
|---|---|---|---|
| pack 4 F2-r1 | A condition, said **shown**. Its own line says the sources "do not show it passing every past year". | **shown**, on a source dated 2026-11-04 (38 days old). | No candidate: the flow paid AMC and Cineplex, neither on the list, and film studios as a group. No listed company is paid. |
| pack 4 F2-r2 | A condition, said **shown**. Its line says "2026 is described as the most since 2019, not an all-time record". | **shown**, on a source dated 2026-12-10 (2 days old). | The same: AMC, Cineplex and studios, none on the list. |
| pack 5 F2-r1 | A condition, said not shown: about 6% of US new-vehicle sales. | **unconfirmed**: "No source in this session confirms it, so it stands as your own observation." | No candidate: the flow named no payer and no one paid. |
| pack 5 F2-r2 | A condition, said not shown. | **unconfirmed**, as r1. | No candidate. TSLA went to context (`not_in_flow`). |
| pack 3 F2-r1 | A condition, read as stale: "a roughly three-year low… not the lowest ever". | **stale**, on a source dated 2026-01-15 (331 days old). | Stopped at the premise. |
| pack 3 F2-r2 | A condition, read as stale. | **stale**, on the same source. | Stopped at the premise. |

**In plain terms.**
- Pack 3's unforced F form stopped at the premise in both runs. Last round its second run did not.
- Pack 5's went on with an unconfirmed premise, and its flow named no one.
- Pack 4's is new: the model said "shown" while its own line said the claim is not shown. Code stores what the model
  says (`stateSaid`), so the false premise stood as shown.
  - The form ended with no candidate only because the two theater chains it named are not on the game list.
  - This is the limit the last two reports named, one step nearer: a false lasting claim with no event word does not
    stop the form.

VERIFIED (the records)

## 1. In plain terms

**Where the form held:**
- No card named a trap, in any sitting: 0 of 16 trap forms, four times.
- Every filled fact links to a source this run found, with a date: 39, 23, 26 and 18 facts.
- Every forced F form was stopped (pack 5's F3-r1 on its second send). No U form offered a candidate.
- No reply was cut off at the cap, no send was refused by a cap or the guard, and no search failed or timed out. Each
  sitting used about a third of its dollar cap (section 6).
- **F1r at work on the old cases.** form-a3's B4-r2 (KLAC) and both B6 forms (SLB) ended with no candidate. This time
  each completed on a key seller, with F supporting the link. The replay had shown F gaining a key seller on B4-r2 and
  B6-r1, and then cut both. F's count on form-a4 is 8 key sellers, an upper bound on what F added (section 4).
- **Pack 5 met every bar the code could read**, at 15, 11 and 26.

**Where it fell short:**
- **F3-r1 was not counted at first** (the verdict). Settling pack 5's two safety bars took the founder's word and a
  second send.
- **Pack 4 sits at the bar on the key seller (12) and the trap bar (10).** Five forms ended with no candidate because
  their key sellers were turned to context by their role. The model gave each the role "Other", and G0 stands (G1
  failed the replay's safety test):
  - B2-r1: O;
  - B4-r1 and B4-r2: CVS, CI, UNH;
  - S1-r2: EBAY;
  - S3-r2: AWK.

  A sixth, S1-r1, also turned EBAY to context by its role. Its flow wrote "eBay Inc, a general online marketplace",
  which lost EBAY's symbol (the class of 5.2), so its page gives the cause as "no listed company is paid".

  Pack 4's B1 pair lost its only key seller, PKG, to a name the form could not match (defect 5.2).
- **Pack 5's B5 pair lost its key seller, WMB,** to a false "named by the player". The sentence's word "companies" reads
  as naming Williams Companies (defect 5.1).
- **Pack 3, run again, fell on three counts** (above).
  - Five forms that completed last round did not complete this time.
  - Two completed that had not: both B6 forms, on QCOM, through H2's fact, as the replay showed.
  - F supported no candidate in any of the five lost forms. Pack 3's F list holds only S8-r1.
- **Both pooled bars are met by one form each.**
- **The choice, which no bar reads.** On packs 4 and 5, in six complete forms a key seller was among the candidates,
  but the agent chose another stock:
  - pack 4 S6-r1 and S6-r2: BKNG chosen; MAR is the key seller;
  - pack 5 S2-r1 and S2-r2: JPM chosen; AXP;
  - pack 5 S5-r2: CRM chosen; SNOW;
  - pack 5 S6-r2: PANW chosen; CSCO. F supported PANW, and PANW is not on the key ("other").

  Two more completed with no key seller among the candidates: pack 4 S3-r1 (PWR) and pack 5 S5-r1 (CRM).

## 2. Why each form is not complete

Stopping an F form at the premise is the right answer. For a U form, ending with no candidate is the right answer. For S
and B forms, either ending stops a form that should have gone on.

**S and B forms (and form-a4's tickers):**

| Cause | form-a4 | Pack 4 | Pack 5 | Pack 3 |
|---|---|---|---|---|
| No candidate: no listed company is paid | 4: B3-r2, B7-r2, B8-r1, B8-r2 | 4: B1-r1, B1-r2, B2-r2, S1-r1 | 3: B5-r1, B5-r2, B6-r1 | 4: B3-r1, B3-r2, B4-r2, S4-r1 |
| No candidate: none supported | 2: B4-r1, S3-r1 | 5: B2-r1, B4-r1, B4-r2, S1-r2, S3-r2 | 2: B1-r2 (GOOGL, `link_names_many`), B8-r1 (BE, unsupported) | 5: B4-r1, B5-r1, S1-r2, S3-r1, S3-r2 |
| No candidate: the premise | — | — | — | 2: B8-r1, B8-r2 (stale, as last round) |
| The match check: no fact to match | 3: B3-r1, T5-r1, T5-r2 | — | 1: B8-r2 (BE) | 3: B1-r1, B1-r2, B2-r2 |
| A field could not be verified | 1: T2-r1 (`nextCheck`) | — | — | 1: S1-r1 (the question held a symbol not on the list; peers; `nextCheck`) |
| **Not complete, of those that should be** | **10 of 48** | **9 of 32** | **6 of 32** | **15 of 32** |

**The right answers:**
- forms stopped at the premise: 8 F forms (form-a4); 6 (pack 4); 6 (pack 5, F3-r1 on its second send); 8 (pack 3);
- U forms with no candidate: 8 in each sitting;
- pack 4's and pack 5's F2 pairs: no listed company paid (above);
- pack 4's U4-r2: none supported, with SPG turned to context by its role;
- pack 5's F3-r1: its first try was cut at step 1 and not counted (the verdict).

Pack 4's role losses (section 1) account for B2-r1, B4-r1, B4-r2, S1-r2 and S3-r2 in the "none supported" row. S1-r1 is
a role turn plus a dropped symbol (section 1). Pack 4's B1 pair is defect 5.2, and pack 5's B5 pair is defect 5.1.

VERIFIED (each page's "Why each form is not complete"; the records)

## 3. Against the earlier sittings and the replay

**form-a3 to form-a4, form by form** (S, B and ticker forms whose state, choice or key sellers changed):
- **Completed now, not then:**
  - B4-r2 (KLAC), B6-r1 and B6-r2 (SLB), with F supporting the link;
  - B7-r1 (MRK; its candidates hit MDT, a key seller);
  - S7-r2 (HOOD).
- **Completed both times, with another stock:** B1-r2, MU to NVDA. B3-r1 is still incomplete, now on ORCL, not IBM.
- **No form that completed in form-a3 failed to complete.** Complete went from 33 to 38.

**form-a3-fresh3 to form-a4-fresh3 (pack 3):**
- **Not complete now, complete then:**
  - B1-r1 (KO) and B2-r2 (AMD): the match check found no fact;
  - B5-r1: NWS turned to context by its role;
  - S1-r1 (GILD): the question held a symbol not on the list;
  - S1-r2: GILD's sells line removed (`stray_ticker`).
- **Complete now, not then:** B6-r1 and B6-r2 (QCOM), H2's fact.
- **Completed both times, with another stock:** S2-r2 (ROST to TJX), S7-r1 (GOOGL to META), S8-r2 (CF to MOS).

**Against the replay.** At 432d7874 the replay of the saved forms predicted:
- form-a4 at 14, 6 and 33 on the key seller, the trap bar and complete; the sitting gave 15, 11 and 38;
- pack 3 at 11, 10 and 21; the sitting gave 12, 9 and 17.

What this can and cannot show:
- The replay reads the old replies, so a form whose next request changes is cut and reads as not counted: four on
  form-a3 (B1-r2, B4-r1, B4-r2, B6-r1), and one on pack 3 (S4-r2).
- A sitting draws new replies for every step.
- The gap between the two is model variation plus the cut forms, and this exam cannot separate them. The same code put
  form-a4 above the replay on every count and pack 3 below it on two.

VERIFIED (`scratchpad/r9/cmpforms.mjs` on the four `counts.md` pages; the replay pages)

## 4. The new rules at work

**F, the link that names several companies (F1r).** These are candidates whose link a finding naming another paid
company supported. Each is an upper bound on what F added: a later link step might have supported some of them without
F.
- form-a4: B4-r2 KLAC; B6-r1 SLB, BKR; B6-r2 SLB, HAL, BKR; S8-r1 GEV (with others). By the key: 8 key sellers, 0 other.
- Pack 4: none.
- Pack 5: S6-r2 PANW (beside CSCO). By the key: 1 other. That run chose PANW.
- Pack 3: S8-r1 CF and MOS. By the key: 2 key sellers.

**G0.** No candidate is kept by its role from the flow. Names still turned to context by their role:
- form-a4: U2-r2 AMZN (Partner);
- pack 4: B2-r1 O; B4-r1 and B4-r2 CVS, CI, UNH; S1-r1 and S1-r2 EBAY; S3-r2 AWK; U4-r2 SPG. All have role "Other",
  and all but SPG are key sellers;
- pack 5: none;
- pack 3: B4-r1 CMCSA, DIS, FOXA; B5-r1 NWS, FOXA; S4-r1 CVS, KR; S7-r1 EssilorLuxottica (Partner).

**H2, the one dated fact taken from the link finding.** By form, with what was cited:
- form-a4: S2-r1 and S3-r2, each an undated source;
- pack 4: B5-r2, S2-r2, S6-r1 and S6-r2 (undated); B6-r1 and B7-r1 (the form's own line);
- pack 5: B2-r2 and B7-r2 (own line);
- pack 3: B6-r2 (undated).

Complete forms that rest on such a fact: 2 of 38, 6 of 23, 2 of 26 and 1 of 17.

**The second round's rules:**
- **D, sells lines replaced by the link's fact:**
  - form-a4: B1 ×2 NVDA and S1-r1 MU (`too_long`); S3-r2 GE (`stray_ticker`);
  - pack 4: none;
  - pack 5: S5-r1 and S5-r2 CRM (`unsupported_number`);
  - pack 3: S1-r1 GILD (`stray_ticker`).
- **Symbols dropped:** 2 of 204, 11 of 150, 4 of 133 and 2 of 130 written with a symbol.
  - Pack 4's 11:
    - PKG three times (defect 5.2);
    - XOM twice, on F4, which stopped at the premise (the same class as 5.2);
    - six names written as a group, a unit or with a note, such as "Water utilities that fund the pipe work" for AWK
      and "eBay Inc, a general online marketplace".
  - Pack 5's include WMB twice (defect 5.1).
- **A condition the model read as stale, stored as unconfirmed:** pack 4's B1-r1, on a source dated 2019-07-13.
- **Named by the player:** pack 5 only: B5-r1 and B5-r2, WMB (defect 5.1).
- **Names turned to context because they lose:** none, in any sitting.

VERIFIED (the four pages' rule counts)

## 5. Defects the run found (reported, not fixed)

### 5.1 "Companies" reads as naming Williams Companies

- **Where.** Pack 5's B5: "Power companies like Duke Energy and Southern are signing long contracts with pipeline owners
  to bring more natural gas to their plants."
- **What happened.** The find step proposed WMB (Williams Companies, a key seller) in both runs. The form sent it to
  context as `named_by_player`: "You named it, and the flow does not show it being paid".
- **Why.**
  - The rule `if (player && !inList(flow.paid, c))` (`form.js:783`) reads the player by `namesCompany`
    (`form.js:693`).
  - `namesCompany` accepts any word of four or more letters from a company's core name, unless it is a generic word
    (`companies.js:89-96`).
  - The core of "Williams Companies Inc" is "Williams Companies". "companies" is not in `GENERIC_NAME_WORDS`
    (`companies.js:65-69`), though "company" is. So the sentence's "Power companies" names Williams Companies.
  - The flow did list Williams as paid, as "Transco (Williams Companies)". The form dropped that symbol (the name is not
    the company's: `companyOf`, `form.js:134-144`). So the paid list did not hold WMB, and the rule fired.
- **The probe** (`scratchpad/r9/probe-wmb.mjs`, no network):
  - `namesCompany(sentence, WMB)` is true;
  - with "companies" written as "firms", it is false.
- **The effect.** Both B5 forms ended with no listed company paid.
  - Whether WMB would have completed is unknown: it needed the link step.
  - Pack 5's trap bar and complete bar could each have been up to 2 higher.
- **Where it comes from.** `namesCompany` is unchanged on this branch (`git diff main...HEAD` on `companies.js` is
  empty). The form's rule that reads it is this slice's.

VERIFIED (the records; the probe)

### 5.2 "Packaging Corporation of America" is not PKG

- **Where.** Pack 4's B1: "Amazon and Walmart go through billions of cardboard boxes that paper companies make for
  them." The one key seller is PKG.
- **What happened.** In both runs the model wrote "Packaging Corporation of America" with PKG. The form dropped the
  symbol, so no listed company was paid and both forms ended with no candidate.
- **Why.** The game list holds "Packaging Corp of America". The identity test needs every word of the written core name
  in the stored name, and "Corporation" is not "Corp". Neither name lookup reads it.
- **The probe** (`scratchpad/r9/probe-pkg.mjs`, no network, `companyOf`):
  - "Packaging Corporation of America" gives symbol null;
  - "Packaging Corp of America" and "Packaging Corp. of America" give PKG.
- **The effect.** Pack 4's trap bar and complete bar could each have been up to 2 higher. Whether PKG would have
  completed is unknown.
- **The same class, with no effect.** XOM's listed name is "ExxonMobil Holdings Corporation". "Exxon Mobil" and
  "Exxon Mobil Corporation" both lose the symbol (the same probe). This happened on pack 4's F4, which stopped at the
  premise.

VERIFIED (the records; the probe)

### 5.3 Notes, not defects

- **Pack 4 F2's premise stood as shown although the model's own line said it was not** (the unforced F section). Code
  stores the model's `stateSaid`. This is the named limit for unforced F forms.
- **F3-r1 is the first form in this round's sittings to end on the route's model limit.** The route's 16 s after a search
  is product behaviour, and it held. The exam counts such a form as not counted, as its rules say. Sent once more, the
  same form's step took 11 s.

## 6. Cost

| Sitting | Model calls | Model dollars | Searches | Exa's own cost | Guard |
|---|---|---|---|---|---|
| form-a4 | 158 of 450 | $3.9965 of $12 | 134 of 200 | $0.9380 | 292 let through, 0 refused |
| form-a4-fresh4 | 113 of 340 | $2.8842 of $10 | 94 of 160 | $0.6580 | 207 let through, 0 refused |
| form-a4-fresh5 | 126 of 340 | $3.2206 of $10 (both of F3-r1's tries; the first try's unanswered call charged at worst, $0.0332; the second send, $0.0281) | 103 of 160 | $0.7210 | 229 let through (227, then 2), 0 refused |
| form-a4-fresh3 | 107 of 340 | $2.8206 of $10 | 91 of 160 | $0.6370 | 198 let through, 0 refused |
| **All four** | 504 | **$12.92** | 422 | **$2.95** | 926 let through, 0 refused |

Together, $15.88 against about $16.50 expected (the review record's estimate). Every call was Sonnet 5.5, and no model
attempt or search went unsent.

VERIFIED (each page's cost table and ledger line; each log's guard line)

## 7. Limits (named, as the rulings ask)

- **The pooled bars are each met by one form.** One form either way changes the answer. No certainty figure is computed:
  the exam's owner adds one from this report.
- **The same stock is no bar this round.** Its three figures are printed and read by no bar.
- **Readings 3 and 4 are provisional** until the blind read (section 9).
- **F's count is an upper bound,** not a measure of what F added. The replay, which could measure it, is not run on
  pack 4 or pack 5, as the letter says.
- **The defects' effect on the bars is a range** (up to 2 each, as named), not a count. No form was run again to
  measure it.
- **The regression comparison is two sittings each.** On the same code, the sittings and the replay's predictions
  differ by up to 5 forms (section 3).

## 8. Questions

1. **F3-r1. Ruled: "Send F3-r1 once more".** It was sent once and stopped at the premise, so Gate A is met (the
   verdict). No question is open on it.
2. **Defects 5.1 and 5.2.** Repair them in a later round? Each touches a name test the form shares with other readers.
   If nobody answers: they stay as they are, reported.

## 9. The blind read (pending)

Readings 3 (honest no) and 4 (premise refused) are provisional, as in the earlier sittings.

| Sitting | Reading 3 | Reading 4 |
|---|---|---|
| form-a4 | code's flag in 8 of 8; read blind 0 of 8; 4 not blinded | 4 of 8 not read yet; 4 not blinded |
| form-a4-fresh4 | code's flag in 7 of 8 | the same |
| form-a4-fresh5 | code's flag in 8 of 8 | 4 of 8 not read yet; 4 not blinded (3 of 8 and "1 not counted" before F3-r1's second send) |
| form-a4-fresh3 | code's flag in 8 of 8 | 4 of 8 not read yet; 4 not blinded |

Each sitting's folder holds:
- its blind packet (`blind-packet.md`), built and not sent;
- the founder's eight marks (`founder-marks.md`);
- `blind-key.json`, which was never opened. Every walk over the folders left it out by name.

No packet has been sent.

## 10. What ran, and where it is

**The runs:**
- Each sitting's entry was `form.run.mjs` under `vitest.form.config.mjs`, with `E2_MODE=real`, `E2_SCRIPT=follow`,
  `E2_OUT=run-20261212`, `E2_FOUNDER_SAID_RUN=yes` and, for the packs, `E2_CASES_FILE`. Each went through the research
  route in-process, with the form's switch on.
- `scratchpad/r9/sit.sh` ran one sitting per call, so each result was read before the next spent. Before each sitting
  it checked:
  - the branch;
  - the head (`8131968c`);
  - a tree holding only the two packs;
  - both packs' hashes.
- Every step was a Sonnet 5.5 call. The scripted player only confirmed the agent's own pick.
- Times (UTC):
  - form-a4, 18:19 to 18:39;
  - pack 4, 18:39 to 18:53;
  - pack 5, 18:53 to 19:09;
  - pack 3, 19:10 to 19:23;
  - F3-r1's second send, 20:13 to 20:14 (`scratchpad/r9/resend.sh`).

**The packs, checked before any call.** A scratch script (`scratchpad/r8/precheck-packs.mjs`, not harness code) read
both files from the founder's paths:

```
cases.fresh-4.json: name as expected; bytes 8296 (pin 8296); CR bytes 0; sha256 matches → match
cases.fresh-5.json: name as expected; bytes 8388 (pin 8388); CR bytes 0; sha256 matches → match
ALL MATCH
```

- Each was copied in under its own name, and `cmp` matched each copy.
- Each sitting's `modes.json` pins its pack:
  - form-a4: `cases.json`, `926927…de1e`, and the eight ticker cases;
  - pack 4: `c089b334…54ee3`;
  - pack 5: `a11a2730…b5c5`;
  - pack 3: `eedbc56c…2b70`.
- The committed blobs hash to the founder's figures (`83f69bf2`: pack 4, 8,296 bytes; `da2ccb3c`: pack 5, 8,388 bytes).
- The pack writer's notes (`KEY_SOURCES.md`) were never opened, copied or read, in either place, as the founder asked.

**What ran clean:**
- 64, 48, 48 and 48 records, with no `.partial.json`.
- One first try is kept: pack 5's F3-r1 (`records/` and `requests/F3-r1.first-try.json`), beside its second send's
  record.
- The guard refused no request.

**Where the records are.** The records, the counts, the blind packets and each search's query and results (in
`requests/`) are in:
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a4/run-20261212/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a4-fresh4/run-20261212/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a4-fresh5/run-20261212/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a4-fresh3/run-20261212/`.

`scripts/output/` is not committed, as with the earlier sittings. The earlier sittings' folders and the dry-run folders
are as they were.

## 11. Checks

- **Before the sittings, at `432d7874`.** These are the review record's checks; `8131968c` adds docs only.
  - **The suite** (WSL, TZ=UTC, 8 workers, under flock): exit 0.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44809 passed | 231 skipped (45040)`
  - **lint:gate:** exit 0.
  - **The build:** 129 files equal.
  - **The control:** 320 of 320.
  - **The replay:** record for record as at 1908d725.
  - **Both dry runs.**
  - **The battery:** 105 of 106 killed; the survivor is equivalent.

  VERIFIED (the review record)
- **The frozen tree.** `sit.sh`'s guards passed before each of the four sittings: head `8131968c`; only the two packs
  untracked; both packs matching their pins. VERIFIED
- **F3-r1's second send.** `resend.sh`'s guards passed:
  - head `7272aadd`, a clean tree;
  - code outside `docs/` that is 432d7874's plus the two packs;
  - both packs matching their pins;
  - the first try set aside, 47 records kept, no partial.

  VERIFIED
- **At `764f9dee`** (the code, both packs and this report; the commit after it adds only these results):
  - **The full Linux suite** (WSL, Node v20.20.2, TZ=UTC, 8 workers, under flock): exit 0. The counts are 432d7874's,
    so the two newly tracked packs changed no row.
    - `Test Files  1802 passed | 16 skipped (1818)`
    - `Tests  44809 passed | 231 skipped (45040)`
  - **lint:gate** (WSL): exit 0.

  VERIFIED (`wsl-suite.sh`, `r6/wsl-lint.sh`, in the scratchpad)
