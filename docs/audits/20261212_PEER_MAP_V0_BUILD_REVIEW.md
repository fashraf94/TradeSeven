# The peer map, first version (beta task 1.4): the build's review

Date: 12 Dec 2026 (US Central). Branch `claude/peer-map-v0`, cut from `main` @ `4e40d93b` (#1177 merged; main has not
moved since). Three founder messages bind it:
- the build prompt of 12 Dec 2026, "Build prompt: the peer map, first version (beta task 1.4)";
- the reply to its Phase 0 STOP, "Go, defaults";
- the message after the review, the same evening: one fix before merge, and a ruling on the four readings (the
  section after the batteries).

The defaults that reply accepted:
- the operator rows make no peer;
- the Wal-Mart former name lives in the build script only;
- the merge goes in `settleFormStep`, and `checkFormTurn` widens the earnings list.

The commits:
- `53db5a63`: the prompt pins, taken on main before any change (rule 3);
- `a7b8ed97`: the record: the connections file, its build script and the generated map;
- `98d82737`: the reader, and map peers on the final form;
- `ffebc7b8`: the import census, read once at collection time (inside a row it ran past the 5-second row timeout on
  a cold cache);
- `cf0dcfd3`: the review's fixes;
- `f6ce0ce2`: the fix-round lens's fixes, and rows for what the first planted-bug battery left alive;
- this record (`a8b665f9`, `58492753`).

After the founder read the review:
- `9e67311a`: a map peer can only move the next check earlier;
- `154e9507`: a row for a map peer the form leaves out;
- `d6ab929f`: the earnings list's comment;
- this record's section on them.

No model call and no search was made, in any test, review or measurement (rule 5).

BUILD_RULES §2 applies: before this record, the branch changes 16 files (5,756 lines added, 21 removed). Each claim
carries a mark:
- VERIFIED: a row, a probe or a command shown here checked it;
- ASSUMED: it was read, not run.

## The verdict first

| | |
|---|---|
| Build | Done: the record, the reader, the merge on the final form, the route's wiring, the tests. |
| Rules 1, 3, 4, 5 | All four hold. VERIFIED. **Rule 1:** the model never sees the map. Differential route rows compare the model's inputs with the map full and empty; one of them seeds a stored name, which is the one channel the review found. **Rule 3:** every prompt line is byte for byte main's (49 SHA-256 pins, every one computed on an archive of main). **Rule 4:** with the switch off, nothing reads the map. Route rows watch every reader function, and an import census backs them. **Rule 5:** no model call or search in any test. |
| Review | 4 lenses, 2 refuters and a fix-round lens. Rated important: A-1 (a bad date refused the whole file), B2-1 (a company both sources found was credited to one), C-1 (a guard gap on the builder's path), D-1 (links with no quote; the refuter found one real case) and F-1 (a map peer's stored name could reach the next prompt). All five are fixed, as are B2-4 and C-3. The rest were nits, readings for the founder, or left as they are with a reason. VERIFIED |
| After the review | The founder asked for one fix: a map peer can only move the next check earlier, as approved at Phase 0 (G-1). Done: every agent peer on the peers field before the merge now counts for the date, even one the cap leaves out. One row rewritten and four added; 5 of 5 planted bugs caught. The four readings are ruled: all stand as built. VERIFIED |
| Planted bugs | Run 2, on `f6ce0ce2`: 92 of 93 caught. The 1 left, C02, cannot be caught by any row: it removes a census pattern that a second census row repeats (below). Run 1, on `cf0dcfd3`: 76 of 83 caught; each bug it missed now has a row, is replaced, or is shown equivalent (C02) (below). Run 3, for the founder's fix: 5 of 5 caught (below). VERIFIED |
| vite build | Main `4e40d93b` and the final code `f6ce0ce2`, each built from an LF `git archive` in trees of the same name and depth: all 66 files outside the source maps are byte for byte the same. Control: one Tailwind token planted in `api/_utils/sharedResearch/peerMap.js` changes the CSS file. The final code after the founder's fix, `d6ab929f`, builds to the same 66 files, byte for byte. VERIFIED |
| lint:gate | `npm run lint:gate` (eslint, gate config, no warnings allowed) exits 0 on `f6ce0ce2`, and on `d6ab929f`. VERIFIED |
| Full suite | Exit 0 on `d6ab929f`, the final code after the founder's fix. The `Test Files` line: 1,810 passed, 16 skipped (1,826). Tests: 45,036 passed, 231 skipped, 0 failed. Run in WSL: Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`, in a private worktree of the shared clone. Before the fix, on `f6ce0ce2`: exit 0, 1,810 files passed, 16 skipped (1,826). VERIFIED |
| Record | 39 links kept. 9 have a listed company at both ends; 8 are pairs (9 rows); 4 pairs give a relation. VERIFIED |
| Measurement | 10 complete forms chose a stock in a pair. 4 of them (CEG: twice on B2, twice on S4) gain Microsoft as a customer. Complete forms with 2 or more peers: 35 before, 36 after. No next check date moves. On the final code: the same rows; the fix's new path is reached by none of these forms (below). VERIFIED |

