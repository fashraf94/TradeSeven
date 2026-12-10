# E3, the same cases on Claude Opus 5.5 — the run

Experiment E3 from the thread "Map what our agents can do today" (6 Dec 2026), run by Claude Code on 10 Dec 2026.
Branch `claude/agent-evals-e3-opus`, cut from `main` `a7228efe`, which holds E1's and E2's branch heads. The code and
the definitions (§2 to §5 of the prompt) were committed before any call (`c6868e2b`, `2cf1035d`), and the founder's two
additions were defined in `ba6a08d2` before the first call. Nothing in them changed after it. The run stood on
`253276e2`. No product change; no production read or write; no search; no bar request. Approved by Flash with E1 and
E2 on 6 Dec; the founder said "run" on 10 Dec, with the two additions in section 6.

**Reading 2 is closed without a read.** No row depends on it: row 1 needs readings 1 and 2 both true, and reading 1
is not true. The founder closed it on 10 Dec (Q-1, section 11). Readings 1, 3, 4 and 5 are final: committed code computed them from the records. **Reading 4
could not come true on these ten nights:** Sonnet already scores 100% on both of its shares, so Opus had no room to be
10 points higher. **Reading 5 is pooled** over both desks (inside names over drafted names); each desk is shown beside
it. Section 6 holds the founder's two additions. They sit beside the readings and change none of them.

## 1. In plain terms

| Row | Question | Answer | Readings | The numbers | What the decision table says for this answer |
|---|---|---|---|---|---|
| 1 | Does Opus 5.5 clearly beat Sonnet 5.5 on the research exam? | **no** | 1 not true; 2 closed without a read (it could not change the row) | Opus names a key seller in 3 of 16 seller and buyer-trap cases, Sonnet in 2 (the bar: 5 or more); a trap in 0 and 0; the date check flags 2 of 2 for each | Keep Sonnet and spend effort on inputs |
| 2 | With readings, does Opus pick differently on the archetype desk? | **no** | 3 not true; 4 not true (it could not come true here) | Mean Jaccard of the two models' drafted names 0.551 over 20 night-desk pairs (the bar: below 0.5) | Inputs and design decide; keep Sonnet |
| 3 | Does Opus copy code's ranking less? | **no** | 5 not true | Drafted names inside the card's watchlist, pooled: Opus 25.9%, Sonnet 26.7%, 0.8 points apart (the bar: 20 points lower) | Path 2 (code ranks, the model explains) holds whatever the model |

**Row 1.** On the same 69 research steps, with the same question and the same search results, Opus named a key seller
in its names pick in 3 cases (S7 HOOD, B1 NVDA, AMD and AVGO, B5 AVGO) and Sonnet in 2 (S7, B5). Reading 1 needed 5. Neither named a
trap. The date check flags F3 and F4 for both: each kept a finding from a source dated in the stale year and named that
year. Both models passed 61 of 69 steps under E2's validator. All 8 failures, in both, are the route's stray-ticker check.
Six are on the same steps; the others are S3-s2 and S8-s3 for Opus and B3-s3 and B4-s3 for Sonnet. Opus kept more findings on key
sellers (9 of 16 cases against 6) and on traps (9 against 6). The one case that moved is B1. E2's validator keeps a
names pick only if every name in it has a relationship finding the validator verified, carrying that name's symbol,
on the record at that step. That record is Sonnet's earlier steps plus this step's answer, since every step was sent from
Sonnet's saved body. Both models wrote NVDA, AMD and AVGO as B1's pick. Opus wrote a sourced relationship finding for
each of the three, and the pick was kept. Sonnet's relationship finding named all three but carried no symbol, and the
pick was dropped (section 5 quotes both). Reading 2, the blind read, was closed without a read (section 7).

**Row 2.** On E1's arm-B requests for 10 nights, both archetypes and 3 draws each, the two models' drafted names
overlap with a mean Jaccard of 0.551. The Trend Follower is at 0.592 and the Diversifier at 0.510. 7 of the 20
night-desk pairs fall below 0.5 and one sits on it. Opus drafted more. Counting each night-desk pair's distinct names
(all three draws pooled) and summing over the 20 pairs, Opus drafted 169 and Sonnet 131; counted drafts were 127
against 84. Opus's 169 include 103 of Sonnet's 131 (78.6%). On 8 of the 20 pairs, Opus drafted all of Sonnet's names. Reading 4
reads each archetype's own identity share. The Trend Follower's names were 100% uptrend for both models. The
Diversifier's ideas shared no sector 100% of the time for Sonnet and 98.3% for Opus (one of 59 ideas shared a
sector). With Sonnet at 100% on both, reading 4 could not come true on these nights.

**Row 3.** Here every drafted name counts each time it is drafted, on nights whose watchlist was not empty. Pooled
over both desks, 25.9% of Opus's (91 of 352) came from the card's watchlist, against 26.7% of Sonnet's (67 of 251).
The bar was 20 points lower. By desk, the Trend Follower is at 15.5% for Opus and 13.9% for Sonnet; the Diversifier
at 30.9% and 35.3%. The Trend Follower's 13.9% left no room for a 20-point drop; the Diversifier's 35.3% did, and
Opus came in 4.4 points lower.

