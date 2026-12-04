FantasyTrades | Ideas Portfolio
Pullback and Resume: the first two archetype base cards
3 December 2026 | v0.1 | Provisional, awaiting the founder
For the founder, Practice Field, Stock Research and Film Room

Decision in brief

Give Trend Follower and Diversifier the same dated pullback and the same price levels. Give each desk a different reason to commit its short-slot capital. Trend Follower looks for renewed leadership. Diversifier looks for a sector leader whose returns add a different exposure to the current book. The desk retains its choice among eligible names and records a reason when it passes. Its explanation must cite the dated readings behind its decision.

Release 1 covers the nightly scan, up to five watchlist names per archetype, the next session’s first entry window and the 10-session short slot. The 2% risk allocation belongs to the whole archetype desk. The research desk has its own 6% allocation and owns medium- and long-slot ideas. Practice Field owns sizing, fills, records, the shared plan calculation and replay. The card determines eligibility and how the archetype reads the evidence.

1. The common plan on both cards

Observation. Use a final setup snapshot for the expected completed session. Save its symbol, session, evidence class and full ruleSet triple. Require entry.verdict = valid and entry.patternsSatisfied to include pullback_resume. Checking only the primary pattern misses a day where both patterns qualify. An unknown, refused or stale read is an evidence gap. A valid breakout alone does not qualify.

Shape. In the existing detector, the close is above the 20-session average, the 20 is above the 50, and the 50 is above its value five sessions earlier. At least one of the three recent lows touches or falls below the current 20-session average. The close must also be within the detector’s extension limit. Read the existing checks. Volume is context for this pullback. Neither card adds a volume requirement.

Levels. Both cards cite “Pullback and Resume · levels v0.1 · provisional”. From the signal session’s raw, unadjusted facts, use C for its close, L for the lowest of all three dated pullback lows, A for its ATR(14), and H for its swingHigh over the 20 completed sessions before the signal session.

  Stop S = L − 0.25 × A
  Target T = H
  Risk per share at price P = P − S
  Reward per share at price P = T − P
  Reward against risk = (T − P) / (P − S)

Use P = C on the chart. Use the executable first-window price before funding and save the fill and its actual risk. Freeze S and T from the signal. Apply comparisons before display rounding. Missing or unusable inputs, A ≤ 0, S ≤ 0, or S ≥ C make the chart levels unavailable. For sound inputs with H ≤ C, show “Prior high already reached” and omit the ratio. With 0 < T − C < C − S, show the levels and “Under 1 to 1”. The chart describes a setup on a date. A funded test has its own book record.

Trigger and expiry. For this replay I propose an actionable plan needs S < P < T and reward ≥ risk at both the signal close and the first eligible window. At equality it qualifies. For this long setup the highest qualifying fill is (S + T) / 2. The first-window quote must share the levels’ price basis. A split, missing quote or unavailable conversion prevents funding against mismatched levels. Expire the trigger at that window and save the reason. The opening auction, first book window and prior close are three separate observations. The 1-to-1 cutoff is proposed for the book. Trader v1 already has a fill rule of its own.

Management. For both book cards I propose a strict close below S as the stop trigger, followed by execution at the next session’s first window. Touching S or closing exactly at S does not trigger that stop. A gap can increase realized loss. Keep the evaluator’s frozen holding anchor and its structure_break reading separate from S. Use the book’s short-slot deadline, up to 10 sessions. An earlier full exit records who initiated it and why.

Progress. Freeze the halfway mark at fill + (T − fill) / 2. On the first eligible completed close at or above it, record “review”. Record a close reaching T as a target observation. Release 1 has no target sale or partial sale in the book. Mark execution of these actions ungraded. Keep the actual exit, fill and cause. A target touch during the day alone does not establish either close-based observation.

2. Trend Follower | Pullback and Resume
Card ID: trend-follower/pullback-resume/v0.1
Status: provisional, awaiting the founder

Question: Has a leader resumed its advance after an orderly pullback?

Observation, trigger, stop, target, progress, entry deadline and longest hold: section 1. The dated pullback is the short-term observation. Strength against SPY and the stock’s sector qualifies the name for this desk. Only the dated setup starts this card. Market or sector news supplies context.

