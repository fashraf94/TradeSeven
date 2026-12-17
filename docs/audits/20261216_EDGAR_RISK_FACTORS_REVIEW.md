# EDGAR risk-factor tracker: cumulative code review (BUILD_RULES §2)

Branch `claude/edgar-risk-factors`, reviewed at commit `4ef44e219cf0992cfd68e75b1656682b8bc83c36` (15 files, 3,034 lines added,
nothing outside `edgar-risk-factors/` and `docs/audits/`). Both review thresholds are met (≥10 files, ≥1,500 lines).
Run report: `docs/audits/20261214_EDGAR_RISK_FACTORS_RUN_REPORT.md`.

## How it was run

| | |
|---|---|
| Lenses | A: Item 1A extractor. B: risk diff, changed figures, what is sent to Claude and how its answer is checked. C: money and state safety (cap, batches, retries, card-to-company mapping, key handling). D: test integrity (mutating; ran last) |
| Refuters | One per lens (RA, RB, RC, RD), each told to knock every finding down with its own repro; verdicts CONFIRMED, CONFIRMED-CORRECTED, REFUTED |
| Agents | 8 (4 lenses, 4 refuters) |
| Isolation | One `git archive` of the commit per agent, path-distinct, under the session scratchpad. Agents read-only on git and the worktree; mutants only in the mutating agents' own trees, restored byte-identically (sha256), suite green after |
| Data | Reviewers read the run's real records and SEC cache read-only, with `EDGAR_OFFLINE=1`. No Claude API call and no SEC request was made by any reviewer |
| Spec | Reviewers judged against the task text verbatim and Flash's rulings verbatim, not a paraphrase |
| `vite build` | Run from the worktree: exit 0, built in 1 min 52 s (only the usual chunk-size warning). No app file is touched |
| Tests | 51 offline tests pass on the commit |
| Spend check | The API's batch list (free, read-only) shows exactly the run's six batches since 2026-12-13, request counts 24, 16, 2,000, 366, 1,243 and 501, all succeeded: no untracked batch was billed |

## Results

Finding ids carry an `E` prefix (EA = lens A, EB = lens B, EC = lens C) because bare A1, B1, C1 are already cited
by other reviews in this repo. Commit `315c7ce`'s message used the bare form (B1 = EB1).

Lenses A-C: **31 findings: 15 CONFIRMED, 11 CONFIRMED-CORRECTED, 5 REFUTED.** Lens D: about 40 untested rules; of 12 re-planted
by its refuter, 10 CONFIRMED, 2 CONFIRMED-CORRECTED, 0 REFUTED.

"Cards" = paid cards from the 2026-12-14 run (4,134 in all). Numbers are the refuters' where they corrected the reviewer.

### A: Item 1A extractor (`extract_item1a.py`)

