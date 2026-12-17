# EDGAR 10-K risk-factor tracker: run report

Branch `claude/edgar-risk-factors`, cut from `ddd8b01` (origin/main after `git fetch`). Run 2026-12-14; this copy was made on
2026-12-16 for the PR, which commits the code and an export of every card (`edgar-risk-factors/exports/cards_all.jsonl.gz`).
Spend figures are read from `data/spend.json`; every number below is computed from the files in `data/` (git-ignored, not committed).

## Corrections from the 2026-12-16 review

The code review that BUILD_RULES §2 requires (`docs/audits/20261216_EDGAR_RISK_FACTORS_REVIEW.md`) found defects that change what
this report said. The code and the cards are committed as they ran; nothing was re-run. Corrections, each also made in place below:

- **An undisclosed departure.** Each change sent to Claude was capped at 6,000 characters (`summarize.py:33`), trimming this
  year's new sentences before last year's dropped ones. 634 cards lost text that would have fit under the 60,000 cap; Nvidia's
  card lost all of its H20 export-licence sentences this way. A further 469 cards had whole changes left out at the 60,000 cap,
  figure-only changes last (152 lost every changed figure). Together 1,103 of the 4,134 cards (review findings EB1, EB2).
- **Wrong section read for 38 carded tickers (33 filings).** The Item 1A pick can be a cross-reference sentence or a candidate
  with no end, so those sections ran into MD&A, notes or schedules (AIG, WEC, AMGN, VRTX, GEV, LHX, the Entergy six, ...). Their
  cards are unreliable; only 8 of them were in this report's suspect list (finding EA1).
- **Some 'real gaps' are spelling misses.** ROL, CLX, MIR, BANF, IIPR and about 15 others write the heading as 'Item 1.A.',
  'ITEM IA', 'ltem 1A' and similar, which the extractor does not match (finding EA2).
- **Weyerhaeuser's 'no change' and Edison International's 'category splitting' are extraction errors** (findings EA3, EA4), and
  Honeywell, Diebold Nixdorf and Intel were held back for the same reason.
- **Smaller extraction defects in sent cards:** a 'Risk Factors Summary' block kept as a risk (227 carded, 23 quoting a summary
  bullet), page footers left in the text (19), headings split across two lines (about 115-135), the section title kept as a risk
  (208). See the review record for counts.
- **'Verbatim' evidence** means the quote is a substring of the whole message sent, last year's text included; 1,643 of the
  19,508 quotes appear only in last year's text, nearly all supporting 'removed', 'softened' or 'reorganized' changes (finding EB8).
- **The tests guard less than this report said.** The low-match hold and about 40 other rules have no row that can fail
  (review lens D).
- **Spend is confirmed** against the API's own batch list: exactly the six batches below exist since 2026-12-13, with the request
  counts shown. The code can still mis-count or double-pay on a future run (findings EC1-EC8); **no further spending with this
  code** until those the review record lists as gating are fixed.

## Verdict

| Question | Answer |
|---|---|
| Spent on Claude | **$115.17 of the $140 cap**; $0.00 still reserved |
| Summary cards made | **4,134** companies (Message Batches API, claude-opus-5-5, effort medium) |
| Filers checked | 7,944 SEC filers; 4,248 had two readable 10-Ks to compare |
| Top 100 by market value | 73 have a card; the rest are listed under Gaps |
| Companies with a comparison but no card | 0 left out by the cap; 62 held back as likely parse errors; 52 changed nothing |
| Filings the extractor could not read | 599 filings (326 companies); 489 of them are small companies allowed to skip risk factors |
| Offline tests | 50 run at the time of the run, all pass (51 with the export row added on 2026-12-16). Planted mutants in the figure, title-fallback, retry and reuse rules each turn a test red. *Review correction (lens D): the low-match hold is not guarded: its row checks `matched_share` on two records only, so disabling the hold in `cmd_plan` or changing its formula passes; about 40 other rules, the earlier extractor rules among them, have no row that can fail. See `docs/audits/20261216_EDGAR_RISK_FACTORS_REVIEW.md`* |
| Left under the cap | **$24.83**: every company with a usable comparison has a card except the 62 held back; what to do with it is a decision below |

