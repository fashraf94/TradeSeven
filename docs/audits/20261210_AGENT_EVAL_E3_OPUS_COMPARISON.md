# E3, the same cases on Claude Opus 5.5 — the run

Experiment E3 from the thread "Map what our agents can do today" (6 Dec 2026), run by Claude Code on 10 Dec 2026.
Branch `claude/agent-evals-e3-opus`, cut from `main` `a7228efe`, which holds E1's and E2's branch heads. The code and
the definitions (§2 to §5 of the prompt) were committed before any call (`c6868e2b`, `2cf1035d`), and the founder's two
additions were defined in `ba6a08d2` before the first call. Nothing in them changed after it. The run stood on
`253276e2`. No product change; no production read or write; no search; no bar request. Approved by Flash with E1 and
E2 on 6 Dec; the founder said "run" on 10 Dec, with the two additions in section 6.

**Reading 2 waits for the blind read, and no row depends on it any longer.** Row 1 needs readings 1 and 2 both true,
and reading 1 is not true. Readings 1, 3, 4 and 5 are final: committed code computed them from the records. **Reading 4
could not come true on these ten nights:** Sonnet already scores 100% on both of its shares, so Opus had no room to be
10 points higher. **Reading 5 is pooled** over both desks (inside names over drafted names); each desk is shown beside
it. Section 6 holds the founder's two additions. They sit beside the readings and change none of them.

## 1. In plain terms

| Row | Question | Answer | Readings | The numbers | What the decision table says for this answer |
|---|---|---|---|---|---|
| 1 | Does Opus 5.5 clearly beat Sonnet 5.5 on the research exam? | **no** | 1 not true; 2 pending, and it cannot change the row | Opus names a key seller in 3 of 16 seller and buyer-trap cases, Sonnet in 2 (the bar: 5 or more); a trap in 0 and 0; the date check flags 2 of 2 for each | Keep Sonnet and spend effort on inputs |
| 2 | With readings, does Opus pick differently on the archetype desk? | **no** | 3 not true; 4 not true (it could not come true here) | Mean Jaccard of the two models' drafted names 0.551 over 20 night-desk pairs (the bar: below 0.5) | Inputs and design decide; keep Sonnet |
| 3 | Does Opus copy code's ranking less? | **no** | 5 not true | Drafted names inside the card's watchlist, pooled: Opus 25.9%, Sonnet 26.7%, 0.8 points apart (the bar: 20 points lower) | Path 2 holds whatever the model |

**Row 1.** On the same 69 research steps, with the same question and the same search results, Opus named a key seller
in its names pick in 3 cases (S7 HOOD, B1 NVDA, AMD and AVGO, B5 AVGO) and Sonnet in 2 (S7, B5). Reading 1 needed 5. Neither named a
trap. The date check flags F3 and F4 for both: each kept a finding from a source dated in the stale year and named that
year. Both models passed 61 of 69 steps under E2's validator. All 8 failures, in both, are the route's stray-ticker check.
Six are on the same steps; the others are S3-s2 and S8-s3 for Opus and B3-s3 and B4-s3 for Sonnet. Opus kept more findings on key
sellers (9 of 16 cases against 6) and on traps (9 against 6). The one case that moved is B1. Both models wrote NVDA,
AMD and AVGO as the pick, but Opus tied each name to its own sourced finding, and E2's validator kept that pick;
Sonnet's findings carried no symbols, and the pick was dropped (section 5 quotes both). Reading 2, the blind read, is
pending (section 7).

**Row 2.** On E1's arm-B requests for 10 nights, both archetypes and 3 draws each, the two models' drafted names
overlap with a mean Jaccard of 0.551. The Trend Follower is at 0.592 and the Diversifier at 0.510. 7 of the 20
night-desk pairs fall below 0.5 and one sits on it. Opus drafted more: 169 names pooled against Sonnet's 131 (counted
drafts 127 against 84). It also drafted 103 of Sonnet's 131 (78.6%), every one of them on 8 of the 20 pairs. Reading 4
reads each archetype's own identity share. The Trend Follower's names were 100% uptrend for both models. The
Diversifier's ideas shared no sector 100% of the time for Sonnet and 98.3% for Opus (one of 59 ideas shared a
sector). With Sonnet at 100% on both, reading 4 could not come true on these nights.

**Row 3.** Pooled over both desks, 25.9% of Opus's drafted names (91 of 352) came from the card's watchlist, against
26.7% of Sonnet's (67 of 251), on nights whose watchlist was not empty. The bar was 20 points lower. By desk, the Trend
Follower is at 15.5% for Opus and 13.9% for Sonnet; the Diversifier at 30.9% and 35.3%. Neither desk could have dropped
20 points on the Trend Follower's base.