| Id | Finding | Verdict | Effect on the run |
|---|---|---|---|
| EA1 | The Item 1A pick can be a cross-reference sentence or a candidate with no end marker (`:285-298`); the title fallback has a no-end guard, `find_item1a` has none. A repeated page header after Items 1B/1C is a second cause (Entergy) | CONFIRMED-CORRECTED | **38 carded tickers (33 filings) read the wrong section**, 25 severely (≥1.5× the real risk count): AIG, WEC, AMGN, VRTX, GEV, LHX, ETR/ETI-P/ENO/ELC/EMP/EAI, W, BPOP, CE, CSTM. Cards quote outside Item 1A (AIG 5/5, WEC 5/5, VRTX 5/5, ETR 5/5, AMGN 4/5); LHX's card calls old risks 'new'. Only 8 were in the run report's suspect list |
| EA2 | Heading spellings 'Item 1.A.', 'ITEM IA', 'ltem 1A', 'Item lA', bare '1A.', 'TEM 1A', 'Item No. 1A' are not matched; the title fallback reuses the same prefix (`:46`, `:51`) | CONFIRMED | 20 companies have no card that could have had one (ROL, CLX, MIR, BANF, IIPR, ...) |
| EA3 | Title fallback ends early or late: any styled all-caps line without 'risk' ends it (`:316`); no 'Controls and Procedures' end title; an index 'Item 1B' line counts as an end | CONFIRMED | WY: 5 risks instead of ~44, labelled no change, no card. HON, DBD, INTC held back. The other 13 fallback companies were checked start to end and are right |
| EA4 | A cross-reference index ordered by page passes as the section, and the title fallback never runs (`:296-298`, `:519`) | CONFIRMED | EIX: 4 'risks' instead of 21, labelled unchanged, no card |
| EA5 | `drop_summary` misses the common layout (styled summary head, plain bullets, styled category) (`:358-370`) | CONFIRMED | 227 carded companies sent a summary pseudo-risk; 23 cards quote a summary bullet (25 of 1,135 changes), e.g. PLTR |
| EA6 | `_footer_key` masks digits only on lines of ≤ 8 words, so 9-12-word footers survive and are glued into text (`:376`) | CONFIRMED | 19 carded; PNC goes from 14 reworded risks to 11 without them, one of its card's changes rests on a footer-induced difference |
| EA7 | Styled headings split across two lines are never re-joined (`:395`) | CONFIRMED-CORRECTED | About 115 companies (135 carded with ≥2 fragments); mostly label noise (KKR 52 new/60 removed → 41/49); no checked card quotes a fragment |
| EA8 | Run-in mode keeps bullets in headings and drops text before the first lead (`:391`, `:445`, `:452`) | CONFIRMED-CORRECTED | Text loss: INTC only (held). Bullet headings also PRU, TG, cosmetic |
| EA9 | The section title becomes risk 0 when an earlier line wins | CONFIRMED (nit) | 208 carded; 10 low-ranked cards spend a change on introductory boilerplate |
| EA10 | Status labels: by_reference misses 'incorporated into this item by reference'; ties keep the table of contents; General Instruction J omissions read as too_short; misspelled 'Item 1B' | CONFIRMED (nit) | Labels only (WFC, USB, PKBK, ...); 7 companies get a one-sentence pseudo-risk |

### B: diff, figures, payload (`diff_risks.py`, `summarize.py`)

