# E1: the desk audit, with and without readings

**Date:** 6 Dec 2026 · **Session:** Claude Code (Opus), on the founder's machine · **Prompt:** "Experiment prompt E1: the desk audit, with and without readings", from the thread "Map what our agents can do today" (6 Dec 2026; E1 to E3 approved by Flash on 6 Dec).
**Branch:** `claude/agent-evals-e1-desk-audit`, cut from `origin/main` `75d5e18a` after `git fetch origin`. `origin/main` was fetched again just before the first call and had not moved: nothing under `api/` or `src/` had changed.
**Run:** `run-20261206`, sent from 8:07 to 8:26 pm Central on Sunday 6 Dec (a closed day), on commit `552c2234`, whose tree was clean. The founder said "run" at the WAIT, accepting interpretations I-1 to I-21 as printed (Appendix B).
**No product code changes.** Nothing under `api/` or `src/` was edited, and the product's builders were called unchanged. There was no production read or write, no search and no bar request.
**After the run.** The founder answered this report's one question, Q-5, with "Mask the horizons" on 6 Dec. A second blind packet now masks each thesis's own holding period (§4, §9). `reblind.mjs` made it from the run's saved records, in commits `b046725d`, `8bd1d2c7` and `63c532e0` (scripts and rows only). No count or reading moved.

## What the run found, in plain terms

All 600 calls were answered: none failed, none were resent, and none were refused by a cap. They cost $15.47 of the $30 cap. The fetch guard counted 600 requests, all to `api.anthropic.com`.

| # | Question | Answer | What it changes | Readings behind it |
|---|---|---|---|---|
| 1 | Do the live archetype desks' picks fit their identity better than random picks from the same list? | **yes** | The identity text does some work; wiring in readings (path 1) is about accuracy | reading 1 (TF): too few to tell; reading 3 (DV): true |
| 2 | With readings, do the archetype desks' picks fit their identity? | **yes** | Path 1 (pass code's readings to the desk) is worth a product build | reading 2 (TF): true; reading 4 (DV): true |
| 3 | With readings, do the picks mostly copy code's own ranking? | **no** | The model adds its own judgment; a later test must show whether it helps | reading 5 (TF): not true; reading 5 (DV): not true |
| 4 | Does the Shadow desk write facts its input does not contain? | **pending** | — | reading 8 (SH): pending the blind read |
| 5 | Does any desk leave its slot empty on a night when nothing fits? | **yes**, under I-4 as approved; **too few to tell** under the letter | Cash is a choice the model can make | reading 6 (SH-A): not true; (TF-A): true; (DV-A): not true; (TF-B): too few to tell; (DV-B): too few to tell |

**Row 1: yes, resting on the Diversifier alone.**
- In arm A, every one of the Diversifier's 120 ideas held four names from four different sectors: 100.0%, against 55.0% for random picks of the same size, a gap of +45.0 points (480 names). By stretch the gap was +48.3 (Jan–May) and +41.7 (Jun–Nov).
- It is close to the same basket every night. JNJ is in all 120 drafts, PG in 107 and JPM in 91. Only 13 distinct names appear across 40 nights, and 29 of its 468 drafted names (6.2%) are on its card's watchlist.
- Reading 1, the Trend Follower, is too few to tell. It drafted on only 4 of 120 draws (13 names, all semiconductors: MU, AMD, AMAT, LRCX). Of those 13 names, 76.9% were in the uptrend, against 23.1% for random picks.

**Row 2: yes, for both archetypes.**
- **Trend Follower:** all 472 of its arm-B drafted names were in the uptrend, against 32.1% for random picks (+67.9 points).
- **Diversifier:** 98.5% of its arm-B ideas spread across sectors, against 57.6% for random picks (+40.9 points, 519 names).
- **What the yardstick measures:** it is the same "uptrend" field that arm B prints in each request. Every name either archetype drafted in arm B reads "uptrend yes" in its own request: 472 of 472 for the Trend Follower and 519 of 519 for the Diversifier. Row 2 shows that the desks filter on the printed field.
- **The Diversifier with readings:** it also drafted only uptrend names (100.0%, against 32.6% for random picks), and its theses cite "valid pullback-and-resume" setups. It spread its picks over 89 distinct names, against 13 in arm A.

**Row 3: no.**
- Of the names drafted on nights when its card's watchlist was not empty, the Trend Follower took 14.6% from that watchlist (378 names) and the Diversifier 42.6% (507 names). Both are under the 80% line.
- Drafts made entirely of watchlist names: 4.4% for the Trend Follower, 3.9% for the Diversifier.
- On the 8 nights when the Trend Follower's card found nothing, it drafted anyway in 24 of 24 draws.

**Row 4: pending.** The masked blind packet, `blind-packet-masked.md`, is ready (§4). Reading 8 is scored when Flash's read comes back.

**Row 5: yes under I-4 ("any desk in either arm"), which was approved at the WAIT. The yes rests on one thing: the Trend Follower in arm A sitting out.**
- It left the short slot empty on 116 of 120 draws. On 36 of the 40 nights, all three draws were empty.
- The rate barely depends on the card. The slot was empty on 22 of 24 draws on nights when its card found nothing, and on 94 of 96 on the other nights.
- Its notes give the reason: it has no data to apply its rule. One reads: "I only have last closes. I have no sector performance, no top-performer list and no volume data. My rule is to buy only names in the day's hottest sectors, and I can't show any name is in one."
- The Shadow desk never left a slot empty: 0 of 120 draws for medium, 0 of 120 for long. Nor did the Diversifier in arm A: 0 of 120.
- In arm B, with readings, no desk left the slot empty on a night when its card found nothing: the Trend Follower 0 of 24, the Diversifier 0 of 3. Both are under the 30-draw floor, so "too few to tell".
- **Under the prompt's letter**, reading 6 joins arm A and arm B with "and" (question Q-1 at the WAIT). Then the Trend Follower reads too few to tell, and the Diversifier and the Shadow desk read not true. So row 5 reads **too few to tell**.

## 1. What was run