## How it was reviewed

Each reviewer worked on its own `git archive` extraction of the commit it read, under the session's scratchpad, with
`node_modules` linked and no `.git`. Each was read-only on git and on the branch's worktree. Each was given the build
prompt verbatim from a file, the Phase 0 report, and the founder's question and answer word for word.

- **Lens A, the record and the reader against the connections file** (on `ffebc7b8`): re-derived every pair, quote,
  relation and count from the file with the form's own name helpers.
- **Lens B, the merge and the route's wiring**: traced every path by which a form becomes final, and the route's reads.
- **Lens C, the dark guarantee, the model's blindness and the prompt pin**: ran the goldens and censuses, planted
  readers to test the guards, built the client bundle on the base and the head, and re-ran the pin test on an archive
  of main.
- **Lens D, the Phase 0 report and the prompt's letter against the build, and the measurement**: walked sections 3.1
  to 4 line by line, and re-ran the measurement.
- **Refuter AB and refuter CD**: each re-ran or rebuilt every repro of its two lenses on its own tree and gave a
  verdict per finding.
- **The fix-round lens** (on `cf0dcfd3`): read only the fix commit, to find what the fixes broke or missed.
- **The planted-bug batteries**: each bug planted alone in an archive tree and run against every peer-map test file.
  A bug counts as caught only when vitest exits non-zero and names a failed row. The tree is restored from its original
  bytes after each bug, checked by hash.
  - Run 1, 83 bugs, on `cf0dcfd3`.
  - Run 2, 93 bugs, on `f6ce0ce2`.

## The findings

Severity is the lens's; the verdict is the refuter's (the fix-round lens's findings had no refuter: each fix carries a
row shown to fail without it). In brackets: the battery bug that removes the fix and is caught.

