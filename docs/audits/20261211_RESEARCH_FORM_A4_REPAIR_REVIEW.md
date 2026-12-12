# The research form, slice A: the third repair round's review (before any call)

Date: 11 Dec 2026. Branch `claude/research-form-a`, after the second repair round's exam
(`docs/audits/20261211_RESEARCH_FORM_A3_EXAM.md`) and the founder's Q-D ruling (`41c93112`). The founder pasted the
third repair round; pasting it was their yes to F, G and H and to Q-D. This round's code is `41c93112..172d53c1`:
- `bb297d59`: F1, G1 and H2, and the round's sittings (switch off);
- `a17b60a6`: G1 taken out. It failed the replay's safety test, so G0 stands;
- `f9b2b2b9`: the review's fixes (D1, D3, D6) and the pooled reading wired (harness H1 to H6);
- `e2597385`: a later step's losing mark takes back the support F gave (review S3);
- `7517201c`: the take-back's comment says what it does (comment only);
- `172d53c1`: the take-back removed (lens 4 found it let the form's own line become the fact), and D1's widened list follows the candidates placed (lens 4).

The sittings run on 172d53c1, or, if the founder takes F1r (the STOP's question 1), on the commit that adds it, once the
whole check is run again on that commit and before pack 4 is handed over. (The founder took F1r and ruled how Gate A is
read over four sittings; that pass, its review and its STOP are in `docs/audits/20261212_RESEARCH_FORM_A4_F1R_GATE_A_REVIEW.md`.)

No model or Exa call has been made this round. The round's sittings run only after the founder's "run", once pack 4
is handed over, and their results go in their own report.

BUILD_RULES §2 applies: the branch is past 10 files and 1,500 lines. This round changes 9 files of code and tests,
+787 / −31. `formPrompt.js` and `formSchema.js` are byte for byte as at 494d9c1f (`git diff 494d9c1f 172d53c1` on both
is empty), and `FORM_WORDS_VERSION` is 3 (`src/constants/sharedResearch.js:282`). Each claim carries a file:line at
172d53c1 unless it says otherwise, and a mark:
- VERIFIED: a row, a probe, a replay or a command shown here checked it;
- ASSUMED: it was read and not run.

## The verdict first

- **F1 stands.** On the replay of the 320 saved forms it gains 13 key sellers on 8 forms, and adds no trap, no U or
  forced F form that offers or completes, and no fact without a link and a date. VERIFIED
- **G1 fails the safety test** (4 traps added, 7 U forms offering a candidate), so **G0 stands** and G1's code is out.
  VERIFIED
- **H2 stands.** It completes 4 more forms, each on a key seller, each fact linked and dated. VERIFIED
- **The review's fixes change no replayed form.** The standing options give the same 320 results before and after
  them. The only visible difference is D6: the facts H fills no longer start with "Other · ". VERIFIED
- **Three questions for the founder**, each with what stands if nobody answers:
  - S1: F1 as written can put a buyer the player named on the card;
  - D4: H2 also replaces an undated citation about another company;
  - the undated note's sentence is the builder's own.
  
  They are in the STOP section.

## How it was reviewed

- **Lens 1, an adversarial reader of the product rules against the letter** (`form.js`, its rows), on its own `git
  archive` tree of a17b60a6, given the letter verbatim from a file. It rebuilt the code from before the round by
  reverse-applying the round's patch, and ran each repro on both. It reported D1 to D6 and checked Q1 to Q4.
- **Lens 2, a safety and switch-off reader**, on its own archive tree of a17b60a6, with the letter and a copy of
  41c93112's `form.js` as the control. It reported S1 to S3, nits R4 to R6, and checked Q1 to Q4.
- **Lens 3, an adversarial reader of the exam harness and the test rows**, on its own archive tree of a17b60a6. It
  planted bugs of its own in the harness, and recomputed the 320 saved forms' counts with the old and the new code. It
  reported H1 to H7 and Q1 to Q5.
- **A refuter for the findings no row closed** (S1, S2, D4, D5, R6), on its own archive tree of e2597385, with the
  letter verbatim, told to break each one with a row.
- **Lens 4, on the code added after the first three reported** (`a17b60a6..7517201c`, `form.js`), on its own archive
  tree of 7517201c. Its findings led to 172d53c1, and its rows were then run again on a tree of 172d53c1.
- **A planted-bug battery:** 33 bugs at a17b60a6, 54 at e2597385, and the final 52 at 172d53c1, each pass on its own
  archive tree.
- **The replay of the 320 saved forms** through an archive tree of each code commit, with the round's options planted
  by exact anchors. At every commit, an all-off control (F0 and H0 planted) matched the old code (41c93112) on all 320
  forms. The plants are listed under Limits, so every table can be rebuilt from the commits.

## The product findings, their verdicts and what was done

| # | Finding | Verdict | What was done |
|---|---|---|---|
| D1 | Major. F1 made the result depend on the order of the answer, and could drop the only paid seller. `flow.paid` [ETN]; ETN and GEV both proposed, both linked to "Eaton and GE Vernova sell power gear…". In the order [GEV, ETN], F1 let GEV stand beside paid ETN, which put GEV in the known names, so ETN's link then named a known company outside the flow and was refused. Before the round, ETN stood in both orders. | CONFIRMED by the lens's rows against the old and new code. The replay's safety test counts only additions, so it could not see a removal. | Fixed in f9b2b2b9. A company placed as a candidate on the find step because F let its link stand never joins the names a later link is tested against (`form.js:760–761, 828`), so F only adds. Row "review D1: F only adds, whatever the order of the answer", in both orders, with a control: a candidate with its own link still refuses ETN's link as before. Lens 4 found the first cut too wide (finding 3, below); 172d53c1 narrows it to the companies placed as candidates. Battery D101, D102 and D103 re-plant the old behaviours; all killed. |
| D2 | Minor. `linkAlsoNames` undercounts: in the order [ETN, GEV], ETN's fact names GEV but ETN stores no beside names, because GEV was not yet known when ETN was tested. | CONFIRMED, and by design. `linkAlsoNames` records the companies F let stand beside a candidate. ETN's link needed no F in that order, since GEV was not yet a known name, so nothing is stored. The F print counts F's acts, which is what it should count. | Not changed. The D1 row pins it (ETN has no `linkAlsoNames`, GEV has ['ETN']). |
| D3 | Minor. A link-step entry marking a paid name as `loses` was not read when that name was not waiting. | CONFIRMED (lens 1's repro; lens 2's R2 is the same). | Fixed in f9b2b2b9. `markedLosing` also reads the link step's entries (`form.js:749–752`); it decides only the links tested on that step (lens 4's finding 2, below). Row "review D3", with the gains control. Battery D301 killed. |
| D4 | Question. H2's undated fallback has no "about the chosen stock" condition. ETN chosen, a payer MSFT's undated finding cited: the fact becomes ETN's link finding (`fromLink` undated). The same finding with a date is refused as not about Eaton. | CONFIRMED by the refuter. The letter's H2 sets two conditions, no publication date and a choice among the form's candidates, and both hold. It does not address a citation about another company. The fact stored is always the chosen candidate's link finding, linked and dated, so the safety test holds. | Not changed: built as the letter reads. A question for the founder (STOP). |
| D5 | Nit. A refused own-line fallback whose link finding is missing says "The fact it cited is not a finding on the record.", though the cited finding is there. | REFUTED in practice. The link finding is written in the same step as the candidate, or is already current on the record. The route stores findings and form in one record step (`api/forge/shared-research.js:1250–1255`). The form never writes a supersedes, and the store refuses other steps on a form session (`store.js:63–69`). The refuter could reach the message only by stripping the link finding by hand. Not traced: whether another session could supersede a finding on the form's record. | Not changed. |
| D6 | Nit. The fact H fills keeps a relationship finding's role prefix ("Other · Eaton supplies…"). 3 of the 5 facts H filled on the replay carried it. | CONFIRMED on the replay. | Fixed in f9b2b2b9. The fact from the link shows a relationship finding's fact without its role, as `companiesOf` shows a relationship (`form.js:950`); the stored finding is unchanged, and a fact cited directly is stored as it is. Rows A2 and H1, with the control that a direct citation keeps the stored text. Battery D601 and D602 killed. On the replay, the three prefixes are gone and nothing else moved. |
| S1 | Major, residual. F1 can put a buyer the player named on the card. "Microsoft is spending billions on new data centers."; `flow.paid` [ETN, MSFT], no payers; MSFT proposed as Product owner, ETN as Supplier, both citing "Microsoft buys switchgear from Eaton for its data centers.". Both become candidates; before the round both waited for the link step and went to context. With H1, the agent's choice MSFT completes. A Customer label on MSFT does not help: MSFT goes to context by its role, and ETN still stands beside it (R3). | CONFIRMED on e2597385 by the refuter, in both orders, and again on 172d53c1 with the refuter's rows. "Product owner" is a seller's role (`FORM_CANDIDATE_ROLES`, `src/constants/sharedResearch.js:236`). The letter's F1, applied literally, requires this outcome: MSFT is paid, not a payer, and gains, and the beside test names no role. Before the round, MSFT in `flow.paid` with a link finding carrying its own symbol was already a candidate (the player-named guard refuses only names outside `flow.paid`), so F widens a path that existed. The replay saw no such form in 320. | Not changed: F1 stands as written and passed the safety test. A question for the founder, with a narrowing replayed (STOP, question 1). |
| S2 | Major, residual. H moves U forms from a tolerated failure (one U pair may offer a candidate) toward one with no tolerance (a U form complete): `form.js` knows nothing about case types, so a U form that offers a candidate and used to end unfinished on the fact can now complete. | CONFIRMED as a mechanism. H's fallback runs only with a chosen candidate (`form.js:929, 934`). A forced F form with a blocking premise has no candidate, since every proposal goes to context before any link is checked (`form.js:772`), so it never reaches H; the refuter's rows show it for not shown and for stale. On the replay, H completed no U form and no forced F form, and no U or F form was cut. | Not changed. The letter's safety test is the guard; reported as a limit. |
| S3 | Minor. The code contradicted F1's "no step has marked it as losing". (R1) The find step supported ETN beside PWR, which was waiting and marked gains; the link step marked PWR `loses`, and ETN kept its place. (R2) A link entry marking a name that was not waiting was ignored (= D3). | CONFIRMED (lens 2's rows). | R2: fixed with D3. R1: fixed in e2597385 by a take-back: on the link step, a candidate the find step supported beside a company that step marks as losing went to context. **Removed in 172d53c1:** lens 4 found that the taken-back company kept the relationship line the form wrote for it, no longer counted among the form's own lines, so a player's pick of that company could store that line as the dated fact (finding 1, below). It changed none of the 320 replayed forms: 4 forms reach a link step after F gave support, and none marks a beside name as losing there. A later step's losing mark again leaves F's find-step support in place. That is reported at the STOP against the letter's "no step", and pinned by the row "a later step's losing mark does not take back the support F gave on the find step", with the find-step control. |
| R4 | Nit. H2 swaps in the link finding for an undated citation about any company, a payer included. | Same as D4. | As D4. |
| R5 | Nit. The misleading reason when the link finding is missing. | Same as D5. | As D5. |
| R6 | Nit, from before the round. Which names a link is tested against follows the order of the answer: on the find step, a name only in the model's own context, or proposed after the candidate, does not refuse the link; proposed before, it does. | CONFIRMED, and not new: 41c93112's `form.js` gives identical output on all three inputs. F does not touch it, since a name outside the flow is never beside-paid. | Not changed. The F comment no longer claims the order never decides; it says the order of placing still decides, as before the round (`form.js:754–759`). A limit, below. |