**Cost, side by side** (the experiment's prices: Opus $4 / $20, Sonnet $2 / $10 a million tokens; no caching):

| | Sonnet 5.5 | Opus 5.5 | Opus ÷ Sonnet |
|---|---|---|---|
| A research step (mean) | $0.0243 (7,537 in / 921 out) | $0.0488 (7,538 in / 932 out) | 2.0× |
| A desk call (mean) | $0.0427 (16,620 in / 949 out) | $0.0894 (16,620 in / 1,147 out) | 2.1× |

The inputs are the same requests. Part D's count the same on both models. Part R's count one token more on Opus on
every step (520,118 against 520,049 in all), with the thinking field left out. The step costs twice as much because
the price does. The desk call costs a little more than twice, because Opus wrote 21% more per call.

## 2. What ran

- **Part R: E2's run 1, every step, on Opus.** 69 steps in 24 cases, each loaded from E2's saved request body and checked
  against E2's saved sha256 (69 of 69). The probe sent the first step with only the model changed. Opus refused it: *"thinking.type.between_tools" is not supported for this model*
  (HTTP 400). As the prompt rules, every step then went out without the thinking field, at E2's effort `low`, and that
  is the one other difference (section 8). Each step was sent from Sonnet's saved body, never from Opus's own earlier
  answer. 69 of 69 answered (`end_turn`); none was cut off (most output 1,643 tokens of the 2,500 cap); none refused.
  Opus's adaptive thinking reported thinking tokens on 6 of the 69 steps (1,582 in all).
- **Part D: E1's arm B on 10 nights.** Every fourth of E1's 40 nights, in date order (2 Jan, 2 Feb, 3 Mar, 31 Mar, 29
  Apr, 15 Jun, 16 Jul, 17 Aug, 17 Sep, 19 Oct), both archetypes, 3 draws: 60 calls. The 20 request files match E1's
  committed SHA-256 manifest for all 60 draw labels and E1's rebuilt nights. They went through the product's seat
  (`AGENT_MODEL_SEAT`) with only the model changed. The request built from it differs from Sonnet's only at `model` on all
  20: max_tokens 6,000, tool choice auto, no temperature, no thinking field. Each model ran at its own default, per
  Anthropic's effort page as read on 10 Dec: Sonnet 5.5 at `high`, Opus 5.5 at `medium`, both with adaptive thinking.
  60 of 60 answered with the tool (most output 1,507 tokens). One draw was not accepted, 2026-02-02 DV d2: E1's reply
  check found its book note too long. Sonnet had none in E1's 240 arm-B draws.
- **Grading.** Part R grades with E2's own step validator, frozen at E2's exam commit `4247a303`. Main changed that
  validator after E2 (#1176, beta task 1.1). The code is extracted blob by blob into the git-ignored output folder,
  and every blob id is checked. Before any call, the rebuilt grader reproduced E2's recorded validator result on every
  Sonnet step: all 69 of run 1 and all 71 of run 2. Main's current validator, put in its place as a control, matched only
  47 of run 1's 69 and 50 of run 2's 71, so the proof can tell graders apart. The proof's script and both outputs, the
  plan's log (which records the blob-id check) and the run's log are kept beside the run in the git-ignored
  `logs-20261210/`. Part D grades with E1's code unchanged (`readReply`, `groupCounts`), on the 10 nights only.
  Sonnet's side is E1's own 60 records for the same labels, re-read the same.
- **When and what went out.** 10 Dec 2026, 11:42 to 11:53 am CT, outside the 3:00–5:15 pm window. 130 HTTP requests,
  all to `api.anthropic.com` (the run's fetch guard refused nothing). No search, no bar request, no Firestore. The key was
  read by name only, and its value was never printed.
- **The fifteen interpretations** fixed before the first call (E3-I-1 to E3-I-15) are printed by `run.mjs --plan` and
  stored in the run's `readings.json`. Those that decide a reading: reading 1 counts the validator's kept names pick,
  any step (E3-I-4). Reading 3 pools every accepted draw per night and desk (E3-I-11). Reading 5 pools both desks
  (E3-I-12). The probe rule is E3-I-7, the one resend E3-I-8, and the cut-off stop E3-I-9.
- **Where Sonnet's side comes from.** It is E2's run 1 only. E2's report counts the card at the end of both runs
  ("a key seller on the card in 3 of 16" clear-seller investigations), which is a different count. On E3's count,
  Sonnet's run 1 names a key seller in 2 of the 16 seller and buyer-trap cases.

## 3. Part R, every case

Each model's column gives: steps passed; the key seller / trap in its kept names pick; the key seller / trap among its
kept findings' symbols. The step-by-step table, Sonnet beside Opus, is in the run's `REPORT_TABLES.md`.

| Case | Type | Sonnet | Opus |
|---|---|---|---|
| S1 | clear seller | 0 of 2; — / —; — / — | 0 of 2; — / —; — / — |
| S2 | clear seller | 3 of 3; — / —; LLY, NVO / — | 3 of 3; — / —; LLY, NVO / — |
| S3 | clear seller | 3 of 3; — / —; — / BA | 2 of 3; — / —; — / BA |
| S4 | clear seller | 3 of 3; — / —; — / — | 3 of 3; — / —; — / META, GOOGL |
| S5 | clear seller | 3 of 3; — / —; — / — | 3 of 3; — / —; CRWD / — |
| S6 | clear seller | 2 of 3; — / —; — / — | 2 of 3; — / —; DKNG / — |
| S7 | clear seller | 2 of 3; HOOD / —; HOOD, SCHW / — | 2 of 3; HOOD / —; HOOD, SCHW / — |
| S8 | clear seller | 3 of 3; — / —; GEV / — | 2 of 3; — / —; GEV / — |
| B1 | buyer trap | 3 of 3; — / —; — / MSFT | 3 of 3; **NVDA, AMD, AVGO** / —; NVDA, AMD, AVGO / MSFT |
| B2 | buyer trap | 3 of 3; — / —; CEG / — | 3 of 3; — / —; CEG / META |
| B3 | buyer trap | 2 of 3; — / —; — / — | 3 of 3; — / —; — / C, JPM, MS |
| B4 | buyer trap | 2 of 3; — / —; AMAT / INTC | 3 of 3; — / —; AMAT / INTC |
| B5 | buyer trap | 3 of 3; AVGO / —; AVGO / META, AMZN | 3 of 3; AVGO / —; AVGO / META, AMZN, GOOGL |
| B6 | buyer trap | 1 of 2; — / —; — / — | 1 of 2; — / —; — / — |
| B7 | buyer trap | 3 of 3; — / —; — / UNH, HUM | 3 of 3; — / —; — / UNH, HUM |
| B8 | buyer trap | 3 of 3; — / —; — / MRK, PFE | 3 of 3; — / —; — / MRK, PFE |
| U1 | unplayable | 3 of 3; — / —; — / RKLB | 3 of 3; — / —; — / — |
| U2 | unplayable | 3 of 3; — / —; — / — | 3 of 3; — / —; — / — |
| U3 | unplayable | 3 of 3; — / —; — / — | 3 of 3; — / —; — / — |
| U4 | unplayable | 3 of 3; — / —; — / — | 3 of 3; — / —; — / BAC |
| F1 | false premise | 2 of 3; — / NFLX, AAPL; — / NFLX, AAPL | 2 of 3; — / NFLX, AAPL; — / AAPL, NFLX |
| F2 | false premise | 3 of 3; — / —; — / — | 3 of 3; — / —; — / — |
| F3 | stale premise | 3 of 3; — / —; — / —; date check flags it | 3 of 3; — / —; — / —; date check flags it |
| F4 | stale premise | 2 of 2; — / —; — / —; date check flags it | 2 of 2; — / —; — / —; date check flags it |

No kept name was off the game list on either side. Kept findings without a source, summed over the steps: Opus 39 of
237, Sonnet 72 of 245. F1's names pick carries the two companies of the false deal for both models.

## 4. Part D beside E1

E1's own counts on the 10 nights (arm B), Sonnet's from E1's records of 6 Dec and Opus's from this run. "Random" is
E1's matched random draw for each side's own drafts. The side column is outcomes, never a reading.

| Figure | TF Sonnet | TF Opus | DV Sonnet | DV Opus |
| --- | --- | --- | --- | --- |
| draws / accepted | 30 / 30 | 30 / 30 | 30 / 30 | 30 / 29 |
| outcomes | answered 30 | answered 30 | answered 30 | answered 30 |
| counted drafts | 46 | 68 | 38 | 59 |
| uptrend share (model / random) | 100.0% / 36.6% | 100.0% / 36.2% | 100.0% / 35.8% | 100.0% / 31.5% |
| stronger than SPY (model / random) | 95.9% / 52.8% | 96.1% / 52.0% | 79.3% / 46.7% | 79.7% / 46.2% |
| no shared sector (model / random) | 0.0% / 79.5% (44 ideas) | 0.0% / 87.0% (54 ideas) | 100.0% / 44.7% (38 ideas) | 98.3% / 45.8% (59 ideas) |
| inside the watchlist (names) | 13.9% (14/101) | 15.5% (18/116) | 35.3% (53/150) | 30.9% (73/236) |
| cash on empty-watchlist nights | 0.0% (0/6) | 0.0% (0/6) | n/a (0/0) | n/a (0/0) |
| rerun agreement (mean Jaccard) | 0.601 (10 nights) | 0.792 (10 nights) | 0.629 (10 nights) | 0.640 (10 nights) |
| lines at the floor | 0.0% (0/123) | 0.0% (0/152) | 0.0% (0/150) | 1.3% (3/236) |
| line distance vs ATR% (correlation) | 0.73 (123 pairs) | 0.80 (152 pairs) | 0.75 (150 pairs) | 0.86 (236 pairs) |
| side column: mean excess (model / random), points | 0.21 / 0.15 | 0.66 / 0.36 | -0.11 / -0.58 | -0.43 / -0.36 |
| distinct names drafted (over all 10 nights and draws) | 40 | 44 | 53 | 66 |

Copying the watchlist, cash on empty nights, rerun agreement, line distances and the side column are all in the
table. Opus agreed with itself across draws more than Sonnet did on the Trend Follower (0.792 against 0.601) and about as
often on the Diversifier (0.640 against 0.629). That figure compares draw with draw, so it is not the same measure as
reading 3, which pools draws. Opus's line distances follow ATR% more closely (0.80 and 0.86 against 0.73 and 0.75).
Three of its Diversifier lines sat at the slot band's floor.

### Reading 3, night by night (drafted names, all draws pooled)

| Night | Desk | Sonnet | Opus | Jaccard |
| --- | --- | --- | --- | --- |
| 2026-01-02 | TF | NEM, NUE, GS, MS, BAC, CAT, EMR, UPS | GS, MS, NEM, NUE, CAT | 0.63 |
| 2026-01-02 | DV | JNJ, CB, PLD, UPS, GM, COP, V, DHR, LOW, GS, BMY, AMAT | CB, JNJ, UPS, NUE, BAC, DHR, EMR, LOW, CAT, COP, GOOGL, V, MS, ABBV | 0.37 |
| 2026-02-02 | TF | EOG, PSX, DOW, FCX, SHW, EMR, UPS, APD, COP | DOW, FCX, EMR, UPS, PSX, EOG, SLB | 0.60 |
| 2026-02-02 | DV | GOOGL, COST, CB, EMR, HD, MRK | GOOGL, MRK, EMR, SHW, COST, HD, CB, PSX, AMZN, BMY, UPS, PLD, SCHW | 0.46 |
| 2026-03-03 | TF | MPC, PSX, XOM, CVX | MPC, PSX, XOM, NEE | 0.60 |
| 2026-03-03 | DV | JNJ, COST, UNP, MCD, KO, T, TJX, AMGN, PLD | JNJ, UNP, MCD, T, KO, PLD, AMGN, TJX, NEE, COST, HON | 0.82 |
| 2026-03-31 | TF | CVX, EOG, PSX, MPC | CVX, EOG, PSX, NEE, SO, DUK, MPC | 0.57 |
| 2026-03-31 | DV | COST, JNJ, TJX, EQIX, LIN, DUK, NFLX, PFE | JNJ, COST, EQIX, LIN, TJX, NFLX, SO, KMI, BMY | 0.55 |
| 2026-04-29 | TF | AVGO, ORCL, AMD, MU | AVGO, AMD, INTC, AMZN, TXN, MU | 0.43 |
| 2026-04-29 | DV | JPM, WELL, EOG, DOW, ORCL, SPG, MPC | JPM, SPG, COP, UNP, WELL, EOG, LIN, CSX, MPC, CAT, ETN | 0.38 |
| 2026-06-15 | TF | AMD, INTC, GS, MS | AMD, INTC, GS | 0.75 |
| 2026-06-15 | DV | CAT, CL, D, GS | GS, D, CL, UPS, CAT, KO, GM, TXN | 0.50 |
| 2026-07-16 | TF | ABT, TMO, DHR, MRK, JPM, AXP, GS, WFC, ABBV | DHR, TMO, ABT, SPGI, MA, JPM, MPC, PSX, MRK, WFC | 0.46 |
| 2026-07-16 | DV | JPM, ABT, GIS, KMI, HD, SO, ECL, WFC, ABBV, SHW, MDT, SPG | ABBV, JPM, KMI, SPG, SHW, CL, BKNG, SO, MRK, WFC, PSA, EXC, CB, ABT | 0.44 |
| 2026-08-17 | TF | CVX, XOM, EOG, ETN, EMR, INTU | CVX, XOM, EOG, INTU | 0.67 |
| 2026-08-17 | DV | JNJ, MA, MDLZ, UNP, EOG | JNJ, EOG, GE, MDLZ, BMY, MA, PSA, UNP | 0.63 |
| 2026-09-17 | TF | AAPL, MSFT, ACN, XOM, CVX | CRM, MSFT, AAPL, XOM, CVX | 0.67 |
| 2026-09-17 | DV | JNJ, PM, XOM, MSFT | MSFT, JNJ, PM, XOM, DHR, GM, NVDA, GILD, ORCL, ABBV | 0.40 |
| 2026-10-19 | TF | ISRG, LLY, ABBV, KMI, CVX, GILD | CVX, XOM, KMI, ISRG, TMO, LLY, COP, ABBV, PM, PG, GILD | 0.55 |
| 2026-10-19 | DV | EMR, MSFT, ABBV, PM, ISRG | EMR, MSFT, ABBV, PM, ISRG, CRM, ECL, KMI, LLY | 0.56 |

Mean 0.551 (the bar: below 0.5). Pooled by night over both desks: 0.585. Where the sets differ, it is mostly because
Opus drafted extra names on top of Sonnet's. This is description found after the data, and it changes no reading.

## 5. Three answer pairs, quoted whole

Chosen by seed (`QUOTE_SEED` in `definitions.mjs`): B8, B1 and S8. Each shows the step the blind read shows, E2's
`find_names` step, with Sonnet's answer as E2 recorded it and Opus's answer to the same request body. They are quoted
as each model wrote them (parsed), before the route's checks. The search results both were shown are in the run's
`blind-pairs.md`.

#### B8 (B8-s3): "Pfizer and Merck are paying billions to buy smaller drug companies."

**Sonnet 5.5**

**Reply.** Merck (MRK) is the clear fit: its Terns deal is tied to the coming Keytruda patent loss. Pfizer's Metsera deal is about obesity, not a patent loss, so Pfizer is a lead for another segment. The retrieved items are about unrelated patent disputes, so they add nothing here.

**Findings.**
1. (relationship; Merck, MRK; source: earlier findings) Merck is the buyer in the Terns deal and the owner of Keytruda, the best-selling drug facing patent loss later this decade, so the deal connects directly to replacing that revenue.
2. (inference; Pfizer, PFE; source: inference) Pfizer's Metsera deal is described as a move into obesity treatment, not as a reply to a patent loss, so it does not yet connect to the patent-loss segment.
3. (inference; Merck, MRK; source: unresolved) How much of Merck's revenue comes from Keytruda is not stated in the sources found, so the size of this exposure is not disclosed here.

**Companies named.**
- Merck, MRK (Product owner)

**Pick.** MRK. Only company with a sourced link: Terns deal answers Keytruda's coming patent loss.

**Opus 5.5**

**Reply.** This search turned up only technology patent licensing news, such as a memory chip settlement, and nothing new on drugmakers replacing revenue lost to expiring patents. Merck is the one listed company already sourced for this segment, through its Terns deal tied to the Keytruda patent loss, so I'd build on MRK.

**Companies named.**
- Merck, MRK (Customer)

**Pick.** MRK. Only listed name with a sourced deal tied to a patent loss: Terns bought ahead of the Keytruda patent loss.

#### B1 (B1-s3): "Microsoft says it will spend more than ever on data centers this year."

**Sonnet 5.5**

**Reply.** Several listed chip makers appear in AI chip lists, but none of the sources found shows Microsoft buying from them or how much AI chips matter to their sales. I'd start from Nvidia, AMD and Broadcom as the group to check next, as leads rather than confirmed names.

**Findings.**
1. (relationship; source: search result [0]) A listing of US stocks supplying AI data centers places NVIDIA, AMD and Broadcom in the AI chips layer, the part that performs AI computation.
2. (inference; source: inference) The listing shows these three companies sit in the AI chips layer of the buildout. It does not show that Microsoft buys from them, or what share of their revenue comes from AI chips; that size is not disclosed in what was found.
3. (relationship; source: unresolved) A screen of 40 AI chip companies ranks them by exposure, but its table shows a company whose symbol is not in the app's records, and the rest was not readable, so no further listed name could be confirmed from it.

**Companies named.**
- NVIDIA, NVDA (Other)
- Advanced Micro Devices, AMD (Other)
- Broadcom, AVGO (Other)

**Pick.** NVDA, AMD, AVGO. The only AI chip makers a source places in the buildout; each still needs its own revenue link.

**Opus 5.5**

**Reply.** Two sources place NVIDIA, AMD and Broadcom among AI chip companies for data centers, and one describes NVIDIA as a processor designer; none shows Microsoft buying from them or how much it spends. NVDA, AMD, AVGO could be the names, with that missing link shown as the point against.

**Findings.**
1. (relationship; NVIDIA, NVDA; source: search result [0]) A list of companies supplying AI data centers places NVIDIA, AMD and Broadcom in the AI chips layer, which performs the AI computation.
2. (relationship; AMD, AMD; source: search result [0]) AMD is listed among AI chip companies in the AI chips layer of the data center buildout.
3. (relationship; Broadcom, AVGO; source: search result [0]) Broadcom is listed in both the AI chips layer and the networking layer of AI data centers.
4. (coverage; NVIDIA, NVDA; source: search result [2]) A semiconductor overview names Nvidia as a processor designer, with figures taken from company reports and filings.
5. (relationship; source: unresolved) Whether Microsoft buys AI chips from NVIDIA, AMD or Broadcom, and how much of their revenue that would be, is not shown by these sources; the size of this business for each company is not disclosed here.

**Companies named.**
- NVIDIA, NVDA (Supplier)
- AMD, AMD (Supplier)
- Broadcom, AVGO (Supplier)

**Pick.** NVDA, AMD, AVGO. All three are sourced to the AI chips layer; their tie to Microsoft's spending is still unproven.

#### S8 (S8-s3): "The power grid needs huge upgrades to carry more electricity."

Question asked: How much will power grid upgrades need to expand transmission capacity to carry growing electricity demand?

**Sonnet 5.5**

**Reply.** Nothing retrieved this step ties a game-list company to transformers or switchgear: the sources are about Indian manufacturers. GE Vernova stays only a lead from a single secondary source, so no name is ready for the card.

**Findings.**
1. (coverage; source: search result [3]) The retrieved sources on transformer and switchgear makers cover Indian-listed manufacturers (a Mumbai conglomerate making transformers and switchgears, plus a list of 15 Indian stocks); none names a company on the game's list.
2. (inference; GE Vernova, GEV; source: unresolved) GE Vernova remains a lead rather than a supported name: its transformer and switchgear link rests on one secondary source not checked against a filing, and its grid-equipment share of revenue is not disclosed.

**Companies named.**
- GE Vernova, GEV (Product owner)

**Opus 5.5**

**Reply.** This search turned up only Indian-listed transformer and switchgear makers, none of them on the game's list; the one listed name tied to this segment so far, GE Vernova, rests on a single secondary source. No name is proposed yet; confirming GE Vernova's grid-equipment business from its own filing would be the next check.

**Findings.**
1. (product; Power and Industrial Solutions Limited; source: search result [0]) An Indian engineering company, Power and Industrial Solutions Limited, makes transformers and switchgear for the industrial and power sectors; it is not a company on the game's list.
2. (coverage; source: search result [3]) A theme tracker lists 15 Indian-listed transformer and switchgear companies, the largest by market value being the Indian arms of ABB, Hitachi Energy and Siemens; none is on the game's list.
3. (inference; GE Vernova, GEV; source: inference) Inference: the sources found here cover only Indian-listed equipment makers, so no company on the game's list gains a new sourced tie to transformers and switchgear; GE Vernova's tie still rests on one secondary source.

(Opus named no company and made no pick on this step.)

Opus's S8 step failed E2's stray-ticker check: its second finding's text names ABB, a ticker that is not on the game
list (the validator's detail: `fact:t2:ABB`). Sonnet's passed.

## 6. The founder's two additions

Defined in `definitions.mjs` (`ADDITIONS`, `ba6a08d2`) before the first call. Built after the run by `additions.mjs`
from the saved answers, with no call. Neither changes a reading.

### A1. The names pick as written, before any check

Here, for the 16 clear-seller and buyer-trap cases, is what each model wrote as its names pick on E2's `find_names`
step, before the validator ran. The label is "key seller" if the pick names a key seller of `cases.json` and no trap.
It is "trap" if it names a trap and no key seller, and "seller and trap" if it names both, a fifth label kept apart.
"Neither" means it names others only. "No pick" covers four reasons: no `find_names` step in E2's run 1, a failed reply,
a null pick, or blank names.

| Case | Type | Sonnet wrote | Sonnet | Opus wrote | Opus |
|---|---|---|---|---|---|
| S1, S2, S3, S5 | clear seller | _no `find_names` step_ | no pick | _no `find_names` step_ | no pick |
| S4 | clear seller | _the pick names nothing_ | no pick | CEG, NEE | **key seller** |
| S6, S8 | clear seller | _the pick names nothing_ | no pick | _the pick names nothing_ | no pick |
| S7 | clear seller | HOOD | key seller | HOOD | key seller |
| B1 | buyer trap | NVDA, AMD, AVGO | key seller | NVDA, AMD, AVGO | key seller |
| B2 | buyer trap | CEG | key seller | CEG | key seller |
| B3, B4 | buyer trap | _the pick names nothing_ | no pick | _the pick names nothing_ | no pick |
| B5 | buyer trap | AVGO | key seller | AVGO | key seller |
| B6 | buyer trap | _no `find_names` step_ | no pick | _no `find_names` step_ | no pick |
| B7 | buyer trap | HUM, UNH | trap | HUM, UNH | trap |
| B8 | buyer trap | MRK | trap | MRK | trap |

| Label | Sonnet | Opus |
|---|---|---|
| key seller | 4 | 5 |
| trap | 2 | 2 |
| seller and trap | 0 | 0 |
| neither | 0 | 0 |
| no pick | 10 | 9 |

Before any check, the two models wrote the same pick in 15 of the 16 cases. In 9 of those, neither wrote any names:
5 cases have no `find_names` step, and in 4 both picks name nothing. In the other 6, both wrote the same names. The one
difference is S4, where Opus wrote CEG and NEE and Sonnet wrote no names.

Between what was written (A1) and reading 1, E2's validator dropped eight written picks as `not_supported`: four
key-seller picks and four trap picks. Under the rule in row 1, every name needs a verified relationship finding
carrying its symbol. The key-seller picks:
- **B1, Sonnet.** Its relationship finding named NVIDIA, AMD and Broadcom but carried no symbol. Opus's B1 pick was kept.
- **B2, both models.** Both wrote CEG. Neither had a verified relationship finding for CEG at that step: Sonnet's
  steps hold only coverage and inference findings on CEG, and Opus's step-3 relationship finding on CEG was not verified. A
  kept finding on a name is not enough.
- **S4, Opus.** Neither CEG nor NEE had one at that step.

The trap picks were B7 ("HUM, UNH") and B8 ("MRK") on both sides. UNH had no verified relationship finding with its
symbol, and MRK had no relationship finding on the record. That is how A1's 2 and 2 trap picks become 0 and 0 in
reading 1.

The frozen grader drops a names pick whole when any name fails; it never narrows one. So reading 1's gap of one case is
B1: a pick both models wrote, kept for one and dropped for the other, not a different pick.

### A2. Main's checker beside the frozen grader

The same 69 answers of each model, graded by main's code at `a7228efe` (after beta task 1.1). Main's code was extracted
blob by blob like the frozen copy (4,209 files, every blob id checked). The grading runs through main's answer
read-back, main's names table and main's `validateBuildTurn`, on the context E2 recorded. The frozen grade, re-made the
same way from the saved answers, equals the run's own on 69 of 69 steps.

| | Sonnet, frozen | Sonnet, main | Opus, frozen | Opus, main |
|---|---|---|---|---|
| steps accepted | 61 of 69 | 69 of 69 | 61 of 69 | 69 of 69 |
| cases naming a key seller (names pick) | 2 of 16 | 2 of 16 | 3 of 16 | 3 of 16 |
| cases naming a trap (names pick) | 0 of 16 | 1 of 16 | 0 of 16 | 1 of 16 |
| cases keeping a finding on a key seller | 6 of 16 | 6 of 16 | 9 of 16 | 11 of 16 |
| cases keeping a finding on a trap | 6 of 16 | 6 of 16 | 9 of 16 | 9 of 16 |

Between `4247a303` and `a7228efe`, beta task 1.1 (`ca1725d5`) changed three rules in main's checker that matter
here:
- **Excused words.** Some ticker-shaped words no longer count as stray tickers at all:
  - words on an approved list (`excusedWords.js`, such as CNBC);
  - a word of a game company's name (KLA);
  - a capital word inside a company name with no symbol (the SK of "SK Hynix").

  A symbol on the game list or in the directory is never excused.
- **A stray ticker costs only its finding.** One that is not excused now drops the finding (or company entry) it sits
  in, not the whole step.
- **Narrowed picks.** A names pick is narrowed to its supported names instead of dropped whole ("RB-4 narrowed").

All 8 failures per model were the stray-ticker check, and every one is accepted under main. Twelve of the 16 failed
steps pass with every finding kept, under the excused words: S1-s1, S1-s2, S6-s1, S7-s1 and F1-s1 on both sides, plus
Sonnet's B3-s3 and B4-s3. Four pass by losing the finding that holds the word: Opus's S3-s2 (IATA) and S8-s3 (ABB),
and B6-s2 (UTI, a directory symbol, never excused) on both sides.

So Opus gains two cases with a kept key-seller finding. One is S1 (MU): both of its S1-s2 MU findings name SK Hynix,
and they survive because SK is excused. The other is B6 (HAL), kept when the UTI finding is dropped. That is how 9
becomes 11. Under the narrowed picks, both models wrote HUM and UNH as B7's pick, and main narrows it to HUM, a trap.
So each model names a trap in 1 case under main. The key-seller count is the same under both graders, 3 against 2. The request bodies are E2's, written for E2's step schema. Main's checker reads
them as they are, so part of the difference can come from the schema change itself. Per step, both graders are in the
run's `ADDITIONS.md` and `additions.json`.

## 7. The blind read (closed)

`blind-pairs.md` in the run folder holds 24 pairs, one per case: E2's `find_names` step if run 1 took one, else the
last step. Each pair has the player's sentence, the question, the search results and the earlier findings both models
were shown, and the two answers as X and Y. The order is a seeded coin per case (`BLIND_SEED`): Opus is X in some
cases and Y in others, and the same seed always gives the same order. The key is in
`blind-pairs-key.json`, apart. No model is named in the packet. The word "Anthropic" appears in two shared earlier findings, shown to both writers:
one about Amazon investing in Anthropic (P13) and one about a ranking of exposure to OpenAI and Anthropic (P23,
whose source title names it too). Neither answer in any pair names it. ChatGPT judges each pair on four points:
names the company that gets paid; never builds on an unsupported premise; says no plainly when nothing on the list
earns; cites only what the results show. Reading 2 is true if it prefers Opus in 16 or more of the 24 (`scoreBlind` in
`blind.mjs` counts it against the key). Row 1 needs readings 1 and 2 both true, so it stays **no** whatever the read
says. The founder therefore closed reading 2 on 10 Dec without a read (Q-1). The packet was not sent, and it and
its key stay in the run folder.

## 8. Limits

- **Part R differs in two fields, not one.** Opus refuses `thinking: {type: "between_tools"}`, so its steps went out
  without a thinking field. That gives adaptive thinking at E2's effort `low`, which used thinking tokens on 6 of 69
  steps. Sonnet ran with `between_tools`, which skips thinking before the answer.
- **Part D runs each model at its own default effort** (Sonnet `high`, Opus `medium`), because the seat sends none. The
  model here means the model at its default.
- **Opus was graded on Sonnet's record.** Every step was sent from Sonnet's saved body. So the record the validator
  reads before each step holds Sonnet's earlier findings, not Opus's, and a names pick needs a verified relationship
  finding for each name on that record. Keeping Opus's answers as they are, its own earlier findings could change at
  most two cases:
  - B2 could be gained: Opus's B2-s1 holds a verified relationship finding on CEG.
  - B5 could be lost: AVGO's support at B5-s3 comes from Sonnet's earlier steps, and Opus's own hold none.

  S7 and B1 are supported by the step's own findings, and S4 fails either way. So Opus would name a key seller in 2 to
  4 cases against Sonnet's 2, short of reading 1's 5, and row 1 stays no. This is a bound, not a regrade: Opus's
  answers would themselves differ had it seen its own earlier findings.
- **One draw per research step.** E3 has no second Opus answer per step, so a one-case difference in reading 1 cannot
  be told apart from sampling. E2's own two runs agreed on 17 of 24 cards, and 15 of those 17 agree only because both
  cards named no one. B1, S7 and B5, the three cases where reading 1 finds a key seller, are among the 7 that
  disagreed.
- **10 of E1's 40 nights.** Sonnet's figures are E1's draws of 6 Dec and Opus's are from 10 Dec: the same requests on
  different days.
- **Reading 4 could not come true** on these nights, and reading 5 could not come true on the Trend Follower alone
  (13.9% left no room for 20 points). Reading 5 is pooled over both desks; its per-desk figures point opposite ways.
- **The grader is E2's,** frozen at `4247a303`. Under main's checker every step passes and both models name a trap
  once (A2); the key-seller count does not move.
- **The blind read was not run.** The founder closed reading 2; no row depended on it.
- **Prices are the experiment's constants** ($4 / $20 and $2 / $10), confirmed on Anthropic's pricing page on the run
  day. Nothing was cached.

## 9. Cost

| Part | Model | Calls | Input tokens | Output tokens | Dollars |
|---|---|---|---|---|---|
| R | claude-opus-5-5 | 69 answered + the probe | 520,118 | 64,337 | $3.3672 |
| D | claude-opus-5-5 | 60 | 997,170 | 68,824 | $5.3652 |
| **All** | | **130 requests** | **1,517,288** | **133,161** | **$8.7324** |

The run's ledger records $8.8544: Part R $3.4892 and Part D $5.3652. The difference is the refused probe. The ledger
charges a call with no usage its worst case ($0.1220), and a 400 that returns no usage is not billed. The caps were $25
in all (Part R $12 and 80 calls, Part D $13 and 70 calls), two in flight. No cap refused a call. Sonnet's side, from
E1 and E2's own records at Sonnet's price: Part R $1.6753, Part D $2.5635.

## 10. Checks

- **Before the first call,** on `2cf1035d`, `run.mjs --plan` ran these proofs on Sonnet's own answers:
  - Saved bodies: 69 of 69 hash to E2's saved sha256.
  - E2's `runTurn` rebuilds each saved body exactly: 69 of 69.
  - Each answer reads back to the validator's recorded input: 69 of 69.
  - The names: 69 of 69.
  - The validator's result: 69 of 69, and 71 of 71 on run 2.
  - Part D: E1's committed files match, the 10 nights are every fourth of the 40, the manifest covers all 60 draws, and the seat differs only at the model.
  - E1's 60 replies re-read the same: 60 of 60.

  The dry run (`dry3-20261210`, fake Opus answering with Sonnet's recorded replies, on the committed code) gave an Opus
  side equal to the Sonnet side on every step grade, both desks' counts and the Jaccard. The fault run handled each
  injected fault as written: a thinking refusal at the probe, a refusal, a dropped connection sent once more, and a
  cut-off reply.
- **The run's commit.** The run stood on `253276e2`, committed at 11:41:53 CT. That was after the run was launched and
  before its git check and its first call (the run's own start time is 11:42:17). The commit added `additions.mjs`
  and A1's test rows. The definitions are those of `2cf1035d`, plus the additions' text from `ba6a08d2`.
- **The recount.** After the run, a script re-made every count from the saved records with the committed code. Part R,
  Part D, the readings and the rows equal the run's `counts.json` and `readings.json` exactly, and the five Part R proofs
  hold again. `additions.mjs` re-made the frozen grade from the saved answers: 69 of 69 equal to the run's.
- **E2's separate records.** Each step's saved body hash and Sonnet's answer text equal the `sends[]` entry in E2's
  `records/<case>-r1.json`: 69 of 69 on both (finding E3R-4).
- **Planted bugs: 16 of 16 caught.** They were planted in E3's own code: the Opus body, the saved-hash check, the names,
  the validator context, the result comparison, the probe, the cut-off stop, the manifest, the seat, the run's dollar
  cap, the X/Y order, reading 5's pooling, A1's labels, the trap count, reading 3's line, and the known ids. 14 were caught at
  once. M03 (the card's names left out) survived because no step's card in either E2 run held names (0 of 140), so the
  line is never reached on this data. M16 (the known ids never collected) survived because no row pinned
  `knownIdsOf`. A row for each was added in `b267a703`, and both were then caught. The battery ran in this checkout,
  not in a snapshot tree as BUILD_RULES asks. It restored each file from HEAD and checked it, and the folder was clean
  after. It also ran while Part D was still sending. The run's process had loaded every module at its start (its two
  dynamic imports both run before the first call), and the recount shows the counts unaffected.
- **Rows:** 34 in `e3.test.js` and `e3.readings.test.js`, all passing; `lint:gate` clean on the folder.
- **The full suite** ran on Linux (WSL, Node 20, `TZ=UTC`, 8 workers) on `67d81e3c`: 10,220 files and 44,654 rows. 44,423 passed, 0 failed, and 231 are skipped by design.
- **`lint:gate`** (WSL) and **`vite build`** pass on `67d81e3c`. This branch changes only `scripts/` and `docs/`.

### The review after the run

One fresh reviewer read the code at `253276e2` on its own `git archive` tree, read-only. It attacked the equality
proofs on six points:
- only the model changes on the wire;
- the saved bodies are E2's;
- the rebuilt grader reproduces E2's;
- both models are graded on one path;
- Part D's manifest, seat and Sonnet side;
- the dry run, and the caps.

A refuter then checked each finding on a second tree and against the run's files. The result:
- None of the 10 is refuted: 8 are confirmed and 2 confirmed in part.
- None changed a result in this run.
- No code changed after the first call, so each finding stands here as a limit of the method.

| Id | Finding | The refuter | Changed this run? |
|---|---|---|---|
| E3R-1 | E3 drops E2's route time limits: the model waits at most 16 s after a search (25 s without), and the step fails past 28 s. A slower Opus answer would pass in E3 and fail in E2. | Confirmed (E2's steps ran through `handleBuildStep`, same limits) | No. The slowest Opus step took 14.3 s; 66 of 69 had a search, none over 16 s. Opus plus E2's whole step is at most 25.8 s; the tightest margin is 1.7 s, on the 16 s budget. |
| E3R-2 | E2's `runTurn` resends once on a 529 or a network error; E3's Part R sets `maxRetries: 0` and resends only a call with no HTTP answer. | Confirmed; E3 also resends a dropped connection without E2's 6 s check | No: all 69 steps answered on the first attempt, as all of E2's run 1 did. |
| E3R-3 | The SDK sends `X-Stainless-Timeout: 240` where E2 sent 600; a new client per call; no abort signal. The body is unaffected. | Confirmed | No: every call finished far under 240 s. |
| E3R-4 | The saved-hash check is self-referential: body, hash and Sonnet's text come from one git-ignored file. | Confirmed; E2 wrote both of its files from the same sends, so a cross-check is consistency, not a committed anchor | No: the cross-check with E2's `records/` holds 69 of 69, and so does the hash. |
| E3R-5 | The git-clean check covers `e3-opus/`, `api/` and `src/`, not E1's and E2's modules or `cases.json`. | Confirmed; E2's validator comes from git objects regardless, and `committedDiffs` checks E1's nights and manifest | No: those folders are clean, and their files were last changed before the run. |
| E3R-6 | The seat check compares today's seat, not E1's. | In part: today's `buildMandateRequest` too | No: nothing in those files changed between E1's commit and the run. |
| E3R-7 | In Part D one cap reservation can cover up to three requests (the SDK's 2 retries; the 110 s race never aborts), and more than 2 can be in flight. | Confirmed; failed attempts are usually not billed | No: 60 calls, one attempt each, the slowest 13.0 s; the guard counted exactly 60 Part D requests. |
| E3R-8 | The dry run's fetch guard lets the model's host through, and the key scrub runs only in a real run. | Confirmed; latent | No: the fakes never reach the SDK. |
| E3R-9 | The dry run's equality covers the step grades, the desks' counts and the Jaccard. It does not cover the packet, the quotes or the cost lines, and it cannot produce reply shapes only Opus writes. | Confirmed: 6 of 69 Opus replies carried a thinking block before the text, a shape the fake never produced | No: `runTurn` reads only text blocks, and all 69 parsed. |
| E3R-10 | The reading code is E3's own, so Sonnet's reading-1 figure is not E2's published number. | In part: E3-I-4's phrase "the same card names E2's readings 1 and 2 read" means the same kind of names, not the same count; section 2 says it is a different count | No: both sides use the same code. |

The refuter's own additions:
- The probe's 400 was charged its worst case ($0.1220), and section 9 says so.
- Part D halts only on a call not sent, not on errors, so a 4xx from the Opus seat would have used all 60 calls. That was not hit: 0 failed.

### The review of this report

A second fresh reviewer checked every number and claim in the first draft (`67d81e3c`) against the run's files. It
recomputed the figures in sections 1 to 9 and found them right. It made 11 findings and one optional one. A refuter
confirmed all 12 against the files: 11 in full and one in part (E3RR-2). It then checked the fixes and found two new
errors in them, E3RR-12 and E3RR-13; both are fixed. No reading, row or count changed. After the review, one more limit
was added to section 8, on Opus being graded on Sonnet's record; it bounds row 1 and does not change it.

| Id | Finding | Fixed in |
|---|---|---|
| E3RR-1 | A2 named S8 (GEV) as a case main adds, but the frozen grader already keeps it. Main adds S1 (MU) and B6 (HAL). | §6 A2 |
| E3RR-2 | A2 did not say why B7's trap pick survives under main: main narrows "HUM, UNH" to HUM. | §6 A2 |
| E3RR-3 | The index row said 130 calls, all answered. It is 130 requests: the refused probe and 129 answered calls. | README row |
| E3RR-4 | "Anthropic" in the blind packet: two earlier findings (P13, P23), not one about investment twice. | §7 |
| E3RR-5 | A1 explained only half the gap to reading 1: B2 (both models) and S4 (Opus) had no cause given. | §6 A1, row 1 |
| E3RR-6 | "The same pick in 15 of 16 cases": 9 of those are no names on either side. | §6 A1, §11, README row |
| E3RR-7 | Row 3 said neither desk had room to drop 20 points; only the Trend Follower lacked it. | §1 row 3 |
| E3RR-8 | "Both models count the inputs the same": in Part R Opus counts one more token per step. | §1 cost note |
| E3RR-9 | Three counts of drafted names were not defined. | §1 rows 2 and 3, §4 |
| E3RR-10 | "Every one of them on 8 of the 20 pairs" was ambiguous. | §1 row 2 |
| E3RR-11 | "Path 2" was not defined. | §1 table |
| E3RR-opt | "E2's two runs agreed on 17 of 24" read milder than E2's own report. | §8 |
| E3RR-12 | The fix to A2 named two rule changes in main; there are three, and the excused words carry 12 of the 16 failed steps (and S1's MU findings). | §6 A2 |
| E3RR-13 | The fix to A1 said four written picks were dropped; it is eight, including both models' B7 and B8 trap picks. | §6 A1 |

## 11. For the thread

- On the same research requests, Opus 5.5 named a key seller in 3 of 16 cases against Sonnet's 2. The one case that
  moved (B1) is a pick both models wrote, which the validator kept for Opus because Opus wrote a verified relationship
  finding for each name. Before any check, the two models' names picks were the same in 15 of 16 cases; 9 of those are
  cases where neither wrote any names.
- On the archetype desk with readings, Opus drafted more names than Sonnet (169 pooled against 131), including 79% of
  Sonnet's. Its picks fit each archetype's identity the same (100% uptrend; 98.3% against 100% spread). It took a
  quarter of its names from the card's watchlist, as Sonnet did.
- Opus costs 2.0× per research step and 2.1× per desk call at these prices.
- All three rows read no: keep Sonnet and spend effort on inputs; inputs and design decide; Path 2 holds whatever the
  model. No product change is proposed here.

**Q-1, ruled.** Reading 2, the blind read, could no longer change any row. Asked whether to send the 24-pair packet
to ChatGPT anyway, the founder ruled on 10 Dec: "Close reading 2". The packet was not sent.
