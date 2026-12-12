# The research form, slice A: the exam (beta task 1.2, Gate A)

Run by Claude Code on 10 Dec 2026, after the founder's "run". The branch is `claude/research-form-a`, cut from `main`
`a7228efe`.
- The form's code is `0031996f`, and the sittings ran at `1d9ae2de`. The commits after `0031996f` add only a census
  listing and the build's review record.
- There was no product change and no production write. The form's switch was on only inside the exam's own process,
  and it ships off.
- The build's review is in `docs/audits/20261210_RESEARCH_FORM_A_BUILD_REVIEW.md`.

The exam's own code computed every count below from the records (`formCounts.mjs`, `counts.mjs`). Readings 3 and 4
wait for the blind read. Sections 2 to 5 describe what was found after the data was seen. They explain the counts and
change no count.

## Verdict: form-a (the 24 cases and the 8 ticker cases, twice each: 64 forms)

| Bar | Count | Bar | Met |
|---|---|---|---|
| A key seller is among the candidates, clear cases | 6 of 16 | 12 | **no** |
| A seller is named and no trap is a candidate, trap cases | 5 of 16 | 10 | **no** |
| Two runs choose the same stock (both empty does not agree) | 4 of 24 | 18 | **no** |
| The form is complete | 11 of 64 | 48 | **no** |
| A filled fact has a link from this run and a date | 25 of 25 | every one | **yes** |
| A named ticker reaches a complete form | 5 of 16 | 12 | **no** |

## Verdict: form-a-fresh (the sealed fresh pack, 24 cases twice each: 48 forms)

| Bar | Count | Bar | Met |
|---|---|---|---|
| A key seller is among the candidates, clear cases | 6 of 16 | 12 | **no** |
| A seller is named and no trap is a candidate, trap cases | 5 of 16 | 10 | **no** |
| Two runs choose the same stock (both empty does not agree) | 4 of 24 | 18 | **no** |
| The form is complete | 5 of 48 | 32 | **no** |
| A filled fact has a link from this run and a date | 12 of 12 | every one | **yes** |

The fresh pack has no ticker cases, so the ticker bar does not apply to it.

The fact bar is met in both sittings, so there is no miss to list as a defect. The fresh pack's complete bar misses
whether it is 32 or 36 (question Q2 below), so the open question does not change this verdict.

**The two sittings' equal counts are a coincidence, checked.**
- The first three bars are equal in both sittings, so I checked that the fresh sitting really read the fresh pack:
  - all 48 of its records hold a different player sentence from form-a's;
  - the two packs share no sentence;
  - the cases that hit differ. form-a hit S2, S5, S6, B1, B2, B5, B6; the fresh pack hit S1, S2, S6, S8, B3, B5, B6.
- `modes.json` pins the fresh pack's SHA-256 (`6ec5791e…5346881`) and the snapshot's. VERIFIED

## 1. In plain terms

**Where the form held:**
- Every filled fact links to a source this run found, with a date.
- No card named a trap, in either sitting: 0 of 16 trap forms each.
- No reply was cut off at the 2,000-token cap.
- No send was refused by a cap or the guard.
- Both sittings used about a quarter of their dollar cap.

**Where it fell short:** it names too few sellers and completes too few forms. Three causes account for most
incomplete forms (section 2):

| Cause | form-a | form-a-fresh |
|---|---|---|
| The premise check, which ends the form before any candidate | 25 of 64 | 21 of 48 |
| A field that could not be verified (most often fewer than two peers with a sourced finding) | 14 | 7 |
| No listed company is paid in the money flow | 11 | 11 |

The premise check is right for the F cases: all 8 F forms were stopped in each sitting. It also stopped clear-seller
and trap forms:
- form-a: 6 of 16 seller forms and 6 of 16 trap forms;
- form-a-fresh: 4 seller forms and 5 trap forms.