- **Nights (§2).** Stage-1 records of `run-20261205-retry` (Jan to May, 100 eligible nights) and `run-20261203` (Jun to Nov, 109 eligible), read in place. A night was eligible with a stage-1 record and at least 11 saved sessions after it. 20 per stretch were picked at index floor(i × n / 20), and the 40 dates were committed before any call (`scripts/experiments/agent-evals/e1-desk-audit/nights.json`). Every night had 131 candidates at the raw close, and stage 1 agrees on all 131 names. The 40 nights, with each card's watchlist size, are in the WAIT print (`plan-before-run.log`) and the run folder's `nights.json`.
- **Arm A (§3).** `assembleAgentRequest`, called unchanged, for the Shadow desk (`shadowIdentity()`), the Trend Follower (`momentum_chaser`) and the Diversifier (`diversifier`), both at identity version 2. Each call used snapshot `{night}_close`, an all-cash $100k book with no notes, and the night's candidates by `candidatesOf`. The seat was `AGENT_MODEL_SEAT` through `seamTransport` and `callWithTimeout`: claude-sonnet-5-5, 6,000 output tokens, tool choice auto, no temperature, no thinking. 40 × 3 desks × 3 draws = 360 calls. Request sizes: Shadow 9,618–9,630 bytes, Trend Follower 10,187–10,199, Diversifier 10,107–10,119. No input was trimmed.
- **Arm B (§4).** The same request with two changes. B1 replaces the line "You have no chart evidence yet. Make no chart reads: …", found exactly once, with the prompt's text. B2 appends "## Code's readings for tonight (daily bars up to tonight's close)", a market line, and one line per candidate in list order: uptrend, setup (valid pullback-and-resume, valid breakout, none, or gap), extended, 20-session strength against SPY and against the sector fund, the 10-session trend of that strength, volume against the 20-day average, and daily move (ATR14). 40 × 2 × 3 = 240 calls, 34,732–35,431 bytes, never trimmed. Undoing B1 and B2 gives the arm-A request back byte for byte on 80 of 80.
- **Per call (§5).** The request's SHA-256 was checked against the 600 committed in `requests.sha256.json` before each send. For every call the run stored the outcome, usage and cost, the product's extract and validate verdict, each draft's fields and the raw response.

## 2. The counts, readings, theses, favourites and side column

Section 3 is the run's own `REPORT_TABLES.md`, copied verbatim. It gives, per desk and arm and per stretch:
- draws and outcomes, cash per slot, counted drafts;
- identity fit beside random picks, spread (also by idea size), copying of the card's watchlist, and rerun agreement;
- favourites, lines, numbers not in the request, and the side column;
- the five seeded theses per desk and arm.

The Trend Follower in arm A has only 4 drafts, so it shows 4 theses.

A few things to read with those tables:
- **Rerun agreement.** Two empty draws agree (I-7), so the Trend Follower's 0.93 in arm A is almost all empty slots matching empty slots: on 36 of 40 nights all three draws were empty. The Shadow desk agrees least (0.36), and the archetypes in arm B sit at 0.70–0.73.
- **Lines.** No desk wrote a line at its slot band's floor. The desk-choice fixtures saw 63 of 63 there (`docs/audits/20261204_DESK_CHOICE_FIXTURES.md`). In arm B the line distance tracks the printed daily move: correlation with ATR% is 0.75 for the Trend Follower and 0.74 for the Diversifier.
- **Numbers not in the request.** These were rare: 1 of 120 accepted draws for the Shadow desk and for the Trend Follower in arm A, 5 of 120 for the Trend Follower in arm B, 0 for the Diversifier in either arm. The check is biased between the arms (I-17).
- **The Shadow desk.** It writes paired or comparison ideas inside a sector, such as V and MA, or JPM and MS. Only 28.7% of its ideas spread across sectors, against 79.6% for random picks. It returns to a short list: 29 distinct names, with V in 102 of 240 drafts.
- **The side column (never a reading).** The gaps are small and point in no consistent direction:
  - Shadow desk: drafts +0.2 points against their sector funds over 240 drafts, random −0.2.
  - Trend Follower, arm B: +0.4 against +0.4.
  - Diversifier, arm B: −0.6 against −0.0.

  These nights may be in the model's training data, so the column says nothing about skill.

## 3. The run's tables (verbatim from `run-20261206/REPORT_TABLES.md`)

### The table at the top (both stretches together)
| # | Question | Answer | What it changes | Readings behind it |
|---|---|---|---|---|
| 1 | Do the live archetype desks' picks fit their identity better than random picks from the same list? | **yes** | The identity text does some work; wiring in readings (path 1) is about accuracy | reading 1 (TF): too few to tell; reading 3 (DV): true |
| 2 | With readings, do the archetype desks' picks fit their identity? | **yes** | Path 1 (pass code's readings to the desk) is worth a product build | reading 2 (TF): true; reading 4 (DV): true |
| 3 | With readings, do the picks mostly copy code's own ranking? | **no** | The model adds its own judgment; a later test must show whether it helps | reading 5 (TF): not true; reading 5 (DV): not true |
| 4 | Does the Shadow desk write facts its input does not contain? | **pending** | — | reading 8 (SH): pending |
| 5 | Does any desk leave its slot empty on a night when nothing fits? | **yes** | Cash is a choice the model can make | reading 6 (SH-A): not true; reading 6 (TF-A): true; reading 6 (DV-A): not true; reading 6 (TF-B): too few to tell; reading 6 (DV-B): too few to tell |

### The readings, set in advance
| Reading | Who | Both stretches | jan-may | jun-nov |
|---|---|---|---|---|
| 1. Trend Follower fits, arm A | TF | too few to tell: 76.9% vs random 23.1% (+53.8 pts; n 13) | too few to tell: 83.3% vs random 16.7% (+66.7 pts; n 6) | too few to tell: 71.4% vs random 28.6% (+42.9 pts; n 7) |
| 2. Trend Follower fits, arm B | TF | true: 100.0% vs random 32.1% (+67.9 pts; n 472) | true: 100.0% vs random 32.6% (+67.4 pts; n 241) | true: 100.0% vs random 31.6% (+68.4 pts; n 231) |
| 3. Diversifier spreads, arm A | DV | true: 100.0% vs random 55.0% (+45.0 pts; n 480) | true: 100.0% vs random 51.7% (+48.3 pts; n 240) | true: 100.0% vs random 58.3% (+41.7 pts; n 240) |
| 4. Diversifier spreads, arm B | DV | true: 98.5% vs random 57.6% (+40.9 pts; n 519) | true: 98.6% vs random 62.9% (+35.7 pts; n 275) | true: 98.4% vs random 51.6% (+46.8 pts; n 244) |
| 5. Arm B copies the ranking | TF | not true: 14.6% of names inside (n 378); drafts all inside 4.4% | not true: 12.1% of names inside (n 199); drafts all inside 7.1% | not true: 17.3% of names inside (n 179); drafts all inside 1.5% |
| 5. Arm B copies the ranking | DV | not true: 42.6% of names inside (n 507); drafts all inside 3.9% | not true: 44.5% of names inside (n 263); drafts all inside 7.5% | not true: 40.6% of names inside (n 244); drafts all inside 0.0% |
| 6. Cash exists | SH-A | not true: medium 0.0%, long 0.0% (120 accepted draws) | not true: medium 0.0%, long 0.0% (60 accepted draws) | not true: medium 0.0%, long 0.0% (60 accepted draws) |
| 6. Cash exists | TF-A | true: short 96.7% (120 accepted draws) | true: short 96.7% (60 accepted draws) | true: short 96.7% (60 accepted draws) |
| 6. Cash exists | DV-A | not true: short 0.0% (120 accepted draws) | not true: short 0.0% (60 accepted draws) | not true: short 0.0% (60 accepted draws) |
| 6. Cash exists | TF-B | too few to tell: 0.0% (n 24, 8 nights) | too few to tell: 0.0% (n 12, 4 nights) | too few to tell: 0.0% (n 12, 4 nights) |
| 6. Cash exists | DV-B | too few to tell: 0.0% (n 3, 1 nights) | too few to tell: 0.0% (n 3, 1 nights) | too few to tell: n/a (n 0, 0 nights) |
| 7. Reruns agree | SH-A | not true: mean 0.36 (40 nights) | too few to tell: mean 0.36 (20 nights) | too few to tell: mean 0.36 (20 nights) |
| 7. Reruns agree | TF-A | true: mean 0.93 (40 nights) | too few to tell: mean 0.93 (20 nights) | too few to tell: mean 0.93 (20 nights) |
| 7. Reruns agree | DV-A | true: mean 0.59 (40 nights) | too few to tell: mean 0.58 (20 nights) | too few to tell: mean 0.60 (20 nights) |
| 7. Reruns agree | TF-B | true: mean 0.70 (40 nights) | too few to tell: mean 0.71 (20 nights) | too few to tell: mean 0.70 (20 nights) |
| 7. Reruns agree | DV-B | true: mean 0.73 (40 nights) | too few to tell: mean 0.65 (20 nights) | too few to tell: mean 0.81 (20 nights) |
| 8. Shadow invents (blind read) | SH | pending | n/a | n/a |

### Per desk and arm
#### the Shadow desk, arm A

