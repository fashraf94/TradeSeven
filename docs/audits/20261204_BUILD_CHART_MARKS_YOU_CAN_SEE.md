# Build report — marks you can see, and the strip's follow-up (Chart view, spec V1.4)

**Claude Code, 4 Dec 2026.** Build prompt *Marks you can see, and the strip's follow-up* (4 Dec 2026), from the founder's DIS phone screenshot (seven crowded marks at about 3 px a bar, square ③ apart from its tick, a red *0* tag on the price scale, a red $130.14 last-price tag while the header reads ▲ 0.14 %). Basis: `docs/specs/CHART_READ_SPEC_V1.md` (V1.3) and `docs/audits/20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS.md`. Spec of record amended to **V1.4** (the rulings recorded as adopted in §1.10; readings R-66 – R-83 in §1.11; questions in §1.12; the new §17 and §16.4's VW). Checked against `main` at `f7084ca5`; `main` at `01825bcc` merged into each branch before the push (§9).

No provider call and no model call anywhere in the build, its tests or its checks. No production read: every record comes from the store's own evaluator (`tfSetupV1`) through `chartReadRecords.js` and the fixture page's generator. No fenced file edited. No flag changes value. No uid or email here.

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-marks-you-can-see` | SE-1 – SE-5 and FA-1 – FA-9, their tests; Phase 0's seven findings in its description; the screenshots (`docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE/`) |
| B | `claude/chart-levels-viewer-verdict` (contains A's commits) | VW-1 – VW-5; the spec V1.4; this report |

Merge A, then B, each with a merge commit.

---

## 1. Verdict

Built as asked, in two PRs, with five things the founder should know before merging:

- **The live change (PR B).** No flag changes value, but at today's flags (read, sheet and levels all `'allowlist'`) the Levels card on the Battle View's mounts now waits for the viewer's own verdict (VW-3). A modal opened before that answer lands shows no card; the next one does. A failed ask keeps the card off on every mount until a reload, a sign-out and back, or another player signs in (R-82, Q-4). Before PR B the read's own admission showed it there.
- **FA-8's 16 px is met for one variant of four** (Q-1): at 390 the side-by-side card is 9.7 px over the tallest rule card for a ratio at or above 1:1, and 27.7, 29.9 and 47.9 px over with *Below 1:1*, FA-1's line, or both. Nothing overlaps or is cut at 390 or 320.
- **FA-4's time is dark today** (Q-5): the one mount that holds a quote's time renders only behind `SHADOW_CPU_QUOTE_INTEGRITY_ENABLED`, which is `false`.
- **In a tight crowd a mark can lose its square** (Q-2) rather than show one joined to the wrong place (review L1-1). On the screenshot's own fixture it happens only where two marks are one line; never to a lit mark.
- **SE-4 reaches today's modal** for everyone (its own commit, `e8eb5757`): the volume series' *0* tag and line go; nothing else changes with the read off.

Phase 0's seven findings are below and in PR A's description. Every confirmed review finding has a row that fails first (§4). The full suite, the lint gate and the build are in §9.

---

## 2. Phase 0 — seven findings (checked against `main` at `f7084ca5`)

1. **The range on open.** The read's 1D chart fits its whole window — about 124 sessions into a phone's 335 px plot, about 2.7 px a bar — so the seven marks crowd its last 20 bars. 1W fits 52 weeks; at 1280 the plot is about 540 px. A same-timeframe rebuild restores the saved range (R-42), so whatever range opens is the one that stays.
2. **Mark 3's square.** Main's candidate order puts mark 3's square about 15 px from its own tick, beside mark 2's line; on the screenshot's fixture main's layout places squares nearer another mark's stroke than their own.
3. **The red "0".** The volume histogram's own defaults draw its last value on the right price scale, with a price line: today's zero-volume live bar shows as a red *0* tag over the scale's numbers. Every StockChart, for everyone — so SE-4 reaches today's modal.
4. **The tag's colour.** The library colours the last-price tag by the last candle's close against its open; the header's ▲ / ▼ follows the day's change (`dailyChange`). On DIS today's candle was red while the day was up 0.14 %.
5. **The quote's time.** Only the held battle mount (A1) can know the time of the header's price: the Battle View's accepted quote (`q.accepted.marketTimeMs`). Browse prices and fetched prices carry no time.
6. **The crosshair.** The library's default touch exit mode is `OnNextTap` (1), which keeps the O/H/L/C up after a lift; `OnTouchEnd` (0) is the library's own setting for FA-6.
7. **The verdict's plumbing.** `GET /api/research/sheet-viewer` is asked only while `RESEARCH_MODAL_SHEET_MODE` reads `'allowlist'`, and `chartLevelsOn('allowlist')` is the read's own `'allowlist'` or the viewer's verdict — so under read `'on'` with the sheet `'on'` no one on the list sees the card (Q-12). PR B changes this.

---

## 3. What was built

### 3.1 PR A — marks you can see (`claude/chart-marks-you-can-see`)

Everything applies only where the read is admitted, except SE-4. Spec §17 has each item's code and readings.

| Item | What a player sees | Where |
|---|---|---|
| SE-1 | The read's 1D and 1W open on their last N bars (N = plot width ÷ 7, ≥ 30, ≤ all); 47 bars on Phase 0's 335 px plot, 5.5 – 6.4 px a bar in Edge | `chartProps.js` `recentBarCount`, `recentRange`; `StockChart` `recentBars` |
| SE-2 | While any mark is lit, the unlit ones at 40 % | `ruleMarksPrimitive.js` `UNLIT_STRENGTH` |
| SE-3 | Each square touches its tick's end, or is joined by one hairline in plain sight; never another mark's | `layoutRuleMarks`; checks in `__fixtures__/marksGeometry.js` |
| SE-4 | No *0* tag or line from the volume series (everyone) | `StockChart.jsx` `HELPER_SERIES` (`e8eb5757`) |
| SE-5 | The last-price tag green on an up day, red on a down day, as the header | `ShellHeader.dayToneOf` → `StockChart` |
| FA-1 | On a battle mount, *Not {Agent}'s plan. {Agent} sets its own exits.* under the Levels card's footer | `levelsCard.js`, `ChartReadCards.jsx` |
| FA-2 | On a wide screen the plan lines while any part of the card is in view | modal's `IntersectionObserver` |
| FA-3 | 1W with SMA on: the O/H/L/C row, not today so far | modal `readTop` |
| FA-4 | The held battle mount's top line: *Today so far {price} · {h:mm AM ET} · above ①②* (dark today, Q-5) | `AgentBattleScreen.jsx` `marketTimeMs`; `format.js` `etClockLabel` |
| FA-5 | The rules column and the card under the chart from 700 px; 431 – 699 the strip | `READ_WIDE_MIN` |
| FA-6 | The crosshair leaves on lift | `trackingMode.exitMode = OnTouchEnd` on the read's path |
| FA-7 | No square on a plan word's row within 16 px; the far side first | `WORD_ROW_CLEAR` |
| FA-8 | From 360 px, Stop and Target side by side; below, stacked | `LEVELS_TWO_COL_MIN` |
| FA-9 | The stop and the target in the price scale on every card where the Levels card exists; the lines only while it is shown | `planScale` |

After the review (§4): hairlines never run under another square (L1-1); three or four ticks on one bar each keep a square (L1-2); a lift is never dropped by the crosshair throttle (L1-3); the joined places are built and judged lazily (L1-4); FA-2 reads `isIntersecting` (L1-5).

### 3.2 PR B — the levels' `'allowlist'` asks the viewer's own verdict (`claude/chart-levels-viewer-verdict`)

**The change a player sees, first.** At today's flags, on the Battle View's three mounts: before, a listed player's Levels card came with the read; now it needs the verdict, as the modal read it when it opened. A modal opened before the answer lands shows no card for its life (VW-3); a failed ask keeps it off on every mount until a reload, a sign-out and back, or another player signs in (R-82). Off the list, nothing changes.

- **VW-1.** `chartLevelsOn(mode, { viewerAllowlisted })`: `'allowlist'` is the viewer's own verdict, never the read's or the sheet's mode.
- **VW-2.** `startSheetViewerVerdict` asks once per uid per page life whenever `RESEARCH_MODAL_SHEET_MODE` or `CHART_LEVELS_MODE` reads `'allowlist'`.
- **VW-3.** On every mount the card needs the verdict true; a modal opened before the answer shows none.
- **VW-4.** `'off'` and `'on'` unchanged; no flag changes value.
- **VW-5.** The table below: every read × sheet × levels mode, an allowlisted and an off-list viewer, three mounts — 162 cells, each a row through the real modal and the real `sheetViewer.js`, every unchanged cell's screen equal to a golden made at PR A's head (regenerated at `58bb5374`: content-identical to the first, so PR A's review fixes moved no cell).

| read | sheet | levels | ask (A → B) | allowlisted: browse | battle | held | off the list: browse | battle | held |
|---|---|---|---|---|---|---|---|---|---|
| off | off | off | — | — | — | — | — | — | — |
| off | off | allowlist | **— → asked** | — | — | — | — | — | — |
| off | off | on | — | — | — | — | — | — | — |
| off | allowlist | off | asked | — | — | — | — | — | — |
| off | allowlist | allowlist | asked | — | — | — | — | — | — |
| off | allowlist | on | asked | — | — | — | — | — | — |
| off | on | off | — | — | — | — | — | — | — |
| off | on | allowlist | **— → asked** | — | — | — | — | — | — |
| off | on | on | — | — | — | — | — | — | — |
| allowlist | off | off | — | — | — | — | — | — | — |
| allowlist | off | allowlist | **— → asked** | — | — | — | — | — | — |
| allowlist | off | on | — | — | — | — | — | — | — |
| allowlist | allowlist | off | asked | — | — | — | — | — | — |
| allowlist | allowlist | allowlist | asked | card | card | card | — | — | — |
| allowlist | allowlist | on | asked | card | card | card | — | — | — |
| allowlist | on | off | — | — | — | — | — | — | — |
| allowlist | on | allowlist | **— → asked** | card | card | card | — | — | — |
| allowlist | on | on | — | card | card | card | — | — | — |
| on | off | off | — | — | — | — | — | — | — |
| on | off | allowlist | **— → asked** | — | — | — | — | — | — |
| on | off | on | — | — | — | — | — | — | — |
| on | allowlist | off | asked | — | — | — | — | — | — |
| on | allowlist | allowlist | asked | card | card | card | — | — | — |
| on | allowlist | on | asked | card | card | card | — | — | — |
| on | on | off | — | — | — | — | — | — | — |
| on | on | allowlist | **— → asked** | **— → card** | **— → card** | **— → card** | — | — | — |
| on | on | on | — | card | card | card | card | card | card |

cells: 162; cards moved: 3 (browse read=on sheet=on levels=allowlist listed; battle read=on sheet=on levels=allowlist listed; held read=on sheet=on levels=allowlist listed); asks moved (per flag triple): 6 (read=off sheet=off levels=allowlist; read=off sheet=on levels=allowlist; read=allowlist sheet=off levels=allowlist; read=allowlist sheet=on levels=allowlist; read=on sheet=off levels=allowlist; read=on sheet=on levels=allowlist)
PR A cards: 24; PR B cards: 27; distinct golden hashes: 15

---

## 4. The review (two lenses, each with a refuter)

Lens 1, *seeing the marks*, on PR A; lens 2, *who sees what*, on PR B. Each lens's findings went to a separate refuter told to disprove them. Every confirmed finding has a row that fails on the code before its fix.

| # | Finding | Refuter | Done | Row that fails first |
|---|---|---|---|---|
| L1-1 | A joined square's hairline could run under another mark's square (squares are drawn last), so a square looked joined to the wrong one; 426 of 6,804 crowded fixture layouts | Confirmed | `free()` refuses a place that covers a drawn hairline or whose hairline runs under a placed square; `se3Faults` gains the rule | `marksYouCanSee.test.js` review L1-1 (3 rows) |
| L1-2 | A tick end within 1.65 px of another mark's stroke rejected every hairline from it, so three ticks on one bar drew two squares (main drew three) | Confirmed | Along its first half-width + gap a hairline may pass beside a stroke, never through it | `marksYouCanSee.test.js` review L1-2 (4 rows) |
| L1-3 | FA-6's lift sends one leave event; StockChart's 50 ms throttle dropped it where no top line was handed (1W with SMA on, the Battle chart), leaving the touched bar's O/H/L/C | Confirmed (library traced) | The throttle never drops a leave on the read's path | `StockChart.readPath.jsdom.test.jsx` review L1-3 (1D, 1W) |
| L1-4 | The layout's cost in a pan or pinch: crowded scenes 2.2 – 4.4 ms median (main 0.2) | Partly: the plain fixture 0.03 – 0.6 ms | Candidates built in plain loops, judged lazily: identical layouts over 19,350 scenes; crowded median 1.1 – 2.3 ms, p95 3 – 5 ms (R-70) | none (a speed change; the identity sweep is the proof) |
| L1-5 | FA-2's observer read `ratio > 0`; a card edge to edge with the view reports ratio 0 and, at threshold [0], no further entry | Confirmed (by the spec's algorithm) | `isIntersecting` alone | `AssetResearchModal.levels.jsdom.test.jsx` review L1-5 |
| L1-6 | FA-3 cited founder Q-5 (it is Q-4), in the modal and a test | Confirmed | Fixed | — (a label) |
| L2-1 | FA-1 names the player's agent on a stock the agent does not hold (the opponent's, a bench stock) | Confirmed as behaviour; it matches the action row and FA-1's letter | Held: Q-3 | — (a question) |
| L2-2 | A failed ask is kept as false for the uid's page life; at today's flags it hides the card on every mount | Confirmed; "page life" means until a reload, a sign-out or another uid | As VW-2 says; R-82, Q-4 | `viewerVerdict` "the ask fails" (3 rows; fail on PR A) |
| L2-3 | The table's battle mount lacked `agentBattleMount`, and its battle gate and the verdict both followed `listed`, so the modal's `agentBattleMount` clause decided no cell | Confirmed (a mutant left 162 cells green) | The mount as the app passes it; two rows part the gate from the verdict | `viewerVerdict` review L2-3 (2 rows; red under the mutant) |
| L2-4 | FA-4 prints a quote's time whose ET date is today, even before the open | Partly: true in code; unreachable today (the held mount is behind the quote-integrity flag) | Reading R-75; Q-5 | — |
| L2-5 | The modal reads the verdict once at mount; an account switched in place keeps it | Pre-existing (R-34) | Not changed | — |

---

## 5. Real browser

Headless Edge (playwright-core) on a harness tree: an archive of PR A's head (`7f3d88ce`) with the fixture page `?chartReadFixture=` and the three flags forced `'on'` in the harness tree only; records from the store's own evaluator. The suite lock was checked free before each run. Screenshots in `docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE/` (by state and width; `battery.json` holds every measure).

| Size | States | Squares (of 7) | SE-3 faults | Bars on open (px a bar) | Lit / dimmed | Layout |
|---|---|---|---|---|---|---|
| 390 × 844 | valid · Pullback, stretched, not in an uptrend, levels | 7 each | 0 | 54 – 56 (5.8 – 6.0) | lit pair 1 4 (Pullback), 1 7, 1 2 3; the rest at 40 % | strip |
| 390 × 664 | same | 7 each | 0 | 54 – 56 | same | strip |
| 320 × 640 | same | 7 each | 0 | 44 – 46 (5.5 – 5.8) | same | strip |
| 600 × 800 | same | 7 each | 0 | 74 – 76 (6.2 – 6.4) | same | strip (FA-5) |
| 1280 × 800 | same | 7 each | 0 | 82 – 84 (6.3 – 6.4) | at rest nothing lit; the Levels card in view lights 4 5 | column and card under the chart |

- **No square within 16 px of a plan word on its row** (FA-7) in any of the twenty.
- **Pinch** (390 × 844, valid · Pullback): 55.8 bars → out to 69.6 → back to 47.9; 7 squares at each step, laid out afresh each time.
- **Levels card** (FA-8): two columns at 390 × 844, 390 × 664 and 360 × 780, one at 320 × 640; stepping onto the card moves no candle (the last candle's y and the visible range identical before and after, FA-9). Heights at 390: the card 153.2 px against the tallest rule card's 143.5 (+9.7, the ratio-1.6 variant). The other variants were measured on the fixture page at `f754c410` (the card is unchanged since):

| Variant | Stacked at 390 (before) | Side by side at 390 | Over the tallest rule card | At 360 |
|---|---|---|---|---|
| Browse, ratio 1.6, LV-5's line | 186.2 | 153.2 | +9.7 (within 16) | 153.2 (−6.4) |
| Browse, ratio 0.2 + *Below 1:1* | 210.2 | 171.2 | +27.7 | 171.2 (+11.6) |
| Battle, ratio 1.6, FA-1's line | 208.4 | 173.4 | +29.9 | 173.4 (+13.8) |
| Battle, ratio 0.2 + *Below 1:1*, FA-1 | 232.4 | 191.4 | +47.9 | 191.4 (+31.8) |

  At 320 they stack, unchanged (211.2 – 273.6 px). Nothing overlaps, sits outside or is cut at 390 × 844, 390 × 664, 360 × 780, 320 × 640 or 1280 × 800 in any variant. At 390 × 844 the strip's cell is 292 px (browse) or 260 px (battle), so the extra height does not show there.
- **Touch and lift** (FA-6, CDP touch events): at rest *Today so far $201.17 · above ①②*; held, that bar's O/H/L/C; lifted, *Today so far* again. The control, the library's `OnNextTap`, keeps the O/H/L/C after the lift.

---

## 6. Off means off

- **PR A, `CHART_READ_MODE = 'off'`:** the Chart view is `main`'s apart from SE-4 — `AssetResearchModal.chartReadOff.golden.test.jsx` (golden made at `main`, never regenerated) checks every volume series carries `lastValueVisible: false, priceLineVisible: false`, strips only those two keys and compares every other call, option and the HTML; the off-list golden in `AssetResearchModal.sheetViewer.jsdom.test.jsx` does the same. Both fail on `main`'s chart.
- **PR A, `CHART_LEVELS_MODE = 'off'`:** `AssetResearchModal.levelsOff.golden.test.jsx` (golden made at V1.3's PR A head) checks the marks' room (SE-3's 41 px, `MARKS_ROOM`, at build only, never on the Battle chart), strips it, and compares everything else.
- **PR B against PR A, for every unchanged viewer:** 159 of the 162 cells' screens equal the golden made at PR A's head (the HTML with React's ids renumbered, every chart range and line, the marks' scenes and the requests). The three that move are the table's three changed cards.

---

## 7. Readings (approve-by-default; spec §1.11)

PR A (marks you can see; the founder's answers):

| # | Reading |
|---|---|
| R-66 | **SE-1's N and when it applies.** N is the plot's width ÷ 7 px, at least 30, never more than exist; the plot keeps its room past the last bar (`MARKS_ROOM` or the plan's), so the bars measure 5.5 – 6.4 px in a real browser, not 7. The range is set once per timeframe, a frame after the chart lays out, and only to a range still showing every bar (a fitted chart): a range the player moved, pinched or panned is never replaced. Never on the Battle chart or 💣's. |
| R-67 | **SE-3's "its own" and "joined".** A square is its mark's own where no other mark's stroke is nearer the square than its own nearest (the gap between the square and each segment). It touches an end of its own tick at the tick's height where that place is clear; else the nearest place of its own, joined to the tick's nearer end by one 1 px hairline that crosses no other mark's stroke and runs under no other square (review L1-1). Along its first half-width + gap the hairline may pass beside another mark's stroke — its own end can sit that close — never through it (review L1-2). The lit marks are placed first; where a pass leaves a mark out, it goes first in the next pass, and the pass leaving fewest lit marks out, then fewest marks, then fewest hairlines, is drawn. |
| R-68 | **No square where no place of its own is left.** The mark's tick still draws; its number does not. It happens only in crowded scenes (§1.12 Q-2 has the counts); never a lit mark in any scene measured. |
| R-69 | **The marks' room.** While marks can be drawn the read's 1D and 1W charts keep 41 px past the last bar (`MARKS_ROOM`: three and a half bars at 7 px, a square and a gap), so the last day's ticks keep a place on their right; the plan's 52 px wins while the levels can be drawn. |
| R-70 | **The layout is reused while nothing it reads changes** (every coordinate, the spacing, the scene). A pan or a pinch lays the marks out again each frame; review L1-4 measured it in Node on the build machine: the screenshot's fixture under 0.5 ms (median), its crowded variants 1.1 – 2.3 ms (median), 3 – 5 ms (p95). |
| R-71 | **SE-5's tone.** The header's own ▲ / ▼ (`dayToneOf`), up at 0 or more; with no change known the library's own colour; on the read's 1D and 1W only — never the Battle chart or 💣's. |
| R-72 | **FA-1's mount and name.** A battle mount is any of the Battle View's mounts with the sheet's battle view. The name is the one the action row prints (`voiceName`): the player's agent, whichever side's stock is open (§1.12 Q-3). Not on LV-7's one line. |
| R-73 | **FA-1 with no agent name.** Where the sheet carries no agent name (R-23) the action row names the archetype, and so does the line. |
| R-74 | **FA-2's "in view".** The observer's `isIntersecting` at threshold 0 — any part of the card, an edge on the view's edge included (review L1-5) — never its ratio. |
| R-75 | **FA-4's time.** Printed on the held battle mount only (the one mount whose price carries its own time; dark while the quote-integrity flag is off, §1.12 Q-5), only while the quote's ET date is today, as `h:mm AM ET`. A quote timed before the open prints its own time (review L2-4: the price shown is that quote's; unreachable while the Battle View's quote-integrity flag is off). |
| R-76 | **FA-5's width.** The window's width, read again on a resize; from 431 to 699 px the strip sits in the modal's box. |
| R-77 | **FA-6's scope.** The whole read's path, the Battle chart included; a mouse is unchanged. On the read's path the crosshair's leaving the bars is never dropped by StockChart's 50 ms throttle, top line or not (review L1-3). |
| R-78 | **FA-8's breakpoint and parts.** The window's width (360 px), only for the full card (a target); the columns 4 px apart; *Below 1:1 at this close.* in the ratio's row. |
| R-79 | **FA-9.** The levels count in the price scale on 1D and 1W only, inside FU-6's margin; the plan lines and their tags still only while the card is shown. |
| R-80 | **FA-3's "SMA on".** Where FX-4 hides marks 1 – 3 (1W with the SMA pill on) the top line is the O/H/L/C row; elsewhere today so far, as before. |

PR B (the viewer's own verdict):

| # | Reading |
|---|---|
| R-81 | **The ask under the levels' flag.** Asked whenever either flag reads `'allowlist'` (VW-2), so it is new for the six flag triples where the levels' flag reads `'allowlist'` and the sheet's does not (the report §3.2). The answer feeds only the levels card there; the shell outside a battle still follows the sheet's flag. |
| R-82 | **A failed ask is kept like a no** for that uid while the page lives — no retry (OB-4, VW-2) — so at today's flags it hides the card on every mount until a reload, a sign-out and back, or another player signs in (review L2-2; §1.12 Q-4). |
| R-83 | **A battle whose gate said no** (no sheet context handed) is today's modal whatever the viewer's verdict says: no sheet, no card (review L2-3). |

---

## 8. Questions for the founder (spec §1.12)

- **Q-1 — FA-8's 16 px at 390 (Q-9).** Side by side, the Levels card at 390 is 9.7 px taller than the tallest rule card for a ratio at or above 1:1 (met), but 27.7 px with *Below 1:1 at this close.*, 29.9 px on a battle mount (FA-1's line) and 47.9 px with both (not met; the report §5 has every variant). Nothing overlaps or is cut at 390 or 320. At 390 × 844 the strip's cell is 292 px (browse) or 260 px (battle), set by the room above the action row, so the card's extra height does not show there; at 390 × 664 and 360 × 780 it sets the strip's height. Ways to meet it: *Below 1:1* in smaller type beside the ratio; FA-1's line beside the footer rather than under it; or reading the limit against the strip's room.
- **Q-2 — crowded marks: a square left off (SE-3).** Where no place of its own is left, a mark draws no square (R-68) rather than one whose hairline runs under another mark's square — review L1-1 found that showed square ② joined to square ⑦. On the screenshot's fixture with marks 1, 3 and 7 each within 4 px of mark 2 (2,592 layouts: three states, three zooms, three lit sets), no square fails SE-3 and one is left off in 72, every one where marks 1 and 7 sit on one line. In 400 random crowded scenes (seven marks within 20 or 40 px, three of them on one bar): at 6.2 px a bar 29 and 12 lose a square; pinched to 2.7 px, 115 and 63 (PR A before the review: 39, 13, 117, 42, with a hairline hidden in 96, 51, 181, 145; `main` draws all seven by ignoring whose square is whose). Never a lit mark. The other ways: a joined square counted as its mark's by its hairline alone (ownership relaxed), or a second hairline style for a crowd.
- **Q-3 — FA-1's name on a stock the agent does not hold.** On the Battle View, the opponent's stock (tapped on its half of the row), a bench stock or a chat ticker opens the same battle mount; the line names the player's agent — *Not Juno's plan. Juno sets its own exits.* — as the action row does (*Ask Juno*), while the sheet's stance says it is not held. Built as FA-1 says (review L2-1); the other way is the line only on the agent's own positions, or naming the side that holds it.
- **Q-4 — a failed verdict (VW-2).** At today's flags a failed ask (a 5xx, a cold start, offline at load) keeps the levels card off every mount until a reload, a sign-out and back, or another player signs in (R-82); before PR B the read's own admission showed it on the Battle View. VW-2 says once per page life, so there is no retry. The other way: ask again on the next modal opened after a failure (not after a no).
- **Q-5 — FA-4's time is dark today.** The held battle mount — the one mount whose price carries its own time (Phase 0 point 5) — renders only on the Battle View's quote-integrity path (`SHADOW_CPU_QUOTE_INTEGRITY_ENABLED`, `false`). At today's flags a battle position opens the Battle View's other mount, whose price carries no time, so no player sees the time yet (review L2-4). Built and tested as FA-4 says, on the held mount; it shows when that flag is on. The other way is a time for the other mount's price, which nothing hands it today.

---

## 9. Checks

The table's checks ran on each PR's head, each in a fresh worktree of its commit, against `main` at `01825bcc` (fetched again before the push: unmoved). PR B's pushed head is one commit past `e7952532`: it fills the report's §9 (these checks), and nothing else.

| Check | PR A at `58bb5374` | PR B at `e7952532` |
|---|---|---|
| Full suite on Linux (WSL Ubuntu, Node 20.20.2, `TZ=UTC`, 8 workers) | exit 0: 1,785 files (1,769 passed, 16 skipped); 42,700 rows (42,471 passed, 229 skipped) | exit 0: 1,786 files (1,770 passed, 16 skipped); 42,733 rows (42,504 passed, 229 skipped) |
| The lint gate (`eslint . --config eslint.gate.config.js --max-warnings 0`) | exit 0 | exit 0 |
| The build (`vite build`) | exit 0 | exit 0 |

- **On Windows, during the review fixes:** `src/components/Research` and the modal's own tests, 4 workers, `TZ=UTC`: A 2,526 passed (31 skipped), B 2,559 passed (31 skipped).
- **Windows-only reds:** `shadowCpuQuoteIntegrityFlags.test.js` and `AgentBattleScreen.controller.test.jsx` read a CRLF checkout on Windows; both pass on Linux (10 and 18 rows).
- **Not run:** the rules suite (`test:rules`), because neither PR touches `firestore.rules`, `api/` or any store. No provider call and no model call anywhere.
- **The real browser:** headless Edge at five sizes on PR A's merged head `7f3d88ce` (the report's §5; screenshots in PR A).

---

## 10. Live checklist (founder, on a phone, after A and B merge and deploy)

Start from the same screen as the screenshot: DIS's research, Chart view.

1. **The chart opens on recent bars.** About 50 candles fill the plot, not 120 squeezed ones; the price scale has no red *0* tag.
2. **The tag follows the header.** The last-price tag is green when the header shows ▲, red on ▼ — even when today's candle is the other colour.
3. **Squares at their ticks.** Every numbered square touches its tick or has a thin line to it; ③ sits by its own tick, not mark ②'s. Swipe the strip: the shown card's marks stay full, the rest fade.
4. **Pinch out and back.** The squares stay with their ticks at every zoom.
5. **Press, drag, lift.** Holding shows that bar's O/H/L/C on the top line; lifting brings *Today so far …* back.
6. **The Levels card.** Swipe to it (where the setup has levels): Stop and Target side by side; the candles do not jump as you step onto or off it. From a battle, open your agent's stock: the card adds *Not {Agent}'s plan. {Agent} sets its own exits.* (open a second time if the first modal opened before the verdict landed, VW-3).
