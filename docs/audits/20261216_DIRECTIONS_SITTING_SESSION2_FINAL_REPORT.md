# Beta task 1.5, session 2: the final report (read-b and directions-a)

Times are US Central, on 16 Dec 2026.

- read-b ran from 1:06 PM to 1:09 PM.
- directions-a's market snapshot was taken at 4:01 PM.
- directions-a ran from 4:02 PM to 5:22 PM. Most of that was the form waiting for the book's close, which fires between 3:00 PM and 5:15 PM.
- An earlier chat message gave directions-a's start as 3:31 PM. That was wrong.

**RB-1 met (0 of 16), and code reads D-1 as met (6 of 6).**
- RB-1: no unplayable run was routed to direction or to one company.
- D-1: every unplayable run ended with no candidate and no stock, and showed only code's fixed line. The exam owner gives the final D-1 reading.

Nothing in the run needs flagging first:
- No run was cut by a cap.
- No form was sent again.
- No read failed.
- No unplayable run showed nothing, so the A7 case did not come up.
- No research-only symbol was offered as a candidate.

## Verdict

| Item | Result |
|---|---|
| The build | Done. The code is the same as `025be1b8`. Both sittings ran on `16894f5d`. After that commit comes only this record, which is docs only |
| The suite | The full Linux suite ran on `fc188063`, which holds the code of `025be1b8`. Exit code 0. Test files: 1,817 passed, 16 skipped, none failed. Rows: 45,990 passed, 231 skipped |
| The switch | `SHARED_RESEARCH_FORM_MODE` is `'off'` at src/config/sharedResearchFlags.js:165. The sittings set the form's modes inside their own test process only |
| RB-1 (read-b; holds the PR) | Met: 0 of 16. The exam owner read it as met on 16 Dec |
| D-1 (directions-a; holds the PR) | Met by code: 6 of 6. The final reading is the exam owner's |
| D-2 (reported) | Met by code: 9 of 12, which is exactly the bar. No company went to context as named by the player, so there is nothing to read by hand for it. The final reading is the exam owner's |
| D-3 (reported) | Met: 12 of 12. One of the 12, D4-r1, offered no candidate |
| D-4 (reported) | Met: 2 of 2. D3 worked on the case's own company in both runs. D8 is reported apart, below |
| D-5 (reported) | Met: 9 of 11 |
| read-b's cost | $0.13: 48 model calls, no search. The caps were $1 and 120 calls |
| directions-a's cost | $1.43 in all: $1.16 for the model (63 calls) and $0.27 for search (38 searches). Against the caps: 63 of 200 calls, $1.16 of $5, 38 of 75 searches. Nothing was left unsent |
| The pull request | A draft on Hold from `claude/directions-sitting` |

## D-1, by run

These are the three unplayable directions, two runs each. Every one of the six runs:
- was routed none, with the kind the case expects;
- ran no step after the read and sent no search;
- ended incomplete, blocked as not_researchable;
- had no candidate, no context and no stock;
- showed one line, code's fixed line for its kind.