| Id | Severity | Verdict | What it was | What was done |
|---|---|---|---|---|
| A-1 | important (latent) | CONFIRMED | The build script copied form.js's `isCalendarDay` without its NaN guard. An `expires_on` such as `2027-13-01` threw, and the whole file was refused instead of the row being kept and marked. No committed row has one. | The build and the reader call form.js's `isCalendarDay` (rule 7: call, never copy). A row for each bad date shape (B15, B19). |
| A-2 | nit | CONFIRMED | A link named only in an unverified quote was marked `other_not_named`. | It has its own mark, `named_unverified` (B14). |
| A-3 | nit | CONFIRMED, unreachable | The reader's comment on order was wrong. | Reworded: peers come in the order each first appears. |
| A-4 | nit | CONFIRMED | The reader took `2026-13-45` as today. | It calls `isCalendarDay` (R11). |
| A-5 / B2-5 | nit | CONFIRMED | The off-list reason was a second copy of the form's. | One constant, exported by form.js (R12, F22). |
| A-6 / D-2 | reading | CONFIRMED | Rows past their date carried only the date. | `peerMapLinksDueOf(todayEt)` lists every link due today, of any kind, by the peers' own rule. The record stays clock-free, so a rebuild is byte for byte the same (R14, R16). |
| B2-1 / D-3 | important (challenged choice) | CONFIRMED | A company both the map and the agent sourced kept only the map's entry. The agent's went to `dropped` as if left out, and the line credited only the map. | It is one item, the map's, with the agent's own peer beside it (`research`: relation, why, finding). Nothing is dropped. The line says "The peer map and this session's research confirmed X." A map peer whose link is due says so in the line (F02, F03, F04, F14, F15). |
| B2-2 | nit | CONFIRMED | `dropped` held three shapes, one carrying the model's `why`. | An agent peer the cap leaves out is `{ name, symbol, reason, from, findingId }`. The agent's earlier drops are marked as from the research (F07, F08, F10). |
| B2-3 / C-4 | nit, unreachable | CONFIRMED | The map read sat inside the try that turns any throw into the model's `invalid_unparseable`. | It has its own try. A reader that throws leaves the step and the form as with no map, and the throw is logged (T04, T05). |
| B2-4 | real, minor | CONFIRMED, wider | A map peer's name depended on whether the model had written its symbol. One answer could show "Microsoft Corp" in the companies and "Microsoft Corporation" on the peer. | The route reads the map peers' symbols (`peerMapSymbolsOf`) after the model's turn, in the step's one names read (T03, R13, R15, N02). See F-1 for how the names are handed on. |
| C-1 | important (guard gap) | CONFIRMED | The only guard of "the builder's path does not read the map" missed a namespace import and an alias. | A route row drives the builder's open, step and read-back with the form switch on and off, and watches every reader function. The census refuses any use of the reader that is not a call in `stepForm` after the model's turn, and any namespace or second import (T07, T08, T09, T10). |
| C-2 | nit | PARTLY | The census missed backtick specifiers, the connections file, and folders named build or output below the root (none exist today). | All three are read, with a planted row each (C01, C03, C04, T11, T12). |
| C-3 | nit | CONFIRMED | Nothing pinned the failed-search line, the shorter-question line, or find and link on the research list. | 6 more fixtures and 12 more pins, each computed on a `git archive` of main @ `4e40d93b` with the pin file copied in: 49 of 49 pass there and here. Only 4 of the 12 are new texts. The other 8 are the same words as an earlier pin (the focus does not read the search; find and link do not read the list). They still pin their own inputs (P01 to P03, P05). |
| C-5 | noise | CONFIRMED | The exam report printed "Name: " and nothing after it for a map peer. | It prints the map's link sentence; a research peer's line is unchanged (X01). |
| D-1 | important (lens), small (refuter) | PARTLY | 30 links stored no quote. The refuter split them: 25 have no other company, so there is nothing to name (the letter). 4 have an `ORG:` other end, for which the repo has no name helper. 1, Treehouse to Walmart, has a listed other end that its verified quote names. | That one link now keeps the passage that names Walmart (still no pair, so no peer). The 4 `ORG:` links are question 2 below (B12, B13). |
| D-4 | nit | PARTLY | Three comments no longer matched the code. | Reworded. |
| D-5 | reading | PARTLY | "A stock the map holds" counted every ticker in the file (11 forms); Phase 0 counted pair tickers (10). | The measurement names its definition: pair tickers, 10. AMD (one-ended links only) is shown apart. |
| D-6 | nit | CONFIRMED | The measurement read the snapshot pin under the wrong key, so its check never ran. | It reads `marketSnapshot.sha256` and stops on a mismatch. All four sittings pin `1a515446…`. |
| D-7 | reading | CONFIRMED | Things that changed since Phase 0. | Listed below. |
| F-1 | important (rule 1, latent) | (fix-round lens) | The B2-4 fix handed the map peers' stored names to the step's checks on every pass-2 step. A finding that wrote Microsoft in other words, such as "Microsoft Azure", could keep its symbol only because the map had brought in a matching stored name. That changed the record line in the next step's prompt. It needs a stored name that differs from the list's; the existing blindness rows seeded none. | The checks are handed only the names of the step's own companies, exactly as with no map; the map's peers take every name read. One read still serves both. A blindness case seeds the stored name; it fails on `cf0dcfd3` and passes on `f6ce0ce2` (N01, N09). |
| F-2 | nit, as before the fix | (fix-round lens) | An agent peer that the agent's own checks dropped stays in `dropped` when the map puts the same company on the form. | Left as it is: the prompt says the agent's peers are stored as today, and that drop is the agent's. The line still says the map confirmed it. |
| F-3 | nit | (fix-round lens) | The line credited both sources even when they gave different relations. | When they differ, the line says which relation each gives (N03, N04). |
| F-4 | nit | (fix-round lens) | The census skipped dot folders at every depth. | Dot folders are skipped at the root only. There are none below the root today, so this costs nothing (N05). |
| F-5 | nit | (fix-round lens) | Some new pins repeat an earlier pin's text. | The pin file says so; C-3 above gives the count (8 of 12, more than the lens counted). |
| F-6 | nit | (fix-round lens) | The exam's stale-year scan and its report did not read the model's own line on a map peer that the research found too. | Both read it now; the map's sentence is still not scanned (N06, N07, N08). |
| G-1 | important (against the Phase 0 ruling) | (the founder, after the review) | A map peer could move the next check later. The merge ran before the date, and the date read only the merged peers, so an agent peer the cap left out lost its earnings date. The review had found it and left it as it was, with a row pinning it. | Fixed after the review: the date reads the chosen stock, the peers kept, and every agent peer on the field before the merge (NC1 to NC5). See the section after the batteries. |