| Id | Finding | Verdict | Effect on the run |
|---|---|---|---|
| EB1 | A per-change cap of 6,000 characters (`summarize.py:33`, `:136-140`), in no spec and not disclosed, trims this year's new sentences before last year's dropped ones even when the payload is far under 60,000 | CONFIRMED | **634 cards lost text that would have fit** (5,930 sentences). NVDA: 41 new sentences in its export-controls risk cut to 1, all 11 H20/H200 sentences unsent, while the payload was 11,428 characters |
| EB2 | At the 60,000 cap, entries are dropped in priority order with figure-only entries last and reworded entries ranked by sentence count; `omitted_changes` is never explained to the model (`:144-147`, `:158-166`) | CONFIRMED | **469 cards had changes left out**; 152 lost every changed figure (CSCO notes $24.8B → $23.0B, PANW distributor concentration 44.2% → 30%, ANET, WELL, BX, COF) |
| EB3 | Two empty bodies give body similarity 1.0, so a weak heading match is labelled unchanged | REFUTED | This is difflib's own result, which the spec prescribes; 10 of the 15 real pairs come from mis-extracted sections (EA1). A spec-gap question, not a code bug |
| EB4 | `changed_figures` looks only in the matched old risk, so a sentence that moved to another risk and changed a figure lands in neither list | CONFIRMED | About 1% of records (CASH total assets, APVO carryforwards, WM, LULU, DBX) |
| EB5 | '$5 million' vs '$5 billion' and '-5%' vs '5%' compare equal; 'percentage points' and spelled numbers are missed (already disclosed); some pairs are not real changes | CONFIRMED-CORRECTED | About 95 of 14,105 pairs are not real changes (most 'reordered' pairs are real roll-forwards); about 40 unchanged entries in about 36 cards were sent only because of them; no card was paid for only because of them |
| EB6 | Boilerplate is decided per filing, so a sentence repeated 2× last year and 3× this year reads as dropped | REFUTED | The spec read literally; a handful of records in samples |
| EB7 | Float error in the length bounds (`diff_risks.py:110-111`): a ratio of exactly 0.8 is reported as new and as dropped | CONFIRMED-CORRECTED (nit) | Both bounds; about 56 sentences in 28 carded records in a 1-in-10 sample |
| EB8 | `evidence_verbatim` is a substring search over the whole message, last year's text included | CONFIRMED-CORRECTED (nit) | 1,643 of 19,508 'verbatim' quotes are only in last year's text, nearly all supporting removed/softened/reorganized; 2 'sharpened' are suspect |
| EB9 | `payload_sha` hashes only the user message, not the prompt or schema | REFUTED | Disclosed departure; the 8 carried cards had no figure entries for the prompt change to act on |
| EB10 | Reworded entries with no new, dropped or figure lines are still sent | REFUTED | Spec-conformant; 657 entries in 486 cards (CAT's card says 'essentially unchanged') |
| EB-ctx | New sentences inside unchanged risks are never sent | REFUTED | Spec-conformant (≥ 0.90 is unchanged); about 90% of records have some |

### C: money and state (`budget.py`, `run_batch.py`, `summarize.py`)

| Id | Finding | Verdict | Reach | Effect on the run |
|---|---|---|---|---|
| EC1 | Collect records a cost before marking the result recorded (`summarize.py:360` vs `:371-372`); an interrupt between them records it again | CONFIRMED-CORRECTED (risk) | Ctrl-C or crash in a window | None; over-counts, cap stays safe |
| EC2 | Nothing marks a company in flight, so `plan`/`submit` again before `collect` re-sends and re-pays the same companies (`run_batch.py:231`, `:272`) | CONFIRMED-CORRECTED (bug) | Ordinary command sequence | None; not live today because every pending company is held |
| EC3 | A failed or timed-out `batches.create` is treated as nothing submitted; SDK 2.21.0 retries creates twice with no idempotency key, so one call can create up to 3 batches, and a submit that exits 0 can leave a billed batch untracked | CONFIRMED (risk) | Connection reset or timeout | None: the batch list shows only the six tracked batches |
| EC4 | The batch id reaches disk via a non-atomic write; an interrupt leaves an orphan reservation or a 0-byte state file that stops every later collect | CONFIRMED (risk) | Ctrl-C | None |
| EC5 | Collect marks a batch done without checking recorded = requests | CONFIRMED (risk) | Narrow (a cleanly cut stream) | None (counts equal in all six) |
| EC6 | `summarize` and `run_sample --summarize` re-buy refused, truncated or even ok cards; a re-diff drops a paid non-ok card | CONFIRMED-CORRECTED | Single-call path; re-diff | None (0 non-ok cards, no single calls) |
| EC7 | Collect writes a card into whatever the record holds now; a re-diff (or a CIK change) between submit and collect pairs a card with other data | CONFIRMED-CORRECTED (bug) | Ordinary (re-diff around an in-flight batch) | None: all 4,126 cards with a stored sha match; the 8 legacy cards rest on their unchanged payloads |
| EC8 | (a) A missing `spend.json`, or `EDGAR_DATA_DIR` set without `SPEND_FILE`, gives a fresh $140; (b) no cross-process lock: two processes lose costs, can corrupt the file, and can both reserve past the cap | CONFIRMED-CORRECTED | (a) ordinary from any other checkout or data folder; (b) two processes | None |
| EC9 | A single call with fallback can bill one attempt plus a fallback, past its estimate | CONFIRMED (risk) | Single-call path only | None |
| EC10 | Nits: `BUDGET_USD=nan` disables the cap; the spec's estimate is not an upper bound on input (760 cards over, none over their own reservation); cache-read factor 0.1 vs Opus 5.5's 0.05 | CONFIRMED (nits) | | None |

Key handling: nothing found. The key is read only inside `make_client` and passed to the SDK; no print, log, file or exception holds it.

### D: test integrity (mutating lens)

84 mutants and fixes planted in D's own tree, each restored byte-identically; suite green after. A positive control turned the suite red.

Mutants that survive (the rule has no row that can fail):

- Run-in heads: the 8-plain-words rule from below, the 4-word boundary, 'at least as many leads as standalone headings', the 90-word heading cap.
- Summary drop: every 'drops too much' variant.
- Footers: no digit masking at all; repeat threshold above 3.
- Item 1A pick: 'last candidate' instead of 'most text'.
- Splitting: italic-only headings, the fewer-than-3 fallback, first-sentence grouping, one-word headings.
- Status: `by_reference` has no row.
- Diff: the 0.45 match threshold from above, the 0.90 unchanged line (floats anywhere in about 0.81-0.96), the 0.8 new-sentence line, the boilerplate drop through `diff_risks`, one-to-one matching on the old side, greedy order.
- Budget: `plan` ignoring reservations.
- Summarize: the 60,000 value is pinned only from above (green at 600,000, red at 2,000,000 by the fixture's size), the
  per-change cap (never reached by a fixture), evidence-verbatim, soft-limit problems.
- **The low-match hold** in `cmd_plan` (off, inverted, or held-and-sent all pass), the `low_match` field of the export, and parts
  of the `matched_share` formula (the unchanged term, the denominator, the no-risks default). `test_low_match_share` calls
  `matched_share` on two records; only dropping the reworded term or raising the threshold above 0.77 turns it red. The run
  report's 'hold rule turns a test red' was true only of such plants.

Killed as claimed: figure rules, title fallback, retry set, export row, diff_version reuse, score weights and zero rule, batch halving, cap check, reservations, refusal/max_tokens.

No row pins any of EA1, EA5, EA6 or EB1 as correct: planting the minimal fix for each leaves the suite green. Each is untested, not guarded the wrong way.

RD (own harness, 30 plants worded differently from D's, positive control red, every file restored by sha256): of D's 12
sampled survivors, 10 CONFIRMED and 2 CONFIRMED-CORRECTED (the `matched_share` and 60,000-cap plants, narrowed as above), 0 REFUTED; D's reds re-planted
(batch halving, retry set, run-in 4-word rule) are red; minimal fixes for EA5 and EB1 leave the suite green, as D says.

## Dispositions

**The code and the cards are committed as they ran.** The export (`edgar-risk-factors/exports/cards_all.jsonl.gz`) is the record of
what commit `4ef44e2` produced; changing the extractor or the payload now would ship code that cannot reproduce it, and would change
no card without a paid re-run. Every CONFIRMED finding is therefore **deferred, for Flash to rule**, and recorded here and in the
run report's corrections block.

**Spending gate: no further Claude spending with this code** until these are fixed, each with a mutation-checked row:

- EC2, EC7, EC8(a): reachable by ordinary commands.
- EC3, EC4: reachable by a connection reset or a Ctrl-C, with money at stake.
- EC6: becomes live on any re-diff, which a fix-and-re-run needs.
- EC1, EC5, EC8(b), EC9 are recommended in the same change.

**Card corrections a re-run would make.** EB1 and EB2 together touch 1,103 cards whose original cost was $45.85: more than the $24.83
left, and re-sent payloads would be larger once the per-change cap is fixed. By rank:

| Ranks | Cards hit by EB1 or EB2 | Their original cost |
|---|---|---|
| 1-100 | 21 | $0.89 |
| 1-500 | 103 | $4.27 |
| 1-1,000 | 199 | $8.11 |
| 1-2,000 | 384 | $15.89 |
| all | 1,103 | $45.85 |

Top-ranked: #4 NVDA, #11 WMT, #14 JPM, #16 AMD, #23 CSCO, #24 PLTR, #28 PANW, #32 BAC, #34 ORCL, #44 AMGN, #51 AMAT, #53 ANET,
#63 GILD, #67 VZ, #70 WELL, #74 GEV, #78 C, #85 BLK, #87 QCOM, #88 ADI, #100 APP.
EA1's 38 wrong-section tickers (several overlap) and the 20 EA2 spelling misses (no card yet) would be added to any such round.
Every affected ticker, with its finding ids and rank, is in `edgar-risk-factors/exports/review_flags_2026-12-16.json`
(1,426 tickers, 1,401 of them with a card).

**Run report corrections** (made in `docs/audits/20261214_EDGAR_RISK_FACTORS_RUN_REPORT.md`, in a marked block and in place):
the undisclosed per-change cap (EB1) and its departures row; the EB2 omissions; EA1's 38 tickers against the 8-ticker suspect list;
the EA2 spelling misses among the 'real gaps'; WY and EIX (EA3, EA4); the 'verbatim' qualifier (EB8); the low-match hold's test
coverage (D); the confirmed spend.

## Not covered

- Whether the cards' wording is fair to each company was not judged beyond the defects above.
- The six batches' cost on the Console bill was not read; the batch list and the per-request usage agree with `spend.json`.
- 20-F filers remain out of scope, as the run report says.
