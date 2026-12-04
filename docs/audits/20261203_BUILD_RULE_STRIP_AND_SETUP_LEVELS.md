# Build report — the rule strip, and the setup's levels (Chart view, spec V1.3)

**Claude Code, 3 Dec 2026.** Build prompt *The rule strip, and the setup's levels* (3 Dec 2026), with Claude Design round 7 (`docs/design/research-modal/Research Modal - Round 7 (standalone).html`) as amended by R7-1 – R7-6, the founder's rulings CL-1 – CL-6 and the archetype chat's levels rule `pullback-resume-levels/v0.1`. Spec of record: `docs/specs/CHART_READ_SPEC_V1.md`, amended to **V1.3** (the rulings recorded as adopted in §1.7; readings R-37 – R-65 in §1.8; questions Q-1 – Q-13 in §1.9). Checked against `main` at `87820c0e`; `main` merged into each branch before the push (§9).

No provider call and no model call anywhere in the build, its tests or its checks. No production read: every record comes from the store's own evaluator (`tfSetupV1`) through the fixture file `chartReadRecords.js`. No fenced file edited. No uid or email here.

| PR | Branch | Holds | `CHART_LEVELS_MODE` |
|---|---|---|---|
| A | `claude/chart-rule-strip` | ST-1 – ST-14: the rule strip under a chart of one height on phones, the rules column on wide screens; the pinned, resizing chart removed; the round 7 file | — |
| B | `claude/chart-setup-levels` (contains A's commits) | LV-1 – LV-11 and §5's rule (`setupLevels.js`), dark; the spec V1.3; this report; the screenshots | `'off'` |
| C | `claude/chart-setup-levels-allowlist` (contains B's commits) | `CHART_LEVELS_MODE = 'allowlist'` and its pin, one commit | `'allowlist'` |

---

## 1. Verdict

- **PR A** builds the strip as the spec's §15 states it. The plot is one 240 px height on a phone under every scroll, tab and card; the pinned, resizing chart and everything that existed only for it is gone (§2, point 1). With `CHART_READ_MODE` `'off'` the Chart view equals a golden made at `main`.
- **PR B** builds the setup's levels dark. With `CHART_LEVELS_MODE` `'off'` the Chart view equals a golden made at PR A's head: every card, mount, width and timeframe, its HTML, every chart call and option, the marks' scene and their labels. The levels' rule gives the prompt's vector exactly ($96.00, $106.00, 1.5). The card shows in all four states with nothing overlapping or cut at 390 × 844, 390 × 664, 320 × 640 and 1280 × 800.
- **The review.** Three lenses, each with a refuter.
  - Eight defects were fixed, each with a row that failed first: LB1-1 / LB2-3, LB1-3 (b), LB1-4, LB2-2, LB2-4 / LB3-9, LB2-5, LB2-10 and LB3-5.
  - One test gap was closed by a row that catches its mutant (LB3-1).
  - One guard was widened (LB1-2), and two nits were tidied (LB3-6, LB3-7).
  - The real-browser check of the fixes found one more: the first LB2-2 fix moved a word past the line it was leaving. It is fixed in a second commit. A third commit treats a line within 3 px of a plan line as one with it. Each has its own rows.
- **PR C** is one line and its pin.
- **For the founder:** thirteen questions (§8) and the readings (§7). Nothing stopped on a ruling.

---

## 2. Phase 0 — the eight findings (checked against `main` at `87820c0e`)

1. **What comes out.** Everything that existed only for the pinned, resizing chart:
   - **From the modal:** `readCompact` and its setters, `compactChartH`, `pinned`, `compact`, `readPinState`, `decideCompact` / `onChartScroll`, `onChartFocus`, the page's ease (`readCompactWasRef` + `animate`), `readPinH` and its measure, the headline measure (`readHeadH`, `readHeadKey`, `readFullH`), the control-row measure (`readCtrlHs`, `readCtrlKind`, `ctrlRowH`, `chartStateKey`), the `data-chart-pin` wrapper with its sticky style and `overflowAnchor: 'none'`, the `data-chart-read-page` wrapper's scroll handler, and the checks' `scrollMarginTop`.
   - **From `StockChart.jsx`:** the `compact` prop, `COMPACT_BARS`, `isCompact`, `readPathChart`, `lastCompactRef`, `fullRangeRef`, `barsOwnTimeframe`, the touched / intent machinery (R-27, R-28, R-36: `touched`, `intent`, `TOUCH_EVENTS` and its four capture listeners), the compact range branches, the compact volume skip and `overlayRebuild`.
   - **From the other modules:** the compact branch of `chartProps.js`; `DEFAULT_MARKS`, `shownMarkNumbers` and its `compact` option from `marks.js`; the line's `shown` list from `chartRead.js`.
   - **The placeholders' measured row:** one constant row now.
   - **Tests:** `StockChart.compact.jsdom.test.jsx` and `AssetResearchModal.chartFollowUp.jsdom.test.jsx` deleted. FU-6's rows moved to `StockChart.readPath.jsdom.test.jsx`, and FU-3's became ST-11's. Also removed: the PG-2 / L2B rows of `AssetResearchModal.chartRead.jsdom.test.jsx`, and the compact rows of `chartProps.test.js` and `marks.test.js`.
   - **Kept:** FU-6, FX-10 and L2-1.
2. **The record's values.** All reach the client through `projectSetupRecord`:
   - `facts.C`, `facts.ATR`, `facts.swingHigh`: finite numbers or `null`.
   - `pullbackLows`: `[{ date, low }]`, `low` a number or `null`.
   - `verdict`: `'valid' | 'invalid' | 'unknown'`.
   - `patternsSatisfied`: strings (`'pullback_resume'`, `'breakout'`).

   Missing means the key is absent or `null`. `pullbackLows` is the evaluator's bars 0 – 2, newest first, bar 0 the record's own session: the three completed sessions ending on the record's day. Confirmed.
3. **The room** (headless Edge on `main`'s modal, 1D, px):

   | | stock row | pills | control row | action row | left for plot + strip | after a 240 plot |
   |---|---|---|---|---|---|---|
   | browse 390 × 844 | 52 | 57 | 57 | 84 | 593 | 353 |
   | browse 390 × 664 | 52 | 57 | 57 | 84 | 413 | **173** |
   | browse 320 × 640 | 52 | 57 | 57 | 84 | 389 | 149 |
   | battle 1D 390 × 844 | 52 | 57 | 91 (two rows) | 72 | 571 | 331 |
   | battle 1D 390 × 664 | 52 | 57 | 91 | 72 | 391 | 151 |
   | battle 1D 320 × 640 | 52 | 57 | 91 | 72 | 367 | 127 |
   | Battle chart 390 × 664 | 52 | 57 | 41 | 72 | 441 | 201 |
   | Battle chart 320 × 640 | 52 | 57 | 75 (wraps) | 72 | 383 | 143 |

   - **Round 7's figure holds.** Round 7 assumed rows of 55 / 55 / 56 / 84 and a 240 plot, leaving about 127 px for a card at 664. Measured on a browse mount at 390 × 664: 173 px under the plot and 128 px under the tabs.
   - **A battle mount scrolls.** Its control row already wraps at 390, and with ST-12 it is two 44 px rows, so the page scrolls there (ST-1).
   - **The OHLC row** is 13 px at 390 and wraps to 28 px at 320.
4. **The top line.** `StockChart` owns the OHLC row: the hovered bar while the crosshair has a time, otherwise the last bar (or today's daily candle). A touch reports through `subscribeCrosshairMove`, throttled to 50 ms; leaving reports a param with no time. ST-9 needs that as React state, with the leave never dropped by the throttle. It is built so.
5. **The price's time.** The modal holds no time for the price on any mount:
   - a browse price, the WebSocket price and a fetched price carry no time;
   - on a battle mount the Battle View holds its accepted quote's `marketTimeMs` but does not hand it to the modal.

   So the top line prints no time anywhere (R-43; question Q-5).
6. **Chips and the Battle pill.** On a battle mount, 1D and 1W draw the record days as chips under the chart (`{ day, count, label }`, 36 px) and as counted markers on the bars; the Battle chart draws neither. The pill is StockChart's `battlePill.label`.
7. **The wide breakpoint** is the shell's own `useIsMobile()` (≤ 430 px). At or below it the modal is the full screen with the strip; above it, a 90 vw box up to 900 px with the rules column.
8. **Where the levels rule lives:** `src/components/Research/ChartRead/setupLevels.js`, pure (no React or UI import, no I/O). It follows `src/components/Research/Sheet/setupReadContract.js`, which `api/_utils/setupRead/projection.js` already imports (BUILD_RULES §4).

---

## 3. What was built

### PR A — the rule strip (`claude/chart-rule-strip`)

ST-1 – ST-14 as the spec's §15 states them:
- one 240 px plot on a phone (CL-1);
- under it, the strip (CL-2): the read card, a card per rule, the not-read card, the tabs, the swipe and the edges, with the lit marks following the card;
- the plot's top line: today so far at rest, O/H/L/C while touched, *unadjusted* on the eyebrow;
- the back bar;
- the chips folded into *Battle · n* on 1D and 1W, and plain cards on the Battle chart;
- 44 px targets on the read's path;
- the rules column beside the chart on a wide screen;
- the quiet states as one line.

Removed: every item in Phase 0, point 1. The round 7 file is committed (`docs/design/research-modal/`).

### PR B — the setup's levels, dark (`claude/chart-setup-levels`, contains A's commits)

- **The rule and the card:**
  - `setupLevels.js`: §5's rule, pure (spec §16.1).
  - `levelsCard.js`: the card's model and LV-5's line.
  - `chartReadCopy.js`: every word.
  - `LevelsCard` in `ChartReadCards.jsx`: the card, last in the strip, and under the chart on a wide screen (`AssetResearchModal.jsx`).
- **The plan lines,** in the marks' own primitive (`ruleMarksPrimitive.js` `layoutPlan`):
  - two solid lines from the record's day, with their words, the band and the price-scale tags;
  - marks 4 and 5 lit;
  - drawn only while the card is shown, on 1D and 1W; nothing on the Battle chart.
- **The plan's room past the last bar (R-55) and the labels stacked around today's price (R-56).**
- **`CHART_LEVELS_MODE = 'off'`,** with its resolver and `chartLevelsOn` (`Sheet/chartLevelsMode.js`), pinned.
- **The review's fixes** (§4.2).
- **The documents:** the spec amended to V1.3, this report and the screenshots (`docs/audits/20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS/`).

### PR C — the flag to `'allowlist'` (`claude/chart-setup-levels-allowlist`, contains B's commits)

One line, `CHART_LEVELS_MODE = 'allowlist'`, and its pin in `chartLevelsFlag.test.js`, in one commit.

---

## 4. The review (BUILD_RULES §2; build prompt §7)

Each PR had three lenses: fidelity and wording; the layout; and off means off, with what came out. Each lens had a refuter working on a read-only snapshot of the code under review. Every confirmed finding has a row that failed before its fix.

### 4.1 PR A (lenses RS1 – RS3, refuters RSV-1 – RSV-3, on a snapshot of `2c0e53da`; fixes in `d838839b`)

| Id | Finding | Verdict | Done | The row that failed first |
|---|---|---|---|---|
| RS1-1 / RS2-1 | The back bar stayed up after Chart → Analysis → Chart, and a tap's own smooth scroll brought it back (flicker). | Confirmed | The view change clears it; the bar's own scroll never re-shows it. | ruleStrip *RS2-1 smooth scroll*, *RS1-1 / RS2-1 Chart → Analysis → Chart* |
| RS1-2 / RS3-2 | Compact-era machinery kept: the control-row measure, the touched / intent guard and the FU-7 rows. | (a) Confirmed. (b) The guard carried weight only for R-27 / R-28. | The measure removed (one constant row); the guard and its listeners removed per §1 (R-42). | ruleStrip *RS3-2 one constant row* (341 vs 297); readPath *no capture listener*, *rebuild as the read lands* |
| RS1-3 | Five rule cards carry two sentences, not "one line of plain definition". | Refuted: four are round 6's accepted wording, and round 7's samples have two. | — | — |
| RS1-4 | Levels code in PR A (`tabs.levels`, a `card.render` hook). | Refuted: ST-4 names Levels. Nit: the hook was unreachable. | Hook removed | ruleStrip *RS1-4 (refuted; its nit fixed)* |
| RS1-5 | The honesty sweep's list lacks *should*, *buy*, *sell*, *odds* and *win*. | Refuted for PR A | Carried to PR B: LV-11's list, scoped to the levels' lines | — |
| RS1-6 | A tap on a not-read pattern tab marked Pullback. | Confirmed | The tapped tab stays marked while its card shows (R-41). | ruleStrip, the not-read tabs |
| RS1-7 | The not-read card's edge shows a word, not a number. | Refuted | Reading R-39 | — |
| RS1-8 | On 1W with SMA on, the top line was dropped. | Confirmed | It shows (ST-9 ties it to TD-1); Q-4 | ruleStrip ST-9 |
| RS1-9 | The Battle pill keeps its count on the Battle chart. | Partial; recorded as a reading | R-40 | — |
| RS1-10 / RS2-2 | The top line stuck on O/H/L/C after a rebuild mid-touch. | Confirmed for the rebuild; the long press is a question (Q-7). | The chart's cleanup resets the touch state. | readPath *RS2-2 … rebuilt with no leave event* |
| RS2-3 | At 320 the first touch moved the price scale (the O/H/L/C row wraps taller than the top line). | Confirmed | The clearance is taken from the taller row at rest. | readPath *RS2-3* (4 vs 17) |
| RS2-4 | The card cell's width changed with the edges, so cards re-wrapped. | Partial | A missing edge keeps its 44 px. | ruleStrip *RS2-4 / RS2-5* |
| RS2-5 | On short phones the edges' chevrons and numbers sat below the fold. | Confirmed | Edge content at its top | ruleStrip *RS2-4 / RS2-5*; browser: inside the view at 320 × 640 |
| RS2-6 / RS3-6 | Admission was not kept for the modal's life. | Partial, then confirmed (a 429, a network failure, another stock) | Kept for the modal's life (R-38) | ruleStrip *RS3-6* |
| RS2-7 | Focus was lost when an edge disappeared. | Confirmed | Focus handed to the edge that stays | ruleStrip *RS2-7*; browser keyboard row |
| RS2-8 | No visible keyboard focus on the new controls. | Confirmed | `outline: revert` (R-45) | Browser only (jsdom drops `revert`) |
| RS2-9 | Between 431 and 700 px the chart is squeezed beside the column. | Question | Q-6 | — |
| RS3-1 | Four capture listeners on every StockChart, the off state and today's modal included. | Partial (inert) | Removed entirely | readPath *no capture listener* |
| RS3-3 | Dead code: `DEFAULT_MARKS`, `shownMarkNumbers`, the line's `shown`, and the test that pinned them. | Confirmed | Removed; MK-3's rows replaced | marks *MK-3 went with the compact chart* |
| RS3-4 | A 5xx before the admission check counted as admission. | Confirmed (it widened `main`) | Under `'allowlist'` a failure admits no one. | ruleStrip *RS3-4* (240 vs 546) |
| RS3-5 | The `'off'` golden's provenance. | Refuted: regenerated from a `main` archive, identical. | — | — |

### 4.2 PR B

**Before the lenses (own checks, `d606543d`, `e949b5ae`):**
- **LV2-1:** on a fitted 1D the plan lines were a 7 px stub (5.8 px at 320). The chart now keeps the plan's room past its last bar (R-55).
- **LV2-2:** the stop's tag stacked mark 4's label onto today's price label. Today's price and the chart's own labels are now fixed, and the plan's tags stack around them (R-56).
- **LV2-3:** square 4 dropped on the levels card at 320 × 640. Fixed by the room.

**The lenses** (LB1 fidelity and wording, LB2 the layout, LB3 off means off; refuters LBV1 – LBV3) worked on a snapshot of `e949b5ae`.

| Id | Finding | Refuter's verdict | Done | The row that failed first | Commit |
|---|---|---|---|---|---|
| LB1-1 / LB2-3 | The plan's price-scale tags were 22 % see-through, so the scale's own numbers showed through them (*190.00* over *193.49*). | Confirmed as a legibility defect (§9's string holds) | Each tag is opaque: its colour mixed at 22 % over the paper (R-47). | planLines *every plan tag's back colour is opaque* (`#3ddc9738` before) | `24ea951e` |
| LB1-2 | The honesty sweep reads the copy module, not the components: a sentence planted in the levels card passed every row. | Partial: every line the card shows today is swept, but no guard stops a word being written into a component. | The "no JSX text" guard now covers `ChartRead{Band,Cards,Checks,Page,Strip}.jsx` and catches the plant. Hardening: nothing failed before. | sheetCopy.honesty, the components row | `6dee87b2` |
| LB1-3 (a) | Square ④ 2.5 px from *Stop*. | Refuted: image pixels at 2× were read as CSS pixels; measured gaps are 8.6 / 11.2 px. | Question Q-8 (④ on *Stop*'s row at 1280) | — | — |
| LB1-3 (b) | Found by the refuter: at 390 square ④ was drawn on the stop line. | Confirmed | A square tries a near place clear of the squares and the plan's strokes before any place over a line (R-59). | planLines LB1-3 at 390 × 844 (returned `[4]`; 1280 the control) | `93587a07` |
| LB1-4 | L3 and mark ④ came from two copies of the low that nothing checked against each other; two lows still gave levels, with no ④. | Partial: the evaluator always writes them in agreement, so only a hand-edited record gets through. | Exactly three lows, the newest on the record's session, their lowest equal to mark ④'s value; otherwise LV-7 (R-60). | setupLevels LB1-4 (two lows gave levels) | `689b47b0` |
| LB1-5 | Spec V1.3 not in PR B. | Refuted: the draft was uncommitted at review time. Nit: Q-2 should name the plan lines. | Spec committed; Q-2 names the plan lines. | — | `36ca9f3b` |
| LB1-6 | A stop under half a cent prints *$0.00*. | Refuted: it cannot happen in the ranked stocks. | Reading R-65 | — | — |
| LB2-1 | On a phone the levels card and ⑤ cannot be on screen together. | Refuted: at rest both are on screen at 664; ST-1 lets the page scroll; 320 × 640 is not §7.2's 664. | — | — | — |
| LB2-2 | On a battle mount the word *Stop* was laid on the idea's dashed line, which then read as that line's title. | Confirmed | First fix: a word keeps off every line the chart draws. Second fix, from the browser check (§5): no line of the chart's may sit between a word and its own line; with no clear place beside it, the word sits centred on its own line. Third fix: a line within 3 px of a plan line is one with it (R-58; the dense case is Q-13). | planLines LB2-2 (the word on 123.6); then the battle geometry rows (*Stop* at 135.4 at 390 and at 231 at 1280, beyond the dashed line); then the 320 row (*Target* centred at 66.4 where it belongs at 80.4) | `114c3752`, `06fd2801`, `d05e7d24` |
| LB2-4 / LB3-9 | The pinned stack ignored the pane's edges and every pin but the first: a target tag's top sat at −10.6 at the default fit. | Confirmed | Labels laid in the gaps between all fixed labels and the pane's edges, with the least total movement (R-56). | planLines, three LB2-4 rows | `54185520` |
| LB2-5 | A range moved before the read landed was thrown away: `applyOptions({ rightOffsetPixels })` resets the right edge, and the 1D rebuild fitted. | Confirmed as a regression against PR A. Browser: 1D −29.21 – 50.79 → 0 – 95.15; 1W −37.5 – 13.5 → 0 – 19.18. | Where the range sits decides: fitted again, put back exactly, or kept at the edge with the room (R-55). | StockChart.ruleMarks, the LB2-5 rows; browser control at `e949b5ae` | `c6be4a34` |
| LB2-6 | The levels card makes every card's box taller at 664. | Question | Q-9 | — | — |
| LB2-7 | LV-8 never run with long prices. | Refuted as a defect (every row wraps); unmeasured | Reading R-63 | — | — |
| LB2-8 | The price range moves on a step onto the levels card. | Question, mostly pre-existing | Q-10 | — | — |
| LB2-9 | On a wide screen the levels card comes before the read in reading order. | Nit, confirmed | Reading R-62 (no change) | — | — |
| LB2-10 | (a) A word was pulled into the pane with its line off it. (b) A moved tag's leader ran through its own word. | (a) Confirmed (nit); (b) partial | (a) No word without its line. (b) Leaders drawn before the words (R-61). | planLines LB2-10 (a), (b) | `5a8bf3e2` |
| LB3-1 | No test ran levels `'off'` under the read mode that ships (`'allowlist'`); a mutant (M8) survived 114 rows. | Confirmed, a test gap | LV-1 row: levels `'off'` under the read's `'allowlist'`. It kills M8. | levels.jsdom LV-1 *(review LB3-1)* | `6dee87b2` |
| LB3-2 | `'allowlist'` trusts the bundle's read mode: a tab opened before a later flip of the read to `'on'` would show the card off the list. | Partial | Question Q-11 (the flag order) | — | — |
| LB3-3 | Under the read's `'on'`, the verdict depends on the sheet flag. | Facts confirmed; fails closed | Question Q-12 | — | — |
| LB3-4 | The off golden cannot see three of PR B's changes (M3, M5b and M7 pass it). | Partial: each is caught by another committed row. | Reading; no change | — | — |
| LB3-5 | One extra `paneSize()` read per price-scale paint while off. | Confirmed, nit | The width is read only with a plan. | planLines LB3-5 (2 reads before) | `8e89b6f6` |
| LB3-6 | The golden's regeneration recipe was incomplete. | Confirmed, nit | Header names PR B's fixture file | — | `6dee87b2` |
| LB3-7 | `levelsCardText` had no production caller. | Fact | Moved into its test | — | `6dee87b2` |
| LB3-8 | A production branch only jsdom takes (no IntersectionObserver). | Refuted: the app's convention | R-53 | — | — |

**The volume's last-value label** (raised under LB2-4) is not a fixed label, so a stop tag in the pane's bottom fifth can sit on it. That takes a zoom, and PR A's lit marks share it: reading R-64.

### 4.3 Mutation batteries

- **PR A:** 22 bugs planted in the strip's wiring (the lights, the kept place, the heights, the pill, the chips, the back bar, the targets, the wide column, the swipe's direction, reduced motion, the edges, the tabs, the Battle chart's numbers, the hidden cards, FX-4's note). **22 caught.**
- **PR B, the room and the labels (LV2-x):** 16 planted, 14 caught. The two that survived are equivalent:
  - LV21-d: on Battle, `chartReadProps` returns before the room.
  - LV21-m: a layout-effect sync made passive is still read in time.
- **PR B, lens 3 at `e949b5ae`:** M1 – M9.
  - M8 (levels `'off'` read as `'allowlist'` under the read's `'allowlist'`) survived 114 rows. LB3-1's row now catches it.
  - M3, M5b and M7 pass the off golden but are caught by unit rows (LB3-4).
  - The rest are caught by the goldens and the jsdom rows.
- **The review's fixes:** each fix's first row fails with the fix taken out (the *row that failed first* column above).

---

## 5. Real browser

Headless Edge ran on a fixture page served by vite from a copy of PR B's tree, with records made by the store's evaluator. The suite lock was checked before every run. The screenshots are in `docs/audits/20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS/`, named by state and width; `levels-measures.json` holds the measures they were checked by.

### 5.1 The levels card and the plan (the final source; 18 rows, 0 failures)

The canvas is 212 px at every phone size, in every state, under every scroll. "Card box" is the strip's card cell; "reach" is the scroll needed for the card's bottom to clear the view.

| State (evaluator fixture) | 390 × 844 | 390 × 664 | 320 × 640 | 1280 × 800 |
|---|---|---|---|---|
| Ratio above 1 — 1.6, with LV-5's line (`LEVELS_ABOVE_ONE`) | box 292, reach 0 | 186.2, 67 | 211.2, 116 | under the chart; the plan while half the card is in view |
| Ratio below 1 — 0.2, *Below 1:1 at this close.* (`VALID_PULLBACK`) | 292, 0 | 210.2, 91 | 235.2, 140 | as above |
| Prior high reached — LV-6 (`BOTH_PATTERNS`) | 292, 0 | 143.5, 25 | 204.8, 110 | as above |
| Levels unavailable — LV-7, ATR missing | 292, 0 | 143.5, 25 | 204.8, 110 | no plan |
| Battle mount, 1D, Idea on | 260, 0 | — | — | under the chart |

The checks:
- **The card:** in every row nothing overlaps, is cut or falls outside.
- **The plan's lines and words:** two plan lines run from the record's day to the right edge (58 px at 390), with *Target* and *Stop* at their right ends.
- **The squares:** no square sits on a plan word or a plan line, and every lit mark has its square.
- **Today's price:** its label is never moved or covered.
- **The tags:** every tag is opaque, inside the pane, and a full label from the next.
- **The chart's own lines:** no plan word has one between it and its own line, and a word placed beside its line has none under it. A line within 3 px of a plan line counts as one with it. A word centred on its own line (the fallback where no place beside it is clear) is reported with the lines it covers, not failed: one row, below.

At 390 × 844 on the ratio-above-1 record, the lines sit at y 42.4 and 93.7, the words at 28.4 and 107.7, and the tags at *211.61*@27.5, ⑤ *211.61*@49.5, ④ *194.61*@93.5 and *193.22*@115.5; today's price is at 71.5. The 1W chart draws the same plan from the week bar holding the record's day.

**A battle mount (build prompt §6):** 1D with the Idea pill on, against the marks and the idea's lines.
- At 390 × 844 the plan's stop line is at y 107.4, among the chart's lines at 90.2, 101.6, 112 and the idea's dashed line at 122.7.
- At 1280 × 800 the stop line is at 189, among 154.4, 177.3, 198.4 and 220.
- In both, no place beside the stop line is clear of the chart's lines. *Stop* therefore sits centred on its own line, which runs into it (`levels-battle-1D-390x844-plot.png`, `levels-battle-1D-1280x800-plot.png`). *Target* keeps its place over its line.
- At 390 the centred word's box covers the right ends of the lines at 101.6 and 112, which are 5.8 and 4.6 px from its own: question Q-13. At 1280 it is clear of every line.
- Before the second LB2-2 fix, the same run put *Stop* 28 px under its line (390) and 42 px under (1280), just past the idea's dashed line, where it read as that line's title. That run reported no failure because its check looked only for a word on a line, not a line between. The next run found that the second fix had centred *Target* at 320 × 640 on today's price line, 2.3 px from its own line, where it had sat clear; hence the 3 px rule (`d05e7d24`). The final run puts it back at 80.4.
- On the Battle chart (💣's rungs): no plan, no line, no room, and the card plain with no cites (`levels-battle-Battle-*.png`).

### 5.2 The room through every path (`room2`, 14 paths, 0 failures)

The room is in px past the last bar; *spacing* is the bar spacing.

| Path | 390 × 844 | 320 × 640 |
|---|---|---|
| open on 1D | 54.7 (52 + half a bar + 1), range 0 – 95.15 | 54.3, 0 – 100.25 |
| 1W | 61.2 | 59.1 |
| 1W → 1D, Analysis → Chart, the read landing late, Battle → 1D | 54.7 each | 54.3 each |
| Battle chart | 5.9 (no room) | 4.8 |

### 5.3 A range moved before the read lands (`room3`, LB2-5; the read held back, the chart panned, then the read released)

| | Before the fix (`e949b5ae`) | After |
|---|---|---|
| 1D, panned back | −29.21 – 50.79 → 0 – 95.15 (fitted) | −58.42 – 21.58 kept |
| 1W, panned back | −37.5 – 13.5 → 0 – 19.18 | −37.5 – 13.5 kept |

### 5.4 The strip (PR A's checks, re-run on PR B's final source; 0 failures)

The strip was checked in each read state (valid pullback, levels above one, regime, no setup, extended) at 390 × 844, 390 × 664, 320 × 640 and 1280 × 800:
- one plot height under every scroll and card;
- each card lights its own marks;
- the swipe and the edges move one card, and a vertical drag on a card scrolls the page;
- a chart drag pans without moving the card, and the marks stay on their bars after pan, zoom and rotation (844 × 390 shows the rules column);
- the back bar shows once the chart is scrolled out, and its return draws no frame of the bar;
- the focus ring is visible on the pills, tabs and edges;
- reduced motion moves the card with no slide.

Shots: `strip-*`.

---

## 6. Off means off

- **PR A, `CHART_READ_MODE` `'off'`, against `main`:** `AssetResearchModal.chartReadOff.golden.test.jsx` (9 rows) against a golden made in an archive of `main`. RS3-5 regenerated it there: identical.
- **PR B, `CHART_LEVELS_MODE` `'off'`, against PR A:** `AssetResearchModal.levelsOff.golden.test.jsx` against a golden made at PR A's head (`f273f201`).
  - **What it covers:** 168 steps, which is 3 records × browse and battle × 390 and 1024 wide × every card × 1D, 1W, Battle and Battle → 1D.
  - **What it records:** the HTML hash and length, every chart build option and time-scale call, the marks' scene and their price-scale labels.
  - **Provenance:** regenerated with PR B's fixture rows, byte-identical (LB3-6).
- **Lens 3's widened harness at `e949b5ae`:** 714 steps against PR A, with 0 field differences. It added:
  - the read's `'allowlist'` with levels `'off'`;
  - S/R, the Rule chip and SMA toggled;
  - 320 wide;
  - the read failing, loading and refused;
  - an off-list viewer, and records without the card.
- **The build:** `vite build` of A and B gives an identical CSS asset (36,972 bytes), so no new Tailwind class came from PR B's text.
- **After the review:** every fix is gated on a plan in the scene. The one new library read while off is gone (LB3-5), and both goldens pass at the final head.

---

## 7. Readings (approve-by-default; spec §1.8)

- **PR A:**
  - R-37: the one height's scope.
  - R-38: admission kept for the modal's life.
  - R-39: an edge with no number.
  - R-40: the Battle pill's count.
  - R-41: the not-read card's tabs.
  - R-42: the range after a rebuild.
  - R-43: no time on the top line.
  - R-44: the wide breakpoint.
  - R-45: the focus ring.
  - R-46: ST-12 on the read's path only.
- **PR B:**
  - R-47: the plan's look, with opaque tags.
  - R-48: LV-6 draws the stop alone.
  - R-49: one rounding per number.
  - R-50: *Below 1:1* follows the printed ratio.
  - R-51: LV-5 compares what the screen prints.
  - R-52: the Battle chart.
  - R-53: "in view" on a wide screen.
  - R-54: `'allowlist'`.
  - R-55: the plan's room, and where a moved range goes.
  - R-56: the labels around today's price, inside the pane.
  - R-57: the one place a stop sits beside a price.
- **PR B's review:**
  - R-58: the plan's words and the chart's own lines.
  - R-59: a square off the plan's lines.
  - R-60: L3 is mark ④'s own low.
  - R-61: a word only with its line.
  - R-62: the wide card's reading order.
  - R-63: long prices.
  - R-64: the volume's label.
  - R-65: a stop under half a cent.

---

## 8. Questions for the founder (spec §1.9)

| # | Question | Built as | The other way |
|---|---|---|---|
| Q-1 | Round 7's Levels card draws the risk and the reward as a proportion bar. | Not built: LV-4 lists the card's lines, and the bar adds none. | Add it under the ratio. |
| Q-2 | On a battle mount the levels card shows the setup's stop and target, and on 1D and 1W its plan lines, beside a battle whose agent holds its own exits (BC-5 and SB-8 said no stop price there). | Built as LV-4 says, labelled as the strategy's (R-57). | No levels on a battle mount. |
| Q-3 | At 1280 × 800 the levels card under the chart is 28 – 46 % in view at rest, so the plan lines appear after about 130 – 150 px of scroll. | LV-10, with "in view" at half the card (R-53). | A lower threshold, or the card beside the chart. |
| Q-4 | On 1W with SMA on, the top line can name ① ② while marks 1 – 3 are not drawn (FX-4; review RS1-8). | The top line shows (ST-9 ties it to TD-1 alone). | Drop those clauses on 1W with SMA on. |
| Q-5 | The time on the top line (R7-4): the battle mount's accepted quote time is one prop away. | No time anywhere (R-43). | Hand the Battle View's `marketTimeMs` to the modal. |
| Q-6 | Between 431 and 700 px wide, the chart beside a 240 px column is narrow (210 px at 500 × 800; review RS2-9). | The shell's breakpoint (R-44). | The phone's strip below some width. |
| Q-7 | After a long press, the library's crosshair stays when the finger lifts, so the top line keeps the bar's O/H/L/C until the next tap (review RS2-2). | The library's default. | Set the crosshair to leave on lift. |
| Q-8 | At 1280 the plan moves square ④ one step down, onto the *Stop* word's row and below the stop line, about 11 px from the word: it can read *④ Stop* (review LB1-3a). | A square is never on a word. | A wider keep-off around the words, or the place above first. |
| Q-9 | The strip's one box is as tall as its tallest card. At 390 × 664 the levels card makes every rule card's box taller (143.5 → 186 / 210 px), and the scroll to clear a card grows from 25 to 67 / 91 px (review LB2-6). | ST-1's one box; at rest nothing is hidden. | A shorter levels card, or a box per card. |
| Q-10 | The autoscale takes the plan in, so where the stop is the lowest price in view (a zoomed 1D, or 1W) the candles shift on a step onto or off the card (review LB2-8). | The plan in the autoscale; the time range never moves. | Leave the plan out, so a line can fall off the pane. |
| Q-11 | After PR C, a tab opened before a later flip of `CHART_READ_MODE` to `'on'` (levels still `'allowlist'`) would show the card to players off the list until it reloads (review LB3-2). | No change. | Flip the levels to `'on'` no later than the read; or `'allowlist'` asks the viewer's own verdict (see Q-12). |
| Q-12 | Under the read's `'on'` and levels `'allowlist'`, the card follows the viewer's verdict, which the modal asks for only while `RESEARCH_MODAL_SHEET_MODE` is `'allowlist'` and reads once as it opens. With the sheet flag `'on'`, no one sees the card. Both fail closed (review LB3-3). | As built. | Is `'allowlist'` meant to depend on the sheet flag? |
| Q-13 | Where lines of the chart's crowd a plan line on both sides, no place beside it is clear. The word then sits centred on its own line and covers the right ends of the lines near it: on the battle fixture at 390 × 844, two lines 4.6 and 5.8 px from the stop line (R-58). | Centred on its own line, which runs into it. | Leave the word out where no place is clear; the line and its tag still show. |

---

## 9. Checks

`main` moved during the build (#1154 and #1155: docs and scripts only). `origin/main` at `68ca146f` was merged into A, A was merged into B, and C was cut again from B. `main` was fetched again before the push: unchanged.

How the checks ran: on Linux (WSL Ubuntu, Node 20.20.2, `TZ=UTC`, 8 workers, behind the shared suite lock), each on a detached checkout of the exact commit. The rules suite ran under the Firestore emulator on the same machine.

| | Head tested | Full suite | `lint:gate` | `vite build` | `test:rules` |
|---|---|---|---|---|---|
| A | `b968dfe6` (pushed as is) | 42,331 rows in 1,774 files: 42,102 passed, 0 failed, 229 skipped | 0 | built | not run: no flag and no rules change |
| B | `8d50593e` (the pushed head adds only this section) | 42,523 rows in 1,781 files: 42,294 passed, 0 failed, 229 skipped | 0 | built | 889 of 889 (48 files), `CHART_LEVELS_MODE` `'off'` |
| C | `7fedc45b` (the pushed head is the same commit on B's pushed head, so it adds only this section) | 42,523 rows in 1,781 files: 42,294 passed, 0 failed, 229 skipped | 0 | built | 889 of 889 (48 files), `'allowlist'` |

- **PR C's dry run:** the literal alone fails exactly the pin's two rows (the value and the docstring's CURRENT line). With the pin moved, they pass.
- **The real browser:** §5. The levels ran in 18 rows, the room through 14 paths, the moved range at 1D and 1W, and the strip. 0 failures on the final source.
- **Targeted runs** (Windows, one file at a time) after each fix, on the files that fix touched.

---

## 10. Live checklist (founder, on a phone, after A, B and C merge and deploy)

1. **Search** for a ranked stock and open it. The Chart view opens at 1D, with the read card under the chart and the tabs above it.
2. **Scroll the page** down and back. The chart never changes size. Once the chart and the strip are scrolled away, *Back to the chart* sits under the pills: tap it.
3. **Swipe the card**, tap an edge, tap a tab. One card shows at a time, each card lights its own marks on the chart, and the chart never moves.
4. **Touch the chart.** The top line becomes the bar's O/H/L/C. Lift and tap away: *Today so far …* is back.
5. **Open a stock whose read says *Pullback and Resume · present*** and go to its last tab, *Levels*. Check:
   - the stop, the target, the reward against the risk and the footer;
   - two solid lines from the record's day with their tags, and marks 4 and 5 lit;
   - step to another card: the lines go.
6. **On the Levels card, switch to 1W, then back to 1D.** The lines show on both. Analysis → Chart keeps the card.
7. **From a battle** (the Battle View):
   - on 1D the pill reads *Battle · n*, with no chips;
   - the Levels card is as on a browse mount, and *Stop* sits beside or on its own red line, never past the idea's line;
   - on the Battle chart the cards are plain and nothing is drawn.
8. **Sign in as a player off the allowlist** (or ask one). There is no *Levels* tab and no plan line.