## What changed since the Phase 0 report

- **The date could move later, not only earlier, until the founder's fix.** Phase 0 said a map peer could only move
  the next check earlier. As first built, map peers went first under the cap of three, so an agent's third peer could
  be left out, and its earnings date no longer counted. The founder asked for the fix after the review (G-1); it is in
  the section after the batteries. VERIFIED
- **The merge function lives in form.js** (`peersWithMapOf`), called from `settleFormStep` as ruled. Phase 0's file
  list put it in the reader. form.js may not import the map (the census checks this), so the route hands the reader's
  answer in. VERIFIED
- **The route reads the map** after the model's turn on each pass-2 step. The route was not in Phase 0's file list.
  Since the review it also reads the map peers' symbols, so their names are the session's. VERIFIED
- **The build script is `scripts/peer-map/build-peer-map.mjs`**, as Phase 0's verdict row said (its detailed list said
  `scripts/`). VERIFIED
- **`.gitattributes` got two rules**: the connections file and the generated module are both LF, which `--check`
  needs. VERIFIED
- **The relation table names two role pairs Phase 0's table did not use.** One is `buyer>supplier`: the ruled pair,
  written from its other end. The other is `competitor>competitor`: each company is the other's competitor. No row of
  rev 1.1 uses either. The second is question 1 below. VERIFIED
- **HPE is never returned apart.** Phase 0 said HPE, GLW and MKC are returned apart on a game list. Under decision 1,
  HPE's row makes no peer at all, so only GLW and MKC are. VERIFIED

## The measurement (section 4)

Method: the script `measure.mjs` stays outside the repo, in the session's scratchpad.
- It reads the 208 records of the four 12 Dec sittings (form-a4, -fresh3, -fresh4, -fresh5). It sets aside
  `F3-r1.first-try.json`, as the founder ruled. It makes no call.