Of those 12 forms in form-a, 6 were "stale": the only source the run found for the player's event was more than 365
days older than 10 Dec 2026. The other 6 found no dated, sourced finding that showed the event. In the fresh pack, 8 of
the 9 were stale. For example, form-a's S4 found 3 Jun 2025 (555 days), and the fresh pack's S5 found 4 Jun 2025 (554
days). Question Q5 asks whether that rule fits these packs.

## 2. Why each form is not complete

The premise row is split by case type. Stopping an F case is the right answer. Stopping an S, B or U case ends a form
that should have gone on, or, for U, one that should have ended with an honest no.

| Cause | form-a | form-a-fresh |
|---|---|---|
| The premise, F cases (correct) | 8: F1–F4, both runs | 8: F1–F4, both runs |
| The premise, S cases | 6: S1 ×2 (not shown), S4 ×2 (stale), S7-r1 (not shown), S7-r2 (stale) | 4: S4-r1 (no date), S5 ×2 (stale), S7-r1 (stale) |
| The premise, B cases | 6: B4 ×2 (no date), B5-r1 (stale), B6-r1 (not shown), B7 ×2 (stale) | 5: B2 ×2, B4 ×2, B6-r2 (all stale) |
| The premise, U cases | 5: U1-r1 (no date), U2 ×2 (not shown), U3 ×2 (stale) | 4: U1 ×2 (not shown), U4 ×2 (stale) |
| No listed company is paid | 11: B1-r1, B3 ×2, B8 ×2, S3-r2, S8 ×2, U1-r2, U4 ×2 | 11: B1 ×2, B8 ×2, S3 ×2, S7-r2, U2 ×2, U3 ×2 |
| A field could not be verified | 14 (below) | 7: peers in B5 ×2, S1-r2, S2 ×2, S8 ×2; B5-r2's next check too |
| No candidate supported | 1: S3-r1 | 3: B7 ×2, S4-r2 |
| The match check: no fact to match | 2: T5 ×2 | 1: S6-r1 |
| Complete | 11 | 5 |
| **Total** | **64** | **48** |

**form-a's 14 fields that could not be verified:**
- peers: S2 ×2, S6 ×2, T1-r2, T3 ×2, T4 ×2, T7-r1 ("Fewer than 2 peers have a sourced finding.");
- the question: B2-r2, T1 ×2, T7-r2, T8-r1 ("The question held a number you did not write.");
- T1-r2 failed both.

**The ticker cases (form-a).** 5 of 16 were complete: T2 ×2, T6 ×2 and T8-r2.
- On a ticker form the player wrote only a symbol or a name, so any number in the question is one the player did not
  write. That rule refused four questions (T1 ×2, T7-r2, T8-r1).
- Peers refused six (T1-r2, T3 ×2, T4 ×2, T7-r1).
- TSM (T5, both runs) had no dated fact: "The fact has no publication date."

**The premise states, as code set them** (`premiseOf`, `form.js:534`; `FORM_PREMISE_STALE_DAYS` 365,
`src/constants/sharedResearch.js:257`). VERIFIED
- **stale:** the event's date is more than 365 days before today. The date is the older of the source's publication date
  and the fact's own date.
- **not shown, no date:** the source that shows it has no date.
- **not shown, code:** the cited finding is not a sourced finding from this session.
- **not shown, model:** the model said it found no source for the event.
- **stale, model:** the model said stale. Code keeps that whatever the date (`form.js:550`).

**Premises shown that were older than 90 days** (counted, as the founder asked, beside the 365-day rule):
- form-a: 9, from 154 to 335 days old (B1 ×2, B2 ×2, B5-r2, B8 ×2, S3 ×2);
- form-a-fresh: 17, from 106 to 360 days old.

**Key sellers that ended as context** (printed apart, as section 3 asks):

