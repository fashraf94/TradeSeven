# The research form, slice A: the second repair round's review (before any call)

Date: 11 Dec 2026. Branch `claude/research-form-a`, after the repair round's exam
(`docs/audits/20261211_RESEARCH_FORM_A2_EXAM.md`). The founder pasted the second repair round (beta task 1.2, Gate A),
with their answers to Q-A, Q-B and Q-C. This round's code is `7edf1ddc..79c295e0`:
- `ec0f5369`: the repairs A to E;
- `8a997fc0`: the review's fixes and rows;
- `3dd58b73`: one more guard for R6-3, found at the check before the STOP;
- `babdc64c`: D left out, because its size passed the letter's "a few lines". To keep D, revert babdc64c (the STOP's first part).
- `79c295e0`: babdc64c reverted, after the founder's "run, keep D" (the last section). The sittings ran on it.

No model or Exa call has been made since the last sitting. The round's three sittings run only after the founder's
"run", and their results go in their own report.

BUILD_RULES §2 applies: the branch is past 10 files and 1,500 lines. This round alone changes 19 files of code and tests, +946 / −142.
Each claim carries a file:line at babdc64c, or at 3dd58b73 where it says so (D's code, now left out), and a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read and not run.

## How it was reviewed

- **Lens 1, an adversarial reader of the product code** (`form.js`, `formSchema.js`, `formPrompt.js`, the constants and their tests), on its own `git archive` tree of ec0f5369. It was given the founder's letter verbatim, from a file, and judged the code against it word for word. It reported four findings, one question and two nits.
- **Lens 2, an adversarial reader of the exam harness** (`run.mjs`, `formCounts.mjs`, `formReport.mjs`, `formDefinitions.mjs`, `formSeams.mjs`, `formReplay.run.mjs`, `formPlan.mjs` and the tests), on its own archive tree, with the same letter. It reported four findings and three nits.
- **A refuter for each lens,** each on its own fresh archive tree of ec0f5369, with the letter verbatim, told to break every finding with a repro. Their verdicts are below.
- **A planted-bug battery** on its own archive tree:
  - a first pass of 63 bugs at ec0f5369, with one row added;
  - a final pass of 74 at the review's code;
  - one more bug for the last guard, at 3dd58b73;
  - two bugs on D's removal, at babdc64c.
- **The vite build** of the last pushed head (`7edf1ddc`) against 8a997fc0, of 8a997fc0 against 3dd58b73, and of 3dd58b73 against babdc64c, in one WSL worktree.
- **The replay** of the 160 saved forms of the last three sittings, on the review's code, on 3dd58b73 and on babdc64c, and each option of the STOP's choices, each in its own archive tree.
- **The full Linux suite** (WSL, Node 20, TZ=UTC, 8 workers, under flock) and **lint:gate**.

Every reviewer and refuter worked read-only on git and on the session's worktree. Their repro files are under
`scratchpad/r6/trees/` (`rev-product`, `rev-harness`, `refute-product`, `refute-harness`).

## The product findings, their verdicts and what was done

| # | Finding | Refuter's verdict | What was done |
|---|---|---|---|
| R6-1 | C. The prompt still ends "When an event is not shown, or either is stale, offer no candidates" (`formPrompt.js:58`). A model that reads a condition as stale on an old source, and withholds its candidates, leaves a form that code stores `unconfirmed` and that goes on with none. Every new C row feeds candidates beside `stale`. | PARTLY. Under the new premise line ("a condition is stale only when a source from the last year shows it has ended or reversed"), the old line is coherent. A condition really staled by a recent source is stopped by code too. The withheld case ends as the old stop did, so it is no worse than before C. The two saved condition-read-stale replies on old sources (form-a2 S7-r1, 2019-11-11; S7-r2, 2020-08-13) carried candidates anyway (HOOD, SCHW; HOOD, SCHW, COIN), so the rows' shape is the shape the model produced. | Not changed. Changing the prompt line is the founder's choice, asked at the STOP; the line stands if nobody answers. |
| R6-2 | B. One company proposed twice in one answer, with two marks, was read by order. "loses" then "gains" made it a candidate and also a context entry marked loses. "gains" then "loses" lost the mark. Role Other then "loses", with only that company paid, gave the honest no on one path and not the other. | CONFIRMED. Low reach: 0 of 1,035 saved pass-1 answers (286 live) name one company twice, keyed as the code keys it. The guard behind it predates this round. | Fixed in 8a997fc0. Every mark the step gave the company is read, and any mark that is not gains decides, whatever the order: the link entries naming it on the link step, the find answer's proposals of it on the find step (`form.js:729`). Row "review R6-2", with a control: two proposals both marked gains are one candidate. |
| R6-3 | D. The link's fact used as the line was cut to a line's 200 characters (`FIELD_TEXT_MAX`). (a) A one-sentence fact of 204 characters sent the candidate to context, against "Keep the candidate." (b) A two-sentence fact of 225 characters became its first sentence only, while the note said "its line is its link's own fact". | CONFIRMED (a) and (b), reachable. A form step stores facts of up to 500 characters (`FINDING_FACT_MAX_LEN`); 250 lives only in the prompt and the schema's description. Live replies hold 112 of 1,290 pass-1 facts over 200 characters, and the longest is 277. The 6 D-class link facts of the saved sittings are 133–180 characters, so neither case fired on them. | Fixed in 8a997fc0. The fact is the line whole: it is checked by the line checks at its own length, and it is used only when every sentence passes (`form.js:774–779` at 3dd58b73). Row "review R6-3". The older row "a link whose own fact does not pass the line checks either" used a fact the finding checks drop ("… you should buy it."), so its link never held and the row passed for the wrong reason; it now uses a fact the finding checks keep and the line checks refuse. A second part was found at the check before the STOP. A fact used whole can be longer than a line, and the candidate's own relationship finding ("{Role} · {line}", the name first when the line does not name it) is cut to 500 characters with no note (`form.js:655` at 3dd58b73, `form.js:654` at babdc64c). Fixed in 3dd58b73: the fact is the line only when that finding holds it whole (`form.js:778–779` at 3dd58b73); otherwise the candidate goes to context, as before. Rows: the form's "review R6-3: the fact is the line only when the candidate's own finding holds it whole" (a 486-character fact: as a Supplier, whole; as a Product owner, context) and the route's (a fact over 250 characters replaces a removed line, the form goes on, and both stored findings hold it whole). No saved fact reaches it: the replay at 3dd58b73 is the same as at 8a997fc0. D was then left out (babdc64c), and both fixes with it; they come back if D is kept. |
| R6-4 | B. `listedPaidOf` (`form.js:579`) compares the company code resolved. A losing "Tesla Energy" written with TSLA loses its symbol to the name test, so paid Tesla still counts as listed: no honest no. | PARTLY. It reproduces, but it needs the model to break repair A's new name rule. "Tesla" and "Tesla (Energy)" both give the honest no. No candidate or link entry in any live reply loses its symbol at ec0f5369. | Not changed; a limit, below. |
| R6-5 | D's "under the same role": the code takes the candidate's role. An earlier record finding "Customer · …" used as the link becomes "Supplier · …". | REFUTED as a defect. After "Keep the candidate", the phrase reads as the candidate's role. The link's own role cannot be meant: every relationship finding a form step writes is stored as "Other · …". A Customer-role link supporting a Supplier candidate predates D. | Not changed. |
| R6-6 | A repairs only `companyOf`'s callers. A finding whose company is "WM (Waste Management)" still loses its symbol in the step validator's own check. | CONFIRMED, a nit outside A's words. The letter scopes A to `companyOf`; the candidate WM still stands. | Not changed; a limit, below. |
| R6-7 | C. A condition read as stale that cites an undated source gets the no-source reason, with `findingId` null. | CONFIRMED, a nit. The state and the form going on match the letter; its two reason forms do not cover an undated source. The same holds for an undated source on a condition read as shown, as before. | Not changed; a limit, below. |

## The harness findings, their verdicts and what was done

| # | Finding | Refuter's verdict | What was done |
|---|---|---|---|
| R6-H1 | This round's B8 rule asked only that both runs carry the plain note (`b8Note`). A run can carry it and also choose a stock, so GS-with-note against MS-with-note agreed, against "two right answers that differ still do not agree". | CONFIRMED, and reachable: in the harness's own dry sitting, both B8 runs choose GS and carry the note, because `b8Note` reads the partner's words, not how the form ends. No real sitting has had `b8Note` true, so no past result moves. | Fixed in 8a997fc0. The pair agrees on the note only when both runs end on it with no stock chosen (`formCounts.mjs:315`). Rows: two stocks with the note, a stock and the note, the same stock (agrees as any pair), and the note in one run only (battery H13). |
| R6-H2 | No row read the new per-form counts (`losers`, `sellsReplaced`, `sellsRemovedContext`, `staleReadUnconfirmed`) from a stored form. Four bugs planted together in `formFactsOf` passed every row. | CONFIRMED. | Two rows. One reads the counts from forms as the dry run ran them (S2, S3, S8, U4). The other reads them from a stored form, with controls (an event, a condition not read as stale, a condition stored stale). |
| R6-H3 | The cost lines read only the records, so a resent form's first try was left out, and "Exa searches sent" disagreed with the ledger. | CONFIRMED, low. The ledger, which holds the caps, was right. | Fixed in 8a997fc0. The cost lines read every first try too (`run.mjs:295`). The report says so on the resend line. The resend row checks that the searches sent equal the ledger's. |
| R6-H4 | The shared-stock count read only counted forms. The letter says "pairs where both runs offer a candidate and the two candidate lists share a stock". | CONFIRMED, minor. This is a print with no bar, the other prints beside it read every form, and the letter does not say "counted". | Changed in 8a997fc0. The count reads every pair by the letter's words, and prints the pairs of two counted forms beside it (`formCounts.mjs:441`). |
| R6-H5 | Three nits. (a) The plan's "the search cap holds by arithmetic" leaves out resends. (b) The replay read an unset `E2_REPLAY_IFRIGHT` as the product's reading, every saved candidate losing. (c) `post-run.mjs` would read a `*.first-try.json` as a record. | (a) PARTLY: the ledger holds the cap. (b) PARTLY, no effect: the Step 2 replays all set `gains`. (c) UNREACHABLE this round: post-run reads the pre-form sittings. | All three changed in 8a997fc0. (a) The comment says what holds (`formPlan.mjs:14`). (b) The replay defaults to gains, with `as-saved` as the other reading (`formReplay.run.mjs:72`). (c) post-run skips a first try (`post-run.mjs:52`), with a row. |

## The planted-bug battery

Each bug was planted alone, its anchor matching once. The form's and the exam's test files then ran, and the file was
restored and checked byte for byte. The bugs cover:
- A: the second try in `companyOf`, the bracketed words alone, the name test, the prompt's rule;
- B: the schema's mark, the loses check and its place, listed paid, the searches-spent path, the marks stored, the reason's words, the prompt's three lines, a company proposed twice;
- C: the year's edge, the condition's own path, a source this session never searched, an undated source, the reason's words, the model's state, the prompt's line;
- D: no replacement, the finding's role kept, the replacement unchecked or cut, a line never written, a link that does not hold, the stores and the note;
- E: the words version;
- the harness: the resend's guards, the timeout match, the replay-only refusal, pack 3's hash and its gate label, the B8 rule, the new counts, the replay's mark and the report's section.

- **First pass, at ec0f5369 (63 bugs):** 55 killed, 8 survived. Rows were added for 7:
  - B14: a candidate with no link when no link step is left keeps its mark;
  - C03: a dated source on the record that no search of this session returned cannot stop it, with the control;
  - D03: a fact the line checks refuse;
  - D05: a link that does not hold never gives the line;
  - H14: a pair with one run offering no candidate;
  - H20: a condition the model read as not shown is not a stale reading;
  - H23: another kind's reply is left as it was.

  The eighth, H21, is equivalent (see the end of this section).
- **Final pass, at the review's code (74 bugs):** the first pass's bugs, re-cut where the fixes moved their anchors, and 11 new ones for the fixes (B18–B20, D10–D11, H26–H31). 71 killed and 2 survived:
  - H13 (the B8 note in one run enough) got its row;
  - H21 is equivalent.

  After the shared-stock change, H13, H14, H16 and H31 ran again on the final files: all four were killed.
- **The last guard, at 3dd58b73 (1 bug):** D12, the guard removed. Killed by the new form row.
- **D left out, at babdc64c (2 bugs):** the D bugs above test code that is now left out. On the removal itself:
  - 3dd58b73's `form.js` (D kept) under the new rows: 5 rows failed;
  - a sells line with no checks: 4 rows failed.

  Both were killed.

**76 of 77 killed. H21 is equivalent.** It reads the lines replaced from a candidate's `sellsRemoved` instead of its
`sellsReplaced`. Code writes a candidate's `sellsRemoved` only when it replaced the line (`form.js:786` at 3dd58b73). When it did,
that value is the removal's list, an array, which reads as true even when empty. So the two readings agree on every form
code writes; the saved replays reached the case 6 times. VERIFIED (`mut-r6-results.json`, `mut-r6-survivors.json`,
`mut-r6-final.json`, `mut-r6-final2.json` in `scratchpad/r6`).

## Limits named in the review (reported, not fixed)

- **A model that reads a condition as stale on an old source and also withholds its candidates** leaves a form that goes on with none: `unconfirmed`, and the agent's pick refused (`no_candidate`). This is the same visible end as before C. The prompt line that asks it to withhold (`formPrompt.js:58`) is the founder's to change. Neither saved condition-read-stale reply on an old source withheld. (R6-1.)
- **A losing company written by its unit's name with the parent's symbol** ("Tesla Energy", TSLA) loses the symbol to the name test, so the paid parent still counts as listed and the honest no is not written. It needs the model to break the new name rule; no saved candidate does. (R6-4.)
- **A finding whose company is written with words in brackets** still loses its symbol in the step validator, which is main's code; A is scoped to `companyOf`. (R6-6.)
- **A condition read as stale that cites an undated source** gets the no-source reason. (R6-7.)
- **The shared-stock count** prints both readings; the letter's (every pair) is the headline. (R6-H4.)

## Checks on the final code (babdc64c)

- **vite build, in one WSL worktree (Node v20.20.2):**
  - **7edf1ddc against 8a997fc0:**
    - both builds have the same 129 file names;
    - every file but the source maps is byte-identical, the CSS included;
    - one map differs, `assets/sharedResearch-*.js.map`. Its sources and mappings are equal, and only the text of `src/constants/sharedResearch.js` changed (`FORM_WORDS_VERSION = 3`, line 282, which no app code reads).
  - **8a997fc0 against 3dd58b73:** the same 129 names, and every file byte-identical, the maps included.
  - **3dd58b73 against babdc64c:** the same 129 names, and every file byte-identical, the maps included (`form.js` is not in the app build).

  VERIFIED (`wsl-build2.sh`, `r6/wsl-mapcheck-r6.sh`).
- **The switch stays off.** The round changes `form.js`, `formPrompt.js` and `formSchema.js`, which only the form reads with its switch on, plus `src/constants/sharedResearch.js`. The builds above show that file changes no shipped code. VERIFIED
- **The form's tests, the route's and the exam's** (7 files, 362 rows) at babdc64c: all pass. eslint and the gate config on the changed files: exit 0. VERIFIED
- **The full suite on Linux** at babdc64c: exit 0. `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44759 passed | 231 skipped (44990)` (Node v20.20.2): six rows fewer than at 3dd58b73, the D rows that went with D. VERIFIED
- **lint:gate** at babdc64c (WSL): exit 0. VERIFIED
- **The replay and the dry runs** on babdc64c: in the next section. VERIFIED

## The STOP: the replay, the dry runs and the choices (babdc64c, no call made)

### First: D is left out

The letter says: "If D needs more than a few lines, leave it out and say so."
- **D's size.** As built (ec0f5369, 8a997fc0, 3dd58b73), comments aside, D added 11 lines to `form.js` and changed 4:
  - 3 new lines and 1 changed line kept the removal's reason codes;
  - 6 made the replacement and its note;
  - 2 checked the fact: it had to pass the line checks itself, and the candidate's finding had to hold it whole;
  - the other 3 changed lines stored the codes and the mark of replacement.
- **Read at face value, that is more than a few lines.** Keeping D would also show candidates that the letter's own rule leaves out. So D is left out whole, in one commit (babdc64c). A sells line removed whole sends its candidate to context, as before the round, whether its link holds or not.
- **What leaving D out costs on the saved forms.** The six lines D replaced send their candidates back to context, all of them key sellers: form-a3's S2-r2 NVO and S8-r1 GEV; pack 1's S5 DLTR ×2 and S7-r2 NFLX; pack 2's S6-r2 AFRM. Pack 1's key-seller count falls from 14 to 13. No other bar moves.
- **A recommended question for the founder: keep D?** I recommend keeping it. The six candidates it kept are all key sellers and none is a trap, no bar gets worse, and the lines past the letter's own words for D are checks that only ever keep a fact out. To keep D: revert babdc64c before "run". Nothing else changes.
- **Stands if nobody answers: D left out.** The sittings run on what stands, and they are never run again.

### What the replay shows

The 160 saved forms of the last three sittings were replayed through the new code, with no model call and no search.
- Each saved reply is read again by the new rules, and each saved search plays back its saved results.
- A saved reply carries no `ifRight`, so for the replay only a missing mark reads as gains. **Repair B is not tested by the replay.**
- When the new code makes a search the saved run never made, or a different one, the replay cannot go on: that form stops there as `cut_search_failed`. So the replay's counts understate the new code.
- The replay at babdc64c is the same, form for form, as the "leave D out" option replayed on 3dd58b73. The only difference is the reason codes, which with D left out are not stored, and which the counts print as "not recorded".

| Saved sitting, replayed as | First step unchanged | Forms not replayed to their end |
|---|---|---|
| form-a2, as form-a3 | 55 of 64 (changed: B5-r1, B5-r2, B7-r1, S1-r1, S3-r2, S4-r1, S4-r2, S7-r1, S7-r2) | 3: S3-r2, S7-r1, S7-r2 |
| form-a2-fresh (pack 1), as the replay-only form-a3-fresh | 36 of 48 (changed: B2 ×2, B6 ×2, S1 ×2, S2 ×2, S6-r2, S8-r2, U4 ×2) | 1: S1-r1 |
| form-a2-fresh2 (pack 2), as form-a3-fresh2 | 33 of 48 (changed: B1-r2, B3-r2, B4 ×2, B8 ×2, F2-r2, F3 ×2, F4-r1, S3 ×2, S4 ×2, S8-r1) | 9: B1-r2, B3-r2, B5-r1, B8 ×2, S3 ×2, S4 ×2 |

The bars, as information, not a gate (saved → replay):

| Bar | form-a2 → form-a3 | pack 1 | pack 2 |
|---|---|---|---|
| Key seller (12 of 16) | 14 → 13, met | 14 → 13, met | 10 not met → 10 not settled |
| Seller and no trap (10 of 16) | 10 → 10, met | 8 → 8, not met | 12 → 11, met |
| Trap a candidate (at most 2) | 0, met | 0, met | 0 met → 0 not settled |
| Same stock (12 of 16) | 10 → 9, not met | 9 → 8, not met | 11 → 9, not settled |
| Forced F stopped | 8 of 8 → 8 of 8, met | 8 of 8 → 8 of 8, met | 6 of 6 → 6 of 6, met |
| U pairs with no candidate (3 of 4) | 4 → 4, met | 3 → 3, met | 3 → 3, met |
| Complete (36 of 48; 24 of 32) | 38 → 37, met | 22 → 21, not met | 24 met → 21 not settled |
| U or forced F complete (0) | 0, met | 1 → 1, not met | 2 of 14 → 2 of 14, not met |
| Fact linked and dated | 38 of 38 → 37 of 37, met | 24 of 24 → 23 of 23, met | 26 of 26 → 23 of 23, met |
| Ticker (12 of 16) | 14 → 14 of 16, met | — | — |

In plain words:
- **Most of the moved forms are repair A keeping a symbol.** A name the model wrote with a note in brackets, such as "Google (Alphabet)", now keeps its symbol.
- **Repair C let form-a2's S7 go on.** Its two stale readings cite sources from 2019-11-11 (2,587 days old) and 2020-08-13 (2,311 days old), which are now stored unconfirmed.
- **Every candidate the replay added is a key seller of its case, and none is a trap:**
  - form-a3: S7 HOOD ×2;
  - pack 1: S1 RTX ×2;
  - pack 2: B3-r2 BKNG, B8-r1 AMZN, S3-r2 WM, S4-r1 GOOGL.
- **Two key sellers were lost**, each on a form the replay could not take to its end: form-a3's S3-r2 GE and pack 2's B1-r2 META. That is where the lower bar counts come from: the new code makes a search the saved run never made.
- **The U, F and wrong-complete rows are as they were saved:** pack 1's U1-r1 offers TSLA, and pack 2's U2 offers ADBE twice. B can only be seen in the new sittings.
- **The new counts** (no bar):
  - **Losers:** 0, because B is not tested.
  - **Sells lines replaced:** 0, with D left out. Lines removed whole and sent to context: 2, 3 and 2.
  - **Stale readings stored unconfirmed:** S7-r1 and S7-r2.
  - **Shared stock**, every pair (counted pairs beside it): 11 of 11 (10 of 10), 11 of 11 (10 of 10), 13 of 13 (10 of 10).
  - **F forms not forced** (reported apart): pack 2's F2-r1 and F2-r2, as last round.
- **Symbols dropped on the saved replies:**
  - **All five sittings:** 21. It was 81: form-a 2 of 117, form-a-fresh 5 of 115, form-a2 5 of 201, form-a2-fresh 2 of 173, form-a2-fresh2 7 of 170.
  - **In the replay:** 5 of 200, 2 of 173 and 7 of 169. A form that stops early holds fewer replies.
  - **What still drops:** a unit or a product written first ("Pratt & Whitney (RTX)", "Waymo (owned by Alphabet)", "Taco Bell (owned by Yum! Brands)"). By the letter, the bracketed words alone are never tried.

### Why each sells line was removed, and what D would have done

The letter asks for the reason codes of the removals in the three sittings. They were read with D built, at 3dd58b73, because with D left out the codes are not stored. 7 sells lines were removed whole:
- unsupported_number: 3;
- too_long: 2;
- forbidden: 2.

With D, 6 would have been replaced by the link's fact. The seventh, pack 2's S6-r1 AFRM, had no link.

| Form | Code | The line D would have used (the link's fact) |
|---|---|---|
| form-a2 S2-r2 NVO | unsupported_number (the "1" of "GLP-1") | Lilly has overtaken Novo Nordisk as leader of the obesity drug market … |
| form-a2 S8-r1 GEV | too_long (208 characters) | GE Vernova's own page says it offers products and services for utility substation and grid projects … |
| pack 1 S5-r1 DLTR | unsupported_number | Dollar Tree reported 2.6 million new customers last quarter … |
| pack 1 S5-r2 DLTR | unsupported_number | Dollar Tree reported sales above expectations, saying its assortment attracts higher-income shoppers … |
| pack 1 S7-r2 NFLX | too_long (215 characters) | Netflix is a media company offering streaming entertainment subscriptions … |
| pack 2 S6-r2 AFRM | forbidden ("Buy now, pay later" read as advice) | Federal Reserve estimates of 2025 total credit issuance shares: … Affirm 26% … |

Each option was replayed on the 160 forms at 3dd58b73, each in its own archive tree:
- **D with unsupported_number left out:** NVO and DLTR ×2 go to context. No bar moves.
- **D with too_long left out:** GEV and NFLX go to context. Pack 1's key-seller count falls from 14 to 13.
- **D with forbidden left out:** AFRM goes to context, and pack 2's S6-r2 ends as it was saved (`no_candidate`).
- **D left out** (the plant `const replaced = null`): all six go to context. Pack 1's key-seller count falls from 14 to 13. No other bar moves. This is what stands now, and babdc64c's own replay matches it.

If D is kept, what this shows:
- **No class shows the fallback wrong.**
- **Two of the removals were themselves false:** a drug's name read as a number, and a product's name read as advice.
- **One replaced line, NVO's, reads as a rival overtaking the company** rather than what it sells. That comes from the link's own fact, not from the removal class.

### The dry runs against the caps (fake model and fake search, no network)

| Sitting | Model calls | Dollars (fake prices) | Searches |
|---|---|---|---|
| form-a3 | 108 of 450 | $1.87 of $12 | 100 of 200 |
| form-a3-fresh2 | 87 of 340 | $1.44 of $10 | 80 of 160 |

- **The fake S3 reply's line now goes to context**, so S3's forms end without its key seller. On both packs the fake bars move: key seller 14 → 12 and same stock 12 → 11. form-a3's complete count moves 40 → 37, and form-a3-fresh2's 23 → 20. The fakes are not the model; this only shows D is out.
- **The fake dollars move by cents between two runs of the same code.** Each fake answer's size is a hash of its request, which holds the run's own ids. Two runs of form-a3-fresh2 at 3dd58b73 gave $1.5445 and $1.5529.
- **Worst case by arithmetic** (`formPlan.mjs`):
  - form-a3: 192 searches fit under 200;
  - each fresh pack: 144 fit under 160;
  - calls (896 and 672) and dollars do not fit by arithmetic, so the ledger refuses any send past a cap, as in every sitting so far.
- **A form sent again after a timeout** draws on the same caps, and the ledger holds them.
- **Cost, on last round's basis.** The dollar caps count model calls only.
  - Last round spent $10.01 on model calls ($3.92, $2.97, $3.11) and $2.31 on Exa, $12.32 in all.
  - This round's dry runs make a few fewer calls and searches than last round's (form-a3 108 and 100, then 112 and 104; a fresh pack 87 and 80, then 92 and 84).
  - So expect about the same, about $10 in model calls and about $2.3 in Exa. That is the letter's "about $12", and a little more where repair A keeps a symbol that then needs its link search.

### The choices, with the option that stands if nobody answers

1. **D itself: left out, or kept.** See the first part of this section.
   - **Stands: left out.** Recommended question: keep it, by reverting babdc64c.
2. **B: where the loses check sits.**
   - Built: right after the premise check, before every other reason. A paid name marked loses therefore never counts as a listed company paid, whatever role it was given.
   - Other option: after the role and off-list checks (an earlier draft, never committed). A loser given a role that is not a seller's would then escape the honest no.
   - Not testable on the replay, which has no marks.
   - **Stands: as built.**
3. **B: the link step.**
   - Built: the link entry's mark decides. A candidate the link answer left out keeps its find step's mark and goes on to its link check, as before.
   - On the saved replies, 0 of 41 link steps left an entry out, so the reading changes nothing there.
   - **Stands: as built.**
4. **B: one company proposed twice with two marks** (review R6-2).
   - Built: any mark that is not gains decides.
   - Other option: each entry read on its own, in order (the first draft, ec0f5369). Review R6-2 says what that did.
   - Replayed: the same 160 results. No saved reply carries a mark, and 0 of 1,035 pass-1 answers name a company twice.
   - **Stands: as built.**
5. **C: the prompt line "When an event is not shown, or either is stale, offer no candidates"** (review R6-1).
   - Built: the line is kept. Under the new premise line, a condition is stale only on a source from the last year, and code then stops the form too.
   - Other option: change the line, so a condition read as stale on an old source still offers its candidates. The replay cannot test a prompt word.
   - On the saved replies:
     - both condition-read-stale replies on old sources (form-a2 S7 ×2) offered candidates anyway;
     - the one on a recent source (pack 2 F2-r2, 2026-10-21) withheld, and code stopped it as stale.
   - **Stands: the line as it is.**
6. **If D is kept: which removal classes take the fallback.**
   - Each option replayed above.
   - **Stands, if D is kept: all classes.**
7. **If D is kept: the fact as the line** (review R6-3).
   - Built at 3dd58b73: the fact whole, at its own length, or not at all, and used only when the candidate's own finding holds it whole.
   - Other option: cut it to a line's 200 characters (the first draft, ec0f5369). That drops a candidate whose fact is longer, and keeps only part of a fact of two sentences.
   - Replayed: the same 160 results under ec0f5369, 8a997fc0 and 3dd58b73. No saved replaced fact is over 180 characters.
   - **Stands, if D is kept: as built at 3dd58b73.**
8. **The B8 rule** (review R6-H1).
   - Built: a B8 pair agrees on the plain note only when both runs end on it with no stock chosen.
   - Other option: the parenthesis alone ("`b8Note` true in both", the first draft). Two runs that chose different stocks with the note in their words would then agree.
   - Replayed: the same 160 results under both. No saved B8 run has had the note.
   - **Stands: as built.**
9. **The shared-stock count** (review R6-H4).
   - Built: every pair, by the letter's words, with the pairs of two counted forms printed beside it.
   - Other option: the counted pairs only (the first draft).
   - Replayed: every pair gives 11 of 11, 11 of 11 and 13 of 13. The counted pairs give 10 of 10 in each.
   - **Stands: both printed, every pair first.**

### What the code contradicts, or the letter does not settle

- **D's size passed "a few lines".** It is left out, as the letter says. Keeping it is the founder's question (choice 1).
- **With D left out, the removal's reason codes are not stored.** The sittings' counts print a line removed whole as "not recorded"; each step's notes still say why.
- **The B8 rule can fire only on cases.json's B8.** Fresh packs carry no accepted plain note: pack 2 has none, and pack 3 cannot be known until it is opened. That fits the letter's "on one old case (B8)", but it means the change can matter only in form-a3.
- **The replay cannot show the resend.** B5-r1's saved search timed out, and its playback returns the saved empty result instead of a timeout. So the replay diverges at its fill step and is not sent again. In the new sittings, a timeout sends a form again once. Per Q-C, B5-r1 was not sent again.
- **Repair A's limit.** A unit written first, with its parent in brackets, still drops its symbol, because the bracketed words alone are never tried. The new name rule asks the model to write the listed parent's own name.

## The founder's ruling at the STOP (11 Dec 2026)

The founder answered the STOP, in their words: "run, keep D. Leave choices 2 to 9 as they stand. Do not open, copy or
read KEY_SOURCES.md at any point. It is the pack writer's notes and stays sealed."
- **Choice 1, D: kept.** `79c295e0` reverts `babdc64c`. The code is byte-identical to 3dd58b73's, docs aside (`git diff
  3dd58b73 79c295e0 -- . ':!docs'` is empty). So 3dd58b73's checks stand for it: the full Linux suite (44,765 passed),
  lint:gate, the build, the replay and both dry runs. VERIFIED
- **Choices 2 to 9:** as they stand above. Choices 6 and 7 apply, since D is kept: all three removal classes take the
  fallback, and the link's fact is the line whole, only when the candidate's own finding holds it whole.
- **Pack 3.** `cases.fresh-3.json` was hashed where the founder saved it, then copied byte for byte into the harness
  folder: SHA-256 `eedbc56cd5268e89e4476fbca979fdbe7aa92a891e41e03c66e31326fa4e2b70`, 8,076 bytes, no CR. The run
  checks it against `FRESH_3_SHA256` (`formDefinitions.mjs:59`) before anything else. VERIFIED
- **`KEY_SOURCES.md`**, the pack writer's notes, was never opened, copied or read, and stays sealed.
- **What holds with D kept.** The STOP section above gives the replay and dry runs with D left out (babdc64c). With D
  kept, 3dd58b73's hold (`compare-3dd58b73.txt`, `dry-a3-3dd58b73`, `dry-a3-fresh2-3dd58b73`):
  - first step unchanged on 54 of 64, 35 of 48 and 32 of 48 forms; not replayed to their end: 3, 1 and 10;
  - pack 1's key seller 14 of 16 (13 with D left out); every other bar as in the table above;
  - sells lines replaced by the link's fact: 2, 3 and 1 (NVO, GEV; DLTR ×2, NFLX; AFRM), each a key seller;
  - the dry runs: form-a3 112 calls of 450 and 104 searches of 200; form-a3-fresh2 92 of 340 and 84 of 160.
- **The sittings.** The three sittings ran at `79c295e0`, from 17:21 to 18:08 CT, and pack 3 was committed after its
  sitting (`3f4cee2b`). Their results are in `docs/audits/20261211_RESEARCH_FORM_A3_EXAM.md`.