- It takes each form that reached its last step: 113, of which 104 are complete and 9 incomplete. The other 95 never
  reached it, so the merge would never run for them.
- For each, it reads the map for the chosen stock, on the form's own list and on its own day (12 Dec for all). It
  applies the same `peersWithMapOf` the route calls.
- It recomputes the next check date with the earnings dates of the saved market snapshot. The snapshot's SHA-256,
  `1a515446…`, equals the pin in all four sittings' `modes.json`. VERIFIED

Control: the stored next check dates, recomputed from the agent's peers alone, match on all 111 forms that have a
next-check line. QCOM and GILD, both incomplete, have none. VERIFIED

It was run on the final code (`f6ce0ce2`) and gave the same rows as on `cf0dcfd3` (rows SHA-256 `dd8c537c…`). That is
expected, not a sign that something did not run: this round changed only the route, which the measurement does not
use, and the line for a company both sources found, which no saved form has. VERIFIED

| What | Count | Mark |
|---|---|---|
| Records read | 208. 113 reached their last step: 104 complete, 9 incomplete | VERIFIED |
| Complete forms whose chosen stock is in a pair (10 tickers: AVGO, CEG, GIS, GLW, HPE, META, MKC, MSFT, NVDA, WMT) | 10 | VERIFIED |
| ... of which gain a map peer | 4: CEG on B2-r1, B2-r2, S4-r1 and S4-r2. Each gains Microsoft as a customer, from the link `ai-data-center-electricity/CEG/power-crane-ppa` | VERIFIED |
| ... of which gain none | 6. NVDA twice (B1) and AVGO twice (B5): their pairs are the operator rows, which make no peer (decision 1). META twice (S7 on fresh3): its one peer, Corning, is not on that form's game list, so it is recorded in `dropped` as off the list | VERIFIED |
| Complete forms that chose a stock in the file but in no pair | 1: AMD (fresh3, B2-r1), which is in one-ended links only, so it gets no peer. Counting every ticker in the file (18), the figure would be 11 | VERIFIED |
| Complete forms with 2 or more peers | 35 before, 36 after. S4-r1 and S4-r2 had 2 already; B2-r1 goes from 2 to 3; B2-r2 goes from 1 to 2 | VERIFIED |
| Next check dates that move | 0. Microsoft's next earnings date in the snapshot is later than every date these forms already had | VERIFIED |
| A company both the map and the agent sourced | 0 in the saved forms | VERIFIED |
| Links past their date on 12 Dec 2026 | 6, none of them a pair: AAON (6 Feb 2026), AVGO's FY26 Q3 revenue row (2 Dec 2026), Kroger's two rows (11 Dec 2026), Treehouse's two rows (14 Mar 2026) | VERIFIED |
| Links that expire before 16 Jan 2027 | 20, all on 8 Jan 2027. They include 7 of the 9 pair rows: all but GIS→WMT (1 Aug 2027) and MKC→WMT (22 Feb 2027) | VERIFIED |
| Links with no expiry | 0 | VERIFIED |

## For the founder: four readings, ruled: all stand as built

The founder's message after the review, 12 Dec 2026: "The four readings at the end of your review all stand as
built." What each reading below says stands is therefore the rule.

1. **The competitor pair** (`competitor>competitor`). Rev 1.1 has no row with it. The prompt names the form's three
   relations; Phase 0's table ruled only the supplier and buyer pair. What stands (ruled, as built): two companies the
   file calls competitors become competitor peers of each other. If that is not wanted, the change is one line of the build
   script plus one row.
2. **The four links whose other end is a private company**: Ecolab to CoolIT, Vertiv to US Signal, AEP to AEP Ohio,
   and Investindustrial to Treehouse. The repo has no name helper for a company that is on no list, so the build
   cannot check that a passage names it. What stands (ruled, as built): they store no naming passage. Either way they make no peer,
   since a private company cannot be one.
