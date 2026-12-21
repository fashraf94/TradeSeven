# Strategy card coverage at the close

## In plain terms

**December 21, 2026.** The authorized run stopped before the first metadata checkpoint. No price files, ranks or quality scores were retrieved. No documents were written. The failure category for this attempt is unknown because the original reader suppressed SDK details.

- Seventeen cards can be measured in the accepted January 2–December 18 backfill. Cards 12 and 15 have only 44 possible nights. Card 14 lacks dated releases and timing. Card 16 needs 259 sessions.
- The first question is how often each card reaches stocks with **no trend or a downtrend**. The game’s 228 stocks and the full 2,469 are reported separately. The numbers below describe the calendar and synthetic checks only.
- Descriptive coverage requires no best-of-several correction. Dates used to select cards become development dates. A claim that the selected cards generalize needs fresh dates and a comparison plan fixed in advance. The current quality snapshot is retrospective and stays outside selection.

The branch is `codex/card-coverage-count`, based on `e4d3f072a`. It changes no product code, flag, route, database rule or paper menu. The existing [backfill report](20261217_BUILD_NIGHTLY_BARS_SESSION2.md) is the source for the storage and exclusion expectations below.

## Which family first

**No ranking is available yet.** The run produced no stock-night observations for either list. The first three places, their fire rates, level ordering and stop-band fit are all unmeasured. An empty snapshot supplies no evidence for choosing a family.

The first addition must cover the most confirmed misses of cards 1 and 2. The second and third must add stock-nights missed by all previously selected cards. For each step, the report separates the incremental count from the card’s full nightly distribution. The ordered share requires a positive stop below the close and a target above it. The stricter one-to-one share also requires reward at least equal to risk. Band fit uses the card's time limit.

## How much history is available

The app calendar gives 243 closes. This is the maximum number of nights on which a card could be read. A missing bar, a disputed event or an unusable required input reduces the actual sample. Controls share their parent’s minimum except 10v. The price-only Diversifier assumes an all-cash start. Contrarian omits the dated recovery story.

| Card | Minimum sessions | First possible close | Possible nights | Control beside the base |
|---|---:|---|---:|---|
| 1 Pullback and Resume | 55 | Mar 23 | 189 | Drop both strength tests |
| 2 Breakout | 55 | Mar 23 | 189 | Drop the extension cap |
| 3 Tight day, then expansion | 55 | Mar 23 | 189 | Drop the extension cap |
| 4 Pullback, all cash | 55 | Mar 23 | 189 | Add SPY strength |
| 5 Uncovered sector, all cash | 51 | Mar 17 | 193 | First intraday test |
| 6 Washed-out turn | 20 | Jan 30 | 224 | Allow consecutive clears |
| 7 Lower-band reclaim | 36 | Feb 24 | 208 | Any break length, five-session stop |
| 8 Left behind in a strong sector | 50 | Mar 16 | 194 | Only yesterday below or at the mean |
| 9 Big-mover breakout | 21 | Feb 2 | 223 | Rank within the 228 |
| 10 Squeeze release | 144 | Jul 30 | 100 | Yesterday only, 140 bars from Jul 24, 104 nights |
| 11 Deep pullback to the 50-day | 61 | Mar 31 | 183 | 1% tolerance |
| 12 Quality pullback | 200 | Oct 19 | 44 | First touch only |
| 13 Quality base breakout | 32 | Feb 18 | 212 | Measure width with closes |
| 14 After the report | Release timing missing | — | — | Excluded with its control |
| 15 Calm uptrend pullback | 200 | Oct 19 | 44 | Drop the close above the 50-day |
| 16 Steady climber dip | 259 | — | — | Excluded with its control |
| 17 Failed breakdown reclaim | 21 | Feb 2 | 223 | Drop volume. Also show the literal ≤1.2× beside corrected ≥1.2× |
| 18 High-swing momentum shift | 50 | Mar 16 | 194 | Top third |
| 19 Calm base support hold | 51 | Mar 17 | 193 | Widen the range to 15% |