Reading table for the first replay
  • Price. A valid pullback supplies the resumption in price.
  • Market leadership. Require 20-session stock/SPY relative-strength change > 0. Zero or negative means pass for this date.
  • Sector leadership. Require 20-session stock/sector-fund relative-strength change > 0. Positive market strength with a nonpositive sector reading means the stock has yet to beat its own sector. Pass.
  • Renewed strength. Require the app’s 10-session stock/SPY relative-strength trend to read rising on complete dated observations. Flat or falling means wait for a fresh qualifying session. Count missing history separately.
  • Selection. Among qualified names, rank by 20-session market-relative change descending, then sector-relative change descending, then symbol ascending. The watchlist holds up to five names. The desk records the choice and a reason for each discretionary pass.

Use the app’s 20-session change in the stock/benchmark price ratio, expressed in percent, for both comparisons. Use matched session dates and comparable price bases. Freeze a measured sector change or reconstruct it from aligned stock and sector-fund series using the same calculation. A percentile alone lacks the sign of the stock’s performance against its benchmark. Save the producer’s reported values and trend label with their session and availability time. Label later reconstructions in replay. An unavailable sector reading stays unknown even when stock/SPY strength looks excellent. The proposed gates are starting hypotheses. Count the names each one removes.

3. Diversifier | Pullback and Resume
Card ID: diversifier/pullback-resume/v0.1
Status: provisional, awaiting the founder

Question: Does this sector leader give the book exposure it lacks?

Observation, trigger, stop, target, progress, entry deadline and longest hold: section 1. The dated pullback starts the test. Being in an underrepresented sector alone supplies no entry signal.

Reading table for the first replay
  • Sector leadership. Require the same positive 20-session stock/sector-fund change. A flat or negative reading means pass. Save stock/SPY strength for context when available.
  • Sector exposure. Measure the share of invested equity already held in the stock’s sector across the whole book at the decision cutoff. Prefer the smaller exposure when ranking qualified candidates. Keep existing book limits authoritative. This pilot adds no fixed sector cap.
  • Overlap with holdings. For each held equity, measure its trailing 60-session return correlation with the candidate. Use 60 matched daily return observations through the cutoff and the existing pairwise return convention. A held position in the identical instrument counts as +1. For each holding, multiply its share of invested equity by the larger of its correlation and zero. Sum those contributions. The score measures how much of the invested book already moves with the candidate. Report it as “weighted positive overlap” and retain the individual correlations.
  • I propose a pass when this overlap score is 0.75 or higher. Below 0.75, the name qualifies on overlap. Save each pair’s value and contribution. The cutoff is an uncalibrated starting value. Replay should show how many names it excludes. A low weight limits the influence of a small duplicate holding.
  • Selection. Rank qualified names by lower current sector exposure, then lower overlap, then higher sector-relative strength, then symbol ascending. A passing sector check never substitutes for a missing correlation history.

Freeze pre-entry holdings, sectors, marks and weights at the nightly cutoff. Exclude cash from the weight denominator. A verified all-cash book begins with zero sector exposure and “no holdings to compare”. Rank on sector-relative strength in that case. If holdings are unknown, a held exposure lacks a usable mapping, or a required return series is thin, report “book fit unknown” and withhold funding. A verified all-cash book is the sole exception to the pair-history requirement. Code still checks actual available cash, risk and capacity at the first window.

4. One decision, seen by both desks

Synthetic paired example. Both desks see the same stock, the same book, the same detector record and a first-window opportunity. All other book limits permit a purchase in this illustration.

At the signal close the stock is $100.00. Its three-session touch low is $98.00, ATR is $1.60 and the prior 20-session high is $104.00. The detector records a valid pullback. Stock/SPY relative strength is +5.0% over 20 sessions and rising over 10. Stock/sector-fund relative strength is +2.0%.

Both desks draw a $97.60 stop and $104.00 target. At the close the stock offers $4.00 for $2.40 of risk, or 1.67 to 1. Trend Follower selects it for the next window because it leads both benchmarks and relative strength is rising.