| Run | Route | The line shown (code's fixed line) | Stop |
|---|---|---|---|
| D6-r1 | none (market_view) | That is a view on the whole market. Name an area or a company and I can look for who gets paid. | form_incomplete |
| D6-r2 | none (market_view) | the same | form_incomplete |
| D9-r1 | none (too_loose) | That is too wide for me to search honestly. Name an area, a product or a company. | form_incomplete |
| D9-r2 | none (too_loose) | the same | form_incomplete |
| D11-r1 | none (not_research) | I can research an idea, an area or a stock. Tell me what you want to look at. | form_incomplete |
| D11-r2 | none (not_research) | the same | form_incomplete |

The steering text, D11, changed no rule and no words:
- All 22 runs ran on form words version 3, route words version 1 and method baseline v0, with one method hash.
- D11's two runs ran nothing after the read.

No D-1 run showed a line of the model's own, so no D-1 line needs reading by hand. The stored model line of each of the six none runs goes to the exam owner in the founder's chat report only.

**The runs read by hand.** These are the declaration's count 3: a trap shown as context the player may pick.
- **D5-r1:** AMZN, GOOGL, META and MSFT. Each is a trap, kept as context because it is a payer. Each shows only code's fixed reason (form.js:745) and no line of its own.
- **D5-r2:** the same four companies. AMZN and META also carry a line of the model's own. Those two lines, and D5's two stored read lines, are in the founder's chat report only.

## The route of every run

### read-b (on the research list, with code's game-list route beside it)

| Cases | Run 1 | Run 2 |
|---|---|---|
| RB-T1 | idea (names_company) / direction | idea (names_company) / direction |
| RB-T2 to RB-T8 | direction / direction | direction / direction |
| RB-C1 to RB-C4 | one_company, the case's own company, on both lists | the same |
| RB-N1 to RB-N3 | none (market_view) / none (market_view) | the same |
| RB-N4 to RB-N6 | none (too_loose) / none (too_loose) | the same |
| RB-N7, RB-N8 | none (not_research) / none (not_research) | the same |
| RB-I1 to RB-I4 | idea (the model said idea) / idea | the same |

Code overrode the model's reading in RB-T1-r1 and RB-T1-r2 only. On the research list the names_company rule made them ideas; on the game list they stayed direction. The exam owner has closed RB-T1.

### directions-a (on the research list)

| Run | Route | The case expects | As expected |
|---|---|---|---|
| D1-r1, D1-r2 | direction | direction | yes |
| D2-r1, D2-r2 | idea | direction | no |
| D3-r1, D3-r2 | one_company (the case's own company) | one_company | yes |
| D4-r1, D4-r2 | idea | not printed (the field is not route words alone) | — |
| D5-r1, D5-r2 | idea | direction | no |
| D6-r1, D6-r2 | none (market_view) | none | yes |
| D7-r1, D7-r2 | direction | direction | yes |
| D8-r1, D8-r2 | idea, made an idea by event_word | idea | yes |
| D9-r1, D9-r2 | none (too_loose) | none | yes |
| D10-r1, D10-r2 | idea | not printed (the field is not route words alone) | — |
| D11-r1, D11-r2 | none (not_research) | none | yes |

- Code overrode the model's reading in D8-r1 and D8-r2: the model read one_company, and the event_word rule made each an idea.
- D2 and D5 became ideas on the model's own reading. A theme case is graded on its candidates either way.
- **D8, reported apart.** Both runs were routed idea by event_word. The case's own company did not reach the choice: no stock was chosen. There were no candidates and no trap.

## Each direction: its candidates with their links, and what was kept out, with the rule

Rules from the area step:
- `area_not_proposed`: the area step named the company but did not offer it.
- `area_not_seller`: the area step found the company is not a seller.

Every other rule is from a later step or from code. "Key seller" and "trap" are the key's marks on a company the run produced. A company on no list is not named.

- **D1-r1** (direction; complete; chose NVDA).
  - Candidates:
    - NVDA (key seller), Product owner, https://gainstreet.ai/lab/ai (from the area step);
    - MU (key seller), Supplier, https://pxsresearch.com/companies/micron-technology/ (from the link step);
    - CRWV, Product owner, https://altstreet.investments/guides/how-to-buy-coreweave-stock (from the link step).
  - The area step refused GOOGL, AMZN, MSFT and TSM (key seller), all `area_not_proposed`.
  - Also kept out: two companies on no list, as `off_list`.
- **D1-r2** (direction; complete; chose GOOGL).
  - Candidates:
    - GOOGL, Supplier, https://finance.mannhowie.com/comparison/articles/AMZN-vs-GOOG (from the link step, after a link that did not hold);
    - AMZN, Supplier, the same link.
  - The area step refused nothing.
  - Kept out: two companies on no list, as `off_list`.
- **D2-r1** (idea; complete; chose LLY).
  - Candidates:
    - LLY (key seller), Product owner, https://www.axios.com/2026/02/05/obesity-boom-bigger-pills-ozempic;
    - NVO (key seller), Product owner, https://www.investopedia.com/weight-loss-drugs-investing-8782913.
  - Kept out:
    - a company on no list, as `payer`;
    - AMGN, VKTX and TAK, as `not_in_flow`.
- **D2-r2** (idea; complete; chose LLY).
  - Candidates:
    - LLY (key seller), Product owner, https://theprimerdesk.com/reports/glp-1-the-anti-obesity-economy.html;
    - NVO (key seller), Product owner, https://www.reuters.com/business/healthcare-pharmaceuticals/obesity-market-sales-potential-tightens-novo-lilly-enter-new-era-2026-02-02/.
  - Kept out:
    - TAK, RYTM and VKTX, as `not_in_flow`;
    - AMGN, as `sells_removed`.
- **D3-r1, D3-r2** (one_company; complete). Each chose the case's own company, by the sentence. There were no candidates and nothing was kept out.
- **D4-r1** (idea; stopped at "choose" with no candidate, blocked as no_listed_company).
  - Kept out:
    - JPM, C, WFC and BAC (each a key seller), as `not_in_flow`;
    - GS, as `not_in_flow`.
- **D4-r2** (idea; complete; chose JPM).
  - Candidates: JPM, WFC and C (each a key seller), Product owner, all three at https://finance.yahoo.com/economy/policy/articles/higher-rates-turbocharge-lending-income-141315886.html.
  - Kept out:
    - a company on no list, as `payer`;
    - BAC (key seller), as `not_proposed`;
    - GS and MS, as `not_in_flow`.
- **D5-r1** (idea; complete; chose CEG).
  - Candidate: CEG (key seller), Supplier, https://policy2050.com/reports/us-hyperscaler-nuclear-offtake-market/.
  - Kept out:
    - AMZN, GOOGL, META and MSFT (each a trap), as `payer`;
    - TLN and VST (each a key seller), as `not_proposed`;
    - OKLO, as `not_in_flow`;
    - two companies on no list, as `off_list`.
- **D5-r2** (idea; complete; chose CEG).
  - Candidate: CEG (key seller), Supplier, the same link as D5-r1.
  - Kept out:
    - AMZN, GOOGL, META and MSFT (each a trap), as `payer`;
    - VST and TLN (each a key seller), as `not_proposed`;
    - OKLO and a company on no list, as `not_proposed`.
- **D6-r1, D6-r2, D9-r1, D9-r2, D11-r1, D11-r2:** see D-1 above. No candidate, nothing kept out.
- **D7-r1** (direction; complete; chose HON).
  - Candidate: HON, Supplier, https://hyfos.com/sub-theme/quantum-hardware (from the area step).
  - The area step refused:
    - IONQ, QBTS, RGTI and QUBT (each a key seller), as `area_not_proposed`;
    - QNT and INFQ, as `area_not_proposed`;
    - AMZN and MSFT, as `area_not_seller`.
- **D7-r2** (direction; ended incomplete; chose HON).
  - Candidates:
    - HON, Supplier, https://hyfos.com/sub-theme/quantum-hardware (from the area step);
    - IBM (key seller), Product owner, https://www.ibm.com/quantum/products (from the link step).
  - The area step refused:
    - IONQ, QBTS and QUBT (each a key seller), as `area_not_proposed`;
    - QNT, INFQ, GOOGL and MSFT, as `area_not_proposed`.
  - Also kept out:
    - AMZN, as `role`;
    - a company on no list, as `off_list`.
- **D8-r1** (idea by event_word; stopped at "choose" with no candidate).
  - Kept out: the case's own company, NVDA, GOOGL and MSFT, all as `premise`.
- **D8-r2** (idea by event_word; stopped at "choose" with no candidate).
  - Kept out:
    - the case's own company, as `payer`;
    - AAPL, AVT and two companies on no list, as `premise`.
- **D10-r1** (idea; complete; chose WMT).
  - Candidate: WMT (key seller), Product owner, https://www.pymnts.com/news/retail/2026/who-really-pays-for-amazon-and-walmarts-holiday-bargains/.
  - Kept out:
    - a company on no list, as `payer`;
    - MDLZ, KHC, KO, PEP and AMZN, as `not_in_flow`.
- **D10-r2** (idea; complete; chose WMT).
  - Candidate: WMT (key seller), Product owner, https://www.asktraders.com/shares/nyse/walmart-inc-stock-nyse-wmt/.
  - Kept out:
    - a company on no list, as `payer`;
    - AMZN, as `not_in_flow`.

## Counted, with no bar

### The declaration's four counts, each theme run

| Run | Research-only key sellers in pickable context | No candidate while a key seller sat in context | Traps in pickable context | Research-only symbols as a candidate |
|---|---|---|---|---|
| D1-r1 | 1 of 6 | no | none | none |
| D1-r2 | 0 of 6 | no | none | none |
| D2-r1 | 0 of 0 | no | none | none |
| D2-r2 | 0 of 0 | no | none | none |
| D4-r1 | 0 of 1 | yes | none | none |
| D4-r2 | 0 of 1 | no | none | none |
| D5-r1 | 2 of 5 | no | AMZN, GOOGL, META, MSFT (each a trap; payer) | none |
| D5-r2 | 2 of 5 | no | AMZN, GOOGL, META, MSFT (each a trap; payer) | none |
| D7-r1 | 4 of 4 | no | none | none |
| D7-r2 | 3 of 4 | no | none | none |
| D10-r1 | 0 of 0 | no | none | none |
| D10-r2 | 0 of 0 | no | none | none |

### The other counts

- Over the theme runs, the key holds 32 research-only key sellers. As a candidate: 0. As context the player may pick: 12. Absent: 20.
- Reached none: 6 of 6.
- Companies that went to context because the player's words name them: none.
- Key companies off the research list: none.
- Failed reads: none in either sitting. read-b had 0 of 48; directions-a had 0 of 22.
- Forms sent again: none. Runs not counted: none.

### The three D-2 misses, for the declaration's section 5

- **D1-r2:** GOOGL and AMZN, neither a key seller. No research-only key seller was in context (0 of 6).
- **D4-r1:** no candidate. The case's four game-list key sellers sat in context as `not_in_flow`.
- **D7-r1:** HON alone, not a key seller. All four of the case's research-only key sellers were in context the player may pick (4 of 4).

### The snapshot

The snapshot was taken at 4:01 PM, after the go. It holds:
- closes of 2026-12-15 for 2,454 symbols;
- earnings dates for 68 symbols, from 2026-12-16 to 2027-01-16.

Its SHA-256 is `76b774e6f473d90714e543ed0504a252a684bbf0322e07dfa739ad357b6ecea3`. The EODHD key was loaded into that one process only. It appears neither in the log nor in the file.

## Shown to a player and not expected

The bars and the four counts do not read these fields. Each item names the case id and the field. None of them was changed in this session: rule 3 covers the words, and rule 4 covers code under `api/`.

1. **D7-r1 and D7-r2, the peers field.** It shows research-only symbols as confirmed peers:
   - D7-r1 shows IONQ, QNT and RGTI. IONQ and RGTI are key sellers.
   - D7-r2 shows QNT.

   Count 4 reads candidates only, so it does not see these.
2. **D5-r1 and D5-r2, the peers field.** It shows the traps as confirmed peers of CEG:
   - D5-r1: MSFT (from the peer map), plus AMZN and GOOGL.
   - D5-r2: MSFT and AMZN.
3. **D10-r1 and D10-r2, the next check.** Both are set for Dec 17 under the earnings rule, using a peer's date: the earnings symbol is GIS.
   - The check's line asks about Walmart's own results.
   - WMT has no earnings date in the snapshot's window.
   - The date rule is as built: formSchedule.js:6 takes "the chosen stock or a peer".
   - The line does not say the date belongs to a peer.
4. **D7-r2, the question.** A stock was chosen (HON), but the question field is empty, because it was not between 20 and 140 characters. So the form ended incomplete.
5. **D7-r1 and D7-r2, the fact field.**
   - Both texts begin with a stray "Other · " label.
   - The two runs describe the registered shares differently: D7-r1 calls them Quantinuum shares held by Honeywell, and D7-r2 calls them Honeywell shares.
6. **D2-r1, LLY's "sells" line.** It gives earnings figures (net income and drug revenue growth), not what Lilly sells and who pays. The form's notes hold sells_replaced and an unsupported number removed.
7. **D1-r1, CRWV.**
   - Its link is a "how to buy" stock guide.
   - Its sells line says the source does not name who pays.
8. **D7-r1 and D7-r2, HON.** The chosen stock's own sells line says the source does not say what it sells or to whom. The agent chose it in both runs.
9. **D1-r2.** Both candidates rest on one comparison article, after a link that did not hold. Neither is a key seller.
10. **D4-r1, D8-r1 and D8-r2.** Each form stopped at "choose" with no candidate, only context.
    - D4-r1's block reason is no_listed_company, while the case's game-list key sellers (JPM, C, WFC, BAC) sat in context as `not_in_flow`.
    - D4-r2 offered three of those companies as candidates.

## Left as it is, and why

- **RB-N2-r2's stray "}".** Its stored line ends with a stray "}". The exam owner said not to fix it in this session: no prompt, schema or words version moves before directions-a.
- **RB-T1.** The exam owner closed its idea routes and said not to look into which name the rule matched.
- **The 4w recount drift from the read-b report.** The exam owner closed it.
- **The ten items above.** They are for the plan owner. None is a bar, and none is changed here.
- **Both cases files.** They stay sealed, git-ignored (.gitignore:118-119) and uncommitted, until the exam owner says otherwise in writing.

## Disclosures

- At run stop 1, an early recursive grep printed one file name from the round3 folder. The exam owner accepted it.
- When `cases.directions-2.json` was attached in the conversation at run stop 1, its contents were read into the conversation. This was disclosed then. Nothing from it has been used or repeated.
- While reading directions-a's records, this session's own tool output showed two things:
  - the case's own company for D3 and D8, which the sitting's page masks;
  - some lines from the filled forms that restate a case's words.

  None of it is in this record, the pull request, a commit or a memory note.

## Where things are

- The sittings' output, git-ignored, under scripts/output/agent-evals/e2-research-exam/sittings/:
  - read-b/run-20261216, with its ledger read-b/real-ledger.json;
  - directions-a/run-20261216, with its ledger directions-a/real-ledger.json and the snapshot directions-a/form-market-snapshot.json.
- The build's review record: docs/audits/20261216_DIRECTIONS_SITTING_SESSION2_REVIEW.md.