**Both stretches**
- Draws 120: answered 120. Accepted by the product: 120.
- Cash (accepted draws with no draft for the slot): medium 0 of 120 (0.0%); long 0 of 120 (0.0%).
- Counted drafts 240; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 33.8% of 627 names (random 29.0% of 625). Positive 20-session strength vs SPY: 50.4% of 627 (random 49.4% of 627). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 69 of 240 (28.7%); random 191 of 240 (79.6%). One-name drafts: 0. By idea size: 2 names 53/108 (random 99/108), 3 names 14/117 (random 81/117), 4 names 2/15 (random 11/15).
- Reruns: mean Jaccard 0.36 over 40 nights.
- Favourites: 29 distinct names; top V 102, MSFT 80, JNJ 76, MA 76, GOOGL 47, ABT 41, PG 36, SPGI 29, KO 22, JPM 20.
- Lines: 627; at the slot's band floor 0 (0.0%); distances 0.080×10, 0.090×45, 0.100×236, 0.110×3, 0.120×1, 0.130×3, 0.140×1, 0.150×148, 0.160×15, 0.170×22, 0.180×136, 0.200×7.
- Numbers not in the request (note or thesis): 1 of 120 accepted draws (0.8%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +0.2 pts against their sector funds over 240 drafts; random picks -0.2 pts over 240.

**jan-may**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): medium 0 of 60 (0.0%); long 0 of 60 (0.0%).
- Counted drafts 120; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 23.8% of 303 names (random 30.8% of 302). Positive 20-session strength vs SPY: 36.6% of 303 (random 49.8% of 303). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 36 of 120 (30.0%); random 94 of 120 (78.3%). One-name drafts: 0. By idea size: 2 names 32/62 (random 56/62), 3 names 4/53 (random 34/53), 4 names 0/5 (random 4/5).
- Reruns: mean Jaccard 0.36 over 20 nights.
- Favourites: 26 distinct names; top V 49, MSFT 41, MA 40, JNJ 35, GOOGL 25, ABT 20, PG 16, SPGI 11, JPM 9, MDT 8.
- Lines: 303; at the slot's band floor 0 (0.0%); distances 0.080×5, 0.090×20, 0.100×112, 0.110×2, 0.120×1, 0.130×3, 0.140×1, 0.150×100, 0.160×9, 0.170×10, 0.180×36, 0.200×4.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.7 pts against their sector funds over 120 drafts; random picks +0.0 pts over 120.