## What ran

1. Tests, then free diffs for AAPL, NVDA, JPM, XOM. Apple shows a new AI risk (pass). Nvidia's 53% -> 31% non-U.S. revenue share sat in a risk labelled unchanged (fail under the spec's rules), so Flash approved a `changed_figures` list: matched sentences whose percentages or amounts changed are sent to Claude even when the risk is unchanged.
2. Diffs for the top 25, then their cards (24; Amazon changed nothing). The first top-25 batch finished before a cancel took effect; 8 of those cards were kept because their company data did not change, 16 were redone with figures.
3. Diffs for all 7,944 filers, then cards in rounds, largest companies first. Each round reserves the spec's worst-case estimate (every card charged the full 4,000 output tokens) before it is sent, so the cap could not be passed; after a round is collected its real cost replaces the reservation and the next companies in order go out.

| Batch | Requests | Reserved (estimate) | Status |
|---|---|---|---|
| `msgbatch_018rbMHHRQchqRuBxoCQuGUW` | 24 | $1.37 | collected: ok 24 |
| `msgbatch_01E3FWLQGwFZktagZ4kwxJs4` | 16 | $0.91 | collected: ok 16 |
| `msgbatch_01GmEdhFZoqqUdzYpk86e924` | 2,000 | $117.44 | collected: ok 2000 |
| `msgbatch_01U91Pcc2mZbreR6bPy4yXVC` | 366 | $21.54 | collected: ok 366 |
| `msgbatch_01HummAkk3BBzp5LawBdj73j` | 1,243 | $72.99 | collected: ok 1243 |
| `msgbatch_01AgRhXNCSJ9PuHALdYrhkhq` | 501 | $29.24 | collected: ok 501 |

Actual spend was 47% of the estimates (average 9,035 input and 968 output tokens per card), which is why the cap reached further than the first plan's 57%.

## Departures from the spec

Citations are to files under `edgar-risk-factors/`; each was read in this session (VERIFIED).