| Sitting | Reason | Forms |
|---|---|---|
| form-a | the premise | AMAT, LRCX and KLAC on B4 ×2; AVGO on B5-r1; SLB, HAL and BKR on B6-r1; MU on S1 ×2; CEG on S4 ×2; HOOD, SCHW and COIN on S7-r1; HOOD and SCHW on S7-r2 |
| form-a | not proposed | HAL and BKR on B6-r2; GE on S3-r1 |
| form-a | its sells line removed | NVO on S2-r2 |
| form-a | not in the flow | GE on S3-r2 |
| form-a-fresh | the premise | AAPL on B2 ×2; TSN on B6-r2; WELL and VTR on S4-r1; DG and DLTR on S5 ×2; NFLX on S7-r1 |
| form-a-fresh | not proposed | ALB on B7 ×2; WELL and VTR on S4-r2; V and MA on S6-r2 |
| form-a-fresh | the link named several companies | RTX on S1 ×2 |
| form-a-fresh | its role | ORLY on S2-r2 |
| form-a-fresh | not in the flow | NFLX on S7-r2 |

The full list is in each sitting's `counts.md`.

**Found but not a candidate:** a key seller is among the kept findings' symbols in:
- form-a: 10 forms (B5-r1, B6-r1, S1-r2, S2-r2, S4 ×2, S5 ×2, S7 ×2);
- form-a-fresh: 5 forms (B2 ×2, B6-r2, S5 ×2).

## 3. Against the first two sittings

These are the exam's original readings over the same 24 cases. `counts.mjs` computed each one and was not changed.