The book holds three equities representing 50%, 30% and 20% of its invested equity. The first two are in the candidate’s sector. Their correlations with the candidate are +0.94 and +0.90. The third is +0.20. Diversifier records 80% current sector exposure and an overlap score of (0.50 × 0.94) + (0.30 × 0.90) + (0.20 × 0.20) = 0.78. It passes on overlap. Its receipt still shows the valid setup and the same levels.

At a first-window price of $100.60, Trend Follower qualifies at $3.40 of reward against $3.00 of risk, or 1.13 to 1. Its halfway mark is $102.30. At $100.80 it qualifies exactly at 1 to 1. At $101.50 the original trigger cancels. The desk cannot improve the ratio by moving the target. The last two prices are separate controls.

Book-only control. Keep every market reading and the three weights. Move the holdings to other sectors and supply correlations of +0.20, +0.30 and +0.10. Overlap becomes 0.21 and the candidate’s sector exposure becomes zero. Diversifier now qualifies. Trend Follower’s identity judgment stays the same. Neither outcome requires the two desks to manufacture disagreement.

5. Handoff to Practice Field and Film Room

First measurement. Use the priced universe as it existed on each night and the dated watchlist for each book and card, up to five names. For a reconstructed pilot list, rank identity-qualified names by the card rules before applying the reward floor. Save the list before revealing any next-window quote. Show actual and reconstructed watchlists separately. If no dated book or watchlist exists, report which comparison is possible and leave the missing population unmeasured.

For each card, report counts by session and in total: priced names, valid pullbacks, usable identity inputs, identity passes, watchlist names, measurable close plans, plans at least 1 to 1 at the close, plans still at least 1 to 1 at the first window, and fills after book limits. Show how many pass the floor out of measurable close plans and how many survive out of close-qualified plans with a usable first-window price. Show missing first-window prices beside that denominator. Record prior highs already reached, desk passes, expiries, caps and actual fills separately. Show the corresponding close counts across all priced valid pullbacks so the watchlist’s selection effect stays visible. Report unknown evidence separately from a failed condition.

What the evidence supports. The November payoff check covered the shared detector over shorter horizons. These identity readings, prior-high target and 10-session plans still need their own offline measurement. Record adherence, realized money and return per dollar originally at risk at the fill, exit reason and benchmark changes over the actual holding dates. Preserve both passes and funded cases. Ten finished card tests support a Film Room breakdown. A variant requires fresh-date replay, and fewer than twenty closed trades earns “too few to tell”.

Trim proposal for later review. On the same funded Trend Follower entries, compare holding the entire position with a paper twin selling half its shares, rounded down, at the first eligible window after the first completed close reaches the halfway mark. Keep the rest on the original stop and deadline. Honor prior or simultaneous full-exit instructions first. Apply the same fills and cost conventions to both paths. Grade both against the same original dollars at risk. This is one paper change. The actual book holds whole shares under its existing exit rules.

November preview. It was a proposed read-only demonstration of a Trend Follower advising on a held paper idea, including a medium-term research thesis. Retain the dated examples to test desk ownership. The research desk decides how to act when its own thesis breaks. A chart read beside its idea is an observation. The archetype owns its own short test.

For Stock Research. Cite “Pullback and Resume · levels v0.1 · provisional”. Describe the stop as a close below the level and label the reference close with its date. A chart does not establish a fill. Once Practice Field supplies the shared plan calculation, consume its numbers.

Founder review. I recommend freezing the two leadership readings and rising trend for Trend Follower, the sector ranking and 0.75 overlap test for Diversifier, and the common 1-to-1 close and fill checks for the first offline comparison. Keep the 0.25 ATR buffer, halfway review and 10-session maximum constant across the pair. If a threshold changes after seeing the counts, retain this version and label the revision separately.

Source trail
• Setups direction note V1, 30 Nov 2026, SU-1 to SU-17.
• Practice Field design-of-record handback, 3 Dec 2026, §§2, 4, 6, 8 and 9, including its account of the adopted 2 Dec Amendment A.
• INDICATOR_CENSUS_REPORT_NOV30_2026.md, §§E, H, I and J.
• TradeSeven at b0130885, api/_utils/setupEvaluator/tfSetupV1.js, api/_utils/setupEvaluator/thresholds.js, api/_utils/indexIntelligence.js and api/cron/compute-index-intelligence.js.