3. **Rows past their date.** Section 3.1 asks that rows past their date be marked. What stands (ruled, as built): the mark is made when
   read, by one rule. The record stores each row's date, and the reader marks a peer's link `dueForRecheck` against
   today. Since the review, `peerMapLinksDueOf(today)` also lists every link due, of any kind. The record itself carries
   no mark: it would then depend on the day it was built, and `--check` would fail the next day.
4. **What a link without a pair stores.** Section 3.1 says each link keeps "the quote that names the other company with
   its source address and public date". 29 of the 39 links store no quote, address or date. For the 25 with no other
   company, that is the letter: there is nothing to name. The 4 `ORG:` links are question 2. The row's own
   `source_url` and `first_public_date` are not kept on their own. What stands (ruled, as built): a link keeps an address and a date only
   with a quote that names the other company. Later tasks that need a one-ended row's own source would read the
   connections file.

## Left as it is, and why

- **The operator rows make no peer** (decision 1). NVDA's and AVGO's forms gain nothing from them.
- **A form that fails out gets no map peers.** The merge sits where a form becomes final with its fields read; a form
  that stops on an error never reaches it.
- **The map is read on every pass-2 step**, not only the last. It is a pure read of a module in memory and costs
  nothing. Its names reach only the map's own peers (F-1), and its peers join only the final form. Reading it on the
  final step alone would need the route to know beforehand which step is final, which it does not.
- **A stored form's `dueForRecheck` is a snapshot** of the day the form became final: a form read a month later still
  says what was true that day. The reader's mark on a link is always today's.
- **F-2** (above).
- **The measurement script stays outside the repo**, in the session's scratchpad. It reads saved exam forms that are not
  in the repo, and section 4 asks only for its results.
- **Out of scope, reported only:** `MKC` and `MKC-V` share one name in `api/_utils/researchDirectory.js` (lines 1320
  and 1321). A search for McCormick by name on the research list therefore finds two and settles on neither. The map
  reaches McCormick by its symbol, so the map is not affected. VERIFIED

## The planted-bug batteries

Each bug was planted alone in an LF archive of the commit (no `.git`, `node_modules` linked). Before any run, every
bug's text was checked to occur exactly once in its file, so none could be skipped unnoticed. Each run began with a
clean run of every test file it uses:
- run 1: 375 rows, 0 failed;
- run 2: 383 rows, 0 failed.

What the bugs cover, by group:
- **B**, the build script (19): the invisible-character strip, the verified-only rule, the former name,
  `supporting_claims`, the relation table and its direction, the source hash, passage order, one-ended links, the new
  marks, dates, the id and same-company checks, and the escaper for invisible whitespace;
- **R**, the reader (17): the expiry boundary (`>`, never `>=`), a link with no date, the pair, verified and relation
  checks, the off-list split, which link wins and why, the list and today checks, the shared off-list wording, the
  symbols function, the due-links function, names;
- **F**, the merge (25): order, cap, no company twice and the research mark, the line, the shapes in `dropped`, the
  reason and state, placement (before the price-close reopen, after the next check date, removed), the earnings list,
  `FORM_COMPLETE_NEEDS_PEERS`, and the evidence fields;
- **T**, the route (13): pass 1, before the model's turn, the names read, each throw path, the session's list, the
  builder's path (a bare call, a namespace import, an alias), before the switch, a prompt module importing the
  reader, a `src/` file importing the connections file;
- **C**, the census (4); **P**, the prompt words and `FORM_WORDS_VERSION` (5); **X**, the exam report (1);
- **N**, this round's fixes (9).

Run 1 (83 bugs, `cf0dcfd3`): 76 caught, 6 not caught, 1 crashed. Each one, and what was done:
- **B04** (the former name used for every company) and **B18** (no same-company check): every row of rev 1.1 behaves
  the same under each bug. Two rows now plant a row each would get wrong. Caught in run 2.
- **F20** (a peer off the list added to the earnings read): no row held such a peer at that step. A route row now does.
  Caught in run 2.