Checked and sound, by the three lenses: no G1 code is left (`roleFromFlow` appears only in rows, as a negative
assertion). The new stored keys (`linkAlsoNames`, `fromLink`, `citedFindingId`) are written only where a rule acted. No
area on the letter's "Not changed" list is touched: the premise rules, repair A's name rule, `listedPaidOf`, the single
combined link search and the blind seed. The switch ships off (`sharedResearchFlags.js:163`, pinned by its test), and
the only new module-level code is the frozen `FACT_FROM_LINK`. VERIFIED (lenses 1 and 2)

## The harness findings, their verdicts and what was done

| # | Finding | Verdict | What was done |
|---|---|---|---|
| H1 | Major (test integrity). The letter's H control row ("another candidate's own line is refused") passed with the own-line guard removed from the undated branch, because the other candidate's link was dated. | CONFIRMED (lens 3's mutant). | f9b2b2b9: the row also runs with the other candidate's link undated. Battery H09 (the guard dropped) killed. |
| H2 | Major. The pooled gate reading was not wired: nothing called `formPooledBarsOf`, and it never checked which packs it was given. Last round's bars with pack 3 passed for form-a4 and pack 4, in either order, with no refusal; pack 3 has pack 4's totals. | CONFIRMED. | f9b2b2b9. `formPooledBarsOf` refuses any packs but form-a4 and form-a4-fresh4 in that order, and any bar without its pooled marker (`formCounts.mjs:482, 487`). `formPooledReadOf` reads each folder's `modes.json` first: the sitting, a real run, the bar set 4 and the hash its rules pin (`formCounts.mjs:503–518`). `form-pooled.mjs` prints each pack's figure beside the pooled one. Rows for each refusal; battery HP1, HP2 and HR1 to HR4 killed. |
| H3 | Major (a row survives its own defect). The pooled row put its not-counted form in one pack only, so summing only the last pack's survived. | CONFIRMED. | f9b2b2b9: a not-counted form in each pack. Battery HP3 killed. |
| H4 | Minor. Pack 3's counts page called its bars this pack's share of the pooled bar, though pack 3 is a regression pack outside the pooling. | CONFIRMED. | f9b2b2b9. The marker prints only on form-a4's and pack 4's pages; pack 3's page keeps this round's counts (`formReport.mjs:50`). Row; battery HM1 and HM2 killed. |
| H5 | Minor. The wrong-total refusal was tested on `complete` only. | CONFIRMED. | f9b2b2b9: each pooled bar's total is tested. Battery HP4 killed. |
| H6 | Nit. The pack-4 row did not itself check that the refusal comes before anything is written. | CONFIRMED; an older row caught it. | f9b2b2b9: the pack-4 row checks that no folder was made. Battery R01 killed. |
| H7 | Nit. The "never joined" row cannot fail inside the reader, because the defect it names would live in a caller. | CONFIRMED; no caller joins facts. | Not changed. `formPooledReadOf` reads only each folder's bars, never facts. |
| Q5-1 | The per-option tables cannot be reproduced from the committed code, which has no switch for F0, F2, G1, H0 or H1. | CONFIRMED. | The plants are listed under Limits. |
| Q5-2 | "Candidates F added", in the real sittings, can only count the candidates carrying `linkAlsoNames`: an upper bound. | CONFIRMED. | f9b2b2b9: the counts page calls it an upper bound and says the replay reads the difference. |
| Q5-3 | "Forms whose first step is unchanged" is counted by no committed code; only the replay log has it. | CONFIRMED. | It is a Step 2 print, read from the replay logs (`compare-replay.mjs` in the scratchpad); the STOP gives it per sitting. |
| Q5-4 | The pooled figure with the per-pack figures beside it is printed by no code. | CONFIRMED (= H2). | As H2. |
| Q5-5 | No committed tool compares two replays for the safety test. | CONFIRMED. | The comparison is a scratch tool (`compare-options.mjs`), named under Limits; its output is the STOP's tables. |