### Swing ranks by night

The backfill froze only the final 20 nights of facts. The reader checks the recorded dates before proceeding. It labels every date with its source, counts the stocks ranked and compares stored ranks with a reconstruction. A missing stored value remains missing. The game-only card 9 control applies the same tie rule to game swings.

| Sessions, inclusive | Nights | Source for list rank |
|---|---:|---|
| Jan 2 through Nov 19 | 223 | Reconstruct in memory with `swingOf` and `rankSwings`. The first 14 nights cannot supply a 15-bar swing. |
| Nov 20, 23–25, 27, 30 | 6 | Stored `swingRank` |
| Dec 1–4, 7–11, 14–18 | 14 | Stored `swingRank` |

### Scope of the approved read

Only the [restricted reader](../../scripts/experiments/card-coverage-count/source.mjs#L56) can request data. It allows field-masked reads of specific IDs and rejects repeated keys. The [entry point](../../scripts/experiments/card-coverage-count/run.mjs#L36) stops by default. The live mode loads only the three Firebase credential names from the local checkout’s `.env.local`. It prints no credential, SDK payload or error text.

| Collection | Maximum documents | Fields needed |
|---|---:|---|
| `dailyBarFiles` | 243 | Nightly price file, session, list version and fetch time |
| `dailyBarNights` | 243 | Session, completion, split answers and facts status |
| `dailySplitFiles` | 243 | Dates and rejected or stated splits, including absent files |
| `dailyBars` | 2,485 | Splits only. The yearly price map is excluded. |
| `dailyRiskFacts` | 49,380 | 20 × 2,469 identities, list version and swing rank |
| `peerRankings` | 228 | Ticker, current fundamental composite score and computation time |
| **Maximum for one pass** | **52,822** | **First attempt stopped before prices** |

The first checkpoint follows the two metadata batches and precedes all yearly split records and price files. The empty snapshot bounds the first attempt at 486 distinct metadata keys. The number of completed or billable reads is unknown. The trend comparison did not start.

For the separately authorized replacement pass, only the experiment’s live CLI sets `FIRESTORE_PREFER_REST=true` in its own process before loading Firebase Admin. This selects the SDK’s REST transport. The shared initializer, restricted reader, field masks, ID lists, December 18 cutoff and 52,822-key cap are unchanged. The failure handler reports only a stage and a code from a fixed list.

The [P8 check](../../scripts/experiments/card-coverage-count/experiment.mjs#L8) comes before the last two collections. It compares the union of 1v and 2 and each satisfied pattern with `evaluateTfEntry` for every stock and night. It stops at the first disagreement. No vendor, model or search call is part of the run. The live reader has no store write method. Its input cache and generated Markdown stay under the Git-ignored `scripts/experiments/card-coverage-count/snapshot.local/`. Rebuilt ranks stay in memory. A second live start with the same snapshot directory is refused.

### Interpretation and exclusions fixed before counting

- [Windows](../../scripts/experiments/card-coverage-count/windows.mjs#L19) end at the counted close. Exact splits use the app’s restatement. ENHA Oct 26–29, MSGK Oct 26–27, CBSH Dec 1, CMCSA Jan 5, HON Jun 29 and SPGI Jul 1 exclude windows containing those dates. No stored move is repaired. List ranks retain the original peer pool.
- The backfill reported 308 missing derived closes on 19 stocks and 27 stocks with gaps after listing. Strength requires 21 date-matched, split-derived closes through that night. Missing adjustments never become zeros. GEFB, MKCV and HEIA stay unmapped. The earlier Nov 17 study found 9.5% revisions on one sample. The run will record fetch timestamps and confirm a common basis.
- RSI and MACD use every close from the first held bar, with gaps exposed. Fires below 100 closes are marked. Card 7 uses a one-bar histogram rise. Card 8 uses the rounded ratio change at or below −10%. Card 10 flags tied minima. Card 15 keeps the full-list rank.
- Price readings stand alone. Separate approximate game rows for 12, 13 and 15 use today’s score ≥70. The [fundamental score source](../../api/cron/compute-index-intelligence.js#L1307) is `peerRankings.compositeScore`. No later quote is needed for this overlay.
- [Coverage](../../scripts/experiments/card-coverage-count/summary.mjs#L133) counts a stock-night or stock-week once. A confirmed hit suffices. A negative requires every applicable reading. Partial negatives remain unknown. The report shows a lower bound and complete-case coverage. Runs touching gaps or sample edges are censored separately.
- The [greedy order](../../scripts/experiments/card-coverage-count/summary.mjs#L161) starts from bases 1 and 2. Each addition requires known misses on all selected cards. Ties go to the smaller card number. A second order uses only stock-nights readable for all 17 bases. No control or score overlay enters either order.
- [Close levels](../../scripts/experiments/card-coverage-count/levels.mjs#L24) use decimal comparisons before display rounding. All three B5 bands are shown. Ten and 60 sessions match short and long. Five has no exact slot, so short is marked as a comparison only. Card 11’s fixed 5% stop is printable. The later two-close exit cannot supply an entry level.

## Changes outside the experiment and audit folders

Each added line contains exactly `'scripts/experiments/card-coverage-count/source.mjs',`. These are the only changes outside `scripts/experiments/card-coverage-count/` and `docs/audits/`.

| File | Added | Removed | Line and purpose |
|---|---:|---:|---|
| [api/_utils/dailyBars/dailyBarsImportGuard.test.js](../../api/_utils/dailyBars/dailyBarsImportGuard.test.js#L47) | 2 | 0 | 47 in `ALLOWED_OUTSIDE` and [99](../../api/_utils/dailyBars/dailyBarsImportGuard.test.js#L99) in the expected list importers |
| [api/_utils/researchUniverse.boundary.test.js](../../api/_utils/researchUniverse.boundary.test.js#L150) | 1 | 0 | 150 in `DAILY_LIST_NAMERS` |
| **Total** | **3** | **0** | No changes to existing rows, regular expressions or matching logic |

**Deletion check.** The earlier seven-removal display could not be reproduced against the branch base. Git reports zero deletions across the entire proposed change. Removing just these three entries in memory reproduced both original guard files byte for byte. Earlier revisions to the new scripts included replacing a local duplicate-key tracker in `source.mjs`, reusing `factsOf` in `cards.mjs`, revising fixtures in `coverage.test.js` and renaming a timestamp variable in `report.mjs`. Those files are additions relative to main. The false import was a comment in `summary.mjs`. Only the comment was reworded.

## Offline verification

| Suite | Passed | Failed |
|---|---:|---:|
| Card coverage fixtures | 29 | 0 |
| Daily bars import guard | 30 | 0 |
| Research universe boundary | 48 | 0 |
| Unmodified trend evaluator golden suite | 63 | 0 |
| **Total** | **170** | **0** |

The tests ran on an LF export. An initial Windows checkout had inserted carriage returns into the exact log-text check. No expectation was relaxed. The cross-revision golden comparison against `e4d3f072a` passed with unchanged semantics and thresholds. The Vite build passed at the reader review. Running the CLI without authorization stopped with exit code 2 and created no snapshot.

The synthetic 243-session test passed all 729 stock-night trend comparisons, including 189 valid verdicts. A separate test exercises all 52,822 planned keys against in-memory fakes. It also checks the masks and the split between price inputs and subsequent overlays. Synthetic counts say nothing about actual frequency. The fixtures reject a missing simultaneous pattern, a future price or split access, duplicate reads, unsupported keys and data beyond the cutoff.

## My reading

I would wait for measured additions outside uptrends before naming two or three cards. The 44-night sample makes the common comparison especially important. Before menu use, check repeated alerts, acceptable stop distances and real book, research and quality restrictions on fresh dates.