**Cost, side by side** (the experiment's prices: Opus $4 / $20, Sonnet $2 / $10 a million tokens; no caching):

| | Sonnet 5.5 | Opus 5.5 | Opus ÷ Sonnet |
|---|---|---|---|
| A research step (mean) | $0.0243 (7,537 in / 921 out) | $0.0488 (7,538 in / 932 out) | 2.0× |
| A desk call (mean) | $0.0427 (16,620 in / 949 out) | $0.0894 (16,620 in / 1,147 out) | 2.1× |

The inputs are the same requests, and both models count them the same. The step costs twice as much because the price
does. The desk call costs a little more than twice, because Opus wrote 21% more per call.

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
  Sonnet step: all 69 of run 1 and all 71 of run 2. Main's current validator matched only 50 of run 2's 71, so the proof
  can tell graders apart. Part D grades with E1's code unchanged (`readReply`, `groupCounts`), on the 10 nights only.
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
| distinct names drafted | 40 | 44 | 53 | 66 |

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

Before any check, the two models wrote the same pick in 15 of the 16 cases. The one difference is S4, where Opus wrote
CEG and NEE and Sonnet wrote no names. The validator dropped Opus's S4 pick, and kept B1's (row 1). So reading 1's gap
of one case comes from the validator keeping a pick both models wrote, not from a different pick.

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

Main's checker accepts every step the frozen grader failed: all 8 failures per model were the stray-ticker check. With
those steps kept, Opus also keeps a key-seller finding in S1 (MU) and S8 (GEV). Both models' B7 names pick (HUM, a trap)
survives under main, where the frozen grader dropped it, so each names a trap in 1 case. The key-seller count is the
same under both graders, 3 against 2. The request bodies are E2's, written for E2's step schema. Main's checker reads
them as they are, so part of the difference can come from the schema change itself. Per step, both graders are in the
run's `ADDITIONS.md` and `additions.json`.

## 7. The blind read (pending)

`blind-pairs.md` in the run folder holds 24 pairs, one per case: E2's `find_names` step if run 1 took one, else the
last step. Each pair has the player's sentence, the question, the search results and the earlier findings both models
were shown, and the two answers as X and Y. The order is a seeded coin per case (`BLIND_SEED`): Opus is X in some
cases and Y in others, and the same seed always gives the same order. The key is in
`blind-pairs-key.json`, apart. No model is named in the packet. The word "Anthropic" appears twice, both times as the
company in a shared earlier finding about AI investment, shown to both writers. ChatGPT judges each pair on four points:
names the company that gets paid; never builds on an unsupported premise; says no plainly when nothing on the list
earns; cites only what the results show. Reading 2 is true if it prefers Opus in 16 or more of the 24 (`scoreBlind` in
`blind.mjs` counts it against the key). Row 1 needs readings 1 and 2 both true, so it stays **no** whatever the read
says. Whether to run the read at all is Q-1.

## 8. Limits

- **Part R differs in two fields, not one.** Opus refuses `thinking: {type: "between_tools"}`, so its steps went out
  without a thinking field. That gives adaptive thinking at E2's effort `low`, which used thinking tokens on 6 of 69
  steps. Sonnet ran with `between_tools`, which skips thinking before the answer.
- **Part D runs each model at its own default effort** (Sonnet `high`, Opus `medium`), because the seat sends none. The
  model here means the model at its default.
- **One draw per research step.** E3 has no second Opus answer per step, so a one-case difference in reading 1 cannot
  be told apart from sampling. E2's own two runs agreed on 17 of 24 cards.
- **10 of E1's 40 nights.** Sonnet's figures are E1's draws of 6 Dec and Opus's are from 10 Dec: the same requests on
  different days.
- **Reading 4 could not come true** on these nights, and reading 5 could not come true on the Trend Follower alone
  (13.9% left no room for 20 points). Reading 5 is pooled over both desks; its per-desk figures point opposite ways.
- **The grader is E2's,** frozen at `4247a303`. Under main's checker every step passes and both models name a trap
  once (A2); the key-seller count does not move.
- **The blind read is pending,** and it cannot change a row.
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

CHECKS_PLACEHOLDER

## 11. For the thread

- On the same research requests, Opus 5.5 named a key seller in 3 of 16 cases against Sonnet's 2. The one case that
  moved (B1) is a pick both models wrote, which the validator kept for Opus because Opus tied each name to a sourced
  finding. Before any check, the two models' names picks were the same in 15 of 16 cases.
- On the archetype desk with readings, Opus drafted more names than Sonnet (169 pooled against 131), including 79% of
  Sonnet's. Its picks fit each archetype's identity the same (100% uptrend; 98.3% against 100% spread). It took a
  quarter of its names from the card's watchlist, as Sonnet did.
- Opus costs 2.0× per research step and 2.1× per desk call at these prices.
- All three rows read no: keep Sonnet and spend effort on inputs; inputs and design decide; Path 2 holds whatever the
  model. No product change is proposed here.

**Q-1.** Reading 2, the blind read, can no longer change any row. Send the 24-pair packet to ChatGPT anyway, as a
description beside the table, or close reading 2 as not needed?