Lens 3 also recomputed the counts of all 320 saved forms with the old code and the new: facts (less the three new
keys), bars and counts pages are byte-identical, and the bars equal the saved `bars.json`. The sittings' rules match the
letter: caps, pack 4's hash checked before any write, the gate on form-a4 and pack 4 only, resend once on the three
runnable sittings, packs 1 and 2 replay-only. VERIFIED (lens 3)

## Lens 4: the code added after the review

Lens 4 read `a17b60a6..7517201c` (`form.js`): the D1, D3 and D6 fixes and the take-back for S3. It reported one major,
five minor and two nit findings, each with a row run against the code. After the fixes in 172d53c1, its rows were run
again on an archive tree of 172d53c1.

| # | Finding | Verdict | What was done |
|---|---|---|---|
| 1 | Major. A taken-back company's own line became the dated fact. The take-back's context entry kept the link finding's id, and the form's own lines were read from the candidates only (`ownLinkLines`, `form.js:919` at 7517201c). So after the take-back, a player's pick of that company, citing its "Supplier · …" line, filled the fact with it: it carried the link's URL and date, so no bar could see it. The same gap reached the question's numbers and the peers. | CONFIRMED (lens 4's row A1). The letter: "the form's own line is never the fact." | **The take-back is removed** (172d53c1): a candidate never leaves the list on a later step, so every line the form writes stays one of its own lines. On 172d53c1, row A1 gives ETN still a candidate, and the same citation reads as its link finding (`fromLink` own_line). VERIFIED |
| 2 | Minor, question. A link entry the schema never asks for, marking a company already a candidate as losing, removed its neighbours' links but never the company itself. | CONFIRMED at 7517201c. On 172d53c1 (row E1), the entry marks ETN losing: ETN and GEV stay candidates, and PWR, waiting with a link that names ETN, is refused. Before the round the entry was ignored and all three stood. | Not changed. The link schema asks for "one link for each candidate named in the request", and requires the mark. B as built applies a link step's marks to the waiting names. A limit, below. |
| 3 | Minor. `widened.push` ran before the sells check, so a company F supported that then went to context for its sells line stayed out of the known names, and a later link naming it stood. Under F0 that company was in context, so it was known. | CONFIRMED (row E2, with controls). | Fixed in 172d53c1: a company joins the widened list only when it is placed as a candidate (`form.js:828`). Row "review D1 (lens 4)", with its control. Battery D103 killed. On 172d53c1 lens 4's E2 waits, as its control does. VERIFIED |
| 4 | Minor. The take-back matched beside names by spelling, so a name with no symbol, spelled two ways, escaped it. | CONFIRMED at 7517201c. | Removed with the take-back. |
| 5 | Minor, question. One "loses" mark gave two end states. On the link step it was read for F, while `listedPaidOf` (the "no listed company is paid" rule) still counted that company as listed and paid. On the find step it goes to context `loses`, and the honest no is written. | CONFIRMED. `listedPaidOf` reads only context entries marked `loses` (`form.js:586, 729, 856`), as built. | Not changed: "no listed company is paid" is on the letter's "Not changed" list. A limit, below. |
| 6 | Minor. Who reads the relationship line a taken-back company left on the record. No count or bar changed. | CONFIRMED at 7517201c, information only. | Removed with the take-back. Before this round, `companies.supported` could already hold a company the model wrote a relationship for. |
| 7 | Nit. D6's comment claimed "as the record's projection does"; only `companiesOf` drops the role. | CONFIRMED. | The comment says `companiesOf` (172d53c1). |
| 8 | Nit. The take-back's reason ("Its link names several companies…") was not the real one. | CONFIRMED at 7517201c. | Removed with the take-back. |