- **T01** (the map read on pass 1 too): a pass-1 step has no chosen stock, so the bug only throws and logs inside the
  map's own try. A pass-1 row now expects no map call and no log. Caught in run 2, with T01b (read on every step).
- **T06**: my own error. Both arms of the planted line were the same, so it planted nothing. Replaced by T06b (the game
  list on a research session), which a new research-list row catches.
- **T12** crashed: it planted the import in `vite.config.js`, which vitest itself loads. Moved to
  `src/constants/sharedResearch.js`; caught in run 2.
- **C02** (the `connections_rev` pattern removed from the record census): equivalent. The source-file census row
  flags any mention of the connections file in any non-test file except the two allowed to name it: the build script
  and the module it writes. So it catches every case C02 lets through but one: either of those two importing the
  file by a path without `peer-map/` in it.
  - For the build script that changes nothing: it is the file's one allowed reader either way.
  - The module is generated, and `--check` compares it byte for byte with what the script writes, so a hand-added
    import fails that check.

  Not caught in run 2 either, as expected.

Run 2 (93 bugs, `f6ce0ce2`): 92 caught, 1 not caught (C02, above), 0 crashed. This run held run 1's bugs with
stale text re-cut (T03, F15, C03, X01, T12), T06 replaced, and the N group.

## After the founder's review: the next check never moves later

The founder's message after the review (12 Dec 2026) asked for one fix before merge, with no model call and no prompt
word change. Its fix, in its words:

> Fix: nextCheckOf's symbols are the chosen stock, the merged peers, and every agent peer that was in the peers field
> before the merge. Not the agent peers the model step's own cap dropped earlier: they never counted, and the date with
> no map must stay byte for byte what it is today.

The same message ruled the four readings (above), and said the branch waits for task 1.3's wider-list sitting: it is
not merged before then.

What was done (`9e67311a`):
- `nextCheckSymbolsOf` in form.js gives the date's symbols: the chosen stock, the peers the form keeps, then every
  agent peer on the field before the merge that the cap left out. `settleFormStep` keeps the field's items from before
  the merge and calls it.
- An agent peer the model step's own cap dropped is in `dropped` before the merge, not in the items, so it never counts.
- With no map the merge does not run, so the agent's peers are the peers kept and nothing is appended: the symbols, and
  the date, are today's.
- A map peer the form leaves out never counts. One off the list is not even read; one the cap leaves out is read and
  not used.
- A peer the cap leaves out is in `dropped` with its name. When its report sets the date, the form names the company.
  The next check stores symbols, as before.

Rows, in `form.peerMap.test.js`:
- the row that pinned "the check can move later" now pins "never later than without the map". It covers 32 cases: 7
  sets of earnings dates and a failed read, each with 3, 2, 1 or no agent peers. The sweep reaches both the same date
  and an earlier one;
- the capped-out peer sets the date. Deere is left out when Microsoft joins, and it reports first, so the date is
  Deere's. Deere is in `dropped` with its name, and every company the next check names is one the form names;
- the model step's own earlier drop never counts, with the map or without it, while an agent peer that the cap leaves
  out after the merge does;
- a map peer the form leaves out never counts: Corning, off Meta's game list;
- with no map, the next check equals `nextCheckOf` of the chosen stock and the agent's peers, field for field.

The first four fail on `58492753` and pass on `9e67311a`. The fifth passes on both: it is there for NC5, below.
VERIFIED

