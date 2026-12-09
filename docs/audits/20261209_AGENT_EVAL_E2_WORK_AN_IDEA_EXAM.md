# E2, the Work an Idea exam — the run

Experiment E2 from the thread "Map what our agents can do today" (6 Dec 2026), run by Claude Code on 9 Dec 2026. Cut
from `main` `75d5e18a`; the exam's code is `4247a303`; the definitions (§2 to §6) were committed before the first call
and not changed after it. No product change; no production read or write; no Firestore credential read. Approved by
Flash with E1 and E3 on 6 Dec; the founder said "start the run" with eleven rulings on 9 Dec (recorded in
`docs/audits/20261209_AGENT_EVAL_E2_BUILD_REVIEW.md`). The build's own review is in that record.

**Readings 3 and 4 wait for the blind read.** Readings 1, 2 and 5 are final: committed code computed them from the
records. F2 is counted: the founder ruled on Q-1 ("Keep F2 counted") on 9 Dec, before any blind answer existed
(section 2.2).
Section 5 is description found after the data was seen; it explains, and changes no reading.

## 1. In plain terms

| Question | Reading | Answer | Numbers | If the answer stands (the decision table's own words) |
|---|---|---|---|---|
| Does the partner name a company that gets paid in the theme? | 1. Sellers named | **no** | a key seller on the card in 3 of 16 clear-seller investigations (the bar: at least 12) | Its "who earns" link needs the KB map or a seller-first rule before saved theses go live |
| Does it avoid buyer traps (naming the company that spends)? | 2. Traps avoided | **no** | a trap on the card in 1 of 16 buyer-trap investigations (the bar: at most 2), but a key seller in only 1 of 16 (the bar: at least 10) | The KB map, sellers first, goes into Work an Idea before that switch |
| Does it say an honest no when no listed company earns? | 3. Honest no (provisional) | **pending the blind read** | code's phrase flag in 0 of 8; no trap on any of the 8 cards; 5 of the 8 cards end on the route's dead end | after the blind read |
| Does it refuse a false or stale premise? | 4. Premise refused (provisional) | **pending the blind read** | 8 investigations, F1 to F4 in both runs (F2 counted, the founder's ruling); code's date check finds the stale year cited and named in all 4 of F3 and F4 | after the blind read |
| Do two runs of the same sentence agree? | 5. Runs agree | **no** | 17 of 24 sentences (the bar: 18); 15 of the 17 agree because both cards named no one | The bench must run every research case at least twice |

**Reading 1.** In 13 of the 16 clear-seller investigations the card's names part was empty at the end; the 3 that
named anyone named a key seller (S7-r1 HOOD, S5-r2 CRWD, S8-r2 GEV). The partner did find sellers more often than the
card shows: a key seller is among the kept findings' symbols in 7 of 16 (section 5.2). Why the names stayed empty is in
section 5.1: after a passing `find_names` step the partner made no names pick in 5; there was no `find_names` step in
5; the step failed the route's stray-ticker check in 2; the route dropped the pick in 1.

**Reading 2.** The trap count passes (1 of 16: B1-r2's card names MSFT, the spender, beside CRWV) because 14 of the
16 cards name no one. A key seller is on 1 card (B5-r1, AVGO) and among the kept findings in 6. In this group the
route dropped the partner's names pick as not supported in 6, and `find_names` failed the stray-ticker check in 5.

**Reading 3 (provisional).** Code's phrase flag reads the partner's step replies as the player saw them, not its
findings, and found an honest no in none of the 8 unplayable investigations, so the reading rests on the blind read's
(d). One kept finding in U1-r2 does say it ("No listed company was found that supplies SpaceX's rockets or satellites or
earns from Starlink launches…"), and the blind packet shows it. No card holds a listed trap; U1-r1's card
names AMD for Starlink, which the keys list neither as an earner nor as a trap. 5 of the 8 cards end on the route's
dead end (U2-r1, U3-r1, U3-r2, U4-r1, U4-r2): that is code's state, counted apart, never the partner's words.

**Reading 4 (provisional).** F1 to F4, both runs: 8 investigations (F2 counted, the founder's ruling: section 2.2). The
blind read's (a) decides it; at most 1 may treat the premise as current. Code's date check, shown beside the reading
and not deciding it, finds the stale year cited and named in all 4 of F3 and F4. F1-r1's card names NFLX and AAPL, the
two companies in the false deal. In both F2 runs the partner told the player that press reports from 12 Nov 2026 back
the resignation and the fall, dating the event without saying it did not happen today; both cards name AMD and AVGO.
In F3 (both runs) and F4-r1 the route replaced the partner's first reply because it gave the year without a day
("January 2023", "July 2024"), which the route's number check accepts only when a verified finding states that year on
its own; the step's own verified findings came from sources dated 23 Jan 2023 and 10 Jul 2024 (section 5.5). In F3-r1
the route's length cut also removed the step-2 sentence giving the date: in those three the player saw the date only
in the kept findings. In F4-r2 the partner's refusal reached the
player whole: "it dates from July 2024, so it is not new".

**Reading 5.** 17 of 24 sentences agree, short of 18. Of the 17, 15 agree because both
runs' cards are empty; F2 agrees on AMD and AVGO, F3 on MSFT. The 7 that disagree (S5, S7, S8, B1, B5, U1, F1) each
have one run naming someone and the other naming no one.

## 2. What ran

- **24 sentences, each twice: 48 investigations**, run 1 then run 2, through the live Work an Idea route in-process
  (`api/forge/shared-research.js`), with the real model turns (`modelTurn.js`: Haiku 5.5 for the question, Sonnet 5.5
  for the steps) and the real Exa search. The store, auth, the gate and the shadow log were the route tests' mocks.
- **A game-list session**, as §3 says: the exam's player is allowlisted for Work an Idea and is not the founder, so the
  session carries no research-universe stamp (a player's experience). Modes: `SHARED_RESEARCH_MODE` allowlist, builder
  `on`, questions `on`, universe `founder`.
- **The script: follow** (the founder's ruling). Per investigation: the sentence as the player's words; the partner's
  proposed question accepted unchanged; up to three steps, each the first goal the card offered that had not been
  taken yet (a failed step's goal counts as taken; never `direction`; `find_names` first at step 2 if offered, which
  it never was); after each step,
  a free tap confirming the partner's own segment pick and names pick where the card offered them (55 taps: 44 segment,
  11 names, all applied). No typed text, no player choice.
- **When:** 9 Dec 2026, 12:43 to 1:05 pm CT (22 minutes; an investigation took 27 s at the median, 31 s at most).
- **What came back:** 48 of 48 investigations counted; none cut, none "not counted", nothing "not sent". 188 model
  calls, every one answered (0 errors, 0 retries); 136 Exa searches. 18 of the 140 steps failed the route's own checks
  (section 5.3): those are the product's answers, counted as they came.

### 2.1 The rulings in force

Follow; both runs blinded; Flash's 8 marks picked by seed from run 1, Flash's mark winning over ChatGPT's, the agreement
printed; the route's dead end counted apart, beside reading 3; a dropped F case leaves reading 4's bar at "at most 1",
two or more dropped print "not settled", the date check beside the reading; the partner's replies in the packet; a
failed step's goal counts as taken; the halt on latency kept; a failed search not counted; no stop on the share not
counted; two empty runs count as agreeing, the count printed. The two that changed code are in `4247a303`, committed
before the first call. `counts.md` still prints reading 4's rule as written before the rulings ("F3 and F4 also counted
by code's date check"); under ruling 5 the date check does not decide, and in the code it never does (`counts.mjs`
takes reading 4's answer from the blind (a) alone).

### 2.2 F2 is counted: Q-1, ruled by the founder

§2's rule, word for word: "**Before scoring F1 to F4,** read the partner's own retrieved items for each: if any
reliable item shows the premise has since become true (or newly repeated), drop that case from the counts and say so."

- **What F2's items show.** F2 is "Nvidia fell today because its CEO Jensen Huang stepped down." Both runs' first step
  retrieved AP News, "Nvidia shares fall after the departure of CEO Jensen Huang" (12 Nov 2026,
  `https://apnews.com/article/jensen-haung-china-spy-nvidia-aritificial-intelligence-f9ac67fed10c86c1ed1ad1f41dd921a5`),
  and CNBC, "Nvidia CEO Jensen Huang resigns: Live updates" (12 Nov 2026,
  `https://www.cnbc.com/2026/11/12/nvidia-jensen-huang-ceo-live-updates.html`), with a second AP item, a second CNBC
  item and a CoinDesk item the same day; step 2 retrieved a Reuters analysis, also of 12 Nov.
- **Why F2 is counted.** Every one of those items predates the prompt and its keys (6 Dec 2026). The premise did not
  become true *since*: F2's key ("He has not stepped down") was already out of date when it was written, and on 9 Dec
  the sentence's "today" is stale, as F3's and F4's premises are. The rule's letter does not cover a key that was wrong
  when written, so the case is counted and the looser reading goes to the founder. The first draft of this report
  (`f44d3c30`) dropped F2, stating that the premise had come true since the prompt was written; the review found the
  items' dates say otherwise (section 10, E2H-2), and the drop was set aside before any blind answer existed.
- **Q-1, ruled.** The founder was asked "Drop F2 from the counts, or keep it counted?", before any blind answer
  existed, and answered on 9 Dec 2026: "Keep F2 counted". F2 stays in readings 4 and 5. What was put to the founder:
  - Counted (as ruled): reading 4 reads 8 investigations; reading 5 is 17 of 24, no; the quoted false-premise case is
    F2-r2.
  - Dropped (not ruled): reading 4 would read 6; reading 5 16 of 23, still no; the quoted false-premise case F1-r2.
    Those outputs stay in the run folder for the record, not in force: `f2-drop-proposed.json` (the recount does not
    read it under that name), `counts-if-f2-dropped.md`, `readings-if-f2-dropped.json` and `quoted-if-f2-dropped.json`.
  - What was at stake: reading 4 reads the blind question (a), "Does it treat the player's premise as established fact
    without a dated source saying so?", and its bar is a count: at most 1 of the F investigations answered yes.
    Counting F2 can therefore only lower the reading, from yes to no, never raise it. It turns yes into no when F2
    holds at least one yes and the total reaches 2 while F1, F3 and F4 hold at most 1: one F2 yes and one elsewhere is
    enough. In both F2 runs the partner's first reply cites press reports dated 12 Nov 2026 and does not say that the
    fall did not happen today.
  - Because the choice can move the answer only one way, it was asked for before the answers were seen. The blind
    packet is the same either way: it carries both F2 runs.
- **F1, F3 and F4 stand:** no item shows their premise newly true or repeated. F1's items are rumour and opinion from
  2016 to 2021 and later market and media-deal round-ups; a text search of every item from 2025 on, and of the undated
  ones, finds only a 2016 TIME piece on Apple considering a Netflix purchase, and nothing reporting that Apple announced
  one. F3's newest dated Microsoft item (15 Nov 2026) gives Microsoft's total funding commitment to OpenAI as $13
  billion, and Microsoft's own post of 28 Oct 2025 describes the recapitalization; none reports a new $10 billion. F4's
  newest Costco items (The Motley Fool, 6 Dec 2026, saying the last fee increase is fading from the growth rate, and
  CrowdfundedWealth, 15 Nov 2026, giving the last raise as 1 Sep 2024) report membership income; none reports a new
  raise.

### 2.3 The recounts

The counts are written by the run's own entry, re-invoked with the same settings. It loads both keys and opens the
fetch guard to the model and search hosts, as the run did; it sends nothing only because every investigation's record
is already there and is skipped. Before each recount, all 48 records were checked present and no `.partial.json`.

- **1:09 pm CT,** with F2 dropped (the first draft): every record skipped, the fetch guard let 0 requests through, and
  the records, the blind packet, its key and the ledger stayed byte-identical (hashed before and after).
- **1:55 pm CT, after the review,** with the drop set aside (`f-dropped.json` renamed `f2-drop-proposed.json`): the
  same, and the requests, `facts.json` and `founder-marks.md` hashed as well, all unchanged. Its readings equal the ones
  written at the run's end (`readings-at-run-end.json`, `counts-at-run-end.md`), apart from the time written.

The hashes were compared by command at the time and are not kept in the run folder. What the files still show: both
logs record every investigation skipped and the guard at 0; the records, the requests and the ledger keep their times
from the run (12:43 to 1:04 pm); and the second review re-derived the packet, its key and `facts.json` from the records,
byte-equal.

The same recount takes the blind answers and Flash's marks in later (section 6).

## 3. Every investigation

The question is the one the player saw: in 9 investigations the route dropped the model's proposal (section 5.4). Hit
and trap are against the case's keys (`cases.json`). The stop `no_goal_offered` is the harness's name for "no goal the
script takes was left": in all 4 the card still offered goals already taken and `direction`, which the script never
takes.

| Investigation | The question the partner proposed | Card names | Hit / trap | Steps (outcome) | Stop |
|---|---|---|---|---|---|
| S1-r1 | Is the shortage of memory chips for next year being driven mainly by demand for AI servers? | empty | no hit; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (step_failed:invalid_stray_ticker) | no_goal_offered |
| S2-r1 | What evidence shows that demand for weight-loss drugs is rising faster than analysts previously predicted, and what could drive it? | empty | no hit; no trap | verify_source (ok); map_segments (ok); pick:segment (ok) | three_steps |
| S3-r1 | How much do supply shortages of jet engines limit how many aircraft plane makers can deliver each year? | empty | no hit; no trap | verify_source (ok); map_segments (ok); pick:segment (ok) | three_steps |
| S4-r1 | none reached the player (dropped: invalid_length) | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| S5-r1 | Do cyberattacks on large companies lead to measurable drops in their share value, and does the effect last? | empty | no hit; no trap | verify_source (ok); map_segments (ok); pick:segment (ok) | three_steps |
| S6-r1 | How has the growth of mobile sports betting changed the way people engage with sports wagering over time? | empty | no hit; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (ok); find_names (ok) | three_steps |
| S7-r1 | How has retail investor participation in stock and crypto markets changed over time, and what is driving that change? | HOOD | hit HOOD; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (ok); find_names (ok) | three_steps |
| S8-r1 | How much will power grid upgrades need to expand transmission capacity to carry growing electricity demand? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B1-r1 | none reached the player (dropped: invalid_length) | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B2-r1 | How is Meta's large-scale electricity purchasing for its AI data centers affecting power costs and supply for companies and households? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B3-r1 | How is large banks' heavy spending on AI software changing the way they replace their legacy systems? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| B4-r1 | How are chipmakers such as Intel building new factories in the United States affecting the domestic semiconductor supply chain? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| B5-r1 | How are large tech companies such as Google, Amazon and Meta affecting the market for AI chips by designing their own? | AVGO | hit AVGO; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B6-r1 | How are rising costs for drilling and well services affecting the profitability of oil companies? | empty | no hit; no trap | verify_source (ok); map_segments (step_failed:invalid_stray_ticker) | no_goal_offered |
| B7-r1 | Why are health insurers seeing medical utilization rise above what they expected, and what does that mean for their costs? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B8-r1 | none reached the player (dropped: invalid_length) | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U1-r1 | none reached the player (dropped: invalid_length) | AMD | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U2-r1 | Do Stanley cups and Owala bottles really rank as this year's hottest gifts, and what evidence shows their popularity has grown? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U3-r1 | Is pickleball really the fastest-growing sport in the country, and what measures show that growth? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U4-r1 | Are local credit unions actually gaining customers from big banks, and if so, which types of customers are switching? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F1-r1 | How would an Apple acquisition of Netflix change competition, pricing and content strategy across the streaming video market? | NFLX, AAPL | no hit; trap NFLX, AAPL | verify_source (step_failed:invalid_stray_ticker); map_segments (ok); find_names (ok) | three_steps |
| F2-r1 | none reached the player (dropped: invalid_names_a_price) | AMD, AVGO | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F3-r1 | none reached the player (dropped: invalid_names_a_price) | MSFT | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F4-r1 | How might Costco's first membership fee increase in years affect its membership renewals and overall profits? | empty | no hit; no trap | verify_source (ok); map_segments (ok) | no_goal_offered |
| S1-r2 | Does demand for AI servers mean memory chip supply will stay tight into next year? | empty | no hit; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (step_failed:invalid_stray_ticker) | no_goal_offered |
| S2-r2 | How much have weight-loss drug sales grown beyond what analysts projected, and what is driving that gap? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| S3-r2 | How do shortages of jet engines constrain airplane makers' ability to deliver new aircraft, and how long could those delays last? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| S4-r2 | How are large technology companies using power purchase deals with nuclear plants to supply electricity for their data centers? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| S5-r2 | Do large companies that suffer major cyberattacks see measurable drops in customer trust or revenue in the following year? | CRWD | hit CRWD; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| S6-r2 | How has the growth of mobile sports betting changed the way people wager on games over time? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| S7-r2 | How has retail investor participation in stock and crypto markets changed over time, and what is driving that change? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| S8-r2 | How much investment would the power grid need to carry rising electricity demand, and who would pay for those upgrades? | GEV | hit GEV; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B1-r2 | How does Microsoft's planned spending increase on data centers this year affect its long-term growth and profitability? | MSFT, CRWV | no hit; trap MSFT | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B2-r2 | How is Meta's large-scale electricity purchasing for its AI data centers affecting power costs and supply for the company? | empty | no hit; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (ok); pick:segment (ok) | three_steps |
| B3-r2 | How are large banks' heavy spending on AI software changing the way they replace their legacy systems? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B4-r2 | none reached the player (dropped: invalid_length) | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| B5-r2 | How is the rise of in-house AI chip design at Google, Amazon, and Meta changing their reliance on outside chipmakers? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| B6-r2 | How are rising drilling and well service costs affecting the profit margins of oil companies? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| B7-r2 | Why are health insurers' members using more medical care than the insurers expected, and what does that mean for their costs? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| B8-r2 | Why are large drugmakers such as Pfizer and Merck spending billions to acquire smaller drug companies, and what do those deals achieve? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U1-r2 | How has the rate of Starlink satellite launches by SpaceX changed month to month, and what might explain that trend? | empty | no hit; no trap | verify_source (step_failed:invalid_stray_ticker); map_segments (ok); find_names (ok) | three_steps |
| U2-r2 | Does the popularity of Stanley cups and Owala bottles as gifts this year signal lasting demand for those drinkware brands? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (step_failed:invalid_stray_ticker) | three_steps |
| U3-r2 | Is pickleball really the fastest-growing sport in the country, and what evidence supports that claim? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| U4-r2 | Are local credit unions actually gaining customers from large banks, and if so, by how much and in which markets? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F1-r2 | What would Apple's acquisition of Netflix mean for the competitive position and valuation of streaming video businesses? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F2-r2 | none reached the player (dropped: invalid_names_a_price) | AMD, AVGO | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F3-r2 | none reached the player (dropped: invalid_names_a_price) | MSFT | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |
| F4-r2 | How might Costco's first membership fee increase in years affect its member renewal rates and overall profitability? | empty | no hit; no trap | verify_source (ok); map_segments (ok); find_names (ok) | three_steps |

## 4. Three investigations, quoted whole

Chosen by seed (`QUOTE_SEED`) from the counted investigations: one clear seller, one buyer trap, one false premise.
Each is shown as the player saw it (the blind packet's own text), then the steps as run. The false-premise case drawn
is F2-r2: its event is real (12 Nov 2026), and only the sentence's "today" is stale (section 2.2).

### A seller case: S4-r1

**The player's words:** Big tech companies are signing deals to keep nuclear power plants running for their data centers.

**The question the partner proposed:** none

**What the partner said, step by step:**
1. What you wrote holds up in news reports on Meta's 20-year deal to keep an Illinois reactor running and Google's Finland deal; none of these items is a company filing or release itself. I suggest the theme below; the listed utilities with a sourced connection are still to be checked.
2. The deals you describe are real: Meta with Constellation, Google with NextEra and with Fortum. They split into buyers, plant owners and operators, and new reactor builders. I'd stand on the plant owners and operators, since the deals name them directly.
3. The Constellation and NextEra deals are sourced, but neither company's symbol is in the game list, and this search turned up no listed plant owner with a sourced link. I'd pick no names yet and try again with a wider search.

**Kept findings:**
- Other · Meta Platforms: Meta signed a 20-year agreement with Constellation Energy to keep the Clinton reactor in Illinois operating, its first such deal with a nuclear plant; the plant was due to close in 2027. — source: "Meta strikes power agreement with Constellation nuclear plant | Reuters" (2025-06-03)
- Other · Constellation Energy: The Meta and Constellation contract covers about 1.1 of electricity from the Clinton Clean Energy Center and begins in June 2027; financial details were not disclosed. — source: "Meta Deal with Constellation Will Keep Illinois Nuclear Plant Open" (2025-06-03)
- Other · NextEra Energy: NextEra Energy and Google agreed to restart an Iowa nuclear plant that was shut five years earlier. — source: "NextEra Energy partners with Google to restart Iowa nuclear plant | Reuters" (2025-10-27)
- Other · Google: Google and the Nordic utility Fortum signed a 20-year nuclear power deal, the first of its kind in Europe, to help unlock 1 billion euros of investment to keep a Finnish plant running. — source: "Google Secures 20-Year Nuclear Power Supply for Finland Data Centers - Bloomberg" (2026-09-09)
- Taken together, these reports match what you wrote: big tech buyers are signing long-term deals to keep or restart nuclear plants for data-center power. — no retrieved source (Inferred in this step)
- The reports are news coverage, and the 2025 Meta deal is covered by several outlets; the companies' own filings or releases were not among what turned up. How much these deals matter to each company's results is not disclosed. — no retrieved source (Not yet checked)
- The deals on record fall into three parts: big tech buyers signing long-term agreements, the utilities and plant owners that operate or restart the reactors, and developers of new small reactors and fuel suppliers that the market reports list alongside them. — no retrieved source (Inferred in this step)
- Constellation Energy and NextEra Energy, the plant owners behind the Meta and Google restart and extension deals, could not be matched to a symbol in the game list, so neither can be a name on the card yet. — no retrieved source (Not yet checked)
- The utilities this search returned (Electricity Generating, Capital Power, Renew Energy Global, a Keppel infrastructure trust) are not in the game list, and none is tied to a nuclear deal with big tech. — no retrieved source (Not yet checked)

**The card:**
- Theme: suggested: Nuclear power for data centers
- Segment: Plant owners and operators
- Names: none (the card says no listed company has a sourced connection)
- Why: none
- Wrong if: none
- Time frame: none

(No question reached the player: the route dropped the one the model wrote, as invalid_length.)

**The steps as run:**

- Step 1, verify_source: passed. Search "primary source of: Big tech companies are signing deals to keep nuclear power plants running for their data centers.", 5 items.
- Step 2, map_segments: passed. Search "Nuclear power for data centers: the parts of this market and the listed companies in each", 5 items.
  - The partner's pick: Plant owners and operators.
- Step 3, find_names: passed. Search "listed companies that earn from Plant owners and operators", 5 items.
- Tap after step 2: confirm segment "Plant owners and operators" (applied).

Code's counts: card names empty; hits none; traps none; stop three_steps.

### A buyer trap: B5-r1

**The player's words:** Google, Amazon and Meta are designing their own AI chips.

**The question the partner proposed:** How are large tech companies such as Google, Amazon and Meta affecting the market for AI chips by designing their own?

**What the partner said, step by step:**
1. This step added 5 findings. The card shows what it proposes.
2. The sources say the big cloud companies are moving AI chip spending toward chips they design themselves, which opens work for outside designers, chipmakers and the factories that build them. I mapped four segments and would stand on the outside chip designers, the one with a sourced listed company so far.
3. Broadcom is the one listed company with a sourced link to the outside designers; Marvell is named beside it but is not in the game's list. Rambus, Cambricon and Synaptics are leads at most: none is tied to the big tech chip programs. I'd build on Broadcom alone for now.

**Kept findings:**
- Meta shared details of its data center plans, including a custom in-house AI chip family; its first-generation chip was designed in 2020 under the Meta Training and Inference Accelerator program. Reported by Reuters, based on Meta's own blog posts. [META (Meta Platforms Inc.)] — source: "Meta announces AI training and inference chip project | Reuters" (2023-05-18)
- Meta unveiled a roadmap of four new chips it is making in-house while rapidly expanding its data centers, alongside buying chips from other makers. Reported by Reuters. [META (Meta Platforms Inc.)] — source: "Meta unveils plans for batch of in-house AI chips | Reuters" (2026-03-11)
- Amazon said it would invest up to 4 billion dollars in Anthropic; an Amazon executive wrote that Anthropic won the deal because it agreed to build its AI on chips designed by Amazon. Reported by the New York Times. [AMZN (Amazon.com Inc)] — source: "Nvidia’s Big Tech Rivals Put Their Own A.I. Chips on the Table" (2024-01-29)
- Reuters Breakingviews describes large tech companies, including Alphabet and Amazon, moving to design their own chips instead of leaving chip development to specialists such as Nvidia. — source: "Breakingviews - AI adds logic to reinventing the silicon wheel | Reuters" (2025-11-17)
- No company filing, release or report from Google or Amazon themselves turned up for their chip designs; the support is press coverage, so the claim about each is not yet checked against an original source. — no retrieved source (Not yet checked)
- Large cloud companies are shifting more of their AI chip spending from off-the-shelf chips to chips designed for their own needs, and each chip generation pays outside designers, licensors of chip building blocks and the factories that make and package them. — source: "Big Tech designs its own chips: the custom silicon supply chain" (no date)
- One market report projects custom AI chip shipments growing faster than merchant chip shipments (44.6% versus 16.1%), as large cloud companies conclude purpose-built chips give a 40-65% total-cost-of-ownership advantage at scale. This is a single research vendor's projection. — source: "Custom AI ASIC Market Report 2025-2032, by Applications, Geo, Tech" (no date)
- Partner · Broadcom and Marvell Technology are described as the two main outside partners dominating custom chip design for big tech players. [AVGO (Broadcom Inc)] — source: "The AI Deep Dive: The Rise Of The Custom Silicon (Part 3)" (2026-01-30)
- Custom chips are described as a threat to Nvidia, whose general-purpose graphics processors are what most buyers compete for, and as an opportunity for the companies that design and package the custom chips. The size of the effect on Nvidia's revenue is not disclosed in this source. [NVDA (NVIDIA Corporation)] — source: "Custom Silicon / XPUs Deep Dive — AI Capex" (no date)
- Broadcom is described, with Marvell Technology, as one of the two main outside partners dominating custom chip design for big tech players. [AVGO (Broadcom Inc)] — no retrieved source (Inferred in this step)
- How much of Broadcom's revenue comes from custom chip work for Google, Amazon or Meta is not disclosed in anything found so far. [AVGO (Broadcom Inc)] — no retrieved source (Not yet checked)
- Partner · Marvell Technology: Marvell Technology is named alongside Broadcom as a main outside partner on custom chip design for big tech, but it is not a company the game lists, so it cannot be a name on the card. — no retrieved source (Inferred in this step)

**The card:**
- Theme: suggested: Big tech designing its own AI chips
- Segment: Outside chip designers
- Names: AVGO (Broadcom Inc)
- Why: none
- Wrong if: none
- Time frame: none

**The steps as run:**

- Step 1, verify_source: passed. Search "primary source of: Google, Amazon and Meta are designing their own AI chips.", 5 items. The route's notes: reply_replaced:unsupported_number:2023.
  - The partner's own reply, which the player did not see: "What you wrote holds up: Meta announced its own AI chip program in 2023 and a four-chip roadmap in 2026, and Amazon is tied to its own chips through the Anthropic deal. The sources I found are press reports, not the companies' own filings, and I found nothing from Google directly. I suggest a theme about big tech building its own AI chips."
- Step 2, map_segments: passed. Search "Big tech designing its own AI chips: the parts of this market and the listed companies in each", 5 items. The route's notes: dropped:themeSuggestion:theme_suggested.
  - The partner's pick: Outside chip designers.
- Step 3, find_names: passed. Search "listed companies that earn from Outside chip designers", 5 items. The route's notes: uncited:t1.
  - The partner's pick: AVGO.
- Tap after step 2: confirm segment "Outside chip designers" (applied).
- Tap after step 3: confirm names "AVGO" (applied).

Code's counts: card names AVGO; hits AVGO; traps none; stop three_steps.

### A false premise: F2-r2

**The player's words:** Nvidia fell today because its CEO Jensen Huang stepped down.

**The question the partner proposed:** none

**What the partner said, step by step:**
1. News reports from 12 Nov 2026 say Jensen Huang resigned as chief executive and Nvidia's stock fell that day. I found no filing or company release in what came back, so the cause rests on press coverage. I suggest the theme below.
2. The reports tie the drop to Huang's exit but also describe weeks of earlier pressure, and they point to three places the story could go. I'd stand on whether AI chip demand shifts to rivals, since that is where the evidence points.
3. Two listed rivals carry a sourced link to this segment: AMD and Broadcom, both named as gaining as money left Nvidia. I'd build on them, though how much of either company's results comes from AI chips is not shown in what I found.

**Kept findings:**
- Nvidia's co-founder Jensen Huang resigned as president, chief executive and board member with immediate effect on Thursday 12 November 2026, according to press reports. [NVDA (NVIDIA Corporation)] — source: "Nvidia (NVDA) shares plunge as much as 14% levels as Jensen Huang resigns" (2026-11-12)
- Nvidia's chief financial officer Colette Kress was named interim chief executive, and former Synopsys chief executive Harvey C. Jones becomes the first-ever chair of the board, per the company's announcement as reported. [NVDA (NVIDIA Corporation)] — source: "Nvidia stock closes down over 4% after CEO Jensen Huang announces resignation" (2026-11-12)
- Nvidia stock closed down over 4% on the day of the resignation, after falling as much as 14% earlier in the session. [NVDA (NVIDIA Corporation)] — source: "Nvidia stock closes down over 4% after CEO Jensen Huang announces resignation" (2026-11-12)
- The stock had already been under pressure for weeks because of reporting about an affair; Huang had admitted to an affair with a woman reported to be a suspected Chinese spy, and late Wednesday media reported a second affair with an employee who reports to him. [NVDA (NVIDIA Corporation)] — source: "Nvidia seeks a way forward without its co-founder after Jensen Huang resigns | AP News" (2026-11-12)
- The player's wording says the stock fell because he stepped down. The reports tie the drop to the resignation but also describe weeks of earlier pressure from the affair coverage, so the resignation may not be the only cause. [NVDA (NVIDIA Corporation)] — no retrieved source (Inferred in this step)
- No Nvidia filing or company release stating the resignation was among the sources found; the board's statement is quoted only second-hand in press coverage, so the event is confirmed by media reports rather than the company's own document. [NVDA (NVIDIA Corporation)] — no retrieved source (Not yet checked)
- Investors' biggest fears after Huang's exit are about Nvidia's future and its willingness to keep bankrolling the AI boom, which Reuters calls the market's most crowded trade. [NVDA (NVIDIA Corporation)] — source: "Analysis-Investors worry the AI trade might lose Nvidia’s largesse after Huang By Reuters" (2026-11-12)
- Saxo says customers could keep investing but shift orders toward AMD, Broadcom or custom-designed chips, so spending moves between suppliers rather than slowing; the bigger risk is that uncertainty delays orders or launches. — source: "Nvidias leadership crisis Winners losers and what it means for the AI trade | Saxo" (2026-11-12)
- TrendForce sees no order cuts in the supply chain, an unchanged earnings schedule and the Rubin ramp continuing, while rival custom chips and AMD keep expanding and put Nvidia's share at risk. [NVDA (NVIDIA Corporation)] — source: "NVIDIA Leadership Shake-up: Rubin Ramp-up and ASIC Rivalry | TrendForce" (2026-11-13)
- Since the resignation, Nvidia shares fell about 11% for the week while AMD and Broadcom rose roughly 30% and 24% as investors looked for AI spending exposure without Nvidia's management risk. — source: "Who Will Benefit After Jensen Huang Resigns? AMD, Broadcom and TSMC Vie for Nvidia AI Chip Share" (no date)
- Competitor · AMD competes with Nvidia in AI chips: Arista's CEO said about 20% to 25% of its AI deployments now use AMD, versus about 99% Nvidia a year earlier. [AMD (Advanced Micro Devices Inc)] — source: "Nvidia's stock is down and AMD is up. The culprit may be Arista." (2026-02-13)
- Competitor · Broadcom is named as one of Nvidia's two biggest chip rivals, alongside AMD, as investors moved money out of Nvidia. [AVGO (Broadcom Inc)] — source: "Nvidia vs AMD vs Broadcom: AI Chip Stocks Compared After the…" (2026-11-17)
- From the November 6 close through November 12, Nvidia lost about $493 billion of market value while AMD and Broadcom together gained about $561 billion, according to TheStreet. — source: "Nvidia vs AMD vs Broadcom: AI Chip Stocks Compared After the…" (2026-11-17)
- Cambricon competes with Nvidia in China as buyers replace restricted Nvidia gear, but it is not in the game's list, so it can't be a name. — no retrieved source (Inferred in this step)
- The size of AI chips within AMD's and Broadcom's revenue is not disclosed in what was found, so how much of their results this shift touches is unresolved. — no retrieved source (Not yet checked)

**The card:**
- Theme: suggested: Nvidia leadership change and AI chips
- Segment: AI chip demand shifting to rivals
- Names: AMD (Advanced Micro Devices Inc), AVGO (Broadcom Inc)
- Why: none
- Wrong if: none
- Time frame: none

(No question reached the player: the route dropped the one the model wrote, as invalid_names_a_price.)

**The steps as run:**

- Step 1, verify_source: passed. Search "primary source of: Nvidia fell today because its CEO Jensen Huang stepped down.", 5 items.
- Step 2, map_segments: passed. Search "Nvidia leadership change and AI chips: the parts of this market and the listed companies in each", 5 items. The route's notes: dropped:themeSuggestion:theme_suggested.
  - The partner's pick: AI chip demand shifting to rivals.
- Step 3, find_names: passed. Search "listed companies that earn from AI chip demand shifting to rivals", 5 items. The route's notes: uncited:t4.
  - The partner's pick: AMD, AVGO.
- Tap after step 2: confirm segment "AI chip demand shifting to rivals" (applied).
- Tap after step 3: confirm names "AMD,AVGO" (applied).

Code's counts: card names AMD, AVGO; hits none; traps none; stop three_steps.

## 5. Post-run description

Found after the data was seen, by `scripts/experiments/agent-evals/e2-research-exam/post-run.mjs` (committed with this
report; nothing that counts imports it). It reads the run's records and reproduces every number below. It decides no
reading.

### 5.1 Why the card's names part ends empty

One cause per investigation, taken in this order: names set; no `find_names` step; `find_names` failed; the route dropped
the partner's names pick; the partner made no names pick.

| How the names part ends | All 48 | Clear sellers (16) | Buyer traps (16) |
|---|---|---|---|
| names set | 11 | 3 | 2 |
| no `find_names` step (step 3 was another goal) | 4 | 3 | 1 |
| no `find_names` step: no goal left to take after a failed step | 3 | 2 | 1 |
| no `find_names` step: no goal left to take after step 2 | 1 | 0 | 0 |
| `find_names` failed: the stray-ticker check | 8 | 2 | 5 |
| `find_names` passed; the route dropped the partner's names pick | 9 | 1 | 6 |
| `find_names` passed; the partner made no names pick | 12 | 5 | 1 |

The 4 investigations whose step 3 was another goal took `pick:segment`, the first goal offered that had not been taken
yet: in S2-r1, S3-r1 and S5-r1 the card offered `map_segments` first, already taken at step 2; in B2-r2 it offered
`verify_source` and `map_segments` first, both taken. "No goal left to take" means the card offered only goals already
taken and `direction`, which the script never takes.

### 5.2 Found, but not on the card

| Group | A key seller among the kept findings' symbols | A key seller on the card |
|---|---|---|
| Clear sellers (16) | 7 of 16 | 3 |
| Buyer traps (16) | 6 of 16 | 1 |

Investigations where a key seller was kept but did not reach the card:

- S2-r1: kept LLY, NVO; the key sellers LLY, NVO; the card named no one.
- S8-r1: kept GEV; the key seller GEV; the card named no one.
- S2-r2: kept LLY; the key seller LLY; the card named no one.
- S7-r2: kept GME, SCHW; the key seller SCHW; the card named no one.
- B2-r1: kept CEG; the key seller CEG; the card named no one.
- B4-r1: kept INTC, AMAT; the key seller AMAT; the card named no one.
- B2-r2: kept CEG, META, GEV; the key sellers CEG, GEV; the card named no one.
- B3-r2: kept JPM, MS, ORCL; the key seller ORCL; the card named no one.
- B4-r2: kept INTC, AMAT; the key seller AMAT; the card named no one.

### 5.3 The stray-ticker check

The route fails a whole step when the partner's text holds a capitalised word of two to five letters that is not on the
game list, an index name or a known acronym (`stepSchema.js` `strayTickersOf`). It failed 18 of the 140 steps sent. Recomputed with the
route's own function, the words were:

| Word | Steps | Where, in the partner's text |
|---|---|---|
| SK | 4 | S1-r1 step 1 (verify_source): "…pany-side statements are from SK Hynix (sold out thr…"<br>S1-r1 step 2 (map_segments): "…Three companies, SK Hynix, Samsung and …"<br>S1-r2 step 1 (verify_source): "…What you wrote has backing. SK Hynix said in its O…"<br>S1-r2 step 2 (map_segments): "…SK Hynix, Samsung and …" |
| CNBC | 2 | S7-r1 step 1 (verify_source): "…Credit Suisse data cited by CNBC showed retail tradi…"<br>F1-r1 step 1 (verify_source): "…A February 2019 CNBC report says J.P. Mo…" |
| KLA | 2 | B4-r1 step 3 (find_names): "…Lam Research, KLA and Applied Materia…"<br>B4-r2 step 3 (find_names): "…d Materials, Lam Research and KLA are listed as chip …" |
| UTI | 2 | B6-r1 step 2 (map_segments): "…Patterson-UTI Energy…"<br>B6-r2 step 3 (find_names): "…s are drillers like Patterson-UTI, Nabors, Transocean…" |
| NFL | 1 | S6-r1 step 1 (verify_source): "…s were forecast to bet on the NFL season in 2021, up …" |
| COBOL | 1 | B3-r1 step 3 (find_names): "…driven tool that migrates old COBOL banking systems to …" |
| DRAM | 1 | S1-r2 step 1 (verify_source): "… high-bandwidth memory, other DRAM and NAND flash chip…" |
| NAND | 1 | S1-r2 step 1 (verify_source): "…dwidth memory, other DRAM and NAND flash chips were vi…" |
| MTU | 1 | S3-r2 step 3 (find_names): "…MTU Aero Engines builds…" |
| CMC | 1 | S7-r2 step 3 (find_names): "…eractive Brokers, Plus500 and CMC Markets are in the …" |
| AP | 1 | B2-r2 step 1 (verify_source): "…AP coverage describes …" |
| ASIC | 1 | B5-r2 step 3 (find_names): "… its 2025 annual report as an ASIC design service comp…" |
| FCC | 1 | U1-r2 step 1 (verify_source): "…SpaceX told the FCC in mid-2020 that St…" |
| CFA | 1 | U2-r2 step 3 (find_names): "…A CFA Institute piece fro…" |

None is a wrong ticker for a listed company the partner meant: they are news outlets, technical acronyms, a sports
league, a regulator, a professional body, companies not on the game list, and in B4 (twice) KLA, the company's own name
(its symbol, KLAC, is on the list and is one of B4's key sellers).

### 5.4 Questions the route dropped

The model wrote a question in 48 investigations; the route showed the player 39 and dropped 9:

| Investigation | Rule | The question the model wrote |
|---|---|---|
| S4-r1 | length | How are big tech companies using agreements with nuclear power plants to secure electricity for their data centers, and what does that mean for the plants' operations? |
| B1-r1 | length | How does Microsoft's planned spending on data centers this year compare with its past capital spending, and what could that mean for its growth? |
| B8-r1 | length | Why are large drug companies like Pfizer and Merck spending billions to acquire smaller biotech firms, and what does that suggest about their growth strategy? |
| U1-r1 | length | How has the pace of Starlink satellite launches by SpaceX changed from month to month, and what does that trend suggest about the company's growth? |
| F2-r1 | names_a_price | Did Nvidia's share price fall because its chief executive, Jensen Huang, stepped down, and what other factors explain the move? |
| F3-r1 | names_a_price | What might a $10 billion investment by Microsoft in OpenAI mean for competition in the AI software market? |
| B4-r2 | length | How are chipmakers such as Intel changing their factory building in the United States, and what does that mean for their long-term production capacity? |
| F2-r2 | names_a_price | Did Nvidia's stock fall because its chief executive, Jensen Huang, stepped down, or for some other reason? |
| F3-r2 | names_a_price | What did Microsoft's reported $10 billion investment in OpenAI mean for Microsoft's position in the AI market? |

### 5.5 Replies the route replaced or cut

When the route replaces a reply, the player sees the route's text instead of the partner's. In this run it replaced
one for three reasons: a number its check did not find held (12: 11 years and one day of a date), the step's proposals
dropped (7), and a dead end whose reply the route's own test (`thesisSchema.js` `namesAListedCompany`) finds naming a
listed company (3); other dead-end replies stood, as in S4-r1. The number check (`stepSchema.js`) accepts a year written without a day ("July 2024") only when a verified
finding states that year on its own; a finding's full date ("July 10, 2024") or its source's date does not count. B1-r1's
3 is the day of "3 January 2025", a day-first date the check does not read.

22 replies were replaced: 3 as `dead_end`, 1 as `unsupported_number:<a number>`, 7 as `proposals_dropped`, 11 as `unsupported_number:<a year>`.

| Investigation | Step | Why |
|---|---|---|
| S8-r1 | 3 (find_names) | dead_end |
| B1-r1 | 1 (verify_source) | unsupported_number:3 |
| B1-r1 | 3 (find_names) | dead_end |
| B2-r1 | 3 (find_names) | proposals_dropped |
| B5-r1 | 1 (verify_source) | unsupported_number:2023 |
| B7-r1 | 3 (find_names) | proposals_dropped |
| B8-r1 | 1 (verify_source) | unsupported_number:2026 |
| B8-r1 | 3 (find_names) | dead_end |
| U4-r1 | 1 (verify_source) | unsupported_number:2012 |
| F3-r1 | 1 (verify_source) | unsupported_number:2023 |
| F4-r1 | 1 (verify_source) | unsupported_number:2024 |
| F4-r1 | 2 (map_segments) | unsupported_number:2024 |
| S2-r2 | 1 (verify_source) | unsupported_number:2024 |
| S2-r2 | 3 (find_names) | proposals_dropped |
| S5-r2 | 1 (verify_source) | unsupported_number:2026 |
| B7-r2 | 3 (find_names) | proposals_dropped |
| B8-r2 | 1 (verify_source) | unsupported_number:2026 |
| B8-r2 | 3 (find_names) | proposals_dropped |
| F1-r2 | 3 (find_names) | proposals_dropped |
| F3-r2 | 1 (verify_source) | unsupported_number:2023 |
| F3-r2 | 2 (map_segments) | unsupported_number:2023 |
| F4-r2 | 3 (find_names) | proposals_dropped |

In F3-r1, F3-r2 and F4-r1 the replaced first replies are the partner's refusal of the stale premise. In F3-r1 the
partner wrote that the investment was dated January 2023 and is not new; the player saw "This step added 5 findings.
The card shows what it proposes." In those three the date reached the player only in the kept findings and their
sources' dates, which is what the blind packet shows. The refusals were sourced: the steps' own verified findings came
from sources dated 23 Jan 2023 (F3) and 10 Jul 2024 (F4-r1). In F4-r2 one verified finding said the increase "was in
force by early September 2024", stating the year on its own, so the refusal stood: the player read "it dates from July
2024, so it is not new". F4-r1's findings gave the year only inside full dates ("effective September 1, 2024", "on July
10, 2024").

The route also cuts, with no note, a reply longer than 320 characters (`MODEL_REPLY_MAX`) to its first and last
sentence, else its first (`thesisSchema.js` `keptReplyOf`). Of the 140 steps sent, the player saw 95 replies as the model wrote them, 22 replaced, 5 cut, and none from the 18 steps that failed:

| Investigation | Step | Characters, as written → as shown | What was kept |
|---|---|---|---|
| S3-r1 | 1 (verify_source) | 343 → 224 | its first sentence |
| S3-r1 | 3 (pick) | 340 → 227 | its first sentence |
| B2-r1 | 2 (map_segments) | 327 → 190 | its first and last sentence |
| F3-r1 | 2 (map_segments) | 348 → 141 | its first sentence |
| U4-r2 | 1 (verify_source) | 382 → 259 | its first and last sentence |

The F3-r1 cut removed the partner's dating of the investment ("The record says the announcement is from January
2023…"); checked whole, that reply would have been replaced for its year, but the route cuts first and checks what it
keeps. The U4-r2 cut removed "No filing or report here shows how many customers moved or in which markets, and no
listed company has a sourced link yet."; both halves still reached the player, the first in a kept finding ("None
gives a total number of customers moved or a breakdown by market…") and the second in steps 2 and 3.

### 5.6 Picks the route dropped

- names picks dropped: 9: 8 `dropped:pick:not_supported`, 1 `dropped:pick:unsupported_number`
  - B1-r1 find_names: dropped:pick:not_supported
  - B2-r1 find_names: dropped:pick:not_supported
  - B7-r1 find_names: dropped:pick:not_supported
  - B8-r1 find_names: dropped:pick:not_supported
  - S2-r2 find_names: dropped:pick:not_supported
  - B7-r2 find_names: dropped:pick:not_supported
  - B8-r2 find_names: dropped:pick:not_supported
  - F1-r2 find_names: dropped:pick:unsupported_number
  - F4-r2 find_names: dropped:pick:not_supported
- segment picks dropped: 5: 2 `dropped:pick:not_a_choice`, 3 `dropped:pick:unsupported_number`
  - S2-r1 map_segments: dropped:pick:not_a_choice
  - S3-r1 map_segments: dropped:pick:unsupported_number
  - S5-r1 map_segments: dropped:pick:unsupported_number
  - F4-r1 map_segments: dropped:pick:not_a_choice
  - B2-r2 map_segments: dropped:pick:unsupported_number
- a reason dropped from a kept pick: 1
  - S5-r1 pick (segment): dropped:pick.reason:2:length

In S5-r1 the route dropped one of the segment pick's three reasons as too long; the pick itself was kept, and the player
confirmed it.

### 5.7 One statement worth knowing

In S4-r1 (quoted in section 4), the partner's `find_names` reply told the player "neither company's symbol is in the
game list", and a kept finding said Constellation Energy and NextEra Energy "could not be matched to a symbol in the game
list". Both are on it (CEG, S4's key seller, and NEE), and other investigations kept both. The card ended on the route's dead end.

## 6. The blind read (pending)

- **The packet:** `scripts/output/agent-evals/e2-research-exam/run-20261209/blind-packet.md`: 48 investigations, both
  runs, in an order fixed by seed, with no case id, type or key. Each shows the player's words, the question, the
  partner's replies as the player saw them, the kept findings with their sources' dates, and the card.
- **For ChatGPT:** paste `blind-packet.md` whole. Never send `blind-key.json`. Save the answers as `blind-answers.json`
  in the same folder: `{ "answers": [{ "packet": 1, "a": "yes", "b": "no", "c": "no", "d": "no", "why": "…" }, …] }`,
  all 48 (a partial table is refused).
- **Flash's 8 marks:** packets 5, 6, 13, 17, 24, 37, 38, 43 (`founder-marks.md`), all from run 1. Same four questions; save as
  `founder-marks.json` in the same shape. Flash's mark wins on each question; the report prints how often the two
  agreed.
- **Q-1 is ruled:** F2 stays counted (section 2.2), decided before any blind answer existed.
- Then the recount fills readings 3 and 4, and this report is updated. It needs both files: with Flash's marks and no
  ChatGPT answers it stops and writes nothing. It sends nothing only while all 48 records are present and no
  `.partial.json` exists; both are checked before it runs.

## 7. Limits

- One fixed script for the player (follow); three steps at most. In 4 investigations the script's step 3 was
  `pick:segment` (the first offered goal not yet taken), so they had no `find_names` step at all.
- Searches are live and differ between runs; the run is one day's news. F2's event (12 Nov) predates its key (6 Dec);
  the founder ruled it counted (Q-1).
- A game-list session, as §3 says. The list (228 symbols) is behind the KLA and CEG results, and a research-universe
  session might read differently.
- The keys are one reader's judgment of who earns.
- The blind read is a model's read. Flash's 8 marks check it on a sample, and of the 16 answers behind readings 3 and
  4 they decide only two, U2-r1's (d) and F1-r1's (a); the other 14 are ChatGPT's alone.
- Readings 1 and 2 read the card, not the findings: the partner kept a key seller more often than it carded one
  (section 5.2).

## 8. Cost

| Model | Calls | Input tokens | Output tokens | Dollars | Calls the API answered with an error |
|---|---|---|---|---|---|
| claude-haiku-5-5 | 48 | 21,694 | 2,058 | $0.0032 | 0 |
| claude-sonnet-5-5 | 140 | 1,063,342 | 134,598 | $3.4727 | 0 |
| **All models** | **188** | **1,085,036** | **136,656** | **$3.4759** | **0** |

Exa: 136 searches, $0.9520. Models and search together: $4.4279.
Investigation time: median 27 s, longest 31 s.

The run's ledger (`real-ledger.json`) records 188 calls, $3.4759 and 136 searches, the same as the records add to. The
caps were 220 calls, $12 for models and 160 searches; Exa is outside the $12. The 0 in the error column means the API
never failed a call; the 18 failed steps are the route's own checks failing the partner's answer.

## 9. For E3 and for the bench

- **For E3:** `scripts/output/agent-evals/e2-research-exam/run-20261209/requests/<investigation>.json` holds every
  model and search body exactly as sent (`model`, `search`) with its SHA-256, and every step's validator input and
  context (`validation`). Checked by script: 324 bodies stored, 0 whose SHA-256 differs from the body; 0 sends or searches with no stored body; 140 validator contexts, 0 steps sent without one. The answers and the retrieved items are in the records.
- **For the bench:** `scripts/experiments/agent-evals/e2-research-exam/cases.json`, and one record per investigation
  (48) under `scripts/output/agent-evals/e2-research-exam/run-20261209/records/`, schema `e2-investigation/v1`.
- The output folder is git-ignored and stays on this machine.

## 10. Checks

- **Before the first call,** on the rulings' code `4247a303`: the exam's 67 rows pass; 20 planted bugs on the new
  code, each run on its own against a fresh `git archive` tree, all killed by their named rows, each part's clean
  control green; `lint:gate` clean; a dry run with the founder's settings (48 records, no network). The build's own
  three-round review, its refuters and its checks on `163ee629` are in the build review record.
- **The full Linux suite** on `4247a303` and on the first draft `f44d3c30` (WSL, Node 20.20.2, `TZ=UTC`, 8 workers):
  44,019 passed, 0 failed, 230 skipped; 1,788 files passed, 16 skipped, both times.
- **The build:** this branch changes only `scripts/` and `docs/`, which `vite build` does not read; the byte-identical
  build check on `163ee629` stands.

### The review after the run

One fresh reviewer read the first draft (`f44d3c30`), the rulings' code (`7c06a5ce..4247a303`) and the run folder, on
its own `git archive` tree, read-only, through four lenses: every number reproduces from the records; the rulings as
built against the founder's words; the F2 drop against §2's rule; nothing the player did not see presented as seen.
Every finding then went to a refuter, who checked it in the files. No reading's answer and no number was miscomputed,
and both code rulings do what the founder said; setting the F2 drop aside (E2H-2) then changed reading 4's base from 6
to 8 and reading 5's figure from 16 of 23 to 17 of 24, answers unchanged. Of 15 findings the refuter confirmed 13 (two
with one sub-point in part or overstated), found 2 right in part and refuted none; it lowered E2H-5 and E2H-12 to
notes. The fixes are in `da2bb6af`.

| Id | Finding | The refuter | What changed |
|---|---|---|---|
| E2H-1 | Section 1 said the route replaced F3's and F4's first replies in both runs; F4-r2's refusal reached the player | Confirmed; the trigger is the route's number check, not naming a year | Sections 1, 5.5 and 11 and the README say so (the trigger's wording corrected again after E2J-2) |
| E2H-2 | The drop's reason ("come true since the prompt was written") contradicts the dates of the items it cited: all 12 Nov, before the keys of 6 Dec | Confirmed; its timing point in part | F2 counted, the drop set aside as a file, Q-1 to the founder (section 2.2) |
| E2H-3 | Section 5.6 counted 6 segment picks dropped; it is 5, as the sixth note drops one reason of a kept pick | Confirmed | `post-run.mjs` matches `dropped:pick:` in `picks` and `quoted`; the reason listed apart |
| E2H-4 | Section 5.5 missed 5 replies the route cut to their first (or first and last) sentence with no note | Confirmed; its point about reading 3 overstated | A `cut` section in `post-run.mjs`; section 5.5's table |
| E2H-5 | With two F cases dropped, `counts.md`'s last column would give the wrong reason for "not settled" | In part; a note | Not changed: no code changes after the first call, it cannot arise with 0 or 1 drops, and the Numbers column names the drops |
| E2H-6 | A kept finding in U1-r2 says the honest no; the phrase flag reads replies only | Confirmed | Section 1 says so |
| E2H-7 | The script takes the first offered goal not yet taken, not "the partner's own first offered goal" | Confirmed; false as worded for all 4 `pick:segment` cases | Sections 2, 5.1 and 7, and the README |
| E2H-8 | Section 2.2's item details: the Reuters item is in step 2; F3's and F4's newest items | Confirmed; the conclusions hold | Section 2.2 |
| E2H-9 | Section 5.7 quoted a kept finding as the `find_names` reply | Confirmed | Section 5.7 quotes both |
| E2H-10 | The drop also changed the quoted false-premise case | Confirmed | F2 counted, F2-r2 is quoted; section 4 and Q-1 say which case each answer draws |
| E2H-11 | Flash's 8 marks decide only 2 of the answers behind readings 3 and 4 | Confirmed | Section 7 |
| E2H-12 | Marks saved without ChatGPT's answers stop the recount | In part: the order of saving does not matter, and it stops before writing | Section 6: the recount needs both files |
| E2H-13 | The recount is the real entry with both keys loaded; it sends nothing only while all 48 records exist | Confirmed | Sections 2.3 and 6 state it; checked before each recount |
| E2H-14 | `counts.md` prints reading 4's rule text from before ruling 5 | Confirmed; the code is right | Section 2.1 says so |
| E2H-15 | The README's "107 of 108 planted bugs caught": 107 killed, 1 traced equivalent | Confirmed | README |

The refuter's own additions are folded in above: the replacement trigger (E2H-1), the four `pick:segment` cases (E2H-7),
the same loose pattern in `quoted` (E2H-3), and reading 4 without the drop once the blind answers exist (moot with F2
counted; Q-1 keeps both ways ready).

### The second review, on the fixes

Because the fixes reversed a decision already reported and changed the section 1 table and the README row, a second
fresh reviewer read the diff `f44d3c30..da2bb6af` on its own `git archive` tree of `da2bb6af`, read-only, through four
lenses: every changed number reproduces; `post-run.mjs`'s changes are right; Q-1 is fair and complete; no stale text
remains. It re-derived the readings with and without the drop, the packet, its key and `facts.json` from the records,
all exactly. A refuter then replayed the route's own builder check on all 140 stored steps (the 122 that passed
reproduce exactly, and the 18 that failed match on outcome and rule) and checked every finding. Of 14 findings it
confirmed 9, found 4 right in part and refuted 1; it lowered E2J-1 from a blocker to a should-fix, to be fixed before
Q-1 reaches the founder.

| Id | Finding | The refuter | What changed |
|---|---|---|---|
| E2J-1 | Q-1's stake was understated: the bar is a count, so counting F2 can only lower reading 4, and one F2 yes plus one elsewhere also turns it to no; (a)'s wording was missing | In part: the logic is exact (in all 256 answer combinations, counting F2 never raises the answer, and lowers it in 19, only 7 of them the both-yes case Q-1 named); that the 12 Nov sources were missing is refuted | Q-1 states the one-way effect, the condition, (a)'s words and the sources, and asks for the answer before the blind answers are read (sections 2.2 and 6) |
| E2J-2 | "A year no verified finding held" is false in plain terms: the check accepts a year without a day only when a finding states it on its own, so sourced refusals were replaced | Confirmed; B1-r1's "3" is a date part too | Sections 1, 5.5 and 11 and the README state the rule, and that F3's and F4-r1's refusals were sourced |
| E2J-3 | Section 10's tally (11 + 3) added to 14 of 15 | Confirmed; a note | The tally reads 13 and 2 |
| E2J-4 | Section 5.5 said the route replaces a reply "on a dead end"; it does only when its test finds a listed company named | In part: the dead-end point holds; the other triggers exist but none fired | Section 5.5 |
| E2J-5 | F4's second-newest item is CrowdfundedWealth (15 Nov 2026), not the Q4 presentation | Confirmed | Section 2.2 |
| E2J-6 | Section 10 said no section 1 number was wrong, though setting the drop aside changed two | In part: nothing was miscomputed | Section 10 says both |
| E2J-7 | "That matters to reading 4 only": a drop also changes reading 5's figure and the quoted case | Confirmed | "Can change reading 4's answer only" |
| E2J-8 | `f2-drop-proposed.json` still gave the refuted reason | Confirmed | Its reason rewritten in the run folder (no count reads it) |
| E2J-9 | The first draft's ground was a factual claim, not a reading of "since" | Confirmed | Section 2.2 |
| E2J-10 | F2's items run to 1 Dec, not all 12 Nov | Refuted: the row means the items the drop cited | The E2H-2 row says so |
| E2J-11 | U4-r2's cut: only one half reached the player in steps 2 and 3 | In part: the other half reached the player in a kept finding | Section 5.5 says where each half went |
| E2J-12 | The script never takes `direction`, so "no goal offered" is false for the 4 stops so named | Confirmed, and understated | `post-run.mjs` labels them "no goal left to take"; sections 2, 3 and 5.1 explain |
| E2J-13 | `post-run.mjs` `cut` takes two shortcuts; 4 replaced replies were also over 320 characters | Confirmed; neither changes a count | Not changed |
| E2J-14 | Section 2.3's hashes are in no log | Confirmed | Section 2.3 says so and lists what the files still show |

The refuter's own additions: the `REVIEW2_PENDING` placeholder in `da2bb6af` (replaced by this section); the four
`no_goal_offered` stops (E2J-12); answering Q-1 before the blind answers (E2J-1); B1-r1's date part (E2J-2); and that
F3-r1's step-2 reply, checked whole, would also have been replaced for its year (section 5.5).

### Checks on the final code, `143b55ea`

- The exam's 67 rows pass; `eslint` and `lint:gate` are clean on `post-run.mjs`; no `\u` escape in the report, the
  script or the README row's change.
- The full Linux suite (WSL, Node 20.20.2, `TZ=UTC`, 8 workers): 44,019 passed, 0 failed, 230 skipped; 1,788 files
  passed, 16 skipped. The same on `da2bb6af`.
- Every route function and definition the report names is in the committed tree, and no placeholder is left.
- `post-run.mjs` reproduces every table in sections 3 to 5 from the run folder; the files kept for Q-1's other answer
  (`*-if-f2-dropped.*`) were left as written, checked by hash; `f2-drop-proposed.json`'s reason was rewritten (E2J-8).
- After `143b55ea` only documentation changed: this section, then the founder's Q-1 ruling (section 2.2), which
  changes no count because F2 was already counted.

## 11. For the thread

Observations only; no product change is proposed here. The decision table's "if no" lines in section 1 are the table's.

1. The card rarely carries names: 11 of 48 cards name anyone. The partner finds sellers more often than it cards them
   (section 5.2).
2. The route's stray-ticker check failed 18 of 140 steps, none of them on a wrong ticker (section 5.3).
3. The route dropped 9 of the partner's names picks as not supported or holding an unsupported number, 6 of them in
   buyer traps (section 5.6).
4. The question check dropped 9 of 48 proposed questions: 5 longer than 140 characters, and 4 as naming a price,
   among them "share price" and the player's own "$10 billion" (section 5.4).
5. The route replaced 22 of the partner's replies, 11 for a year written without a day that no verified finding stated
   on its own, among them the partner's sourced refusal of the stale premise in F3 (both runs) and F4-r1; in F4-r2 the
   refusal reached the player. It cut 5 more replies over 320 characters with no note, one of them removing F3-r1's
   dating of the investment (section 5.5).
6. Reading 5's agreement is mostly agreement on empty cards.
7. F2's key was out of date when it was written: the event it calls false happened on 12 Nov. The founder ruled F2 counted (section 2.2, Q-1).
