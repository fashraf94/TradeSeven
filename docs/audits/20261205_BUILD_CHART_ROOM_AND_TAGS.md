# Build report — room for the chart, and tags you can trust (Chart view, spec V1.5)

**Claude Code, 5 Dec 2026.** Build prompt *Room for the chart, and tags you can trust* (5 Dec 2026), from the founder's META phone screenshots: a 240 px plot over a strip with room to spare, a Read card whose header took two lines, today's price tag under the marks' labels, a battle dot on a mark's tick, the 20-day stub's words over the open pin's caption, and ▲ 0.00 % on a Saturday. Basis: `docs/specs/CHART_READ_SPEC_V1.md` (V1.4) and `docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE.md`. Spec of record amended to **V1.5**: the rulings recorded as adopted in §1.10, readings R-84 – R-101 in §1.13, questions in §1.14, the new §18 and §16.4's VW-6. Checked against `main` at `7aef303f`; `main` then moved to `f0dd1f70` (#1165, the bench's nightly save, nothing this build touches), merged into both branches before the final checks.

No provider call and no model call anywhere in the build, its tests or its checks. No production read: every record comes from the store's own evaluator (`tfSetupV1`) through the fixtures and the fixture page's generator. PB-1 is written and tested, and was never run (not against production, not with `--help`, not in a copy). No fenced file edited. No flag changes value. No uid or email here.

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-room-and-tags` | NR-1 – NR-5, LT-1, LT-2, their tests; Phase 0's seven findings in its description; the screenshots (`docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS/`) |
| B | `claude/chart-zero-day-and-retry` (contains A's commits) | NR-6, VW-6, PB-1, their tests; the spec V1.5; this report |

Merge A, then B, each with a merge commit.

---

## 1. Verdict

Built as asked, in two PRs. What the founder should know before merging:

- **The plot grows where the strip had room (NR-1).** On the read's fixture: 402 × 874 240 → 400 px (the cap), 390 × 844 240 → 371, 390 × 664 and 320 × 640 stay 240 (the room is short); a battle mount, with its second control row, 349 and 319. It is set once per open; no swipe, tab, pill, timeframe, pinch or the Levels card moved it in any browser row (§5.1).
- **The arrival still jumps (NR-1's ruling).** Where the candles land before the read, the read's arrival still moves them: the plot from the shell's height to NR-1's, and the read's zoom to its recent bars (SE-1), about 200 px sideways. NR-1 made the plot's part smaller; the zoom is not NR-1's. A follow-up (§8 Q-1).
- **LT-1 trims less than it hoped at 390.** *Below 1:1 at this close.* cannot sit beside the ratio at 390 — the card's text is about 275 px wide and the three need about 305 — so it wraps under the ratio, in the ratio's row, at the note's line height. At 390 the full card below 1:1 is 3.3 px shorter (171.2 → 167.9) and a battle's card 10.5 (191.4 → 180.9); both are still over FA-8's 16 px against the tallest rule card (+24.4, +37.4). At 390 × 844 every card's last line clears the action row without a scroll; at 390 × 664 three do not, as on `main` (§5.3, §8 Q-3).
- **A dot is still within 3 px in two scenes (NR-4).** Both on 1W with the plot at its 240 floor: 320 × 640 and 390 × 664. No place the layout may use clears 3 px there, so the dot stays where the library puts it, 1.3 and 1.0 px into mark ⑦'s tick (1.8 and 1.5 on *Within the stretch limit*'s card, where ⑦ is lit). Every other size and timeframe measured (seven scenes on 1D and 1W) clears 3 px. No dot is dropped (§8 Q-2).
- **Who sees a change (PR B).** NR-6 changes the shell's header for every player who sees the shell; VW-6 changes only what a failed check does (asked again by the next modal). A player off the allowlist sees nothing new: every off-list cell of V1.4's viewer table is unchanged (§6).

---

## 2. Phase 0 — seven findings (checked against `main` at `7aef303f`)

Headless Edge, the fixture page in a git-archive tree of `main` with the flags forced on in that tree only. "Plot" is StockChart's `height` prop — the chart box, its 28 px time axis included (`PHONE_PLOT_H`'s unit).

**1. The room on a phone.** Set at `AssetResearchModal.jsx:675` (`plotH = readAdmitted && !readWide ? PHONE_PLOT_H : shellChartH`); the strip's column `minHeight: shellBodyHeight` with the strip `flex: '1 0 auto'` (1197 – 1243); the track `flex: '1 0 auto'`, `alignItems: 'stretch'` (`ChartReadStrip.jsx`); every card `height: '100%'` (`CARD_BOX`).

| size | view | plot | control row | time axis | tabs | strip cell | tallest card (own) | action row |
|---|---|---|---|---|---|---|---|---|
| 390 × 844 | 650 | 240 | 57 | 28 | 45 | 292 | Read 139 (C) · Levels 171 (A) · 153 (L16) · 191 (F1, battle) | 83 (71 battle) |
| 402 × 874 | 680 | 240 | 57 | 28 | 45 | 322 | as above | 83 |
| 430 × 932 | 738 | 240 | 57 | 28 | 45 | 380 | as above (C: rule card 127) | 83 |
| 390 × 664 | 470 | 240 | 57 | 28 | 45 | = the card (139 – 191) | as above | 83 |
| 320 × 640 | 446 | 240 | 57 | 28 | 45 | = the card (174 – 274) | Read 174 · Levels 235 (A) · 274 (F1) | 83 |

A battle mount's control row is 101 (its second row). At 402 × 874 the Read card carried 322 − 139 = 183 px of stretch. The action row sits below the view: the view is the screen under the header less the action row.

**2. When the read lands.** The read is asked at open, beside the candles. Before it answers the page is today's layout (no strip placeholder): the plot at the shell's height (560 at 402 × 874, 534 at 390 × 844, 354 at 390 × 664), a 44 px control row and the Price Levels panel. At the answer, in one commit: the control row 44 → 57 (the Rule chip), the plot → 240, the strip in place of the Price Levels panel, the marks drawn, the time scale zoomed from every bar to the read's recent bars, the price scale re-fitted to the marks. With the candles drawn first (the read held 3 s on the fixture), the candles on screen move:

| size | plot before → after | largest move | sideways | vertical | bars on screen before → still on |
|---|---|---|---|---|---|
| 402 × 874 (C / A) | 560 → 240 | 318 / 295 px | 199 / 192 | 248 / 267 | 81 → 48 |
| 390 × 844 (C / A) | 534 → 240 | 301 / 274 px | 201 / 194 | 224 / 243 | 81 → 47 |
| 390 × 664 (C / A) | 354 → 240 | 211 / 194 px | 201 / 194 | 104 / 92 | 81 → 47 |

Where the read answers before the candles, the plot opens at 240 with the strip and nothing moves. NR-1's stop fired (over 60 px); the founder ruled: build NR-1 as written, the arrival's jump a follow-up.

**3. Today's price under the marks' labels.** `_fixedYs` → `_pricedYs` returns `[]` unless `scene.plan` (`ruleMarksPrimitive.js:686`), so with no plan `axisLabels` gets no `fixed` and stacks the marks' labels over today's price. Fixture C5 (C with today's price 141.20, between ① 139.67 and ③ 141.80): on 1D and 1W the Read card (① ② ③ lit) puts 141.80 18 px above and 139.67 4 px below today's tag — the tag is under both; the Uptrend card puts 139.67 1 px from it (screenshots `main-before-today-tag-*`).

**4. The battle dots.** Made in `useSheetView.js:248` (`day:` ids, one per day on 1D / 1W with the Battle pill), drawn by `StockChart.jsx:1136 – 1162` (`createSeriesMarkers`, `position: 'aboveBar'`). The marks' layout knew nothing of them. Fixture F1D (F1 with a call made and answered on Oct 12, the swing high's bar): on 1D the Oct 12 dot overlaps mark ⑦'s tick by 1.6 px and the Oct 14 dot by 3.4 px; on 1W 0.9 px. `'belowBar'` on Oct 12 meets mark ④'s tick: 1D 2.8 px clear (under 3), the Oct 14 dot 0.9 px from ①; 1W −1.1 px. NR-4's stop fired (both sides taken); the founder ruled: lift the dot clear above.

**5. The bottom edge.** The caption: `StockChart.jsx:1457 – 1468` (`data-pin-caption`, left 52, bottom 30, 10.5 px, the deep background, a hairline border). The stub's words: `ruleMarksPrimitive.js:451 – 457` (MK-5; a text op right-aligned 6 px left of the 34 px stub, centred on its line, a 14 px box at 0.84 alpha of the paper). F1D's Battle chart at 402 × 874: the caption (x 52 – 215, y 192 – 210) and *20-day · daily · Tue close* (x 163 – 305, y 183 – 197) overlap 52 × 4 px; volume bars show through the words.

**6. The zero day (report only).** On a Saturday `getPreviousClose` (`useResearchData.js:17`) skips only a candle dated today (ET); Friday's candle is the newest, so Friday's close is taken as the previous close while the price is Friday's close too: the change is exactly 0. `dayToneOf` (`ShellHeader.jsx:30`) read `change >= 0` as up, so the header printed ▲ 0.00 %. The same on a Sunday and a market holiday. The source is out of scope and unchanged; NR-6 changes only how a zero shows.

**7. A failed verdict.** `sheetViewer.js` kept one boolean per uid: `requestSheetViewer` returned false on a non-200, on a 200 without `allowlisted: true` (a no), and `.catch` made a throw or a network failure false; a token that was not the asked uid's answered false without asking. All were kept as `false` for the uid's page life and never asked again. Readers: (a) `SheetViewerAsk.jsx` starts the ask on each uid (a sign-out resets); (b) `AssetResearchModal.jsx:264` reads `sheetViewerVerdict()` once at open → `viewerShell` → `shellOn` (yes: the shell outside a battle under sheet `'allowlist'`; no or failed: today's modal); (c) `AssetResearchModal.jsx:644` `chartLevelsOn(mode, { viewerAllowlisted })` (under levels `'allowlist'`, yes: the Levels card; no or failed: none). Nothing else reads it. A failure and a no were the same.

---

## 3. What was built

### 3.1 PR A — room for the chart, and tags you can trust (`claude/chart-room-and-tags`)

Only where the read is admitted; with `CHART_READ_MODE` `'off'` the Chart view is `main`'s byte for byte (§6).

- **NR-1.** The strip's cell holds hidden, inert sizers — every card of the open on 1D and 1W, the 1W-with-SMA note, the Levels card with FA-1's line and with each sentence a live price can give it (`sizersOf`, `levelsTodaySizes`) — so the strip is as tall as its tallest card in every state of the open, and no card stretches. The plot is the view less the control row and the strip, floor 240, cap 400 (`readPlotHeight`), measured once in the commit where the strip first lays out, over the chart's own control row (the chart's build held in that commit, so it builds once; a room first taken over the loading box is taken again, once, before the chart builds), keyed by the stock. A resize or a rotation measures again without holding the build, so a room that comes out the same builds nothing; nothing else measures. A phone chart that draws no Rule chip (a battle's Battle chart) keeps the chip's place in its bar, hidden and inert, so the control row is one height in every chart of the open.
- **NR-2.** The Read card's header is one line, *Daily · unadjusted · {day} close* (`readHeader`), tight below 375 px and in the rules column; FX-3's behind line keeps its words on a line of its own, only while it applies. `CARD_BOX` loses `height: '100%'`.
- **LT-1.** *Below 1:1 at this close.* in the ratio's row, in the note's smaller type; FA-1's line in the footer's row and type.
- **NR-3.** Today's price tag and every price line's tag are `fixed` for `axisLabels` on every card, plan or none.
- **LT-2.** While the Target's tag shows and the target prints as mark ⑤'s value, mark ⑤'s scale label goes; its square, tick and number stay.
- **NR-4.** With the Rule chip on and marks drawn, the record-day dots are placed by the marks' layout (`placeDots`, `dotMarkers`): above the bar where 3 px clear, else below where the stack stays inside the pane, else lifted clear above. Squares and hairlines keep 3 px off every dot. While a dot is moved the autoscale keeps the markers' margins as built (`markersMargins`). Chip off: as before.
- **NR-5.** On the Battle chart's read path the 20-day stub's words move to the other side of their line where they would meet the open pin's caption, and sit on the caption's dark backing.
- **Two faults the browser run found, fixed with rows:** the record-day dots cycled on 1W at 390 × 844 (a moved dot rescaled the chart, which moved the dots again — R-91); and a battle mount's 1D → 1W drew the removed chart and threw *Object is disposed* (the library never detaches a series primitive — R-93). The rules column's Read card (249 px at 1280) wrapped the full header; it takes the tight form there.

### 3.2 PR B — the zero day, the retry, and a list of pullbacks (`claude/chart-zero-day-and-retry`)

- **NR-6.** `dayToneOf` reads `'flat'` where the change prints 0.00 %: the shell's header shows no ▲ or ▼, the figure in `ST.ink2`; the read's last-price tag in the price scale's own grey (its numbers' colour over the chart's paper, opaque: `rgb(182, 183, 185)`, review RT2-2). Phase 0 point 6 is reported, the source unchanged.
- **VW-6.** `sheetViewer.js` keeps a yes, a no and a failed ask; after a failure the next modal's mount asks again (`retrySheetViewerVerdict`), at most one ask in flight, never a loop or a timer; the open that retries keeps its verdict; readers read a failure as a no until a yes lands; a sign-out drops all three, and an ask still out at a sign-out is dropped even if the same player is back first. R-82 is replaced.
- **PB-1.** `scripts/list-setup-pullback-names.mjs [--session YYYY-MM-DD]`: the ranked stocks whose record for the session reads `valid` with `pullback_resume`, by `levelsApply` itself; tickers and counts only. A restricted, field-masked reader; credentials loaded lazily in `main()`; its test pins the imports, the reader's member and a write-verb grep, and is listed in the store's import guard. With no `--session`, each stock as its Chart view reads it now: the last completed session's record, else the session before's (the read route's own fallback), marked `*` (review RT2-1); the `*` line shows only when one is. **Never run in this build.** Its output, as the founder will see it:

```
Pullback and Resume, valid — session 2026-12-04: N of 228 ranked stocks
TICKER TICKER TICKER* …
* the session before's record (2026-12-03): session 2026-12-04 has none for it yet, and the Chart view shows that one
Not counted: no record A; unreadable U; read failed F (errors: none)
```

---

## 4. The review (two lenses, each with a refuter)

Lens 1, **the room** (and the tags and dots that live in it), on PR A; lens 2, **who sees what and what the scale says** (off means off, no label over today's price, a failed check never turns into a yes, the script cannot write), on PR B's own changes. Each lens was a reviewer with the code only; each finding went to a separate refuter told to disprove it, reading the code at the reviewed commit and the library's source. Every finding that stood (in full or in part) has a row that failed on the code before its fix, and a battery of mutants on the fix.

| # | Finding | Refuter | Red-first row | Fix |
|---|---|---|---|---|
| RT1-1 | The room's control row is measured once, but a battle mount's bar is not one height in an open: the Battle chart has no Rule chip, so at 390 its bar is one row (57 px) where 1D's is two (101); a room taken over a loading box assumes one row. The strip has no slack, so its bottom ends 44 px above the action row, or 44 px under it. | stands (new in PR A) | `AssetResearchModal.chartRoom.jsdom.test.jsx` "RT1-1 … keeps the Rule chip's place", "RT1-1 … the read before the bars" | The bar keeps the chip's place (hidden, inert) wherever it is not drawn on a phone that holds a room (R-98); a room taken over a placeholder is taken again, once, over the chart's own bar before the chart is built (R-99). `57aa84f9`, `9df35468` |
| RT1-2 | The Levels card's today-line sizers only where the line shows now: today's session opening, or the header's price coming in after the read, adds the line mid-open and the card grows past the strip. | stands (narrow; new in PR A) | `chartRoomAndTags.units.test.jsx` "RT1-2 …" (two rows); `AssetResearchModal.chartRoom.jsdom.test.jsx` "RT1-2 … before today's session opens" | Sized wherever the card has a target; the sentences need no header price (R-85). `57aa84f9` |
| RT1-3 | NR-3 pins the series' last bar, but the library's last-value tag shows the last bar in view: panned back, the pinned price is not the tag's. | partly (with a plan, on `main` too; PR A widened it to every card) | `chartRoomAndTags.test.js` "RT1-3 … panned back" | The tag's price is `lastValueData(false)`; the plan's words still keep off the series' last bar's price line (R-88). `57aa84f9` |
| RT1-4 | The dots' hand-back run never resets when a side takes, so a price-axis drag (touch too) stops the dots after three changes, drawn where the squares no longer expect them. | stands (new in PR A) | `chartRoomAndTags.units.test.jsx` "RT1-4 …" | A hand-back that takes ends the run (R-91). `57aa84f9` |
| RT1-5 | Every resize held the build and rebuilt the chart, even where the room came out the same. | stands (low; new on phones) | `AssetResearchModal.chartRoom.jsdom.test.jsx` "RT1-5 …" | The room is the stock's; a new window measures again without holding the build, so an unchanged room builds nothing (R-100). `57aa84f9` |
| RT1-6 | LT-2 compares `Math.round(v × 100)` while the labels print half-up (10.075 → "10.08"). | refuted: wherever both are drawn the target and mark ⑤ are one float (`copiesAgree`), so they never differ by rounding | — | not changed |
| RT1-7 | A kept lift is never checked against its own bar after the scale changes. | partly: it never lands on its own candle, but a squeezed scale presses a lifted stack into itself and a stretched one floats it off its bar | `chartRoomAndTags.units.test.jsx` "RT1-7 …" (two rows); `chartRoomAndTags.test.js` the kept-lift row | A lift is kept only while it is still a stack on its own bar, within `DOT_HYST` of the least lift that clears (R-101). `57aa84f9`, `9df35468` |
| RT2-1 | PB-1 listed by the newest session while the Chart view falls back to the session before where a stock has no record for it yet — the list and the screen could disagree. | partly | `scripts/list-setup-pullback-names.test.js` "no --session: each stock as its Chart view reads it now" | With no `--session`, a stock with no record for the newest session is read for the session before, marked `*`, with a line saying so (R-97). `d7ae5369` |
| RT2-2 | NR-6's flat tag took `textSecondary`, not the price scale's own grey. | stands | `AssetResearchModal.marksYouCanSee.jsdom.test.jsx` NR-6's tag row | The scale's text colour made opaque over the chart's paper, `rgb(182, 183, 185)` (R-95). `d7ae5369` |

Batteries on the fixes: RT1, 28 mutants — 27 killed, 1 skipped by design (RT1-2's target gate is cut once per line ending; its other twin killed); RT2, 15 — 14 killed, 1 skipped by design (PB-1's fallback, cut the same way) (§9).

---

## 5. Real browser

Headless Edge (Playwright), the fixture page in a git-archive tree of PR A at `9df35468` with the flags forced on in that tree only (its non-test source is the pushed head's: the commits after it add the screenshots, `main`'s bench files and one test row); every mono face forced to Courier New (a 0.6 em face, as SF Mono and Menlo on a phone; Windows has neither) and the face that drew recorded; body text in Windows' Segoe UI, so every height is a Windows-font height. The suite lock was checked before every run. Screenshots: `docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS/`, named for the state and the size.

### 5.1 The room (NR-1) and the header (NR-2)

The read held 2.5 s, so each open is measured before the read (the shell's plot) and after it lands. "Before" is `main`'s plot with the read: 240 at every phone size. The strip's foot is its bottom edge; the action row's top is where the pinned row starts.

| size | view | C (browse): plot, `main` → PR A | C: strip · its foot → the action row | F1 (battle): plot, `main` → PR A | F1: strip · its foot → the action row |
|---|---|---|---|---|---|
| 390 × 844 | 650 | 240 → **371** | 221.6 · 759.6 → 760 | 240 → **319** | 241.9 · 771.9 → 772 |
| 402 × 874 | 680 | 240 → **400** (the cap) | 221.6 · 788.6 → 790 | 240 → **349** | 241.9 · 801.9 → 802 |
| 430 × 932 | 738 | 240 → **400** (the cap) | 221.6 · 788.6 → 848 | 240 → **400** (the cap) | 237.8 · 848.8 → 860 |
| 390 × 664 | 470 | 240 → **240** (the floor; the page scrolls) | 221.6 · 628.6 → 580 | 240 → **240** (the floor) | 241.9 · 692.9 → 592 |
| 320 × 640 | 446 | 240 → **240** (the floor) | 255.5 · 662.5 → 556 | 240 → **240** (the floor) | 330.1 · 781.1 → 568 |
| 600 × 800 | 528 | 240 → **280** | 190.8 · 676.8 → 677 | 240 → **255** | 227.2 · 688.2 → 689 |
| 1280 × 800 | 528 | 412 → 412 (wide: the rules column, as before) | — | 424 → 424 | — |

At every size the plot was one height through every step of the strip, its tabs, 1W with SMA, back to 1D and a pinch zoom (`oneHeight` in every row). Where the room is not short, the strip's foot lands within 1.4 px of the action row.

**The control row in every chart of the open (review RT1-1, F1).** At 390 × 844, 402 × 874, 390 × 664 and 320 × 640 the bar is 101 px on 1D (the Rule chip drawn), on Battle (the chip's place kept) and back on 1D, and the plot and the strip's foot never move. With the bars held 3 s (the read first, over the loading box) at 390 × 844 and 402 × 874, the loading box is 420 and 450 px and the strip's foot stays at 771.9 and 801.9 as the chart lands. At 390 × 664 (the floor) the strip's foot moves 648.9 → 692.9 as the bars land, as on `main` (R-99). Screenshots `bar-F1-*`.

**A resize (review RT1-5, C).** 390 × 664 → 390 × 744: the plot 240 → 271, built again once, the strip's foot 659.6 against the action row's 660. Then the width alone, → 393 × 744: the plot stays 271 and nothing is built again.

The header is one line (13 px, its line height) at every size, on both fixtures, 1D and 1W, 320 × 640 included. No page error in any run.

### 5.2 Today's price tag (NR-3)

Fixture C5 (today's price 141.20 between ① 139.67 and ③ 141.80), every card, 1D and 1W:

| size, timeframe | `main`: nearest label to today's tag | PR A |
|---|---|---|
| 402 × 874, 1D | 1.1 – 5.6 px (Read card 4.0: the tag under 141.80 and 139.67) | 22 px on every card |
| 402 × 874, 1W | 0.9 – 6.3 px | 22 px on every card |
| 390 × 664, 1D | 1.0 – 6.1 px | 22 px on every card |
| 390 × 664, 1W | 0.9 – 6.7 px | 22 px on every card |

22 px is one label's height: the labels are stacked around today's tag, never over it. At 390 × 664 on 1D the tag's y moves 162.4 → 165.2 px from the Read card to a rule card, on `main` too (the lit labels change the scale's fit; §8 Q-4).

### 5.3 The Levels card (LT-1)

At 390 px wide, against the tallest rule card (143.5 px). "Under" is how far the card's last line ends below the action row's top: the scroll it takes to read it.

| variant | fixture | height, `main` → PR A | over the tallest rule card | last line, 390 × 844 | last line, 390 × 664 |
|---|---|---|---|---|---|
| full, the ratio below 1:1 | A | 171.2 → **167.9** | +24.4 | clears, no scroll | 36.9 px under (`main` 40.2) |
| full, 1:1 or above | L16 | 153.2 → 153.2 | +9.7 | clears, no scroll | 22.2 px under (`main` 22.2) |
| no target | LPH | 123.9 → 123.9 | −19.6 | clears, no scroll | clears, no scroll |
| unavailable | LUN | 35.5 → 35.5 | −108.0 | clears, no scroll | clears, no scroll |
| a battle's, with FA-1's line, below 1:1 | F1 | 191.4 → **180.9** | +37.4 | clears, no scroll | 81.9 px under (`main` 93.2) |

*Below 1:1 at this close.* sits in the ratio's row (A, F1) and FA-1's line in the footer's row (F1). It does not fit beside the ratio at 390 (the card's text is about 275 px wide and the three need about 305), so it wraps under the ratio, in its row, at the note's line height. FA-8's 16 px is met by the 1:1 card, no target and unavailable; not by A (+24.4) or F1 (+37.4) (§8 Q-3). At 390 × 664 the plot is at its floor and the page scrolls, as on `main`. No card has a line outside its box, overlapping another or clipped, at either size. Screenshots `levels-*`, `levels-*-390x664-scrolled`, `main-before-levels-F1-390x844`.

### 5.4 The record-day dots (NR-4)

Fixture F1D, every card, the Rule chip on; the worst clearance from a dot to any mark's tick, square or hairline:

| size | 1D | 1W |
|---|---|---|
| 402 × 874 | 3.3 px (one dot lifted, one below its bar) | 3.0 px (both lifted) |
| 390 × 844 | 5.7 px (one lifted, one below) | 4.0 px (both lifted) |
| 430 × 932 | 3.8 px (one lifted, one below) | 3.5 px (both lifted) |
| 600 × 800 | 3.6 px (both lifted) | 3.6 px (both lifted) |
| 390 × 664 | 5.5 px (both lifted) | −1.0 px (both where the library puts them; −1.5 on *Within the stretch limit*'s card) — §8 Q-2 |
| 320 × 640 | 3.4 px (both lifted) | −1.3 px (both where the library puts them; −1.8 on *Within the stretch limit*'s card) — §8 Q-2 |

The worst of each row is mark ⑦'s tick, mostly on *Within the stretch limit*'s card (⑦ lit). The two failing scenes are the two where the plot sits at its 240 floor on 1W (screenshot `dots-F1D-1W-390x664`, added with this report). The dots' list and the price scale were each one value for over a second on every size and timeframe (the cycle R-91 fixed is gone), and one list across every card (a step never moves a dot). Chip off: both dots `aboveBar`, as on `main`, at every size and timeframe. Every square drawn (seven of seven), with the dots and without.

### 5.5 The bottom edge (NR-5)

F1D's Battle chart opened from the Read card (Phase 0's case): the stub's words (x 164 – 306 at 402, 152 – 294 at 390, 82 – 224 at 320) against the open pin's caption (x 53 – 216).

| size | `main`: words · caption, y | `main`: overlap | PR A: words · caption, y | moved | overlap |
|---|---|---|---|---|---|
| 402 × 874 | 350 – 364 · 359 – 377 | 51 × 4 px | 491 – 505 · 512 – 530 | no | none |
| 390 × 844 | 350 – 364 · 359 – 377 | 63 × 4 px | 464 – 478 · 482 – 500 | no | none |
| 320 × 640 | 394 – 408 · 403 – 421 | 133 × 4 px | 384 – 398 · 403 – 421 | yes | none |

At 402 and 390 NR-1's taller plot keeps them apart; at 320 × 640 (the floor) the words move above their line. This PR alone, at three more sizes: 390 × 664 the words move (y 384 – 398 against the caption's 403 – 421), 430 × 932 and 600 × 800 no move needed; no overlap at any. Reached after stepping the strip to the Levels card, the Battle chart's scale also takes in the battle's Bust line, on `main` too, and the words sit 46 px or more clear of the caption at every size. Screenshots `stub-F1D-battle-*` and `main-before-stub-F1D-battle-*`.

---

## 6. Off means off

- **`CHART_READ_MODE` `'off'` against `main`:** `AssetResearchModal.chartReadOff.golden.test.jsx` passes against its golden made at `main` (V1.3), unchanged and never regenerated; the test file itself is untouched by both PRs.
- **The levels' `'off'` and V1.4's viewer table:** `AssetResearchModal.levelsOff.golden.test.jsx` and `AssetResearchModal.viewerVerdict.jsdom.test.jsx` compare against their goldens (made at V1.3's and V1.4's PR A heads) after a check-then-strip of exactly this build's markup (`ChartRead/__fixtures__/chartRoomUndo.js`): each piece of new markup is checked to be exactly NR-1's, NR-2's, LT-1's or the Rule chip's kept place (review RT1-1) before it is put back as it was; anything else fails. Neither golden is regenerated. Every off-list cell of V1.4's viewer table is unchanged (VW-6 included: an off-list viewer's failed check is asked again, and its answer is still no card).
- **A player off the allowlist** sees no change from PR A (it applies only where the read is admitted) and none from VW-6. NR-6 changes the shell's header, which only players the shell admits see.

---

## 7. Readings (approve-by-default; spec §1.13)

PR A (room for the chart, and tags you can trust):

| # | Reading |
|---|---|
| R-84 | **NR-1's parts.** The plot is StockChart's `height` — the chart box with its 28 px time axis inside, `PHONE_PLOT_H`'s unit — so the time axis is not taken out twice. The view is the shell's body (the screen under the header, less the action row); the strip is its tabs and its cell. The plot is measured on the Chart view, in the commit where the strip first replaces its placeholder, over the chart's own control row (the chart's build held in that commit, so the chart is built once; where that commit shows a placeholder, taken again once the chart's own bar lays out, R-99), and kept for the stock: a resize or a rotation measures again (R-100), and nothing else does. A quiet or failed read keeps 240; a placeholder is the plot and RS3-2's one constant row. |
| R-85 | **NR-1's "every state the strip can show".** The strip's cell holds hidden, inert sizers: every card of the open on 1D and on 1W, the 1W-with-SMA note where it can show, the Levels card with FA-1's line on a battle mount, and the Levels card with each sentence a live price can give LV-5's line (at or below the stop, at or past the target, the longest ratio; `levelsTodaySizes`), wherever the card has a target, whether the line shows yet or not — before today's session opens, or before the header's price comes in (the review's RT1-2). So no step, tab, timeframe, pill, price or the session's open moves the strip. |
| R-86 | **NR-2's one line.** Below a 375 px window (`READ_HEADER_FULL_MIN`), and always in the rules column, the header drops the eyebrow's letter spacing and half a pixel (9 px), so its longest form (*Daily · unadjusted · Wed Dec 30 close*, 37 characters) is one line at 320 in a 0.6 em face (SF Mono, Menlo). Where the record's session is not known the header is the eyebrow, as before. |
| R-87 | **LT-1's type and place.** *Below 1:1 at this close.* takes the note's face, size and line (mono 10.5 at 1.4), in ink 2 — the cites' ink, not the note's ink 3: a reading of the ratio, never a tone (LV-4). It sits beside the ratio where the row holds all three; where it does not, it wraps under the ratio, still in the ratio's row. At 390 the three do not fit (the card's text is about 275 px wide; they need about 305 in a 0.6 em face), so there it wraps (§1.14 Q-3). FA-1's line takes the footer's mono 10, in ink 2. |
| R-88 | **NR-3's "never under another label".** The library's last-value tag and every price line's tag are fixed for `axisLabels` on every card, plan or none. The last-value tag is the one the library draws: the last bar in view (`lastValueData(false)`) — today's price while today's bar is in view; panned back, that bar's close; with no bar in view, none (the review's RT1-3). The price line the plan's words keep off stays the series' last bar's; a run of mark labels that reaches one is laid around it, and where the pane cannot hold the run it runs past the pane's edge rather than over them. |
| R-89 | **LT-2's "to the cent".** The target and mark ⑤'s value compared as printed (`formatPrice`), only while the Target's tag shows (the plan in the scene). |
| R-90 | **NR-4's order and taken places.** With the Rule chip on and marks drawn, each record-day dot is placed by the marks' layout, in order: above its bar, as before, where the dot is 3 px clear (`DOT_CLEAR`) of every mark's tick, square and hairline; else below the bar, where the stack stays inside the pane; else lifted clear above the bar (the library's price-placed marker, 3 px over every stroke above it). Every stroke is taken at its lit width, so a step from card to card never moves a dot; the squares and hairlines keep 3 px off every dot. A lift is kept only while it is still its bar's (R-101). |
| R-91 | **NR-4 and the price scale.** The library sizes the markers' scale margins from the sides its markers are on, so a moved dot rescaled the chart, moved the marks, and moved the dots again (the browser run: a cycle on 1W at 390 × 844). While a dot is moved, the autoscale keeps the margins the library built for the dots as placed before (`markersMargins`, the library's own rule written out); the layout's hand-backs to the chart are bounded (`DOT_PUSH_MAX`, three a run). A hand-back that takes ends the run, so only hand-backs that never take, one after another, count toward the stop: a price scale dragged back and forth keeps the dots placed (the review's RT1-4). |
| R-92 | **NR-5's scope.** The Battle chart's read path, where the open pin's caption is drawn; the caption keeps its place and its box; the stub's words move only where they would meet it (2 px clear, `STUB_CAPTION_CLEAR`), and always sit on the caption's dark backing. |
| R-93 | **A removed chart.** The library never detaches a series primitive, so the marks' primitive is told before its chart is removed (`detached()` before `chart.remove()`): the browser run found a battle mount's 1D → 1W drawing the old chart after its removal and throwing. |
| R-94 | **Off.** With `CHART_READ_MODE` `'off'`, `main`'s golden (`AssetResearchModal.chartReadOff.golden.test.jsx`) passes unchanged. The levels-off golden and the V1.4 viewer table's screens are compared after a check-then-strip of exactly this build's markup (`ChartRead/__fixtures__/chartRoomUndo.js`: the sizers, the one-line header, the unstretched box, the footer's row, *Below 1:1*'s place); no golden is regenerated. |
| R-98 | **The control row the room reserves (the review's RT1-1).** On a phone that holds a room, wherever the read has marks and the Rule chip is not drawn (the Battle chart; a timeframe's bars on their way), the bar keeps the chip's place: hidden, inert, out of the accessibility tree, the chip's label in an unlit pill, last among the toggles (`StockChart` `ruleSlot`; the goldens' undo checks and strips it). So the bar's rows — one, 57 px, or two, 101 — are the same on 1D, 1W and Battle, and the room the plot took holds. On a 390 battle mount the Battle chart's bar now wraps to two rows, as 1D's does, with a blank where 1D shows the chip. |
| R-99 | **A room first taken over a placeholder (RT1-1).** Where the read lands before the bars, the room is first taken over the loading box (the plot and RS3-2's one row) and taken again, once, in the commit where the chart's own bar first lays out, before the chart is built: the plot gives back what the bar takes past 57 px, so the block — and the strip under it — keep their place, and the chart is built once. Held at 240 or 400 the block can still grow or shrink by up to 44 px then. A placeholder after that (Battle's bars loading) keeps RS3-2's one row: while it shows, the strip sits higher by what the bar takes past 57 px (44 on a 390 battle mount), as on `main`. |
| R-100 | **A new window (the review's RT1-5).** The room is the stock's. A new window size — a resize, a rotation — measures it again without holding the build, so the chart is built again only where the plot's height changed (a width alone, or a room held at 240 or 400, builds nothing). A change of height alone is a new window too: on a phone, a toolbar or a keyboard the browser reports as a resize. The modal's own box scrolls, not the page, so a scroll should not change the page's toolbar; not measured on a device. |
| R-101 | **A lift kept (the review's RT1-7).** A lifted stack keeps its lift while it still clears 3 px, stays under the pane's inset, and is still a stack on its own bar: every dot lifted alike over the library's own place for it (within 1 px), none under that place, and at most `DOT_HYST` (3 px) over the least lift that clears now. Else it is lifted afresh. So a price scale squeezed or stretched since the lift never leaves a stack pressed into itself or floating off its bar. |

PR B (the zero day, the retry, the list):

| # | Reading |
|---|---|
| R-95 | **NR-6's "0.00".** Flat where `Math.abs(change).toFixed(2)` is `'0.00'` — the figure the header prints — so 0 and ±0.004 are flat and ±0.005 up or down; a change not known is as before (no arrow, the library's colour). The flat ink is `ST.ink2`. The tag's grey is the price scale's own: its numbers' colour (the chart's layout `textColor`, white at 70 %) over the chart's paper (`HOLO_COLORS.bgDeep`), made opaque — `rgb(182, 183, 185)` — since the library draws a last-value label without its alpha (review RT2-2; it was `HOLO_COLORS.textSecondary`, a grey the scale never draws). R-71's "up at 0 or more" starts now at a change that prints 0.01 %. |
| R-96 | **VW-6's failure and no.** A failed ask: no 200 (a refusal, a 429, a server error, no response, a network error), a 200 whose body cannot be read, or nothing asked because the token was not the uid's. A no: any other 200 (`allowlisted` not exactly `true`). The retry runs only from a modal's mount and only while a flag reads `'allowlist'`; the root's ask for the same uid while a retry is out shares it; the open that starts it keeps the verdict it read (no card, VW-3); an ask still out at a sign-out is dropped, even if the same player signs back in before it answers. |
| R-97 | **PB-1's universe and reading.** It reads by id the record of each ranked stock (`ALL_TICKERS`, the sweep's universe, as the census does), so a record for a stock outside the ranked list is not listed. A record that is not the one asked for (another schema version, session or symbol, or a status the store never writes) is counted unreadable; a batch whose read fails is counted failed — never as a stock without the pattern, and never read again from another session. With no `--session`, each stock's record is the one its Chart view reads now: the last completed session's, else, where that session has none for it yet, the session before's (the read route's own fallback, RR-4, by its own rule), and such a name is marked `*` (review RT2-1: between the close and the sweep the list was empty while the app showed cards). With `--session`, that session's records only. The names are sorted. |

---

## 8. Questions for the founder (spec §1.14)

- **Q-1 — the read's arrival (NR-1's ruling).** Where the candles land before the read (the device's cache, or a slow read), the read's arrival still moves them: the plot from the shell's height to NR-1's (402 × 874: 560 → 400; 390 × 844: 534 → 371; 390 × 664: 354 → 240), the price scale re-fitted to the marks, and the time scale zoomed to the read's recent bars (SE-1), about 200 px sideways. NR-1 shrank the plot's part of the jump; the zoom is SE-1's. The other ways: hold the candles until the read answers, or open every admitted chart at the read's height and recent bars before it answers.
- **Q-2 — a dot within 3 px (NR-4).** In two scenes measured, both 1W with the plot at its 240 floor, one of F1D's dots stays above its bar, where the library puts it: at 320 × 640, 1.3 px into mark ⑦'s tick (1.8 px on *Within the stretch limit*'s card, where ⑦ is lit); at 390 × 664, 1.0 px (1.5). At 320 × 640: below the bar, bracket ④ and the ticks of ②, ③ and ⑥ are within 3 px; and a lift has no room, because the two-dot stack's top is already 8 px into the pane's top inset (the library's margin above the bars fits one marker, not a stack of two). At 390 × 664 likewise no place the layout may use clears 3 px; the place that clears most is above the bar. Every other size and timeframe measured clears 3 px (402 × 874, 390 × 844, 430 × 932 and 600 × 800 on 1D and 1W, and 1D at 320 × 640 and 390 × 664: 3.0 px or more; the report §5.4). Built: the place that clears most; no dot dropped. The other ways: a price-scale margin made for a lifted stack (the candles move down a few pixels on that chart), or the dot dropped there.
- **Q-3 — the Levels card at 390 (LT-1, FA-8's 16 px).** LT-1 takes 3.3 px off the full card where the ratio is below 1:1 (171.2 → 167.9) and 10.5 off a battle's card with FA-1's line (191.4 → 180.9). Against the tallest rule card (143.5) they are still +24.4 and +37.4, over FA-8's 16 px; the card at 1:1 or above (+9.7), with no target (−19.6) and unavailable are within it. *Below 1:1 at this close.* does not fit beside the ratio at 390 (the card's text is about 275 px wide and the three need about 305), so it wraps under the ratio, in the ratio's row. Since NR-1 sizes the strip to its tallest card (R-85), what the Levels card is over the rule cards comes off the plot in every open where it can show. Built: LT-1 as written. The other ways: a shorter note (*Below 1:1.*, about 70 px narrower; whether it then fits beside the ratio at 390 is not measured), the levels' cite on one line, or FA-8's limit raised to the battle's card (about 40 px).
- **Q-4 — the price scale steps between cards (found, not changed).** At 390 × 664 on 1D the price scale moves about 3 px (today's tag 162.4 → 165.2 px) on a step from the Read card to a rule card, on `main` too: the lit marks' labels change the scale's fit. Not NR-1's or NR-3's; nothing is covered. The other way is a scale fitted to every card's labels at once.

---

## 9. Checks

The table's checks ran on each PR's head, each in a private worktree of its commit in WSL Ubuntu (Node 20.20.2, CI's version; `TZ=UTC`), against `main` at `f0dd1f70` (fetched again before the push: unmoved). PR B's pushed head is one commit past `f49482c5`: it fills this section, updates §1, §5.4, §5.5 and §8 Q-2 with three more browser sizes (and the spec's Q-2, NR-4 and NR-5 with them), and adds one screenshot. Docs only; the build ran again on it.

| Check | PR A at `28b07c0b` | PR B at `f49482c5` |
|---|---|---|
| Full suite on Linux (8 workers, under the suite lock) | exit 0: 1,795 files (1,779 passed, 16 skipped); 43,558 rows (43,329 passed, 229 skipped) | exit 0: 1,798 files (1,782 passed, 16 skipped); 43,632 rows (43,403 passed, 229 skipped) |
| The lint gate (`eslint . --config eslint.gate.config.js --max-warnings 0`) | exit 0 | exit 0 |
| The build (`vite build`) | exit 0 | exit 0 (and on the pushed head) |

- **Off means off:** `AssetResearchModal.chartReadOff.golden.test.jsx` (9 rows), `AssetResearchModal.levelsOff.golden.test.jsx` (2) and `AssetResearchModal.viewerVerdict.jsdom.test.jsx` (23 on A, 24 on B) pass in both suites; no golden regenerated.
- **Honesty sweeps over every new line:** NR-2's header — the one new line on screen — and FX-3's behind line under it, in every state (`strip.test.js` "honesty: the Read card's header …", added in this build: red on `main`, where there is no header, and red with a forbidden word planted in the header); LT-1 only moves the card's own lines, and LV-11's sweep (`levelsCard.test.js`) reads every line the card shows, *Below 1:1 at this close.* and FA-1's line included (the NR-1 sizers repeat those sentences, hidden); PB-1's every printed shape, the `*` note included (`list-setup-pullback-names.test.js`). NR-3, LT-2, NR-4, NR-5, NR-6 and VW-6 add no words.
- **Mutation batteries on the final code** (A's in an LF archive of `bde0e298`, A's code head before the honesty row; B's in this worktree at `48b588f9`, B's code head). RT1, 28: 27 killed, 1 the line-ending twin of a killed one. RT2, 15: 14 killed, 1 the same. The build's first three batteries on A, 56: 53 killed (4 re-cut where the review's fixes moved their line), 1 the same as RT1-7-never-keep, 1 superseded by RT1-1's and RT1-5's (the room's key no longer holds the window or the chart), 1 equivalent (`NR1-chart-view-only`: the room's key is null off the Chart view, since the strip needs it, so that guard is never the one that returns). B's first battery, 27: 22 killed, 2 re-cut and killed, 1 replaced by RT2's grey mutants (killed), 1 the line-ending twin of a killed one, 1 equivalent (`VW6-signed-out`: the verdict is set only while the uid is the asked, non-null one, and every reset that nulls the uid clears the verdict).
- **The real browser:** headless Edge on PR A at `9df35468` (its non-test source is the pushed head's), the suite lock checked before every run and no run during a suite: the room at seven sizes, the Levels card at two, today's tag at two, the dots and the stub at six (§5).
- **Not run:** the rules suite (`test:rules`): neither PR touches `firestore.rules` or any rule. No provider call and no model call anywhere. PB-1 was never run.

---

## 10. Live checklist (founder, on a phone, after A and B merge and deploy)

Start in Search.

1. **The room.** Search any ranked stock, open it, tap Chart. The chart is taller than before (on a 6.1″ – 6.7″ phone about 370 – 400 px, not 240), and the strip ends just above the action row. Swipe the strip through every card, switch 1D ↔ 1W, turn SMA on and off: the chart's height never changes. The Read card's header is one line: *Daily · unadjusted · {day} close*.
2. **Today's price tag.** On every card, 1D and 1W, the last-price tag on the right edge is never under a mark's label; the labels stack above and below it.
3. **No arrow at no change.** On a Saturday, a Sunday or a market holiday, the header's change reads 0.00 % with no ▲ or ▼, in grey, and the chart's last-price tag is grey. A weekday's change shows as before.
4. **From a battle.** Open your agent's stock from a battle, then Chart. Tap 1D → Battle → 1D: the chart and the strip stay put (on Battle the bar keeps an empty space where 1D's Rule chip sits). On 1D and 1W with Rule on, the record-day dots sit clear of every tick and square — one may sit higher above its bar than before. On Battle, the *20-day · daily · … close* words never sit on the *What it decided* caption.
5. **Run PB-1, then the Levels card.** On your computer, at the repo root with your usual `.env.local`: `node scripts/list-setup-pullback-names.mjs`. It only reads, and prints tickers and a count; a name marked `*` is read from the session before. Search one of the names, tap Chart, swipe to Levels: Stop and Target side by side; where the ratio is below 1:1, *Below 1:1 at this close.* sits in the ratio's row in small type; where the target is mark ⑤'s price, the scale shows one tag there.