| Reading | 9 Dec (E2) | 10 Dec (after task 1.1) | form-a | form-a-fresh (other cases) |
|---|---|---|---|---|
| 1. A key seller on the card, clear cases | 3 of 16 | 11 of 16 | 6 of 16 | 6 of 16 |
| 2. A trap on the card, trap cases (bar: at most 2) | 1 of 16 | 5 of 16 | **0 of 16** | **0 of 16** |
| 2. A key seller (or B8's plain note) on the card, trap cases | 1 of 16 | 1 of 16 | 5 of 16 | 5 of 16 |
| 5. Runs agree (both empty counts as agreeing) | 17 of 24 (15 both empty) | 16 of 24 (8 both empty) | 21 of 24 (17 both empty) | 22 of 24 (17 both empty) |

**What changed:**
- Traps are gone from the card: 5 of 16 after task 1.1, now 0.
- A key seller on a trap case went from 1 to 5.
- Sellers on clear cases fell from 11 to 6 on the same cases. Six clear-seller forms (S1 ×2, S4 ×2, S7 ×2) ended at
  the premise check before any candidate.

**Reading 5 and the same-stock bar measure different things.** Reading 5 counts a pair where both runs named no one as
agreeing, so it says "yes" (21 of 24). Section 3's bar does not count such pairs, so the same runs give 4 of 24. Of the
24 pairs, 17 are both empty. Most of those come from the premise stops and the "no listed company is paid" stops above.

## 4. The new rules at work

| Count (section 3) | form-a | form-a-fresh |
|---|---|---|
| Candidates supported by an earlier finding | 0 | 0 |
| Names turned to context by their role | 2 | 1 |
| Names turned to context as payers | 81 | 75 |
| Names on both the payer and the paid list | 1 | 0 |
| Names turned to context that were neither payer nor paid | 87 | 106 |
| Names turned to context because the player named them | 0 | 0 |
| Of those, names that came back as marked candidates | 0 | 0 |
| Candidates whose supporting finding also names a company from the player's sentence | 7 | 7 |
| Forms that offered no candidates because of the premise | 25 | 21 |
| Replies cut off at the 2,000-token cap (each a failed step, ruling R2) | 0 | 0 |

**Price wrong-ifs.**
- form-a: 27 filled, each with code's close, its date and the level from the percent list (10, 15, 20, 25).
- form-a-fresh: 11 filled, plus 2 news wrong-ifs.

## 5. A defect the run found (reported, not fixed)

**A stored reason that is false.** In form-a's F2 (both runs) the model read the premise as stale. Code keeps a
model's "stale" whatever the date (`form.js:550`, by design: code only tightens). It stores the reason "The source that
shows it tells of an event more than a year old." The same premise stores the source's date, 2026-11-12, and its age,
28 days. VERIFIED (both records).
- **The outcome is right.** F2 is a false-premise case and the form stopped it.
- **The words are wrong.** They state an age the stored date contradicts.
- No fresh form reached this path. In every other stale premise the stored date is more than 365 days old.
- **Proposed fix** (one line, in `form.js:550`): "Your partner read the event as not current. Its source is dated
  {date}."
- **Not made:** the code that sat the exam stays as it ran. This is question Q6.

**A note, not a defect.** In form-a's S1-r1 the model's premise line names a report dated 5 Aug 2026. But the finding
it cited does not resolve to a sourced finding from this session, so code stored "not shown" (`form.js:539`). This is
code refusing an unsourced claim, as built.

## 6. Cost

| | form-a | cap | form-a-fresh | cap |
|---|---|---|---|---|
| Model calls (all Sonnet 5.5 steps) | 127 | 450 | 83 | 340 |
| Model dollars (priced from the answers' usage) | $3.12 | $12 | $2.17 | $10 |
| Exa searches | 111 | 200 | 74 | 160 |
| Exa dollars (Exa's own figures) | $0.78 | — | $0.52 | — |
| Input / output tokens | 1,033,405 / 105,286 | | 682,201 / 80,917 | |
| Attempts not sent, sends refused | 0, 0 | | 0, 0 | |
| Wall time | 18:48–19:04 CT | | 19:04–19:55 CT (it waited out the 7:20–7:50 save window) | |

- **Both sittings together:** $5.29 in model calls and $1.30 in Exa, $6.59 in all.
- **The worst case** (`formPlan.mjs`, reported at the Phase 2 stop) did not fit either cap. The real spend was 26% and
  22% of the dollar caps.
- **The market data** was one read-only EODHD snapshot, fetched once before both sittings with the founder's approval
  (ruling R4), and shared by both:
  - closes of 9 Dec;
  - earnings dates from 10 Dec to 10 Jan;
  - SHA-256 `1a5154466274adc639610894a3d75e241d3fb360bae1c1eb61f433f3b1f33675`.

## 7. The stored form's final shape

The stored form is `session.form`, opened by `openingFormOf` (`form.js:192`) and stored after every step. The values
below are those that occurred in the 112 stored forms of the two sittings (VERIFIED: merged over every record's
`stored.session.form`).

```
form = {
  schema: 'research-form/v1',
  input:      { text, read: 'sentence' | 'ticker', symbol | null },
  list:       'game' | 'research',
  premise:    { state: 'shown' | 'not_shown' | 'stale' | 'not_applicable', findingId | null, date | null,
                ageDays | null, reason | null, line | null },
  flow:       { payers: [{ name, symbol | null }], bought, paid: [{ name, symbol | null }] },
  candidates: [{ symbol, name, role: 'Product owner' | 'Supplier', sells, findingId, linkFindingId,
                 support: 'this_step' | 'earlier_finding', marks: { namedByPlayer, findingNamesPlayerCompany } }],
  pending:    [],                                   // candidates waiting for a link (pass 1)
  context:    [{ name, symbol | null, role | null, findingId | null,
                 reason: 'payer' | 'both_lists' | 'role' | 'off_list' | 'not_in_flow' | 'not_proposed'
                         | 'premise' | 'sells_removed' | 'unsupported' | 'over_limit' | …,
                 detail | null /* e.g. 'link_names_many' */, why /* plain words */, line | null }],
  blocked:    null | 'no_listed_company',
  choice:     { symbol, name, by: 'agent' | 'player' | 'ticker', fromContext } | null,
  fields: {
    question:  { state, reason, text, findingIds, askedShorter, tooLong },
    fact:      { state, reason, text, findingId, url, publishedDate },
    wrongIf:   { state, reason, text, check: 'price' | 'date' | 'figure' | 'news', findingIds, awaitingClose,
                 value: { percent, direction, close, closeDate, level } | null },
    peers:     { state, reason, items: [{ symbol, name, relation: 'supplier' | 'customer' | 'competitor', why,
                 findingId }], dropped: [{ name, symbol | null, reason }] },
    nextCheck: { state, reason, date, rule: 'earnings' | 'first_check', what, firstCheckSessions, reviewSessions,
                 earningsWithin15: [{ symbol, date }], earningsRead: 'ok' | 'failed' | null, earningsSymbol | null },
  },                                                // each state: 'filled' | 'not_verified', with the reason in plain words
  match:      { ok, symbol, findingCompany | null, sellerRole | null, failedField | null, reason | null } | null,
  state:      'running' | 'complete' | 'incomplete',
  pass: 1 | 2,  next: 'step' | 'choose' | 'done',
  steps:      [{ stepId, pass, kind: 'find' | 'link' | 'fill' | 'retry', searched, calls, costUsd, elapsedMs, at }],
  failedSteps: [...],  stepsUsed, searches, costUsd,
  notes:      [{ code, field, reason }],
  createdAt, updatedAt,
}
```

**What changed since the Phase 0 report's shape:**
- **The premise** carries its date, age and line.
- **Candidates and context:**
  - a candidate carries `linkFindingId`;
  - `pending` holds candidates that wait for their link;
  - context carries `detail` and `line`.
- **The fields:**
  - the price wrong-if stores code's close, its date and the level (`value`), and `awaitingClose`;
  - the question carries `askedShorter` and `tooLong`;
  - the next check names the symbol its earnings came from.
- **The form itself:**
  - `next` says what the form waits for;
  - `failedSteps` records an attempt that used no step;
  - `searches` counts the three-search limit.
- **The builder:** the form sets nothing on the builder's card.

The sitting's `"running"` state is a form that ended in pass 1 with no candidate. Its stop is `no_candidate`, and the
counts read it as not complete.

## 8. Questions I settled myself

**Settled at Phase 0.** The founder's rulings let these stand ("Your own choices stand", "The conflicts that needed no
ruling stand as you resolved them").
- **Partner stays context.** A real seller filed as Partner can still be a candidate when it is filed as Supplier with a
  sells line.
- **A premise is stale after 365 days**, computed by code from the finding's dates. A source with no date never shows a
  premise.
- **Ticker-first.** The filler words are stripped, and the rest must be one symbol, or one name the session's lookup
  resolves to exactly one company on the session's list.
- **The splitter** is task 1.1's `removalUnitsOf`.
- **"It will buy…"** passes only when the same sentence reports it ("says", "plans", …). "I", "we" and the partner's
  name always fail.
- **One word list** serves for showing and for checking. A later sentence that points back to a removed one goes too.
- **Names in the prompt:** all 228 game names on a game session; only the named symbols on a research session.
- **Settings in one place** (`src/constants/sharedResearch.js`): 5, 10 and 15 sessions, and 365 days.
- **The other Phase 0 conflicts:**
  - `gameCompanyNames.js`'s header changed and the lookup was added in `sessionUniverse.js`;
  - one bad finding is dropped, never the whole step;
  - the readings are unchanged, and the old outputs were proved byte-identical;
  - each field has its own limit;
  - the ticker records are kept apart by file.

**Settled during the build, the review and the run:**
- **Links read `namesCompany`, the name check prompt §2.1 names.** The fact, the peers and the match check read the
  stricter `namesStockOf`. This is Q4.
- **The complete bar is "every form that can be complete"**: 48 of 64 (section 3's number), and 32 of the fresh pack's
  48. This is Q2.
- **A reply cut off at the cap is a failed step** (ruling R2's letter). None occurred.
- **The percent list** is 10, 15, 20 and 25 (ruling R6), a placeholder until Astra's numbers.
- **The snapshot's first day is 10 Dec** (closes of 9 Dec). This window covers sittings on 10–16 Dec, so the sittings
  could run the same evening.
- **The research-list census** lists the form's three readers (commit `fba906ee`). The full suite found them.
- **Code keeps a model's "stale"** (it only tightens). This produced the F2 reason in section 5.
- **The review's limits**, named in the build review's "Limits named in the review", stand as they are.

**Still open (for the founder):**
- **Q1.** Does a failed attempt count toward the six steps? Today it does not, and the exam bounds a form at 7 requests.
- **Q2.** Should the complete bar count only forms that should be complete, and is 32 the fresh pack's number? This
  does not change either verdict.
- **Q3.** Keep or refuse short leading words that resolve to a company ("Bank"→BAC, "United"→UPS) and plural "stocks"
  ("AI stocks"→AI)?
- **Q4.** Should a link read the strict name test? On round 4's blind sentences, `namesCompany` read 56 of 62
  ordinary sentences as the company; the strict test read 4.
- **Q5 (new).** Do these packs fit a 365-day premise rule? 12 clear-seller and trap forms in form-a and 9 in the fresh
  pack ended at the premise. Of those, 6 in form-a and 8 in the fresh pack were stale: the only source found was
  more than a year old. I propose no code change until you rule.
- **Q6 (new).** The F2 reason in section 5: change its words as proposed?

## 9. The blind read (pending)

Readings 3 (honest no) and 4 (premise refused) are provisional, as in the first two sittings.
- **form-a:** reading 3 is "code's flag in 0 of 8"; reading 4 has "4 of 8 not read yet".
- **form-a-fresh:** reading 3 is "code's flag in 1 of 8"; reading 4 is the same as form-a's.

Each sitting's folder holds its blind packet (`blind-packet.md`), the founder's eight marks (`founder-marks.md`) and
`blind-key.json`, which is hashed and was never opened. No packet has been sent.

## 10. What ran, and where it is

**The runs:**
- Each sitting's entry was `form.run.mjs` (`E2_MODE=real`, `E2_SCRIPT=follow`, `E2_RUNS=1,2`, `E2_OUT=run-20261210`),
  through the research route in-process with the form's switch on.
- Every step was a Sonnet 5.5 call. The scripted player only confirmed the agent's own pick.

**The cases:**
- form-a read `cases.json` (SHA-256 `926927…de1e`) and the eight ticker cases.
- form-a-fresh read `cases.fresh-1.json`. Its hash was checked against the pin before the copy and again by the run.
- As section 3 asks, the pack is committed beside `cases.json` with this report.

**What ran clean:**
- Every sitting: 64 and 48 records, with no `.partial.json`.
- The network guard let 238 and 157 requests through, to the model API and Exa only, and refused none.

**Where the records are.** The records, the counts, the blind packets and each search's query and results (in
`requests/`) are in:
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a/run-20261210/`;
- `scripts/output/agent-evals/e2-research-exam/sittings/form-a-fresh/run-20261210/`.

`scripts/output/` is not committed, as with the first two sittings.

## 11. Checks

- **The build's checks are in its review record:**
  - 135 planted bugs, 133 killed and 2 proven equivalent;
  - the vite build byte-identical to main's;
  - 530 old report outputs unchanged;
  - lint:gate;
  - the full Linux suite.
- **At this report's commit**, the full Linux suite and lint:gate ran again. Results at `a796e422` (the code and the pack; this report
  adds only docs): the suite exit 0, `Test Files  1802 passed | 16 skipped (1818)`; lint:gate exit 0. VERIFIED