Run 3 of the planted bugs, on an LF archive of `9e67311a` with the fifth row copied in: 4 test files, 256 rows, 0
failed before any bug.
- **NC1**, the old behaviour (the agent's peers from before the merge not passed): caught.
- **NC2**, the agent's peers read after the merge: caught.
- **NC3**, the model step's earlier drops counted too: caught.
- **NC4**, every agent peer appended, kept ones twice: caught.
- **NC5**, the map's own left-out peers counted too: the first four rows did not catch it. The fifth row (`154e9507`)
  was added for it, and it is caught.

5 of 5 caught. VERIFIED

The measurement on the final code gave the same rows as before (SHA-256 `dd8c537c…`): 0 next check dates move, and the
control matches on 111 of 111. That is expected, and it is not evidence for the fix. The script counts the forms
whose date symbols include an agent peer the cap left out: there are none. The four CEG forms had 2, 1, 2 and 2 agent
peers, so Microsoft never pushed one out. The evidence for the fix is the rows and the planted bugs above. VERIFIED

## Checks run

After the founder's fix, on `d6ab929f`, the final code. Times are US Central, 12 Dec 2026.

- **Main**: `origin/main` re-fetched at about 7:15 PM was still `4e40d93b`, so there was nothing to merge. VERIFIED
- **Targeted tests on Windows**, the same four folders as below: 75 files, 2,354 rows, all passed. VERIFIED
- **`npm run lint:gate`**: exit 0. VERIFIED
- **vite build** from LF archives of `d6ab929f` and of the commit that adds this section: each one's 66 files outside
  the source maps are byte for byte those of the last build before the fix, which matched main's. VERIFIED
- **The full suite**: run once, 7:17 to 7:24 PM (421 s), in WSL Ubuntu: Node 20.20.2, `TZ=UTC`, `--maxWorkers=8`, under
  `flock /tmp/pd-suite.lock`, in a fresh private worktree of `~/pd-ci` whose installed lockfile matches main's
  (`6d012970…`). Exit 0; `Test Files  1810 passed | 16 skipped (1826)`;
  `Tests  45036 passed | 231 skipped (45267)`; 0 failed. That is 4 tests more than before the fix: the four added
  rows. VERIFIED

Before the fix, all on `f6ce0ce2` unless said otherwise:

- **Main**: `origin/main` re-fetched at about 6:10 PM was still `4e40d93b`, the branch's base, so there was nothing to
  merge. VERIFIED
- **Targeted tests on Windows**, every file under `api/_utils/sharedResearch/`, `api/forge/shared-research*`,
  `scripts/peer-map/` and `scripts/experiments/agent-evals/`: 75 files, 2,350 rows, all passed. VERIFIED
- **The prompt pin on main**: on a `git archive` of `4e40d93b` with only the pin file copied in, 49 of 49 pass. The
  builder checked this, and the fix-round lens checked it again on its own archive. That lens also planted a changed
  line in main's copy, and only the matching pin turned red. VERIFIED
- **The blindness fix (F-1)**: its route case fails on `cf0dcfd3`'s route, byte for byte, at the comparison of the
  model's inputs, and passes on `f6ce0ce2`. VERIFIED
- **`npm run lint:gate`**: exit 0. VERIFIED
- **vite build**: the comparison and control in the verdict table. The pushed head adds only this record, which
  Tailwind does not read (`src/index.css` has `@source not "../docs"`). It was built again from an LF archive of the
  pushed head before the push: its 66 files outside the source maps are byte for byte those of `f6ce0ce2`'s build. VERIFIED
- **The full suite**: run once, 6:14 to 6:23 PM (516 s), on `f6ce0ce2`, in WSL Ubuntu: Node 20.20.2 (CI's version), `TZ=UTC`, `--maxWorkers=8`, under `flock /tmp/pd-suite.lock`, in a private worktree of `~/pd-ci` whose installed lockfile matches main's (`6d012970…`). Exit 0; `Test Files  1810 passed | 16 skipped (1826)`; `Tests  45032 passed | 231 skipped (45263)`. VERIFIED
- **`npm run test:rules`** (the Firestore rules suite): not run. The branch changes no rules file and nothing under
  `test/rules/`. VERIFIED
- **The measurement**, re-run on `f6ce0ce2`: the same rows as on `cf0dcfd3` (above). VERIFIED
