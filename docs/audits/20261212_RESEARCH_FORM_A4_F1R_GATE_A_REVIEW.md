# The research form, slice A: F1r and the Gate A reading, built and reviewed (the third repair round's second STOP)

Date: 12 Dec 2026. Branch `claude/research-form-a`. This follows the review record of the first STOP
(`docs/audits/20261211_RESEARCH_FORM_A4_REPAIR_REVIEW.md`, at 172d53c1) and the founder's answers to it:
- S1: take F1r;
- D4 and the undated note's words: as built;
- a harness change, per the founder's ruling of 11 Dec 2026, 8:19 PM CT: four sittings, pack 5, and Gate A read by count.

The founder's message was not "run".

This pass's code is `f9ee133b..432d7874`, local and not pushed:
- `9b6974cb`: F1r, and the founder's Gate A reading in the harness;
- `1908d725`: the review's fixes (below);
- `cbe86eea`: docs only, this record's first draft;
- `432d7874`: the delta lens's rows, and the same stock printed as the founder's letter reads it (below).

The four sittings run on 432d7874's code. The branch head at "run" is the commit of this record, which adds docs only.

No model or Exa call has been made. No sealed file was opened or looked for: neither `KEY_SOURCES.md`, nor
`cases.fresh-4.json`, nor `cases.fresh-5.json`.

`formPrompt.js` and `formSchema.js` are byte for byte as at 494d9c1f (`git diff 494d9c1f 432d7874` on both is empty).
`FORM_WORDS_VERSION` is 3.

BUILD_RULES §2 applies. Code only, with docs left out:
- this pass changes 11 files, +640 / −145;
- the round (`41c93112..432d7874`) changes 11 files, +1,291 / −40.

Each claim carries a file:line at 432d7874 unless it says otherwise, and a mark:
- VERIFIED: a row, a probe, a replay or a command shown here checked it;
- ASSUMED: read and not run.

## The verdict first

- **F1r is built.** As first built (9b6974cb), it fell short of its own description in two places, which the review
  found:
  - **P1:** a company the player names by a listed everyday name ("Google" for Alphabet) was not "named by the player".
    It is now (`form.js:799-800`), in F only. The 320 saved forms replay record for record as before. VERIFIED
  - **P4:** a fact naming a company the player named that no list of the step holds still gives F's support. This is
    not built. It needs a new reader of every company a text names, built over the game's 228 names and the research
    directory's 2,241, and the form has no such reader. Its false hits would be new. It is put to the founder.
- **A lens on the code added after the review** (the delta lens, on 9b6974cb..1908d725) found no regression. It found
  rows that no longer pinned parts of F1r, and pages 4 and 5 printing the same stock's count where the founder wrote
  "three figures in its place". Both are fixed in 432d7874 (below). VERIFIED
- **The harness change is built as the ruling describes.** No count that decides a bar is computed differently.
  - A differential at 432d7874 found 0 differences under the earlier bar sets (2,000 random sittings, against
    f9ee133b). So did the review's two differentials at 9b6974cb.
  - Under this round's bar set, two things differ, and only these: the same stock's answer ("no bar") and figures, and
    the facts bar's "0 of 0, not tested" where no fact is filled.
  - The six replayed sittings give every bar as before, apart from the same stock's name and figures. VERIFIED
- **The whole check, run once on 432d7874:**
  - the control at 320 of 320;
  - the replay, record for record identical to 1908d725's, and on every count identical to F1r at 172d53c1;
  - the build;
  - both dry runs;
  - the suite and lint:gate;
  - the battery: 105 of 106 killed, and the one survivor is equivalent on that tree.

  VERIFIED
- **Questions for the founder**, each with what stands if nobody answers. They are in the STOP section:
  - P3: F can remove a candidate; this was already true of F1;
  - P4;
  - names the form reads nowhere ("GE"; "google" and "msft");
  - "not tested" as a fourth word;
  - the same stock's print: the count on the regression pages only, and the figures twice (every pair, then the pairs
    both counted).

## What was built

### F1r, then F1s

- `form.js:799-800`:
  ```js
  const byPlayerF = (k) => namedByPlayer(k) || namesStockOf(observation, { symbol: k.symbol, name: k.name });
  const besideF = byPlayerF(c) ? () => false : (k) => besidePaid(k) && !byPlayerF(k);
  ```
  This is passed to the link test as its `besidePaid`.
  - When the candidate is a company the player named, F gives no support: its link is tested as before F.
  - When a company beside it is one the player named, F gives no support for that company either.