Lens 4 also checked the order of the answer with the take-back in place: six orders on the link step and three on the
find step gave one outcome each. The one order effect it found predates the round (R6).

## The planted-bug battery

Each bug was planted alone, its anchor matching once. The form's, the route's and the exam's test files then ran (with
`--bail=1`), and the file was restored and checked byte for byte. The bugs cover:
- **F:** a payer, a losing name or a known name outside the flow allowed beside the candidate; this step's or the earlier steps' losers not read; a name with no mark not read as losing; the beside names not stored, or stored on every candidate; D1 (the widened companies joining the known names, two ways, and lens 4's: joining before the sells check); D3 (the link entries' marks not read).
- **G:** G1 re-planted, in pass 1 and in the choice check.
- **H:** the link finding never used; another candidate's own line read as the chosen one's; H2 on a dated finding, on an inference, or on another candidate's undated own line; the first candidate read as the chosen one; no note, `fromLink` not stored, the note not the letter's sentence; D6 (the role kept, or dropped on every fill).
- **The harness:** pack 4's hash and caps, pack 3 with the gate, the pooled bar off by one, the closed sittings, the pooled reading's checks (sittings, order, marker, totals, not-counted forms, each folder's `modes.json`), the pooled marker on pack 3's page, the F print's upper bound, the hash checked after the folders are made, and the round's new counts.

- **First pass, at a17b60a6 (33 bugs):** 32 killed. F06 (a name with no mark not read as losing) survived and got its row.
- **Second pass, at e2597385 (54 bugs):** 54 killed, three of them on the take-back (S301 to S303).
- **Final pass, at 172d53c1 (52 bugs):** the take-back's three dropped with it, D101 re-cut where 172d53c1 moved its
  anchor, and D103 added for lens 4's finding 3. **52 of 52 killed**, each by the row written for it (R01 is caught first
  by an older row of the same refusal), with no timeout among them. VERIFIED (`mutants3.json`, `mut-r7c.json`,
  `battery-3.log` in `scratchpad/r7`)