| Change | Where | Who decided |
|---|---|---|
| `changed_figures`: matched sentences whose percentages or amounts changed are sent even when the risk is unchanged | `diff_risks.py:43` (figure pattern), `diff_risks.py:129`, `diff_risks.py:256`; `summarize.py:46` (prompt), `summarize.py:115` | Flash approved |
| Cards sent in rounds largest-first until the cap, real cost replacing each round's reservation | `run_batch.py` plan/submit/collect; cap check `budget.py:128` | Flash: "work our way down the list until we hit the $140 mark" |
| Paid answers (refused, truncated, unparseable) are never resent; only errored, expired or canceled requests are | `run_batch.py:215` | Claude's call, follows from the above |
| A card is kept when a re-run diff sends byte-identical company data | `summarize.py:191`, `summarize.py:198`, `pipeline.py:96` | Claude's call (saved re-paying 8 top-25 cards) |
| 'Risk Factors' title fallback when no usable Item 1A section exists, and 'Item 1(A)' spelling | `extract_item1a.py:46`, `extract_item1a.py:51`, `extract_item1a.py:320`, `extract_item1a.py:486` | **Claude's call, not asked.** It added 19 companies, 15 of which got cards (GE, MS, MCD, C, ICE, CAH, ...) |
| Comparisons where under a quarter of this year's risks matched are held back from planned rounds | `run_batch.py:219`, `run_batch.py:241` | **Claude's call, not asked.** 62 companies left unsent, Intel (#36) and Honeywell (#239) among them |
| Extractor extensions: run-in bold heads, 'Risk Factors Summary' block removed, page footers with changing numbers removed | `extract_item1a.py:192`, `extract_item1a.py:351`, `extract_item1a.py:373` | Claude's call, made during steps a-b |
| Extra statuses: successor issuer, 10-K older than 18 months | `pipeline.py:16`, `pipeline.py:47` | Claude's call |
| Each change sent to Claude capped at 6,000 characters, trimming this year's new sentences before last year's dropped ones | `summarize.py:33`, `summarize.py:136` | **Claude's call, not asked; not in this table until the 2026-12-16 review found it (EB1).** 634 cards lost text that would have fit |

## Spend (data/spend.json)

- spent_usd: **115.1672**; reserved: {}
- calls (batch results recorded): 4,150; input tokens 37,496,979; output tokens 4,017,320
- cap_usd: 140.0
- 4,150 results were recorded for 4,134 cards: the 16 extra are the first top-25 cards that were replaced once the figure list was added (they cost $0.37).

## Gaps

### Top 100 companies without a card

| Rank | Ticker | Why |
|---|---|---|
| 5 | AMZN | no change in its risk factors (no card needed) |
| 12 | SKHY | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 21 | ASML | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 35 | PCCYF | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 36 | INTC | held: likely parse error |
| 37 | AZN | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 38 | NVS | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 41 | HSBC | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 42 | SHEL | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 46 | TXN | no change in its risk factors (no card needed) |
| 48 | RY | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 50 | TM | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 57 | WFC | extractor could not read a 10-K |
| 58 | SAP | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 61 | BABA | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 62 | MUFG | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 68 | BHP | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 76 | NVO | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 77 | TTE | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 79 | TD | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 80 | CYATY | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 86 | ARM | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 89 | RTNTF | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 90 | SAN | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 96 | BUD | no 10-Ks under this company number (succession filing) |
| 98 | HTHIY | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |
| 99 | SONY | fewer than two 10-Ks (foreign issuers file 20-F/40-F) |

### Filings the extractor could not read

| Reason | Filings | Meaning |
|---|---|---|
| not_required | 489 | smaller reporting company; risk factors not required (nothing to parse) |
| too_short | 59 | the Item 1A section is a stub (e.g. a page range) and no usable 'Risk Factors' titled section was found |
| no_item_1a | 45 | no Item 1A heading and no usable 'Risk Factors' titled section |
| by_reference | 6 | risk factors incorporated by reference from another document (e.g. an exhibit) |

Highest-ranked companies with a real gap (not `not_required`): #57 WFC, #176 BNY, #209 USB, #646 SYF, #678 ROL, #804 CLX, #1485 MIR, #1648 BANF, #2483 IIPR, #2655 UNIT, #2946 RHNO, #3237 BSRR, #3370 EVEX, #3563 HYLN, #3589 PKBK, #3806 NLCP, #4077 HSTC, #4307 CHCI, #4314 RAIL, #4496 NWPP, #4542 ESP, #4606 GPAT, #4655 RSKIA, #4672 GSTX, #4764 FLWS, #4916 ZOMDF, #5163 NTWK, #5414 SKKY, #5502 GAME, #5507 MDAI. Full list with URLs: `data/report_all.json` (`failures`). *Review correction (EA2): ROL, CLX, MIR, BANF, IIPR, BSRR, EVEX, HYLN, NLCP, GPAT, FLWS, ZOMDF, MDAI and others are not real gaps: their Item 1A heading is spelled 'Item 1.A.', 'ITEM IA', 'ltem 1A', '1A.' or similar, and the extractor does not match it.*

### Held back as likely parse errors (62 without a card)

Under a quarter of this year's risks matched last year's, which almost always means the two filings were split differently (for example 175 risks one year, 35 the next). Planned rounds hold these back. Top ranks: #36 INTC (99->12), #239 HON (3->5), #2251 DBD (39->120), #3585 DRDB (5->5), #3674 ABTC (84->60), #3759 CUB (4->7), #3892 IMSR (28->65), #3934 KDK (92->78), #3978 BRT (34->185), #4167 ORBS (40->55), #4181 FCCN (17->35), #4342 POLE (5->6), #4540 BNC (55->103), #4579 LPBB (5->8), #4587 BBOT (94->91).

21 companies with the same problem already have a card from round 1; treat those cards as suspect until checked: #74 GEV (175->35), #114 VRTX (49->63), #337 LHX (146->27), #858 W (170->50), #885 SEIC (43->39), #1215 ARE (92->180), #1446 LEA (29->122), #1519 COLD (6->56), #1756 HIW (4->36), #1870 MCHB (26->77), #1895 CSTM (32->241), #2023 BBT (44->45), #2161 NESR (69->39), #2286 DMRA (87->71), #2503 CBIO (59->68), #2512 JBIO (64->74), #2580 ASST (52->84), #2781 ANGX (88->52), #3020 ULH (35->25), #3102 FMC (5->46), #3386 EMAT (17->64). *Review correction (EA1): the wrong-section problem reaches 38 carded tickers (33 filings), including #44 AMGN, #181 VLO, #193 TT, #411 AIG, #416 WEC, #975 DECK, #1068 BPOP, #1497 CE and the six Entergy tickers; only 8 of them are in this list.*

### Split into fewer than 5 risks (22 companies with a comparison)

These filings were split into very few 'risks' (usually category blocks), so their diffs are coarse and a 'no change' result cannot be trusted. Texas Instruments (#46) is one: 3 risks, all labelled unchanged. *Review correction (EA4): EIX is not category splitting; a cross-reference index was read as its Item 1A (the real section has 21 risks).* Top ranks: #46 TXN (3->3), #239 HON (3->5), #263 APD (4->4), #370 WCN (4->4), #571 EIX (4->4), #1384 TREX (4->4), #1756 HIW (4->36), #1854 FFBC (4->4), #1917 KBH (4->5), #1966 LCII (4->4), #2404 CASH (4->3), #3759 CUB (4->7), #3863 LCNB (4->4), #4748 SIMA (21->4), #5527 CLRCF (4->28), #5545 ETST (64->4), #5649 EVRL (4->6), #5702 CLOQ (3->3), #6176 IVDN (4->4), #6446 LUVU (4->6).

### Successor issuers (72)

No 10-Ks under the current company number but a succession filing (8-K12B/8-K12G3). XOM was handled by hand (its 10-Ks are under CIK 34088); the rest are skipped. Highest ranked: #96 BUD, #180 BN, #245 RACE, #255 ASX, #310 BIP, #402 AU, #417 KB, #433 SKYD, #475 NTR, #494 PBA, #628 VNOM, #659 CIB.

## Card quality

- Card statuses: {'ok': 4134}. Nothing was refused, truncated or failed to parse.
- Evidence quotes found verbatim in the text sent: 19,508 of 19,635. *Review correction (EB8): 'verbatim' means a substring of the whole message, last year's text included; 1,643 of them appear only in last year's text.*
- Soft limits missed (structured outputs cannot enforce lengths; the card is kept and the miss recorded under `problems`): headline has 20+ words: 572, evidence has 25+ words: 2,151.

## Not done / known limits

- Wells Fargo-style 10-Ks keep risk factors in an exhibit; the extractor reads only the primary document.
- `changed_figures` counts percentages, dollar amounts, decimals and comma-grouped numbers; a bare integer change ("10 customers" -> "12") is not caught, so year roll-forwards are never flagged.
- Company order is the SEC list order (roughly market value), not a live market-cap ranking.
- 20 of the top 100 (ASML, AZN, NVS, SHEL, TM, SAP, BABA, ...) have no card only because they file annual reports on Form 20-F, not 10-K. A 20-F has its own risk-factors section (Item 3.D); supporting it is a separate follow-up.
- The full per-company records (risk text, diffs, cards) stay in the git-ignored `data/` folder. The committed copy of the cards is `exports/cards_all.jsonl.gz`: 4,134 lines, one per company, holding the card, the two filings it compares (accession numbers and URLs), the counts and its cost. Its costs add to $114.79; `spend.json`'s $115.17 also counts the 16 replaced first top-25 cards ($0.37).

## Decisions for Flash

1. **The $24.83 left under the cap.** Options: send the 62 held-back companies as they are (about $3.65 reserved, likely under half that spent; their cards may be misleading); fix the parsing for Intel and the others first, then send them; or leave the money unspent.
2. Keep the cards safe, and 3. commit, push and open a PR: Flash said yes on 2026-12-14 ("Yes that would be great"); done by the PR this record is part of.