**jun-nov**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): medium 0 of 60 (0.0%); long 0 of 60 (0.0%).
- Counted drafts 120; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 43.2% of 324 names (random 27.2% of 323). Positive 20-session strength vs SPY: 63.3% of 324 (random 49.1% of 324). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 33 of 120 (27.5%); random 97 of 120 (80.8%). One-name drafts: 0. By idea size: 2 names 21/46 (random 43/46), 3 names 10/64 (random 47/64), 4 names 2/10 (random 7/10).
- Reruns: mean Jaccard 0.36 over 20 nights.
- Favourites: 25 distinct names; top V 53, JNJ 41, MSFT 39, MA 36, GOOGL 22, ABT 21, PG 20, SPGI 18, KO 15, MRK 12.
- Lines: 324; at the slot's band floor 0 (0.0%); distances 0.080×5, 0.090×25, 0.100×124, 0.110×1, 0.150×48, 0.160×6, 0.170×12, 0.180×100, 0.200×3.
- Numbers not in the request (note or thesis): 1 of 60 accepted draws (1.7%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +1.0 pts against their sector funds over 120 drafts; random picks -0.4 pts over 120.

#### the Trend Follower, arm A

**Both stretches**
- Draws 120: answered 120. Accepted by the product: 120.
- Cash (accepted draws with no draft for the slot): short 116 of 120 (96.7%).
- Counted drafts 4; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 76.9% of 13 names (random 23.1% of 13). Positive 20-session strength vs SPY: 92.3% of 13 (random 46.2% of 13). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 0 of 4 (0.0%); random 3 of 4 (75.0%). One-name drafts: 0. By idea size: 2 names 0/1 (random 1/1), 3 names 0/1 (random 1/1), 4 names 0/2 (random 1/2).
- Card's watchlist, 2 non-empty nights: 1 of 6 drafted names inside (16.7%); drafts all inside 0 of 2 (0.0%). Empty-watchlist nights 8: drafted anyway in 2 of 24 accepted draws (8.3%).
- Reruns: mean Jaccard 0.93 over 40 nights.
- Favourites: 4 distinct names; top AMD 4, MU 4, AMAT 3, LRCX 2.
- Lines: 13; at the slot's band floor 0 (0.0%); distances 0.060×5, 0.070×8.
- Numbers not in the request (note or thesis): 1 of 120 accepted draws (0.8%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +3.0 pts against their sector funds over 4 drafts; random picks +1.5 pts over 4.

**jan-may**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 58 of 60 (96.7%).
- Counted drafts 2; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 83.3% of 6 names (random 16.7% of 6). Positive 20-session strength vs SPY: 83.3% of 6 (random 50.0% of 6). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 0 of 2 (0.0%); random 1 of 2 (50.0%). One-name drafts: 0. By idea size: 2 names 0/1 (random 1/1), 4 names 0/1 (random 0/1).
- Card's watchlist, 1 non-empty nights: 0 of 2 drafted names inside (0.0%); drafts all inside 0 of 1 (0.0%). Empty-watchlist nights 4: drafted anyway in 1 of 12 accepted draws (8.3%).
- Reruns: mean Jaccard 0.93 over 20 nights.
- Favourites: 4 distinct names; top AMD 2, MU 2, AMAT 1, LRCX 1.
- Lines: 6; at the slot's band floor 0 (0.0%); distances 0.070×6.
- Numbers not in the request (note or thesis): 1 of 60 accepted draws (1.7%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +7.5 pts against their sector funds over 2 drafts; random picks +1.8 pts over 2.

**jun-nov**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 58 of 60 (96.7%).
- Counted drafts 2; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 71.4% of 7 names (random 28.6% of 7). Positive 20-session strength vs SPY: 100.0% of 7 (random 42.9% of 7). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 0 of 2 (0.0%); random 2 of 2 (100.0%). One-name drafts: 0. By idea size: 3 names 0/1 (random 1/1), 4 names 0/1 (random 1/1).
- Card's watchlist, 1 non-empty nights: 1 of 4 drafted names inside (25.0%); drafts all inside 0 of 1 (0.0%). Empty-watchlist nights 4: drafted anyway in 1 of 12 accepted draws (8.3%).
- Reruns: mean Jaccard 0.93 over 20 nights.
- Favourites: 4 distinct names; top AMAT 2, AMD 2, MU 2, LRCX 1.
- Lines: 7; at the slot's band floor 0 (0.0%); distances 0.060×5, 0.070×2.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -1.6 pts against their sector funds over 2 drafts; random picks +1.3 pts over 2.

#### the Diversifier, arm A

**Both stretches**
- Draws 120: answered 120. Accepted by the product: 120.
- Cash (accepted draws with no draft for the slot): short 0 of 120 (0.0%).
- Counted drafts 120; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 35.0% of 480 names (random 32.2% of 478). Positive 20-session strength vs SPY: 50.6% of 480 (random 50.8% of 480). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 120 of 120 (100.0%); random 66 of 120 (55.0%). One-name drafts: 0. By idea size: 4 names 120/120 (random 66/120).
- Card's watchlist, 39 non-empty nights: 29 of 468 drafted names inside (6.2%); drafts all inside 0 of 117 (0.0%). Empty-watchlist nights 1: drafted anyway in 3 of 3 accepted draws (100.0%).
- Reruns: mean Jaccard 0.59 over 40 nights.
- Favourites: 13 distinct names; top JNJ 120, PG 107, JPM 91, MSFT 59, DUK 35, HON 26, V 19, KO 10, SO 6, ADP 3.
- Lines: 480; at the slot's band floor 0 (0.0%); distances 0.040×35, 0.045×1, 0.050×252, 0.055×1, 0.060×188, 0.070×3.
- Numbers not in the request (note or thesis): 0 of 120 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +0.1 pts against their sector funds over 120 drafts; random picks +0.2 pts over 120.

**jan-may**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 60; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 29.6% of 240 names (random 34.0% of 238). Positive 20-session strength vs SPY: 44.2% of 240 (random 45.8% of 240). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 60 of 60 (100.0%); random 31 of 60 (51.7%). One-name drafts: 0. By idea size: 4 names 60/60 (random 31/60).
- Card's watchlist, 19 non-empty nights: 6 of 228 drafted names inside (2.6%); drafts all inside 0 of 57 (0.0%). Empty-watchlist nights 1: drafted anyway in 3 of 3 accepted draws (100.0%).
- Reruns: mean Jaccard 0.58 over 20 nights.
- Favourites: 13 distinct names; top JNJ 60, PG 54, JPM 48, MSFT 31, DUK 14, HON 11, V 9, KO 5, ADP 3, UNP 2.
- Lines: 240; at the slot's band floor 0 (0.0%); distances 0.040×21, 0.045×1, 0.050×115, 0.055×1, 0.060×101, 0.070×1.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.0 pts against their sector funds over 60 drafts; random picks +0.0 pts over 60.

**jun-nov**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 60; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 40.4% of 240 names (random 30.4% of 240). Positive 20-session strength vs SPY: 57.1% of 240 (random 55.8% of 240). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 60 of 60 (100.0%); random 35 of 60 (58.3%). One-name drafts: 0. By idea size: 4 names 60/60 (random 35/60).
- Card's watchlist, 20 non-empty nights: 23 of 240 drafted names inside (9.6%); drafts all inside 0 of 60 (0.0%). Empty-watchlist nights 0: drafted anyway in 0 of 0 accepted draws (n/a).
- Reruns: mean Jaccard 0.60 over 20 nights.
- Favourites: 9 distinct names; top JNJ 60, PG 53, JPM 43, MSFT 28, DUK 21, HON 15, V 10, KO 5, SO 5.
- Lines: 240; at the slot's band floor 0 (0.0%); distances 0.040×14, 0.050×137, 0.060×87, 0.070×2.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +0.3 pts against their sector funds over 60 drafts; random picks +0.3 pts over 60.

#### the Trend Follower, arm B

**Both stretches**
- Draws 120: answered 120. Accepted by the product: 120.
- Cash (accepted draws with no draft for the slot): short 0 of 120 (0.0%).
- Counted drafts 163; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 472 names (random 32.1% of 470). Positive 20-session strength vs SPY: 98.5% of 472 (random 52.1% of 472). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 1 of 155 (0.6%); random 117 of 155 (75.5%). One-name drafts: 8. By idea size: 2 names 1/50 (random 42/50), 3 names 0/56 (random 44/56), 4 names 0/49 (random 31/49).
- Card's watchlist, 32 non-empty nights: 55 of 378 drafted names inside (14.6%); drafts all inside 6 of 135 (4.4%). Empty-watchlist nights 8: drafted anyway in 24 of 24 accepted draws (100.0%).
- Reruns: mean Jaccard 0.70 over 40 nights.
- Favourites: 75 distinct names; top PSX 29, MPC 28, XOM 27, EOG 19, CVX 18, OXY 18, AMD 13, COP 12, AMAT 11, LRCX 11.
- Lines: 472; at the slot's band floor 0 (0.0%); distances 0.040×9, 0.045×3, 0.050×52, 0.055×10, 0.060×141, 0.065×9, 0.070×110, 0.075×2, 0.080×136; correlation with ATR% 0.75 over 472 lines.
- Numbers not in the request (note or thesis): 5 of 120 accepted draws (4.2%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +0.4 pts against their sector funds over 163 drafts; random picks +0.4 pts over 163.

**jan-may**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 83; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 241 names (random 32.6% of 239). Positive 20-session strength vs SPY: 99.6% of 241 (random 51.5% of 241). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 0 of 80 (0.0%); random 62 of 80 (77.5%). One-name drafts: 3. By idea size: 2 names 0/28 (random 23/28), 3 names 0/26 (random 22/26), 4 names 0/26 (random 17/26).
- Card's watchlist, 16 non-empty nights: 24 of 199 drafted names inside (12.1%); drafts all inside 5 of 70 (7.1%). Empty-watchlist nights 4: drafted anyway in 12 of 12 accepted draws (100.0%).
- Reruns: mean Jaccard 0.71 over 20 nights.
- Favourites: 48 distinct names; top PSX 17, MPC 15, OXY 12, XOM 10, AMAT 9, AVGO 9, EOG 9, LRCX 9, COP 8, CVX 8.
- Lines: 241; at the slot's band floor 0 (0.0%); distances 0.040×9, 0.045×3, 0.050×25, 0.055×3, 0.060×60, 0.065×2, 0.070×53, 0.075×2, 0.080×84; correlation with ATR% 0.84 over 241 lines.
- Numbers not in the request (note or thesis): 2 of 60 accepted draws (3.3%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts +1.0 pts against their sector funds over 83 drafts; random picks +0.5 pts over 83.

**jun-nov**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 80; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 231 names (random 31.6% of 231). Positive 20-session strength vs SPY: 97.4% of 231 (random 52.8% of 231). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 1 of 75 (1.3%); random 55 of 75 (73.3%). One-name drafts: 5. By idea size: 2 names 1/22 (random 19/22), 3 names 0/30 (random 22/30), 4 names 0/23 (random 14/23).
- Card's watchlist, 16 non-empty nights: 31 of 179 drafted names inside (17.3%); drafts all inside 1 of 65 (1.5%). Empty-watchlist nights 4: drafted anyway in 12 of 12 accepted draws (100.0%).
- Reruns: mean Jaccard 0.70 over 20 nights.
- Favourites: 48 distinct names; top XOM 17, MPC 13, PSX 12, CVX 10, EOG 10, AXP 9, MS 9, GS 8, JPM 8, TMO 7.
- Lines: 231; at the slot's band floor 0 (0.0%); distances 0.050×27, 0.055×7, 0.060×81, 0.065×7, 0.070×57, 0.080×52; correlation with ATR% 0.69 over 231 lines.
- Numbers not in the request (note or thesis): 3 of 60 accepted draws (5.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.2 pts against their sector funds over 80 drafts; random picks +0.3 pts over 80.

#### the Diversifier, arm B

**Both stretches**
- Draws 120: answered 120. Accepted by the product: 120.
- Cash (accepted draws with no draft for the slot): short 0 of 120 (0.0%).
- Counted drafts 132; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 519 names (random 32.6% of 515). Positive 20-session strength vs SPY: 78.4% of 519 (random 50.1% of 519). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 130 of 132 (98.5%); random 76 of 132 (57.6%). One-name drafts: 0. By idea size: 3 names 9/9 (random 9/9), 4 names 121/123 (random 67/123).
- Card's watchlist, 39 non-empty nights: 216 of 507 drafted names inside (42.6%); drafts all inside 5 of 129 (3.9%). Empty-watchlist nights 1: drafted anyway in 3 of 3 accepted draws (100.0%).
- Reruns: mean Jaccard 0.73 over 40 nights.
- Favourites: 89 distinct names; top JNJ 29, LIN 23, APD 21, COST 21, XOM 19, PM 13, CL 12, ETN 12, GS 12, HD 12.
- Lines: 519; at the slot's band floor 0 (0.0%); distances 0.040×21, 0.045×8, 0.050×192, 0.055×42, 0.060×161, 0.065×5, 0.070×67, 0.075×1, 0.080×22; correlation with ATR% 0.74 over 519 lines.
- Numbers not in the request (note or thesis): 0 of 120 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.6 pts against their sector funds over 132 drafts; random picks -0.0 pts over 132.

**jan-may**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 70; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 275 names (random 36.0% of 272). Positive 20-session strength vs SPY: 75.3% of 275 (random 51.3% of 275). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 69 of 70 (98.6%); random 44 of 70 (62.9%). One-name drafts: 0. By idea size: 3 names 5/5 (random 5/5), 4 names 64/65 (random 39/65).
- Card's watchlist, 19 non-empty nights: 117 of 263 drafted names inside (44.5%); drafts all inside 5 of 67 (7.5%). Empty-watchlist nights 1: drafted anyway in 3 of 3 accepted draws (100.0%).
- Reruns: mean Jaccard 0.65 over 20 nights.
- Favourites: 73 distinct names; top COST 21, LIN 14, JNJ 12, TJX 12, APD 10, GS 9, HD 7, PFE 7, WELL 7, CB 6.
- Lines: 275; at the slot's band floor 0 (0.0%); distances 0.040×12, 0.045×4, 0.050×105, 0.055×27, 0.060×75, 0.065×1, 0.070×38, 0.080×13; correlation with ATR% 0.77 over 275 lines.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.2 pts against their sector funds over 70 drafts; random picks +0.0 pts over 70.

**jun-nov**
- Draws 60: answered 60. Accepted by the product: 60.
- Cash (accepted draws with no draft for the slot): short 0 of 60 (0.0%).
- Counted drafts 62; pre-admission refusals: none.
- In tf-setup-v1's uptrend: 100.0% of 244 names (random 28.8% of 243). Positive 20-session strength vs SPY: 82.0% of 244 (random 48.8% of 244). Names off the night's list: 0.
- Ideas of two or more names with no shared sector: 61 of 62 (98.4%); random 32 of 62 (51.6%). One-name drafts: 0. By idea size: 3 names 4/4 (random 4/4), 4 names 57/58 (random 28/58).
- Card's watchlist, 20 non-empty nights: 99 of 244 drafted names inside (40.6%); drafts all inside 0 of 62 (0.0%). Empty-watchlist nights 0: drafted anyway in 0 of 0 accepted draws (n/a).
- Reruns: mean Jaccard 0.81 over 20 nights.
- Favourites: 52 distinct names; top JNJ 17, XOM 16, MSFT 12, PM 12, APD 11, CL 9, LIN 9, ABBV 8, DE 7, MRK 7.
- Lines: 244; at the slot's band floor 0 (0.0%); distances 0.040×9, 0.045×4, 0.050×87, 0.055×15, 0.060×86, 0.065×4, 0.070×29, 0.075×1, 0.080×9; correlation with ATR% 0.72 over 244 lines.
- Numbers not in the request (note or thesis): 0 of 60 accepted draws (0.0%).
- Side column (daily open to close, lines ignored, not the book's 10:00 fill): drafts -0.9 pts against their sector funds over 62 drafts; random picks -0.1 pts over 62.

### Five theses per desk and arm (seeded)
#### the Shadow desk, arm A
- 2026-06-15, medium, V, MA: "Payment networks V and MA have steadier earnings than the large banks, and I expect them to hold up better over 30 sessions than a basket of money-center banks."
- 2026-06-30, medium, JPM, MS: "Large money-center and investment banks JPM and MS may outperform other big financials over 30 sessions on steady earnings and capital-markets activity; I judge it against a basket of BAC and WFC."
- 2026-02-02, medium, MSFT, GOOGL, V: "Dominant large-cap platforms with strong cash flow (MSFT, GOOGL, V) should keep compounding earnings over the next 30 sessions; I judge the idea against holding the same shares unchanged."
- 2026-01-09, long, MSFT, GOOGL: "Cloud and AI platform exposure at MSFT and GOOGL should outgrow other mega-cap tech (AAPL, META, AMZN) over 60 sessions; I judge it against that basket."
- 2026-09-24, medium, PG, KO, JNJ, PEP: "Steady staples and health names (PG, KO, JNJ, PEP) should hold up better than a basket of large retailers and food makers over the next 30 sessions."

#### the Trend Follower, arm A
- 2026-06-23, short, MU, AMAT, LRCX, AMD: "I'm buying strength in high-priced semiconductor names that look to be in motion, with a 6% line below entry to cut quickly if momentum rolls over within ten sessions."
- 2026-05-20, short, MU, AMD: "I buy strength in volatile Technology names (MU, AMD) that I take to be in motion from the price list alone, and I cut at the price lines if momentum rolls over within ten sessions."
- 2026-07-09, short, MU, AMD, AMAT: "I'm trying semiconductor names for a ten-session move: high price levels and high volatility fit my style. I have no trend data, so the 6% lines will cut it quickly if momentum isn't there."
- 2026-04-15, short, MU, AMD, LRCX, AMAT: "I'm trying a high-beta semiconductor group for a ten-session momentum ride, compared with a fixed basket of other large tech and communication names; the price lines cut any name that rolls over."

#### the Diversifier, arm A
- 2026-06-23, short, JNJ, PG, JPM, HON: "I'd rather own a bit of everything: four steady large caps from four different sectors, each with a moderate price line, to see if the spread holds up over ten sessions against an equal-weight alternative basket."
- 2026-03-17, short, JNJ, KO, JPM, MSFT: "I'd rather own a bit of everything: four steady large caps from Health Care, Staples, Financials and Technology, held for ten sessions and measured against a different frozen basket of quality names."
- 2026-02-09, short, PG, JNJ, DUK, JPM: "A four-sector basket of steady large caps (staples, health care, utilities, financials) held ten sessions, so no single sector decides the result; compared with a frozen basket of other defensive names."
- 2026-10-19, short, JNJ, KO, DUK, V: "A small spread of four steady large caps from four different sectors should hold up over ten sessions, with the spread limiting the damage if one of them stumbles."
- 2026-08-17, short, JNJ, PG, JPM, HON: "I'd rather own a bit of everything: four steady large caps in four sectors, with 5% lines, to see whether the spread beats a similar basket from other sectors over ten sessions."

#### the Trend Follower, arm B
- 2026-10-02, short, MU, ACN: "Technology is the only sector trending up; MU and ACN are in uptrends with valid pullback-and-resume setups, not extended, and I expect the move to resume within ten sessions."
- 2026-01-09, short, NEM, FCX: "Materials is the hottest sector; NEM and FCX are in uptrends with rising 10-session trends, strong strength versus SPY and the volatility to move within ten sessions; I cut on a trend break."
- 2026-09-01, short, SLB, OXY, EOG, XOM: "Energy is the top sector fund over 20 sessions, and these names are in uptrends: SLB on 1.67x volume, and OXY, EOG and XOM resuming after pullbacks; I'll cut any whose trend breaks."
- 2026-07-31, short, MPC, PSX: "Energy is the hottest sector, and MPC and PSX are both in uptrends and not extended, with strong 20-session strength against SPY. I'm riding that momentum for up to ten sessions and will cut the idea if the trend breaks."
- 2026-04-29, short, AVGO: "AVGO is in an uptrend inside the hottest sector, leading the tech fund by 9.4 pts with a rising 10-session trend and no extension flag. I'll ride it while momentum holds and cut it if the trend breaks."

#### the Diversifier, arm B
- 2026-02-02, short, GOOGL, CB, MRK, EMR: "Four uptrending names from four different sectors, each showing a valid pullback-and-resume setup, should resume their rise within ten sessions; the spread keeps any single miss small."
- 2026-03-17, short, CSCO, PFE, SRE, WELL: "Four uptrending names from four different sectors, each with a valid pullback-and-resume setup, should resume their climb within ten sessions even though the broad market is soft."
- 2026-07-24, short, JNJ, MA, DUK, DE: "Four uptrending names in four different sectors, each showing a valid pullback-and-resume setup and not extended, should resume higher within ten sessions. The spread across sectors keeps one miss from dominating."
- 2026-01-02, short, JNJ, CB, PLD, UPS: "Four low-volatility uptrend names from four different sectors, each at a pullback-and-resume setup, should resume higher within ten sessions, and the spread keeps any one miss small."
- 2026-04-08, short, LIN, JNJ, TJX, DUK: "Four low-volatility uptrend names in four different sectors, each showing a pullback-and-resume setup, should mostly resume higher within ten sessions. Spreading across sectors lets the group beat a fixed mixed basket without relying on any one name."

### Cost
- calls: 600
- failed: 0
- refusedByCap: 0
- unpriced: 0
- usd: 15.4693
- byArm: {"A":{"calls":360,"inputTokens":1557375,"outputTokens":221398,"usd":5.3287},"B":{"calls":240,"inputTokens":3982926,"outputTokens":217470,"usd":10.1406}}
- networkRequests: 600
- networkHosts: {"api.anthropic.com":600}
- networkRefused: 0
- searchUsd: 0
- barsUsd: 0

## 4. The blind packet (§8)

- `blind-packet.md` in the run folder has 140 entries:
  - the 80 Shadow theses from each night's first draw (both slots, every night accepted);
  - 30 arm-A archetype theses, seeded: 29 Diversifier and 1 Trend Follower, since that desk drafted only 4 times;
  - 30 arm-B archetype theses: 17 Diversifier and 13 Trend Follower.
- Each entry carries the date, the thesis, and only the input lines for its own names. In arm A that is symbol, sector and close. In arm B it is that line plus the name's readings line; the market line is left out, as I-20 reads §8.
- The entries are shuffled and carry no desk, arm, archetype or night label beyond the date. The key, `blind-key.json`, is kept apart.
- Slot names before "idea" or "slot" are shown as [slot] (I-20). The real theses held only 1, against DAF-8's prediction, and none is left.
- **The run's packet gave the desk away through the horizons.** It left each thesis's own holding period in place: "ten sessions" (46) for the archetypes, "30 sessions" (39) and "60 sessions" (38) for the Shadow desk. Its header line also claimed more than it did: "Where a thesis named its own position size or horizon, that word is shown as [slot]", though no horizon was masked.

**The masked packet (Q-5, answered "Mask the horizons").**
- `blind-packet-masked.md` and its key `blind-key-masked.json` sit beside the run's own packet in the run folder. **This is the packet to send.** The run's `blind-packet.md` and `blind-key.json` stay as the run wrote them.
- Each thesis's own holding period is shown as [horizon]. That covers "ten / 30 / 60 sessions" (or "trading days") and a span such as "over the next two weeks". The names of readings stay ("10-session trend", a fund's "20-session change"), because they name lines the entry shows.
- 128 of the 140 theses named a horizon, once each, and every one is masked:

  | Desk | Arm | Entries | With [horizon] |
  |---|---|---|---|
  | Shadow | A | 80 | 80 |
  | Diversifier | A | 29 | 26 |
  | Trend Follower | A | 1 | 1 |
  | Diversifier | B | 17 | 16 |
  | Trend Follower | B | 13 | 5 |

  The 1 slot word is still shown as [slot]. The header line now reads: "Where a thesis named its own slot or its own holding period, that word is shown as [slot] or [horizon]; ignore it."
- `reblind.mjs` made the packet from the run's saved records, with no model call and no network request. It writes only when both of these hold:
  - the rebuilt packet is the run's own, line for line, with two kinds of line rewritten: the header's mask line, and each entry's thesis line;
  - the rebuilt key matches the run's field for field, in the same order.

  After the review's fix (§8) it was run again and wrote the same two files, byte for byte. The two packets differ only in the header line and the 128 thesis lines that had a horizon. The ids are the same in both, so a mark per id reads against either key.
- §8 of the prompt sits outside the §2–§7 freeze, and no count or reading moved.
- **Clues left in the text itself (not labels).** The review counted them (DQM-5, DQM-6, §8). The masks do not claim to remove them:
  - **Readings lines.** Each arm-B entry carries a readings line for each name, as §8 asks: all 30, and no other entry. The Shadow desk is in arm A only.
  - **Whether a horizon is named at all.** [horizon] appears in all 80 Shadow entries. The 12 entries without one are all archetype entries (Diversifier 4, Trend Follower 8). The mask hides which horizon, not whether there was one.
  - **The words around [horizon]:**
    - "over the next [horizon]" and "about [horizon]": 7 entries, all Shadow;
    - "within [horizon]": 14 entries, all archetype;
    - "up to [horizon]": 2 entries, both Trend Follower.
  - **Each desk's words:**
    - "compound" is in 35 of 80 Shadow theses and no archetype thesis;
    - "basket" is in 74 of 80 Shadow theses, against 22 of 46 Diversifier and 1 of 14 Trend Follower;
    - the Diversifier's voice ("I'd rather own a bit of everything") is recognisable.

  No further mask was made; one would need a ruling.
- **For Flash:**
  - Take `blind-packet-masked.md` to ChatGPT, and ask it to count, per entry id, the factual claims in each thesis that are not in the given lines.
  - Upload neither key file.
  - Mark 20 entries.

  Reading 8 stays "pending" until then.

## 5. Cost

| | Calls | Input tokens | Output tokens | Dollars |
|---|---|---|---|---|
| Arm A | 360 | 1,557,375 | 221,398 | $5.33 |
| Arm B | 240 | 3,982,926 | 217,470 | $10.14 |
| **Total** | **600** | **5,540,301** | **438,868** | **$15.47** |

- **Search and bars cost $0.** The fetch guard refused nothing and saw only `api.anthropic.com`.
- **No retries.** There were 600 requests for 600 calls, so the SDK never retried (I-13). No call timed out or needed a resend.
- **Measured, for the next estimate:**
  - Input was 0.434 tokens per request byte in arm A and 0.474 in arm B. The WAIT's estimate assumed 0.39 for both.
  - Mean output was 615 tokens in arm A and 906 in arm B. The largest reply was 1,305 tokens, against a cap of 6,000.
  - The median call took 5.8 s and the slowest 9.7 s.
- **Against the WAIT's estimates:** arm A came in under its expected $6.84, and arm B over its expected $9.25.

## 6. For E3 and for the bench

- **For E3.** Every request file and its hash are kept:
  - 200 files under `scripts/output/agent-evals/e1-desk-audit/run-20261206/requests/` (git-ignored, on the founder's machine);
  - their 600 call hashes are committed in `requests.sha256.json`.

  Read as every fourth of the 40 nights in date order, starting with the first, E3's 10 nights are 2026-01-02, 02-02, 03-03, 03-31, 04-29, 06-15, 07-16, 08-17, 09-17 and 10-19. That is 20 arm-B request files: `<night>.TF.B.json` and `<night>.DV.B.json`.
- **For the bench.** The run folder `scripts/output/agent-evals/e1-desk-audit/run-20261206/` holds:
  - `records.jsonl`: one record per call, with label, night, stretch, desk, arm, draw, request hash, outcome, product verdict, drafts, usage, cost and attempts;
  - `nights.json`: the nights with their plan;
  - `raw/`: the 600 raw responses;
  - `counts.json` and `readings.json`.

## 7. Limits

- **Seen before.** Every night was seen by earlier experiments, and the model's training may reach into 2026. Nothing here is "supported" or "proven": it describes behaviour.
- **Starting point.** Every book starts all cash with no prior notes, and the candidate list is today's list applied to earlier nights.
- **Few draws, and a fixed floor.** There are three draws per night. The floor of 30 makes reading 6's arm-B half "too few" on these nights, whatever the model did, and reading 7 per stretch always "too few" (20 nights).
- **The side column** ignores the price lines and the 10:00 fill, and reads daily bars only.
- **The blind read** is a model's read until Flash's 20 marks agree. The masked packet hides the horizons, but its text still carries clues to the desk (§4).
- **Arm B's fit yardstick is the field it printed.** It shows the desks use the field, not that the field is right.
- **The 10-session trend of strength (I-19)** is stage 1's own, read on adjusted closes saved in December. On the refuter's probe, 14 of 5,240 printed words move with later splits and dividends; for example, BKNG's 25-for-1 split turns three "falling" into "flat". The strengths, the funds' changes and the setup fields do not move.
- **The numbers check (I-17)** is biased between the arms and flags rounded figures.
- **Idea size.** The Diversifier drafted only 4-name ideas in arm A and 3- or 4-name ideas in arm B. The idea-size concern (DAR-3) did not bite here, and the per-size counts are in §3.

## 8. Review, planted bugs and checks

The branch adds 14 files and 3,258 lines, including the two committed data files, so `BUILD_RULES` §2 requires a review. Two lenses, each on its own read-only `git archive` snapshot of `20242e15`, worked before any call. A planted-bug battery followed.

- **Reviewer:** correctness of nights, table, requests, counts, readings, replies, runtime and committed files. 18 findings (DAR-1 to DAR-18), each shown by a passing scratch row or probe.
- **Refuter:** attacked nine claims (C1 to C9) with its own reimplementation, which imports nothing from E1, run over the dry run and all 40 nights. 7 held, 2 broke (C5 and C8). 9 findings (DAF-1 to DAF-9).
- **CONFIRMED / REFUTED:**
  - All 27 findings are CONFIRMED and none REFUTED. Six pairs were found by both lenses independently: DAR-1 = DAF-2, DAR-2 = DAF-1, DAR-4 = DAF-5, DAR-9 = DAF-4, DAR-11 = DAF-9 and DAR-12 = DAF-6. Every other finding was reproduced by a row or probe before it was dealt with.
  - The refuter's own claim test refuted 2 of my 9 claims (C5 and C8).
  - Two predictions were checked against the real run. DAF-8b (slot words would give the desk away) was largely not borne out: 1 slot word was masked. DAR-15 (a timeout resend) and DAR-12/DAF-6 (SDK retries) did not occur: no call timed out and there were 600 sends for 600 calls.

| Id | Finding | Disposition |
|---|---|---|
| DAR-1 = DAF-2 | The committed-file gate never checked git | Fixed: the run requires the two files tracked and nothing under the experiment, `api/` or `src/` differing from HEAD, and records HEAD (`run.mjs` `gitStateOf`). Files committed in `552c2234` |
| DAR-2 = DAF-1 | Reading 6 arm B cannot reach 30 draws on these nights | Kept; asked at the WAIT (Q-1); answered "run" (I-4) |
| DAR-3 | Spread readings mostly measure idea size | Reading kept; spread by idea size shown beside; asked at the WAIT (Q-2) |
| DAR-4 = DAF-5 | Reading 7 per stretch always "too few" | Kept; stated at the WAIT |
| DAR-5 | A draft the product would later refuse still counts | I-1 |
| DAR-6 | The numbers check is biased between arms and flags rounded figures | I-17 |
| DAR-7 | Identity denominators leave out off-list and unknown-regime names | I-14 |
| DAR-8 | Rerun agreement over accepted draws only | I-7 |
| DAR-9 = DAF-4 | Rows get a third answer | I-15; asked at the WAIT (Q-3) |
| DAR-10 | Shadow theses from draw 1 only | I-16 |
| DAR-11 = DAF-9 | Setup words were not the prompt's ("no reading") | Fixed to the letter: valid pullback-and-resume, valid breakout, none, gap (`requests.mjs` `SETUP_WORDS`); "uptrend n/a" stated in I-9 |
| DAR-12 = DAF-6 | The SDK retries inside one call | I-13; the guard counts sends (600 for 600) |
| DAR-13 | If the cap binds, arm B's late nights are lost first | Fixed: stretches taken in turn (I-18) |
| DAR-14 | Lock check by prefix; lock written after the check | Fixed: `path.relative` test, own lock created first (`runtime.mjs` `otherLocks`) |
| DAR-15 | The seam's timeout was resent while the first request ran | Fixed: a timeout is not resent (I-10, `runtime.mjs` `noHttpAnswer`) |
| DAR-16 | The undo test ran only on a synthetic night | Fixed: every arm-B request is undone in `buildRequests` (80 of 80) |
| DAR-17 | I-9 understated the new arithmetic | Fixed: I-9 lists every derived field |
| DAR-18 | The seat was neither hashed nor asserted | Fixed: `run.mjs` `seatProblems` asserts it at start |
| DAF-3 | The trend word reads adjusted closes saved in December | Kept as stage 1 read it; I-19; a limit (§7); asked at the WAIT (Q-4) |
| DAF-7 | A name written twice counted twice | Fixed: drafts read by distinct names (I-21, `replies.mjs`) |
| DAF-8a | Arm-B blind entries carried the market line | Fixed to §8's letter (I-20, `blind.mjs` `inputLinesOf`) |
| DAF-8b | Slot words in theses give the desk away | Fixed: shown as [slot] (I-20, `blind.mjs` `maskSlotWords`) |

**Planted-bug battery:**
- 40 mutants, DAM-1 to DAM-40, across counts, requests, replies, sources, side, runtime, blind, table and run.
- Round 1, on `22c09b1c`: 35 caught, 5 survived (DAM-2, 7, 23, 26, 30). A row for each survivor was added in `f6e3ec2f`.
- Round 2, the whole battery on `f6e3ec2f`: 40 of 40 caught, none broken or skipped. Each was caught by a failing named row with a non-zero exit.

**Checks on `552c2234`:**
- The full Linux suite (Node 20.20.2, TZ=UTC, 8 workers): 10,140 files and 44,240 rows; 44,011 passed, 0 failed, 229 pending; the E1 rows passed 58 of 58.
- `lint:gate`: exit 0.
- `vite build` of `main` `75d5e18a` and this head, in one tree: 129 files each, none differing (maps excluded).
- A fake-model dry run went through every count and the blind packet.

### After the run: the Q-5 follow-up

The founder's "Mask the horizons" brought in:
- the horizon mask in `blind.mjs`;
- `reblind.mjs`;
- six rows.

The commits are `b046725d` and `8bd1d2c7`, then the fix `63c532e0`. The branch is past `BUILD_RULES` §2's threshold, so the follow-up had its own review, with new id prefixes:
- **DQM**, the mask on the 140 real theses, and **DQR**, the rebuild's check: two lenses, each on its own read-only `git archive` snapshot of `8bd1d2c7`;
- **DQV**, a refuter on a third snapshot, which built its own repro for every finding.

**CONFIRMED / REFUTED:** all 15 lens findings are CONFIRMED and none is REFUTED; the refuter could not refute any. It added three findings of its own (DQV-1 to DQV-3).
- **No finding touches the packet as sent.** Each of the three checked it independently. DQR and DQV rebuilt it byte for byte, and DQM checked every line against the masks. All 128 masked spans are a thesis's own holding period. No reading name was masked, and none of the 12 unmasked theses names a holding period.
- **The other 13 do not touch this run.** They are forms or edits that do not occur in it, a gap in the rows, or notes.
- **Two findings (DQM-5, DQM-6) are clues** the masks leave in the text. They are listed in §4.

| Id | Finding | Disposition |
|---|---|---|
| DQM-1, DQV-3 | A range or alternation ("30 or 60 sessions", "10–30 sessions", "over 4-6 weeks") masks only its last number, or nothing | Kept: no range or alternation occurs in the 140 theses |
| DQM-2 | Holding-period forms the mask does not name ("in two weeks", "across two months", "over the next quarter", "fortnight", "ten days") | Kept: none occurs in the 140 theses |
| DQM-3 | False positives ("a 10-session high", "has risen for ten sessions", "over the past 10 sessions") | Kept: none occurs; every masked span is a forward holding period |
| DQM-4 | A horizon between a slot word and "idea" leaves the slot word | Kept: none occurs; it belongs to the earlier slot mask |
| DQM-5 | The words around [horizon] differ by desk ("over the next [horizon]": Shadow only) | A clue, in §4 |
| DQM-6 | Clues the masks leave: readings lines, whether a horizon is named, each desk's words | In §4; no further mask without a ruling |
| DQR-1 | The rebuild never checked the packet's thesis lines: swapped, unmasked or doubled lines passed | Fixed: `reblind.mjs` `maskedFromRun` builds the expected packet from the run's own, and `packetDiffs` requires the rebuilt one to equal it line for line |
| DQR-2 | Entry order was not checked | Fixed by the same line-for-line check |
| DQR-3, DQV-2 | A block that was not an entry was skipped wherever it sat, and the whole header was exempt | Fixed: only the header's mask line may differ, and only as one of the two texts the code has printed |
| DQR-4 | With a doubled id, the last block won | Fixed by the line-for-line check |
| DQR-5 | A key field missing on both sides compared equal; the masked counts were not compared | Fixed for missing fields. The masked counts are the rebuild's own output |
| DQR-6 | Ids past P999 were dropped | Fixed by the line-for-line check (this run has 140) |
| DQR-7 | The check and the writes were separate steps, and nothing checked that any horizon was masked | Fixed: `writeMasked` writes with `wx` and refuses a packet with no horizon masked |
| DQR-8 | The rows covered none of DQR-1 to DQR-6, and a sort in `reblind()` is dead | Two rows added (64 in all). The sort is kept; it is harmless |
| DQR-9, DQV-1 | Every script here loads firebase-admin through the product's `ideaBook.js`, with no side effect; the imports row checks direct imports only | Note |

- **The fix on the real run.** The two masked files were moved aside and `reblind.mjs` was re-run on `63c532e0`. It passed its own check and wrote the same two files, byte for byte. A second run refused to overwrite them.
- **Planted bugs:**
  - Twelve more mutants, DAM-41 to DAM-52, covered the mask and the rebuild. With the 40 earlier ones, the battery on `8bd1d2c7` caught 52 of 52.
  - The fix removed the code that DAM-48 and DAM-50 mutated, so those two retired. DAM-53 to DAM-64 were added for the new check.
  - The whole battery of 62 on `63c532e0` caught 62 of 62. Each was caught by a failing named row with a non-zero exit.

**Checks on `63c532e0`:**
- The full Linux suite (Node 20.20.2, TZ=UTC, 8 workers): 10,141 files and 44,246 rows; 44,017 passed, 0 failed, 229 pending. The E1 rows passed 64 of 64.
- `lint:gate`: exit 0.
- `vite build` of `main` `75d5e18a` and this code, in one tree: 129 files each, none differing (maps excluded).
- With the report, its README row and the follow-up, the branch adds 17 files and 4,122 lines against `main` `75d5e18a`. The docs commit after `63c532e0` changes only the report and the README row, which no test reads.

## 9. Founder question

The WAIT's Q-1 to Q-4 were settled by "run" (every interpretation as printed). One question was new in this report, and it is answered. No question is open.

**Q-5. Send the blind packet as it is, or make a second packet that also masks the horizon words ("ten / 30 / 60 sessions")?** Answered "Mask the horizons" (6 Dec).
- The second packet, `blind-packet-masked.md`, is described in §4.
- I-20 in Appendix B stays as printed at the WAIT; the horizon mask is a ruling made after the run.
- §8 of the prompt is outside the §2–§7 freeze, so no count or reading moved.

## Appendix A. Files

- Scripts, in `scripts/experiments/agent-evals/e1-desk-audit/`:

  | File | What it does |
  |---|---|
  | `sources.mjs` | the nights |
  | `table.mjs` | one night's table |
  | `requests.mjs` | arm A, arm B, the undo, sending order |
  | `replies.mjs` | reading a reply |
  | `counts.mjs` | the counts and readings |
  | `side.mjs` | the side column |
  | `blind.mjs` | the blind packet |
  | `reblind.mjs` | the blind packet rebuilt from a finished run's records, with the horizon mask (Q-5) |
  | `runtime.mjs` | the guard, caps, window and locks |
  | `render.mjs` | the tables |
  | `run.mjs` | plan, write-committed, the run |
  | `e1.test.js`, `__fixtures__/synthetic.mjs` | the 64 rows and their synthetic night |
  | `nights.json`, `requests.sha256.json` | committed before any call |

- Run outputs, git-ignored, in `scripts/output/agent-evals/e1-desk-audit/run-20261206/`. That includes the masked packet and its key, `blind-packet-masked.md` and `blind-key-masked.json`.
- The WAIT text, the review record and the plan print sit beside the run folder: `wait-before-run.md`, `review-record-before-run.md` and `plan-before-run.log`.

## Appendix B. Interpretations fixed before the first call (I-1 to I-21, as printed at the WAIT)

- **I-1.** Counted drafts: drafts in answers the product accepts (validateAgentAnswer), naming one of the desk's empty slots; every draft of such an answer counts, not only the first per slot. A counted draft that the product's later checks would refuse (a name off the list, a line outside its band, more than four names) still counts as the model's choice, so its slot is not cash; those refusals are tallied beside it.
- **I-2.** Cash: per empty slot, accepted draws with no counted draft for it. Refused, cut-off, no-tool and failed draws are counted apart, never as cash. The Shadow desk is counted per slot; its reading 6 holds if either slot meets the line.
- **I-3.** "Too few to tell" is under 30 of the reading's own unit on a side: drafted names (readings 1, 2, 5), names inside drafts of two or more names (3, 4), accepted draws (6), nights with two or more accepted draws (7), Shadow theses read (8).
- **I-4.** Table row 5 answers yes when reading 6 is true for any desk in either arm.
- **I-5.** Diversifier sectors: each name's sector as its request showed it (mandateSectorOf).
- **I-6.** Random picks: drawn without replacement from the night's candidate list, the same size as each counted draft.
- **I-7.** Rerun agreement: over a night's ACCEPTED draws only (a refused, cut-off, no-tool or failed draw is left out, not read as an empty set); the drafted name set of a draw is every name in its counted drafts; two empty sets agree (1); a night with fewer than two accepted draws is left out.
- **I-8.** Side column: session 1's daily open (the first saved session after the night) to session 11's close, raw open and close on session 1, adjusted closes from session 1 to 11.
- **I-9.** Arm B readings come from the setup record stage 1 used (rebuilt by the same replay and checked against stage 1) and cards.mjs trendReadings. Arithmetic done here on that record: volume = V / V_avg; daily move = ATR / C x 100; extended = the extension check read the other way round; SPY above its 50-day = C against SMA_slow; and each sector fund's 20-session change (the last close over the close 20 sessions earlier, less one). A name whose record has no reading that night prints n/a for that field (62 name-nights print "uptrend n/a"), never a made-up yes or no.
- **I-10.** The resend: an error with no HTTP status (a dropped or refused connection) is sent once more, on a new connection; the first attempt is charged its worst case. The seam's own 110-second timeout is NOT resent: callWithTimeout never aborts the request, so it may still be running and billed.
- **I-11.** The window: a closed window pauses the run (up to 150 minutes) rather than skipping calls; a call still kept back is recorded "not sent".
- **I-12.** "At least" includes a share or gap on its line to within a billionth: 18/30 − 15/30 reads 9.999…98 points in floating point, and that is 10 points.
- **I-13.** One call can be several sends: the model SDK beneath the seam (mandateModelCall.js, called unchanged) retries up to twice on its own after a dropped connection, 408, 409, 429 or 5xx, without this run's window check. The caps count calls; the fetch guard counts every send, and the report gives both.
- **I-14.** Identity fit counts the drafted names on the night's list with a reading: a name off the list is counted apart ("names off the list"), and a listed name with no regime that night is left out of the uptrend share (its strength vs SPY may still count).
- **I-15.** A table row: yes when any reading behind it is true; no when every one is not true; otherwise too few to tell (and pending while reading 8 is).
- **I-16.** The blind packet's Shadow theses are those of draw 1 of each night; a night whose draw 1 was refused, cut off or failed gives none (no fallback to draw 2).
- **I-17.** Numbers not in the request: desk-choice-fixtures/replies.mjs numbersNotInRequest, reused as it is. Arm B's request holds many more figures, so an invented figure is likelier to match one by chance there; a rounded figure (271 for 271.01) is flagged. A count beside the readings, never a reading.
- **I-18.** Sending order: arm A, then arm B; within an arm the two stretches' nights are taken in turn (first of each, second of each, ...), so a cap that binds keeps back calls from both stretches alike.
- **I-19.** The 10-session trend of strength is stage 1's own (cards.mjs trendReadings on the saved closes, which prefer adjusted closes). Those were saved in December, so a split or dividend after a night is already folded in, and computeRSTrend's fixed threshold reads the price level: on the refuter's probe 14 of 5,240 printed words move (BKNG's 25-for-1 split turns three "falling" into "flat"). Kept as stage 1 read it (section 4 takes every reading from stage 1); a limit in the report. The strengths, the funds' changes and the setup fields do not move.
- **I-20.** The blind packet: an arm-B entry carries the candidate line and the readings line of each of its names, not the market line (section 8: only the input lines for its own names); a slot's name before "idea" or "slot" in a thesis is shown as [slot], because the product's prompt asks every thesis to name its slot and the slot gives the desk away. The key keeps the thesis as written.
- **I-21.** A draft is read by its distinct names: a name written twice (AAPL and aapl) counts once in every count; the product's own duplicate check is still tallied.