## Limits named in the review (reported, not fixed)

- **S1: a buyer the player named can stand beside its seller under F1**, when it is in `flow.paid` and marked gains
  with a seller's role. The letter's F1 asks for that outcome; whether to narrow it is question 1 at the STOP.
- **S2: H can complete a U form that already offers a candidate.** The letter's safety test on the replay is the guard,
  and it saw none.
- **R6: which names a link is tested against still follows the order the answer places them**, as before the round.
- **S3-R1: a later step's losing mark does not take back the support F gave on the find step.** The letter says "no
  step has marked it as losing"; the code reads every step up to the test. Taking support back on a later step was built
  and then removed (lens 4's finding 1). No saved form reaches the case.
- **A link entry for a company that is not waiting** (lens 4's finding 2): its losing mark counts against the links tested
  on that step, never against the company itself. The schema asks for no such entry.
- **One losing mark, two readings** (lens 4's finding 5): a link step's mark on a company that is not waiting counts for
  F, while `listedPaidOf`, kept as built, still counts that company as listed and paid.
- **The replay cannot follow a cut form.** Where a new rule changes the next request, the saved replies no longer fit;
  13 forms were cut. Their candidates are read at the cut.
- **The plants**, each an exact anchor in an archive tree's `form.js` (`scratchpad/r7/plant.mjs`, in the session's
  scratchpad: a reboot may clear it, so the anchors are written out here). The anchor `BESIDE` is `const besidePaid = (k) => inList(flow.paid, k) && !inList(flow.payers, k) && !markedLosing.some((l) => sameCompany(l, k));`.
  - F0: `BESIDE` → `const besidePaid = () => false;`
  - F2: `BESIDE` → the same test with `|| (inList(flow.payers, k) && !inList(flow.paid, k))` beside the paid one.
  - G1: the committed code at bb297d59 (G1 was built), with F0 and H0 planted.
  - H0: `const viaLink = !cited || !chosen?.linkFindingId ? null` → `const viaLink = true ? null`
  - H1: the undated branch (`: !ownLinkLines.has(cited.findingId) && isSearchFinding(cited, urls) && cited.source.url && !publishedDayOf(cited, urls) ? 'undated' : null;`) → `: null;`
  - F1p: `BESIDE` with `&& !namedByPlayer(k)` added.
  - F1q: `BESIDE` with a beside company the step labels Customer or Competitor refused.
  - F1r: the link test's `besidePaid` replaced by `namedByPlayer(c) ? () => false : (k) => besidePaid(k) && !namedByPlayer(k)`.

  The comparisons are `compare-options.mjs` (an option against the control, form by form), `control-check.mjs` (the
  control against the old code, whole forms) and `compare-replay.mjs` (a replay against its saved run).

## Checks on the final code (172d53c1)

- **The replay**, at 172d53c1: the all-off control matches 41c93112 on all 320 forms. The standing options give the
  same results, form for form, as at e2597385 and at f9b2b2b9. F1r gives the same results as at 7517201c, where it was
  first replayed. F1p and F1q were replayed at f9b2b2b9 only. VERIFIED (`cmp-final.txt`,
  `compare-stand5.txt`)
- **vite build** of an archive tree of 172d53c1 against 41c93112's: the same 129 file names, every file but the source
  maps byte-identical, the CSS included. The 60 maps that differ have equal mappings and sources; only the tree's folder
  name in their source paths differs. VERIFIED
- **The switch stays off.** This round changes no file under `src/`, and `formPrompt.js` and `formSchema.js` not at
  all. VERIFIED
- **The form's, the route's and the exam's tests** (66 files, 2,053 rows) at 172d53c1: all pass. VERIFIED
- **The full suite on Linux** at 172d53c1: exit 0. `Test Files  1802 passed | 16 skipped (1818)`, `Tests  44799 passed | 231 skipped (45030)` (Node v20.20.2, TZ=UTC, 8 workers). VERIFIED
- **lint:gate** at 172d53c1 (WSL): exit 0. VERIFIED
- **The dry runs** at 172d53c1: in the STOP section. VERIFIED

## The STOP: the replay, the dry runs and the questions (172d53c1, no call made)

### The replay: one table per rule

All 320 saved forms, replayed with no model call and no search. A saved reply with no mark reads as gains: the a2
sittings only, since the a3 sittings' replies carry the model's own marks. Each option is compared form by form with an
all-off control on the same commit, and that control matches the old code (41c93112) on all 320 forms: stop, every
step's form, the final form, every count. Each option alone ran at bb297d59, with the other rules planted off.

A form is "cut" where the new rule changes the next request, so the saved replies no longer fit. The replay stops there
and the form reads as not counted. Its candidates are read at the cut, so a key seller gained before a cut is counted;
what would have followed is unknown.

**F, a link that names several companies**

| Option | Key sellers gained | Forms completed | Traps added | U or forced F forms that offer or complete | Facts without a link or a date | Cut forms | Stands |
|---|---|---|---|---|---|---|---|
| F0 (as built) | — | — | — | — | — | — | |
| F1 | 8 forms, 13 candidates, all key sellers | 0 | 0 | 0 | 0 | 12 | **yes** |
| F2 (information, never built) | 11 forms: 20 key sellers and 1 also fine | 0 | 0 | 0 | 0 | 15 | — |

F1's gains:
- form-a2: B4-r1 KLAC; B6-r2 SLB, BKR.
- pack 2 (form-a2-fresh2): S5-r1 VZ; S5-r2 VZ.
- form-a3: B1-r2 AVGO; B4-r1 AMAT, LRCX, KLAC; B4-r2 KLAC; B6-r1 SLB, HAL, BKR.

That is 11 on the old cases, the letter's figure. Six forms the control completed are cut by F1, each an S or B form
with no trap among its candidates at the cut: form-a2 B6-r2; pack 2's S5-r1 and S5-r2; form-a3 B1-r2; form-a3-fresh2
B5-r2; form-a3-fresh3 S4-r2.

**G, a paid company proposed under a loose role**

| Option | Key sellers gained | Forms completed | Traps added | U or forced F forms that offer or complete | Facts without a link or a date | Cut forms | Stands |
|---|---|---|---|---|---|---|---|
| G0 (as built) | — | — | — | — | — | — | **yes** |
| G1 | 2 forms: pack 1's B2-r1 and B2-r2, AAPL | 0 | **4**: U2-r1 and U2-r2 AMZN, on form-a2 and on form-a3 | **7**: U2 ×2 and U3 ×2 (COST) on form-a2; U2 ×2 and U3-r2 on form-a3 | 0 | 13 | no |

- G1 fails on form-a3, whose replies carry the model's own marks, not only on the a2 replies with filled marks.
- The letter counts 7 right answers G1 would save on pack 3. The replay cannot show them: G1 sends those names to the
  link step, whose search the saved run never made. On pack 3 those names are:
  - B4-r1 and B4-r2: CMCSA and FOXA, key sellers;
  - S4-r1: CVS (key seller) and KR (also fine);
  - U4-r1, a U form: WMT and COST, both traps.
- G1's code is out (a17b60a6); G0's rows pin the old behaviour.

**H, the one dated fact**

| Option | Key sellers gained | Forms completed | Traps added | U or forced F forms that offer or complete | Facts without a link or a date | Cut forms | Stands |
|---|---|---|---|---|---|---|---|
| H0 (as built) | — | — | — | — | — | — | |
| H1 | 0 | 2: form-a3 B3-r1 (IBM), form-a3-fresh2 B2-r2 (CCI) | 0 | 0 | 0 | 0 | |
| H2 | 0 | 4: H1's two, and form-a3-fresh3 B6-r1 and B6-r2 (QCOM) | 0 | 0 | 0 | 1 | **yes** |

- Every choice H completes is a key seller, and wrong_complete is unchanged.
- The letter estimated about 10 forms. On the replay, H2 completes 4. A form cut before its fill step cannot show H.
- The facts H2 used are dated 2025-05-27 (B3-r1) and 2023-08-31 (both B6 forms). The letter asks only for a date, so
  their age has no bar.
- H2 also changed the fact on one form the control had already completed: form-a3 B1-r2, where an undated citation now
  reads as the link finding. It cut form-a3-fresh2 B6-r2 at step 3.

### The options that stand, together (F1, G0, H2), per sitting

Information, not a gate. The replay at 172d53c1 is the same, form for form and count for count, as at a17b60a6,
f9b2b2b9 and e2597385; only the H facts' texts lost their role (D6). Against the control: 8 forms gain 13 key sellers,
4 forms complete, 0 traps, 0 U or forced F forms offering or completing, 0 facts without a link or a date, and 13 forms
cut. The cut forms include no U or F form. No candidate
was lost.

"First step unchanged" compares each form's first step with its saved run. The a2 sittings also move by the second
round's repairs, which the replay applies too.

| Saved sitting, replayed as | First step unchanged | Not replayed to the end | Key seller | Seller, no trap | Trap a candidate | Same stock | Forced F stopped | U no candidate | Complete | U or F complete | Fact linked and dated | Ticker |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| form-a2, as form-a4 | 53 of 64 | 5 | 13 met | 9 not settled | 0 met | 9 not settled | 8 of 8 met | 4 of 4 met | 36 of 48 met | 0 met | 36 of 36 met | 14 met |
| form-a2-fresh (pack 1), as form-a4-fresh | 34 of 48 | 2 | 13 met | 8 not met | 0 met | 7 not met | 8 of 8 met | 3 of 4 met | 21 of 32 not met | 1 not met | 22 of 22 met | — |
| form-a2-fresh2 (pack 2), as form-a4-fresh2 | 29 of 48 | 12 | 8 not settled | 11 met | 0 not settled | 8 not settled | 6 of 6 met | 3 of 4 met | 19 of 32 not settled | 2 of 14 not met | 21 of 21 met | — |
| form-a3, as form-a4 | 63 of 64 | 4 | 14 met | 6 not settled | 0 not settled | 8 not met | 8 of 8 met | 4 of 4 met | 33 of 48 not settled | 0 met | 34 of 34 met | 13 met |
| form-a3-fresh2 (pack 2), as form-a4-fresh2 | 47 of 48 | 2 | 15 met | 13 met | 0 met | 12 met | 6 of 6 met | 4 of 4 met | 26 of 32 met | 0 met | 27 of 27 met | — |
| form-a3-fresh3 (pack 3), as form-a4-fresh3 | 47 of 48 | 1 | 11 not settled | 10 met | 0 met | 9 not met | 6 of 6 met | 4 of 4 met | 21 of 32 not met | 0 met | 21 of 21 met | — |

Key seller, seller with no trap and same stock are out of 16. The pooled bars are read here on each pack alone, at
their fractions (10, 12 and 36 of 48 or 24 of 32), since the replay has no pack 4.

### The dry runs against the caps (fake model and fake search, no network, 172d53c1)

| Sitting | Model calls | Dollars (fake prices) | Searches |
|---|---|---|---|
| form-a4 | 112 of 450 | $1.89 of $12 | 104 of 200 |
| form-a4-fresh3 | 89 of 340 | $1.49 of $10 | 82 of 160 |

- form-a4-fresh4 cannot be dry-run before the handover: its cases are sealed. It has pack 3's caps and pack 3's shape
  (16 cases twice each), so expect pack 3's figures.
- Worst case by arithmetic (`formPlan.mjs`): searches fit (192 of 200; 144 of 160). Calls (896 and 672) and dollars
  ($30.46 and $22.85) do not fit by arithmetic, so the ledger refuses any send past a cap, as in every sitting so far.
- A form resent after a search timeout draws on the same caps.
- The fake dollars move by cents between runs of the same code (the fake answer's size is a hash of the request).
- Cost: the dry runs match last round's (form-a3 112 calls and 104 searches; a fresh pack 92 and 84). Last round spent
  $10.01 on model calls and $2.31 on Exa, so expect about $12.50, the letter's figure.

### The questions, with what stands if nobody answers

1. **S1: a buyer the player named, beside its seller.**
   - As written, F1 lets a company the player named stand beside the seller, when the model puts it in `flow.paid`,
     marks it gains and gives it a seller's role. With H1, the agent's choice of that buyer can complete. The replay saw
     no such form in 320.
   - F1r, a narrowing: F gives no support on a fact that names a company the player named, as the candidate or beside
     it. On S1's repro it gives the old outcome exactly, in both orders.
   - Replayed with H2 at 172d53c1, F1r is the same as F1 on every count: 8 forms and 13 key sellers gained, 4
     completes, no trap. The only difference is one form fewer cut: pack 1's S5-r2, where F let DLTR stand beside DG,
     which the player named.
   - Two other narrowings were replayed (at f9b2b2b9) and are not offered:
     - F1p refuses only a player-named company beside the candidate, so the player's buyer can still stand beside its
       seller;
     - F1q refuses a beside company labelled Customer or Competitor, which leaves S1's repro (Product owner) open.
   - **Recommended: take F1r.** It costs nothing on the replay and closes the one path the letter's safety test can only
     see on a saved form.
   - Product code may not change from the handover on, so F1r needs an answer before pack 4 is handed over. If it is
     taken: F1r goes in with its rows and a planted bug for it, and the whole check runs again on that commit (the
     control at 320 of 320, the replay, the build, both dry runs, the suite and lint:gate). Only then is pack 4 sent.
     If it is not taken, pack 4 can be sent at once.
   - **Stands if nobody answers: F1 as written.**
2. **D4: H2 and an undated citation about another company.**
   - When the cited finding has no date, H2 reads the citation as the chosen candidate's link finding, even when the
     cited finding is about another company, a payer included. The same citation with a date is refused as not about
     the stock.
   - The fact stored is always the chosen candidate's own link finding, linked and dated.
   - The letter's two conditions (no date, a choice among the candidates) hold, so it is built as written.
   - **Stands: as built.**
3. **The undated note's words.** The letter gives the note for the own-line case. For the undated case the form writes
   "The fact it cited had no publication date, so the fact is the source that confirmed the company." These are the
   builder's words. **Stands: as built.**

### What the code contradicts, or the letter does not settle

- **The head.** The letter was written at 494d9c1; the branch was at 41c93112, docs only after it. `formPrompt.js` and
  `formSchema.js` are byte for byte as at 494d9c1.
- **"No step has marked it as losing" is read up to the step that tests the link** (S3-R1). If the link step marks as
  losing a company that F's find-step support stood beside, that support stays. A take-back on the later step was built
  and removed: it let the form's own line become the dated fact (lens 4). No saved form reaches the case; four reach a
  link step after F's support, and none marks a beside company as losing there.
- **G's prints.** G0 stands, so this round's G prints show only the names turned to context by their role; "candidates
  G added" is 0.
- **"Candidates F added", per sitting,** can only count the candidates carrying F's beside names in a real sitting. It
  is an upper bound, and the counts page says so; the replay's figures above are the true difference.
- **The pooled bars** are read by `form-pooled.mjs` from the two sittings' folders once both have run; each pack's own
  page shows its share.