- **How F reads the player's sentence:** with both name tests.
  - `namesCompany` reads a plain name, lower case included ("microsoft").
  - The strict name test (`namesStockOf`) reads the listed everyday names ("Google" for Alphabet) and a short name the
    list holds whole ("BP"). That second test is review R8's P1 fix, called F1s.
  - The fact's other names are read by the strict test alone (`linkOf`), as before.
- F only reads the sentence so. The `named_by_player` rule (`form.js:782`) and the marks (`form.js:847`) keep
  `namesCompany`, as before. A row pins this.
- **Not read anywhere in the form:**
  - a two-letter symbol that is no listed name ("GE");
  - an everyday name or a symbol in lower case ("google", "msft").

  The comment at `form.js:790-798` says so. VERIFIED (`scratchpad/r8/probe-names.mjs`)
- **The rows** (`form.test.js`, the describe "F1r (the founder's answer to S1)"):
  1. S1's repro in both orders, with a control sentence that names neither company;
  2. each half alone, with a control;
  3. a player-named company with a link of its own symbol, as before the round;
  4. **the link step** (review P2): both waiting in either link order, the seller alone, the player's company alone,
     each with a control;
  5. **an everyday name** (review P1): "Google" and "Facebook" on the find step in both orders, the seller alone, and
     the link step, the buyer waiting and the seller waiting alone (the delta lens's 2), each with a control;
  6. **a lower-case name** ("microsoft", the delta lens's 1): both orders and each half, with a control;
  7. **only F reads an everyday name** (the delta lens's 3). Under "Google", the marks and the `named_by_player` rule
     do not count Alphabet as named; under "Alphabet" they do.
- **The plants**, each caught by these rows and by no unrelated row (the battery, below):
  - F1r taken out;
  - each half alone;
  - F1r on the find step only (M4);
  - the candidate half skipped for a waiting name (M9);
  - F1s reverted to `namesCompany` alone;
  - F1s without `namesCompany`;
  - the beside half with no everyday name on the link step;
  - the marks, or the rule, reading the everyday name.
- **The replay of the 320 saved forms:** F1s gives every record, every step's form, and every sitting's facts, bars,
  readings and ledger exactly as 9b6974cb did (the tree F1s6 against stand6). 432d7874 gives them exactly as 1908d725
  did (stand8 against stand7). VERIFIED

### The harness change, and what it touched

| File | What changed |
|---|---|
| `formDefinitions.mjs` | **Sittings and pins:**<br>• `FORM_SITTINGS` gains `form-a4-fresh5`, after pack 4.<br>• Pack 5's rules (`:107`): pack 4's caps, `cases.fresh-5.json`, `FRESH_5_SHA256` (`:89`), 8,388 bytes.<br>• Pack 4 gains its byte count, 8,296.<br>• Each of the four sittings gets a `gateRole`: pooled for packs 4 and 5, regression for form-a4 and pack 3.<br>**Gate A's bars:**<br>• `FORM_POOLED` (`:202`): two bars, 20 of 32 and 48 of 64.<br>• `FORM_POOLED_SUMS`: a key seller, added with no bar.<br>• `FORM_SAFETY_BARS` and `FORM_POOLED_SITTINGS`: pack 4, then pack 5.<br>• `FORM_BARS_4` (`:225`): the pooled markers. The same stock is no bar and gets a new name; the facts bar is "not tested" when no fact is filled.<br>• `formGateRoleOf` (`:237`): what each bar is to Gate A on each sitting. |
| `formCounts.mjs` | **Same stock:** `formBars2Of` applies its "no bar" and three figures once the bars are read (`:377`). The new `sameStockFiguresOf` (`:391`) computes the figures.<br>**Facts bar:** "not tested" when no fact is filled (`:363`).<br>**Pooled reading:**<br>• `checkPooledPacks` (`:500`) refuses any pair but pack 4 then pack 5.<br>• `formPooledBarsOf` (`:514`) reads that pair.<br>• `formPooledSumsOf` (`:536`) is new.<br>• `formPooledReadOf` (`:555`) gives `{ pooled, sums }`. |
| `formReport.mjs` | • `countTextOf` (`:13`): "0 of 0, not tested", and the same stock's print by page (`:20-25`).<br>• `formPooledMarkdown` (`:39`): a second table, the key seller read on each pack alone and added with no bar.<br>• `formCountsMarkdown`: a Gate A line on the four sittings' pages (`:62`), a label on each row, and the page's Gate A role passed to the same stock's print (`:72`). |
| `run.mjs` | `checkFormSitting`: pack 4's and pack 5's byte count, checked after the hash (`:360`) and before any folder is made (`:121`). |
| `definitions.mjs` | `CASES_LF_BYTES` (`:36`): the loaded pack's byte count, with LF line ends. |
| `form-pooled.mjs`, `form.run.mjs` | Comments only: the folders, and the run lines for the four sittings. |
| `formExam.test.js`, `e2.test.js` | The rows, below. |

- **The founder's lines `formCounts.mjs:306-334` at 494d9c1f** are now `:320-348`. They are text-identical
  (`diff` of the two ranges is empty at 432d7874). VERIFIED
  - At 9b6974cb they were edited inside: the review's H9.
  - Since 1908d725 the same stock's "no bar" and figures are applied after the bars are read (`:377`), so that code
    stands as it was.
- **"0 of 0, not tested"** (494d9c1f `:346-348`, now `:363`) is the one place an existing reading changes. It applies on
  this round's sittings only: a page read under an earlier bar set prints "0 of 0 filled facts", met, as before. A row
  checks this. VERIFIED
- **The same stock's three figures read every pair first, then the pairs with both runs counted beside them.** This
  follows the founder's standing reading of "where both runs offered" (the second repair round's STOP, item 9: "both
  printed, every pair first"; review R6-H4). On the replayed sittings:

  | Replayed sitting | Count (no bar) | Every pair: both offered / the same stock / a shared stock | Both runs counted: the same three |
  |---|---|---|---|
  | form-a2 | 9 of 16 | 12 / 9 / 12 | 9 / 9 / 9 |
  | form-a2-fresh | 8 of 16 | 11 / 8 / 11 | 10 / 8 / 10 |
  | form-a2-fresh2 | 8 of 16 | 12 / 8 / 12 | 8 / 8 / 8 |
  | form-a3 | 8 of 16 | 10 / 8 / 10 | 8 / 8 / 8 |
  | form-a3-fresh2 | 12 of 16 | 14 / 13 / 14 | 12 / 12 / 12 |
  | form-a3-fresh3 | 9 of 16 | 11 / 9 / 11 | 11 / 9 / 11 |

  VERIFIED (the stand7 and stand8 replays)
- **What each page prints for the same stock**, by the founder's letter:
  - "For each sitting print three figures in its place";
  - "form-a4's page and pack 3's page are regression pages: every count as before".

  So (`formReport.mjs:24`, since 432d7874; the delta lens's 6):
  - **Packs 4 and 5, the pooled pages:** "No bar this round", then the three figures in the bar's place. The count is
    not printed. It stays in `bars.json`.
  - **form-a4 and pack 3, the regression pages:** "N of 16 (the count as before, no bar this round)", then the three
    figures.
  - **Every page** prints the three figures twice: over every pair, then over the pairs with both runs counted.

  Rows render all four pages. Any change to this is a harness change, so it must come before "run". VERIFIED
- **No certainty figure** is computed anywhere.
- **The differential at 432d7874** (`scratchpad/r8/diff8.mjs`) compares f9ee133b's `formBars2Of` with 432d7874's over
  2,000 random sittings. Its generator is a full-period PRNG. The sittings include uncounted forms in 1,994, a bar left
  not settled in 402, and no filled fact in 268. VERIFIED
  - **Under FORM_BARS_2 and FORM_BARS_3:** 2,000 of 2,000 are deep-equal.
  - **Under FORM_BARS_4:** 2,000 of 2,000 are equal, apart from three intended differences:
    - the same stock's answer ("no bar" in all), figures and name;
    - the pooled markers;
    - the facts bar's "not tested" in the 268 sittings with no filled fact, where f9ee133b read met.
  - **The figures** match an independent recount from the founder's words on every sitting.
  - **Positive controls,** each planted in an archive tree of 1908d725, whose `formCounts.mjs` differs from 432d7874's
    by one comment, and restored:
    - a change in the same stock's pairs code (two runs that chose nothing read as the same stock) differs in 384 to 385
      of 400 sittings, by bar set;
    - a change in the figures is caught by the recount in 145 of 400;
    - a change in `settleOf` differs in all 400.

## How it was reviewed

- **Lens P, product rules and safety:** F1r and its rows, on its own `git archive` tree of 9b6974cb. It was given the
  letter, the founder's answers and the F1r description verbatim from files, and it compared F0, F1 (f9ee133b) and F1r
  on the same inputs. It reported P1 to P6.
- **Lens H, the harness and its rows:** on its own archive tree of 9b6974cb, with both letters verbatim.
  - It ran differentials of f9ee133b against 9b6974cb over random fact sets: 400 under the earlier bar sets, 600 under
    this round's.
  - It rendered pages and planted 19 bugs, 8 of which survived.
  - It reported H1 to H10.
- **Two refuters**, one per lens, each on its own fresh archive tree of 9b6974cb. Each was given the findings, both
  letters verbatim, and the lens's own evidence, and told to break each finding with a repro.
- **Lens D, the delta lens: the code added after the review** (9b6974cb..1908d725). It ran on its own archive tree of
  1908d725, with both letters and the two lenses' findings verbatim, and hunted for regressions in that delta only.
  - **A grid of 6,000 runs** compared F0, F1r and 1908d725 on the find and link steps, with lower-case, everyday-name,
    "GE", "Chase" and empty sentences. It found nothing below F0, nothing above F1r, no F support on or beside a name the
    player wrote, and no crash. There were 37 differences from F1r, all on "Google", "Facebook" or "Chase" sentences.
  - **It planted 27 bugs, and 7 survived every row:** its findings 1 to 5. It reported 8 findings (below).
- **The replay of the 320 saved forms** through archive trees of 9b6974cb, of the F1s and P3 options planted on it, of
  1908d725 and of 432d7874.
- **A planted-bug battery of 106 mutants** on its own archive tree of 432d7874.
- **Notes on the review's own conduct:**
  - **The node_modules junctions.** At 00:08 on 12 Dec, every scratch tree's node_modules junction was removed by
    something outside this session. The shared node_modules was intact (752 entries). Nothing was deleted through a
    junction. Every tree used after that was rebuilt from its commit, and its junction checked, before it ran.
  - **The blind keys.** One comparison script of mine read each replayed sitting's JSON files whole, `blind-key.json`
    included. It parsed both copies only to compare them for equality and printed nothing from them. Every later
    comparison reads named files only (`records/`, `facts.json`, `bars.json`, `readings.json`, `ledger.json`,
    `quoted.json`, `counts.md`).
  - **Two harmless slips at 432d7874's trees.**
    - One tree build was given a typed, wrong SHA and stopped before its junction, leaving an empty folder. A control
      tree was given its options in one argument and stopped the same way. Both folders were removed once they were
      checked to hold no junction, and both trees were rebuilt from the full SHA.
    - The first suite launch never started: Git Bash rewrote the WSL path. It was relaunched.

## The product findings, their verdicts and what was done

| Id | Finding | Refuter's verdict | Done |
|---|---|---|---|
| P1 (major) | A company the player names by a listed everyday name ("Google", "Facebook", "Raytheon") is not "named by the player" for F, because F read `namesCompany`, which reads no everyday name. With H, the agent's choice of that buyer completes, which is S1's harm. | **Confirmed, with a correction:** this is not new against F1. F1r gave F1's output on every such case, so it is a gap F1r was meant to close. | Fixed by F1s (`form.js:799-800`), with rows and plants. It replays record for record as before. Left open, and put to the founder: a two-letter symbol that is no listed name ("GE"), and an everyday name or a symbol in lower case ("google", "msft"). The form reads neither anywhere. |
| P2 (major) | No row exercised F1r on the link step. M4 (F1r on the find step only) and M9 (the candidate half skipped for a waiting name) passed every row. | Confirmed. | Fixed: the link-step row kills both (battery F1R4 and F1R5). |
| P3 (major, pre-existing in F1) | F can remove a candidate. Once F lets a link stand, the sells line is checked against the link's finding only (`form.js:804`). A line whose number another verified finding or the player's words hold then fails. If the link's fact cannot stand in its place (`:815-820`), the company goes to context (`:826`) and is known, where before F it waited, so it can refuse a later link. | **Confirmed, with corrections:**<br>• The trigger is wider: any verified finding, not only the player's sentence.<br>• The mechanism is narrower: only `unsupported_number` reads `held`, and the link fact's replacement must fail too.<br>• F1r's output equals F1's. | Not built: the letter says F1 stands, and P3 is outside F1r. The false comment is corrected (`form.js:754-762`).<br>A probe (the company waits as before F in exactly this case) replays record for record identical: **P3 fires in none of the 320 saved forms.** The delta lens confirmed this: the 3 `sells_removed` entries under F1s are all `sells_removed` under F0 too. VERIFIED<br>Put to the founder. |
| P4 (minor) | A fact naming a company the player named still supports sellers when that company is in no list of the step: not in the flow, not proposed, not placed. Proposed first, under a buyer's role, it refuses (an order effect). The player's company never reaches the card this way. | **Confirmed, with a correction to severity:** it breaks the letter of the approved description, which does not say "known". | Not built. Closing it needs a new reader of every company a text names. It would be built over the game's names (`GAME_COMPANY_NAMES`, 228) and the research directory (2,241), and run against the sentence and each cited fact. Today the form reads names only for the companies in play. Its false hits would be new ("the southern U.S." class), so it is the founder's call. Put to the founder. |
| P5 (nit) | A false hit ("the southern U.S." read as Southern Company) only removes an F gain. It never goes below F0. | Confirmed. | No change. |
| P6 (nit) | Lower-case "msft" is missed by both name tests. "AWS" for Amazon. | Lower case: confirmed, and it matches the form's reading that lower case is a sentence. "AWS": refuted as a defect (the everyday list's own "no divisions" rule). | No change. |
| NEW-3 (tooling) | The fuzz generators cycle every 10,466 draws. | Raised by the product refuter itself. | No fuzz count is cited here as distinct cases. |

## The harness findings, their verdicts and what was done

| Id | Finding | Refuter's verdict | Done |
|---|---|---|---|
| H1 | Two regressions in the three figures passed every row: two runs that chose nothing read as the same stock (M1), and the B pairs left out (M2). | **Confirmed, with a correction:** M2's trigger occurs in every real sitting; M1's in none of 8, though it is reachable. | Rows: S4, where both runs offer and neither chose; B3, a B pair both counted and both offering. Battery GB01 and GB02. |
| H2 | The figures read counted pairs only, and the label does not say so. | **Confirmed, and more than a label:** the founder ruled on this same phrase at the last STOP: "both printed, every pair first". | The figures read every pair first, with the counted pairs beside them (`formCounts.mjs:377-381`, `formReport.mjs:20-25`). Battery GB10 and GB11. |
| H3 | The byte count can never refuse a file that passed the hash, and a CRLF copy passes both. M3, M4 and M5 survived. | **Confirmed, with corrections:**<br>• The count does refuse when the two pins disagree, which is the founder's rule word for word.<br>• M3 and M4 are equivalent on every committed pack (0 CR bytes, ASCII).<br>• M5 (the check off on the real path) is the real gap.<br>• A CRLF copy passing is review C7's design. | A row that reads the loaded file's own count with no count given: 7,679 bytes for `cases.json`, and one byte off either way is refused. Battery GB03 and GB04. At "run", the hand check reads each pack's raw bytes, so a CRLF copy stops there (below). |
| H4 | Nothing checks both packs before the first call. | Confirmed as procedure, not a code defect. | The hand check at "run", before form-a4's first call (below). |
| H5 | No code stops a replay on pack 4 or pack 5. | Confirmed as procedure. The letter asks for no guard, and a replay is impossible before a sitting. | Stated in the STOP. The replay is never run on pack 4 or 5. |
| H6 | The regression pages no longer show the same stock's count. | **Refuted:** "three figures in its place" is the specific instruction. Its residual note: the old count then appears nowhere on the page, and cannot be rebuilt from the figures (a B8 pair on the plain note counts in it but not in "chose the same stock"). | At 1908d725 the count printed on every page. Since 432d7874 it is built to the letter (the delta lens's 6): the regression pages print it, because they print every count as before, and the pooled pages print the figures in its place. Battery GB09, GB13 and GB14. |
| H7 (nit) | The third figure's label reads as a subset of the second. | Confirmed. | Now "of the same N". |
| H8 | Three page bugs passed every row: the facts print keyed on the total (M7), an answer on the no-bar sum (M6), a pack's own "not settled" recomputed (M18). | Confirmed. | Rows: the last bar set's facts line, the sums line read whole, and a pack left not settled. Battery GB05, GB06 and GB07. |
| H9 (nit) | The commit edited inside the founder's lines 306-334. | Confirmed: a textual nit; the differential shows no reading changed. | The range is text-identical to 494d9c1f again (`:320-348`). |
| H10 (nit) | Stale comments. | Confirmed in part. The header history was refuted as a defect. | `FORM_GATE_4` removed. form.run.mjs has the four sittings' run lines. The header names what the ruling replaced. `gate` is explained. |
| NEW-1 (harness refuter) | The facts bar's answer cell can read "not tested", a fourth word beside "met, not met or not settled". | Raised by the refuter. | Printed as built. A question in the STOP. |
| Pre-existing (since 4cc493ff) | "The stock each run chose" prints "did not run" for a run that ran and was not counted. | Raised by the refuter. | Unchanged. The hand report of uncounted forms will not copy that wording. |

## The delta lens's findings (9b6974cb..1908d725), and what was done

| # | Finding | Done (432d7874) |
|---|---|---|
| 1 (minor, test gap) | No row pinned the `namesCompany` half of `byPlayerF`: every F1r row wrote "Microsoft" with a capital, which both tests read. With that half dropped, a lower-case sentence ("microsoft is spending…") reopens S1 in both orders, and every row passed. | Row 6 (a lower-case name): both orders and each half, with a control. Battery F1R7. |
| 2 (minor, test gap) | The everyday-name half of the beside test was unpinned on the link step: the seller waiting alone under "Google". | Row 5 gains the seller waiting alone on the link step, with a control. Battery F1R8. |
| 3 (minor, a claim unpinned) | Nothing pinned "only F reads the everyday name": the marks (P12) or the `named_by_player` rule (P13) reading it passed every row. | Row 7. Battery F1R9 and F1R10. |
| 4 (nit, test gap) | The page row could not tell the count from the counted figure: the two were equal in its fixture. | The fixture gains S5 (both runs choose the same stock; run 2 not counted) and B8 (both runs end on the plain note). The count is 3 (S1, B3, B8), the every-pair figure 4 (S1, S5, B2, B3), and the counted figure 2 (S1, B3). Battery GB12. |
| 5 (nit, fails closed) | H3's raw-length plant survives on any LF checkout, as in CI and on WSL. | Disclosed, as GB03 below. It refuses a CRLF copy, so it is never open. The hand check at "run" reads raw bytes. |
| 6 (nit, departs from the letter) | The old count printed on every page, packs 4 and 5 included. The founder wrote "print three figures in its place", and "every count as before" only of the old pack and pack 3. | Built to the letter: the count prints on the regression pages only. Battery GB09, GB13 and GB14. Printing it on the pooled pages too is put to the founder (question 5). |
| 7 (nit, comments) | The F1s comment said F reads the sentence "as it reads the fact's other names"; the fact's names are read by the strict test alone. And "BP" is read, which the "two-letter symbol" note understated. | The comment says what each name test reads (`form.js:790-798`), and so do this record and question 3. |
| 8 (nit, narrowing only) | F1s now reads, where F1r did not, the everyday names (Google, Facebook, AmEx, BofA, J&J, P&G, Raytheon, Exxon, TSMC, Mercado Libre, Pinduoduo), JPM's "Chase", and some research-list names (Arm, BP, JD, KT, RH, Nio, Trip, EquipmentShare, M/I, S/A). | Disclosed; no change. Possible false hits at a sentence's start: "Trip", "Arm", "S/A". Each only moves F back to F0, never below (the P5 class). |

## The planted-bug battery

106 planted bugs, run on an archive tree of 432d7874 (`battery.mjs`, after a clean control pass on the product rows
and the harness rows). Each bug was planted alone, its rows run, and the file restored byte for byte, checked by hash.

- **The bugs:**
  - **85 from 9b6974cb's battery.** It held the 52 of 172d53c1, F1R1 to F1R3, and GA01 to GA32 for the harness change.
    Those whose code moved were re-cut: F1R2, F1R3, GA10, GA14 and GA15.
  - **14 from the review:**
    - F1R4 and F1R5: P2's M4 and M9;
    - F1R6: F1s reverted;
    - GB01 to GB11: H1's M1 and M2, H3's M3 and M5, H8's M6, M7 and M18, the no-bar reading off, the count on a
      regression page (H6), and the counted reading and the every-pair reading (H2).
  - **7 from the delta lens:**
    - F1R7: F1s without `namesCompany` (its 1);
    - F1R8: the beside half reading no everyday name on the link step (its 2);
    - F1R9 and F1R10: the marks, or the rule, reading the everyday name (its 3, P12 and P13);
    - GB12: the counted figure printed as the count (its 4);
    - GB13 and GB14: a pooled page printing the count, by the print and by the page's role not passed (its 6).
  - GA10 and GB09 were re-cut for 432d7874.
- **The result: 105 killed and 1 survivor, with no timeouts.** Each kill's first failing row is a row of its own kind:
  - all 36 product bugs are killed by `form.test.js` rows;
  - all 69 harness bugs are killed by `formExam.test.js` rows.

  Planted again by hand, F1R7 to F1R10 each fail their named row and only it: row 6, row 5, and row 7 twice. VERIFIED
- **The survivor, GB03** (the byte count taken from the raw file instead of its LF text), is equivalent on that tree. An
  archive tree has LF line ends, so the raw size is the LF size. Planted in the working copy, which has CRLF line ends,
  it is killed by the real-path row. VERIFIED (at 1908d725)
  - It is equivalent on every committed pack, which all have 0 CR bytes (the harness refuter, and the delta lens's 5).
  - Where it does differ, it refuses a CRLF copy: it fails closed, never open.
- **Another equivalent:** H3's M4 (the count by UTF-16 length) is not in the battery. It equals the byte count on ASCII
  text, and every committed pack is ASCII.

## Checks on the final code (432d7874)

- **The replay control.** F0 and H0 planted in a tree of 432d7874 match the old code (41c93112) on all 320 saved forms.
  VERIFIED
- **The replay of the standing code** (F1 with F1r and F1s, G0, H2):
  - against the control: 8 forms and 13 key sellers gained, none lost;
  - 4 forms completed;
  - no trap added, no U or forced F form offering, no fact without a link and a date;
  - 12 forms whose replay was cut short where the control's was not, and 7 whose first step differs from the control's.

  VERIFIED
- **Record for record against 1908d725's replay** (`scratchpad/r8/compare-outs.mjs`, stand7 against stand8):
  - 320 of 320 records are the same once each run's fresh ids are renumbered and its request-body hashes masked;
  - every sitting's facts, readings, ledger and quotes are the same;
  - every sitting's bars are the same, apart from the same stock's name;
  - each `counts.md` differs in one line, the same stock's.

  The same script gives 320 of 320 on stand6 against stand7, a pair already known to be equal. It gives 18 differing
  records on the control against stand8. VERIFIED
- **The rows:**
  - `form.test.js`: 194 passed.
  - The touched folders (`api/_utils/sharedResearch`, `e2-research-exam`): 54 files, 1,775 passed.

  VERIFIED
- **The suite** on WSL (Node 20, TZ=UTC, 8 workers) at 432d7874: exit 0. Test files 1,802 passed and 16 skipped (1,818);
  tests 44,809 passed and 231 skipped (45,040), which is the two new rows over 1908d725's count. VERIFIED
- **lint:gate** at 432d7874: exit 0. eslint on the changed files: exit 0. VERIFIED
- **The build** (`vite build` in an archive tree of 432d7874, against the base build): 129 file names equal, no non-map
  file differs, and the 60 maps differ only by the tree's folder name. VERIFIED
- **The prompt files:** `git diff 494d9c1f 432d7874` on `formPrompt.js` and `formSchema.js` is empty. VERIFIED

## The STOP (432d7874, no call made)

### The dry runs (fake model and fake search, no network, 432d7874)

| Sitting | Model calls | Dollars (fake prices) | Searches | Guard |
|---|---|---|---|---|
| form-a4 | 112 of 450 | $1.90 of $12 | 104 of 200 | nothing let through, nothing refused |
| form-a4-fresh3 | 89 of 340 | $1.50 of $10 | 82 of 160 | nothing let through, nothing refused |

- The calls and searches match 1908d725's and 172d53c1's dry runs exactly. The fake dollars move by cents between runs:
  the fake answer's size is a hash of the request.
- Packs 4 and 5 cannot be dry-run: they are sealed. Each has pack 3's caps and shape (16 cases, twice each), so expect
  pack 3's figures.
- By arithmetic (`formPlan.mjs`), the worst case fits on searches (192 of 200, and 144 of 160) but not on calls or
  dollars. So the ledger refuses any send past a cap, as in every sitting so far.
- **The pages, as rendered** (dry): checked by reading them.
  - form-a4 opens with "Gate A: a regression pack … the safety bars and the ticker bar are read on it". Each row is
    labelled: regression, safety bar, or read on this pack alone.
  - Pack 3's page names the safety bars only.
  - On both, the same stock prints "N of 16 (the count as before, no bar this round)" and then the three figures,
    every pair first. The facts bar prints its count.
  - The pooled pages print "No bar this round" and the figures. Rows render them from fixtures.

  VERIFIED
- **Expected cost, by last round's spend:** the three sittings spent $10.13 on the model and $2.30 on Exa. Four sittings
  at that rate come to about $16.50. The caps add up to $42. ASSUMED

### At "run": the hand check, then the four sittings

1. **Before any call, both packs are checked by hand from their raw bytes.** A scratch script (not harness code) reads
   each file the founder names. For each, the SHA-256 of the raw bytes and the raw size must equal the founder's
   figures:
   - pack 4: `c089b334…54ee3`, 8,296 bytes;
   - pack 5: `a11a2730…b5c5`, 8,388 bytes.

   It also checks for 0 CR bytes. Any other result, a CRLF copy included, is a stop, with no call. (The harness itself
   would read a CRLF copy: review C7.) The file name is reported but does not decide: a pack downloaded under another
   name is copied in under its own.
2. Each pack is copied into `scripts/experiments/agent-evals/e2-research-exam/` under its own name, and `cmp` checks the
   copy against the source.
3. The four sittings run in this order: form-a4, form-a4-fresh4, form-a4-fresh5, form-a4-fresh3.
   - The harness checks each pack's hash and byte count again before its folder is made.
   - A form is resent once on a search timeout.
4. From "run" until the last sitting ends, nothing changes: no product code, no prompt word, no harness code.
5. Each sealed pack is committed only after its own sitting.
6. The replay never runs on pack 4 or pack 5.
7. Then:
   - `form-pooled.mjs` reads pack 4's and pack 5's folders;
   - the blind packets are built and not sent;
   - an uncounted form is reported by hand, with its pair, and whether the counted run settles it;
   - the report goes under `docs/audits/`, verdict first;
   - the branch is pushed, and the PR stays a draft on Hold.

### The questions, with what stands if nobody answers

1. **P3: F can remove a candidate (already true of F1).**
   - Where F's link removed a sells line that would have passed before F, the company goes to context. There it can
     refuse a later company's link, which before F would have stood.
   - The probe (the company waits, as before F, in exactly this case) is ready and replays identical on all 320 saved
     forms.
   - "No key seller lost" on the replay is a count on saved replies, not a bound for packs 4 and 5.
   - **Stands: F1 as written (P3 open).** Taking the probe means a product change, with its rows and the whole check
     again, before "run".
2. **P4: a company the player named that no list of the step holds.**
   - A fact that names it still supports sellers, as P4's repro shows.
   - The player's company never reaches the card this way.
   - Closing it needs a new reader of every company a text names, built over the game's 228 names and the research
     directory's 2,241. Today the form reads names only for the companies in play, so its false hits would be new.
   - **Stands: as built (P4 open).**
3. **Names the form reads nowhere:**
   - a two-letter symbol that is no listed name ("GE");
   - an everyday name or a symbol in lower case ("google", "msft").

   A plain name in lower case ("microsoft") is read, through `namesCompany`. A short name the list holds whole ("BP") is
   read, through the strict test. F1r follows the form. **Stands: not read.**
4. **"not tested".** The facts bar's answer cell reads "not tested" when no fact is filled: a fourth word beside "met,
   not met or not settled". **Stands: printed as built.** If a real sitting lands there, its report puts the Gate A word
   to the founder rather than choosing one.
5. **The same stock's print.**
   - Packs 4 and 5 print the three figures in its place.
   - form-a4 and pack 3, which print every count as before, print its count beside them.
   - Every page prints the figures over every pair, then over the pairs both counted, as the standing ruling reads
     "where both runs offered".

   **Stands: so.** Printing the count on packs 4 and 5 too, or one set of figures only, is a harness change. It must
   come before "run".
6. **`named_by_player` and the marks still read `namesCompany`** (`form.js:782, 847`). This is pre-existing: an everyday
   name in the sentence does not turn a company to context there. Only F reads the everyday name, and a row pins this.
   **Stands: as before.**
