# The measured read on the Chart view — spec of record V1.5

**Status:** spec of record, as built. **V1** (Claude Code, 18 Nov 2026): the read, its marks, the sheet, the unadjusted candles. **V1.1** (Claude Code, 19 Nov 2026): the checks on the page under a pinned chart, the Chart view first, today so far, the founder's wording rulings and three mark-drawing fixes. **V1.2** (Claude Code, 2 Dec 2026): the founder's answers to the 19 Nov report, the Chart view's follow-up (FU-1 – FU-7) and the new modal outside a battle for the cockpit allowlist (OB-1 – OB-6). **V1.3** (Claude Code, 3 Dec 2026): the rule strip under a chart of one height (CL-1, CL-2, ST-1 – ST-14; the pinned, resizing chart removed) and the setup's levels (CL-3 – CL-5, LV-1 – LV-11, the rule `pullback-resume-levels/v0.1`), dark behind `CHART_LEVELS_MODE`, then `'allowlist'`. **V1.4** (Claude Code, 4 Dec 2026): marks you can see — the chart opens on its last bars, the unlit marks recede, each numbered square sits at its own tick, no helper series on the price scale, the last-price tag follows the day (SE-1 – SE-5, §17); the founder's answers to the 3 Dec report (FA-1 – FA-9, §17); and `CHART_LEVELS_MODE = 'allowlist'` asks the viewer's own verdict (VW-1 – VW-5, §16.4). **V1.5** (Claude Code, 5 Dec 2026): room for the chart and tags you can trust — the plot takes the strip's spare room, the Read card's header in one line, the Levels card trimmed, today's price tag never covered, one tag for one price, the record-day dots off the marks, a clear bottom edge (NR-1 – NR-5, LT-1, LT-2, §18); no arrow at no change (NR-6), a failed viewer check asked again (VW-6, §16.4) and a list of a session's pullbacks for the founder (PB-1, §18); the founder's answers to the 4 Dec report (§1.10).

**Basis:** the build prompt *The measured read on the Chart view* of 18 Nov 2026, the build prompt *The checks on the page, the Chart view first* of 19 Nov 2026 and the build prompt *The Chart view's follow-up, and the new modal outside a battle for the allowlist* of 2 Dec 2026 (the AssetResearch planning chat); the build prompt *The rule strip, and the setup's levels* of 3 Dec 2026 (the same chat), with Claude Design round 7 (`docs/design/research-modal/Research Modal - Round 7 (standalone).html`) as amended by R7-1 – R7-6, the founder's rulings CL-1 – CL-6 and the answers to the 2 Dec report (§1.7), and the archetype chat's levels rule `pullback-resume-levels/v0.1` (§16.1); Claude Design round 6 (`docs/design/research-modal/Research Modal - Round 6 (standalone).html`), the design of record except where CP-1 replaces its screen B; the spec of record `docs/specs/CHART_EVIDENCE_SPEC_V1.md` (the read route); the founder's rulings ACX-1 – ACX-7 (15 Nov), CR-1 – CR-10 (18 Nov) and CP-1 – CP-6 with the answers to the 18 Nov report (19 Nov), and the answers to the 19 Nov report (2 Dec, §1.5); the build prompt *Marks you can see, and the strip's follow-up* of 4 Dec 2026 (the same chat), with the founder's DIS phone screenshot and the answers to the 3 Dec report (§1.10); the build prompt *Room for the chart, and tags you can trust* of 5 Dec 2026 (the same chat), with the founder's META phone screenshots, the rulings on the 4 Dec report and the two rulings asked in its Phase 0 (§1.10). **Built on:** V1 `main` at `2e069d42` (#1086); V1.1 `main` at `eb34d2fd` (#1095); V1.2 `main` at `d4af2731` (#1145). V1.3: checked against `main` at `87820c0e` (#1152). V1.4: checked against `main` at `f7084ca5`, then `01825bcc` merged in. V1.5: checked against `main` at `7aef303f`, then `f0dd1f70` merged in. **Reports:** `docs/audits/20261118_BUILD_CHART_READ.md` (V1), `docs/audits/20261119_BUILD_CHART_READ_ON_THE_PAGE.md` (V1.1), `docs/audits/20261202_BUILD_CHART_FOLLOW_UP.md` (V1.2). `docs/audits/20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS.md` (V1.3). `docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE.md` (V1.4). `docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS.md` (V1.5).

**V1 — three PRs, each with `main` as its base, merged in order A → B → C:**

| PR | Branch | Holds | Flag |
|---|---|---|---|
| A | `claude/chart-read-engine` | the route's `previous`, the marks table, the wording, the change table (pure), their tests | `CHART_READ_MODE = 'off'` |
| B | `claude/chart-read-surface` (contains A) | the read, the marks on the chart, the Rule chip, the sheet, the unadjusted candles, this spec, the report, the round 6 file | `'off'` |
| C | `claude/chart-read-allowlist` (contains B) | `CHART_READ_MODE = 'allowlist'` and its pin, one commit | `'allowlist'` |

**V1.1 — two PRs, each with `main` as its base, merged A then B (no flag changes value):**

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-read-fixes` | FX-1 – FX-4, FX-6, FX-8, FX-10 and their tests (FX-9 held: §1.4) |
| B | `claude/chart-read-on-the-page` (contains A) | CP-1 (the checks on the page), CP-2 (the Chart view first), CP-3 (today so far), this spec, the report |

### What V1.1 changes, in one list

- **The sheet goes (CP-1).** The checks are a section of the page under the read; the chart is pinned at the top of the Chart view with two heights (§6). No dialog, no focus trap, no Escape of its own; the read opens nothing.
- **The Chart view first (CP-2).** A stock opens on the Chart view at 1D where the shell is on and the read is not `'off'` (§13).
- **Today so far (CP-3).** One line comparing the header's price with the record's marks (§5.1).
- **Wording (FX-1, FX-2, FX-3, FX-6).** The change table's first row, the not-in-an-uptrend second line, three phrases on days without a session, three other-reading lines (§5, §6).
- **Marks (FX-4, FX-8, PG-3).** 1W with SMA on drops marks 1 – 3; squares never under a line, beside their own mark, inside the pane; lit labels stacked with leaders (§4).
- **Two older faults at 320 px (FX-10).** The battle mount's control bar wraps; the OHLC row stops before the price scale (§7.1).

**V1.2 — two PRs, each with `main` as its base, merged A then B (no flag changes value):**

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-read-follow-up` | FU-1 (FX-9 as built, and its 1W twin), FU-2 – FU-7 and R-27 – R-28, their tests; Phase 0's findings in its description |
| B | `claude/research-modal-outside-a-battle` (contains A) | OB-1 – OB-6 (the viewer's verdict, its route, the modal's gate), this spec, the report, the screenshots |

### What V1.2 changes, in one list

- **Today's candle is the market's (FU-1).** The live 1D candle is dated by the ET session (FX-9, held in V1.1, shipped as built); the live 1W candle is the market's week, not the device's (§7.2). For everyone.
- **Today so far prints the price of marks 5 and 6 (FU-2, §5.1).**
- **The Battle chart's checks are plain text (FU-3, §6).** No hint; no tap, focus or lit state.
- **The whole headline on open (FU-4, §6).** The plot yields the read's measured headline, never under 220 px.
- **The compact chart gives the marks room (FU-5, §6).** No volume; the last 30 sessions (1D) or 12 weeks (1W); the scale fits them and the marks; the player's range and the volume come back at full height.
- **No mark under the OHLC row or the note (FU-6, §4).** After a pan too (review L2-1).
- **The placeholders take the measured control row of the chart they stand in for (FU-7, §6; R-32).**
- **A rebuilt chart keeps the range it meant (R-27, R-28).** On the read's path, unless the player moved it.
- **While a change of timeframe waits for its bars, the bars in between are fitted (R-36),** as on `main`.
- **The new modal outside a battle, for the allowlist (OB-1 – OB-6, §14).** Under `RESEARCH_MODAL_SHEET_MODE = 'allowlist'`, a player the cockpit allowlist names sees, on every mount outside a battle, exactly what `'on'` shows it. Everyone else sees today's modal.

**V1.3 — three PRs, each with `main` as its base, merged A → B → C (B contains A's commits, C contains B's):**

| PR | Branch | Holds | Flag |
|---|---|---|---|
| A | `claude/chart-rule-strip` | ST-1 – ST-14 (the rule strip on phones, the rules column on wide screens), the pinned, resizing chart removed (§2 point 1 of the build prompt), the round 7 file; Phase 0's findings in its description | — |
| B | `claude/chart-setup-levels` (contains A) | LV-1 – LV-11 and §5's rule `pullback-resume-levels/v0.1` (`setupLevels.js`), dark; this spec, the report, the screenshots | `CHART_LEVELS_MODE = 'off'` |
| C | `claude/chart-setup-levels-allowlist` (contains B) | `CHART_LEVELS_MODE = 'allowlist'` and its pin, one commit | `'allowlist'` |

### What V1.3 changes, in one list

- **The chart never resizes from scrolling (CL-1, ST-1).** On a phone, on the read's path, the plot is one height, 240 px (`PHONE_PLOT_H`); a wide screen keeps the shell's. The pinned chart, its two heights, the scroll driver, the headline measure (FU-4), the compact chart (FU-5) and the placeholders' measured control row (FU-7) are removed with their tests; R-27 – R-30 and R-36 fall away (§1.7).
- **The rules are a strip under the chart, one card at a time (CL-2, ST-2 – ST-8, §15).** The read card, one card per rule, the not-read card outside an uptrend, and the setup's levels where they exist; tabs per group; a swipe, an edge or a tab moves it; the shown card lights its own marks.
- **The plot's top line (R7-3, ST-9).** At rest, today so far in its short form; while the chart is touched, the bar's O/H/L/C. *Prices unadjusted* moves to the read card's eyebrow.
- **In a battle (R7-5, ST-11).** On 1D and 1W the record-day chips fold into the Battle pill as a count; on the Battle chart the cards are plain text and carry no mark numbers (Q-4 of the 2 Dec report).
- **44 px targets on the new modal (Q-2, ST-12).** The control row's chips, the strip's tabs and the Technical section headers.
- **Wide screens (ST-13, screen J).** The rules in a column beside the chart; a tap lights a rule's marks.
- **The setup's levels (CL-3 – CL-5, R7-1, R7-2, LV-1 – LV-11, §16).** A stop and a target from the record by §5's rule, with the reward against the risk, as the strip's last card and as plan lines on 1D and 1W while it is shown; dark behind `CHART_LEVELS_MODE`, then `'allowlist'` (PR C).

**V1.4 — two PRs, each with `main` as its base, merged A then B with merge commits (B contains A's commits; no flag changes value):**

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-marks-you-can-see` | SE-1 – SE-5 and FA-1 – FA-9 (§17), their tests; Phase 0's seven findings in its description; the screenshots (`docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE/`) |
| B | `claude/chart-levels-viewer-verdict` (contains A) | VW-1 – VW-5 (§16.4), the table of every read × sheet × levels mode for both viewers; this spec; the report |

### What V1.4 changes, in one list

- **The chart opens on its last bars (SE-1).** The read's 1D and 1W charts open on the last N bars, N = the plot's width ÷ 7, at least 30, never more than exist (§17).
- **Lit marks stand out (SE-2).** While any mark is lit, the unlit ones draw at 40 %.
- **A square at its own tick (SE-3, FA-7).** Each numbered square touches its own tick's end, or sits at the nearest clear place of its own with a hairline to it; never on a plan word's row within 16 px (§4, §17).
- **No helper series on the price scale (SE-4).** The volume series' "0" tag and line go, on every chart, for everyone — the one change that reaches today's modal.
- **The tag's colour follows the day (SE-5).** The last-price tag is the header's ▲ / ▼, not the last candle's.
- **The founder's answers to the 3 Dec report (FA-1 – FA-9).** The agent's line on a battle mount's levels card; the plan in view from any part of the wide card; O/H/L/C on 1W with SMA on; the accepted quote's time on the held battle mount's top line; the rules column from 700 px; the crosshair leaves on lift; the squares off the plan's words; the stop and the target side by side from 360 px; the levels in the price scale on every card (§16, §17).
- **`'allowlist'` is the viewer's own verdict (VW-1 – VW-5, §16.4).** The levels card follows the signed-in viewer's sheet-viewer answer on every mount, asked whenever the sheet's or the levels' flag reads `'allowlist'` — never the read's or the sheet's mode.

**V1.5 — two PRs, each with `main` as its base, merged A then B with merge commits (B contains A's commits; no flag changes value):**

| PR | Branch | Holds |
|---|---|---|
| A | `claude/chart-room-and-tags` | NR-1 – NR-5, LT-1, LT-2 (§18) and their tests; Phase 0's seven findings in its description; the screenshots (`docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS/`) |
| B | `claude/chart-zero-day-and-retry` (contains A) | NR-6 (§18), VW-6 (§16.4), PB-1 (§18) and their tests; this spec; the report |

### What V1.5 changes, in one list

- **The chart takes the strip's spare room (NR-1).** On a phone the strip is as tall as its tallest card, and the plot takes the rest of the view above the action row: 240 – 400 px, set once per open.
- **The Read card's header is one line (NR-2):** *Daily · unadjusted · {day} close*. No card stretches to its cell.
- **The Levels card trimmed (LT-1).** *Below 1:1 at this close.* in the ratio's row, in the note's smaller type; FA-1's line in the footer's row.
- **Today's price tag is never covered (NR-3),** on any card, plan or none; **one tag where the target is mark ⑤ to the cent (LT-2).**
- **The record-day dots keep off the marks (NR-4),** and **the 20-day stub's words keep off the open pin's caption (NR-5).**
- **No arrow at no change (NR-6).** Where the day's change prints 0.00 %, the shell's header shows no ▲ or ▼ and the read's last-price tag is the scale's grey.
- **A failed viewer check is asked again (VW-6),** by the next modal opened; a no is kept.
- **A list of a session's pullbacks, for the founder (PB-1):** a read-only script the founder runs.

---

## 1. Rulings adopted

| # | Ruling |
|---|---|
| CR-1 | The design of record is round 6, screens A – F and H, with the changes below. Screen G (the Ask's answer) is a later build. **V1.1:** screen B (the sheet) is replaced by CP-1. |
| CR-2 | Each mark number names exactly one value, from a fixed table per rule set (§4). The same number means the same thing on every stock. |
| CR-3 | The checks are grouped by purpose, not by passed and failed (§6). The sector rank is context, shown apart from the rule. |
| CR-4 | Marks are short ticks on the record's day, never lines to the chart's edge. With SMA on, the 20-day and 50-day marks sit on the drawn averages (§9: within half a cent). |
| CR-5 | A "Rule" chip joins SMA · S/R · Idea, on by default. It shows and hides the marks. |
| CR-6 | The "what changed" line ships in this build. |
| CR-7 | The 1D candles are unadjusted wherever the read shows (ACX-3), marked once as *prices unadjusted*. |
| CR-8 | The read is named by the playbook's strategy, not by an archetype: eyebrow *Setup check · daily*; the checks' footer *Rule set tf-setup-v1 · built as Trend Follower's setup check*. |
| CR-9 | The read is keyed by rule set and strategy family (`MARK_TABLES`, `RULE_SET_COPY` by `setupVersion`): a second detector adds a table and a wording set and changes no existing one. |
| CR-10 | No archetype line, identity check or plan in this build. |

### 1.1 The founder's rulings of 19 Nov 2026 (V1.1)

| # | Ruling | Built |
|---|---|---|
| CP-1 | **The checks sit on the page under a pinned chart.** The pull-up sheet goes. | Yes (§6) |
| CP-2 | **A stock's modal opens on the Chart view,** once the build confirms what that costs per open. | Yes (§13): a cold-cache Chart open makes 0 more provider requests than an Analysis open |
| CP-3 | **A "today so far" line:** the header's price against the record's marks, never counted as part of the check. | Yes (§5.1) |
| CP-4 | **One checklist for every archetype.** The archetype later sets which strategies lead and adds an "agent's fit" group for its own limits. Never six different checklists. | No — recorded only |
| CP-5 | **A plan card under the checks:** a stop and a target picked from the numbered marks, with planned loss, planned gain and reward against risk; designed first; built on trader v1's own plan check so the numbers come from one place. | No — recorded only |
| CP-6 | **The plan card is proposed to the BaggerBomb revamp chat** as where the player and the agent agree a plan. | No — recorded only |

No placeholder is built for CP-4 – CP-6.

### 1.2 The answers to the 18 Nov report (adopted)

| # | Answer |
|---|---|
| Readings R-1 – R-12 | Approved as built; R-8 (the sheet's room) is replaced by CP-1. |
| Q-1 | Change → FX-1. |
| Q-2 | Change → FX-2. |
| Q-3 | Reword all three → FX-3. |
| Q-4 | On 1W with SMA on, marks 1 – 3 are not drawn → FX-4 (approved by default; the founder may overrule after seeing it). |
| Q-5 | Accepted: the one-time redraw stays (adjusted, then raw when the read lands). Revisit when the read opens to everyone. |
| Q-6 | Two lines approved, three amended → FX-6. |
| Q-7 | Accepted (the intraday copy guard names the one pair *no reading*). |

### 1.3 Readings made where the prompts are silent or the code differs (approve-by-default; the reports list them)

V1 (18 Nov), approved:

| # | Reading |
|---|---|
| R-1 | **The uptrend is two recorded checks, not three.** `regime_stack` chains `[C, SMA_fast] > [SMA_fast, SMA_slow]` and records one result. The three uptrend rows and RD-7's words read each pair from that check's own recorded sides with its own operator (the evaluator's strict comparison, no tolerance); row 1 is the recorded `pullback_close` check (the same sides). The pairs must AND to the recorded result, else the record is not shown (`unshown`). The two downward mirror checks are not rows; they decide `regime: 'downtrend'`, which the second line reflects. |
| R-2 | **The client's gate is the route's answer.** `'allowlist'` and `'on'` make one request on a stock's Chart view; a 404 `chart_read_unavailable` (not admitted) or a 400 (not one of the ranked stocks) is no slot. `'off'` makes no request. |
| R-3 | **RD-7 at equality.** A failed check is worded true at equality too: *closed at its 20-day ({1})*, *the 20-day is level with the 50-day*, *the 50-day is flat over five sessions*. |
| R-4 | **Mark 4 is the `pullback_touch` check's `lhs`**, sitting on the most recent of the three sessions whose low is that value. |
| R-5 | **Mark 3's day** is five sessions before the record's day, counted on the daily series' own dates (the same on 1D and 1W). |
| R-6 | **The candles are unadjusted under every read that shows** (any answer, a quiet state included); after a failed read, or with no slot, they stay today's. |
| R-7 | **The Battle chart's read** keeps its lead, drops its second line and carries round 6 F's note *Daily marks are on 1D and 1W, not on these 30-minute bars.* |
| R-8 | *Replaced by CP-1 (V1.1).* (V1: while the sheet was open the action row gave way and the plot yielded height to about 42 % of the view.) |
| R-9 | **The other pattern's group** reads *not present* in quiet ink in either valid state, unless that pattern is satisfied too. |
| R-10 | **An unknown rule set**: one line, *Measured by rule set {x}; this app can't show that rule's marks yet.*; no marks, no checks. A record whose numbers cannot be worded is one line, *This record can't be shown.* |
| R-11 | **An earlier record the projection cannot read** throws (500), never a null `previous`. A refused `read` still carries its `previous`. |
| R-12 | **Prices print half up from the record's shortest decimal** (`format.js`), never `toFixed`'s binary rounding (141.105 → $141.11). |

V1.1 (19 Nov), approve-by-default (R-17, R-19, R-22 and R-24 – R-26 include the review's fixes):

| # | Reading |
|---|---|
| R-13 | **OV-2's "opened from Battle Research".** The Battle View says so: `sheetContext.openedFromResearch` whenever the row came from the Battle Research surface (a research question's row — state 2, which also carries `research` — the opening's list in state 1, and the reference holding). Those open on Analysis. `sheetContext.rankings` is not read for it: it is a general channel. |
| R-14 | **A late shell appearance is not an open.** `viewOnShellAppear` (a late per-battle verdict, an index or fund → stock) keeps its rule. |
| R-15 | **"At" is equal as printed.** The header's digits (`priceText`) and the mark's cents (`format.js`) are compared exactly as decimal numbers; with a 2-decimal header that is equality to the cent. A mark is compared at its printed cent, never its raw double (a 20-day of 195.605 prints $195.61, and $195.61 in the header is *at* it). |
| R-16 | **Today so far on a behind read and on the Battle chart.** TD-1 does not exclude a behind read: it shows. On the Battle chart (no second line) it sits under the lead. |
| R-17 | **When the chart pins and compacts.** It pins only where the view holds the compact chart (its control row and plot) and at least 160 px of page under it; on a short view (a phone on its side: a 159 px view) it is not pinned — it scrolls away with the page at its full height and never compacts (review L2B-3). Pinned, it compacts when the checks' top edge — where it sits in the page, not where the ease draws it (L2B-5) — reaches the chart's lower edge; full again only back at the top (scrollTop 0). Decided on each scroll and once when the pinned checks first show (L2B-6: a read landing after the player scrolled). The two thresholds are apart so a change never undoes itself, and scroll anchoring is off while pinned (the browser's anchoring moved the scroll position to the top instead and the chart flipped back: measured in Edge). The chart block's own placeholders (loading, error, Battle's) take the plot's height at the time (L2B-2). |
| R-18 | **The motion.** The chart changes height at once (one rebuild); the page under it eases into place by the difference (`smooth`, a transform; reduced motion: `instant`). |
| R-19 | **FX-8's squares.** Every square is drawn after every line, so no line is ever drawn across a number. A square goes beside its own mark — each end at its own height, each end a square above and below, one or two squares further out — clear of every square and every other mark's line; else the nearest of those clear of every square (another mark's line then passes under it); only when all of those hold a square, further along its own side at its own height. A square never sits on another square (with no room left, none is drawn), and never leaves the pane. A mark whose own strokes are all off the pane — panned or zoomed away, or off the price scale — draws no square and is never pulled in (review L2B-1). In the compact chart, where all seven marks can share a few dollars, a square can sit over another mark's tick, and one or two can sit a few squares out along their own height. |
| R-20 | **FX-8's labels.** Lit labels closer than a label's height are stacked a full label apart, centred on their prices and kept inside the pane, at fixed coordinates (the library's own stacking moved a label's tick off its price); a moved label gets a short leader from its own price to it. |
| R-21 | **FX-10.** The OHLC row is bounded by the price scale's width as the library measures it (after each layout, resize and visible-range change), plus 8 px, and wraps; a chart that cannot be measured leaves the row as it was. The control bar wraps wherever it carries the Battle pill. |
| R-22 | **Focus order without a layer.** Each check row keeps a scroll margin equal to the pinned chart block's measured height plus 8 px; and any element under the pinned chart that keyboard focus reaches (a record-day chip, the Technical content, a check) is scrolled out from under it (review L2B-4) — keyboard focus only (`:focus-visible`), so a tap still scrolls nothing (PG-4). The chart's own controls focus without moving the page. |
| R-23 | **The Rule chip in the compact state** reads pressed and is disabled (every mark shows): the V1 rule L3-7 for the open sheet, carried over. |
| R-24 | **Today so far needs a header printed to the cent** (review L1-3): under $1 the header prints four places and "at" could not mean equal to the cent, so the line does not show. (Unreachable today: the read route admits only the ranked large caps.) |
| R-25 | **FX-4's note** shows only once the weekly bars are drawn: while 1W loads, the daily bars and their averages are still on screen (review L1-6). |
| R-26 | **The page's markup when the read is asked for but not shown** (not admitted, not ranked, loading, failed): the chart and the page under it each sit in one neutral wrapper with the scroll and focus handlers, so nothing remounts when the read lands; with `CHART_READ_MODE` `'off'`, today's markup exactly (review L2B-7). |

### 1.4 Held for a ruling

**FX-9 — today's candle dated by the market's day.** *Ruled 2 Dec (Q-1): shipped as built — FU-1 (§7.2).* V1.1 held it because the ET session date changes candles for devices in US time zones west of New York each night between midnight ET and the device's midnight (Central 1 h, Mountain 2 h, Pacific 3 h, Alaska 4 h, Hawaii 5 h; Friday evening drops Friday's patch).

**V1.2 — the first open's loading box on a battle mount (FU-7).** The chart block's loading and error boxes show only before a stock's first bars land (the first open, a new stock). The box is the plot and today's 44 px row; the chart that replaces it measures its own row as it lands, and the plot gives way to it. On a browse mount the box is the chart's height (498 → 498 px at 390 × 844, 417 → 417 at 1280 × 800; 273 → 277 at 320 × 640, where the plot sits on its 220 px floor). On a battle mount the record-day chips arrive with the bars and the headline grows by their height, so the plot gives way to it (FU-4): 510 → 466 px at 390 × 844, 429 → 385 at 1280 × 800, 285 → 311 at 320 × 640. Built as that; the other way is to hold the chips' room while the bars load. The report's question Q-1.

**V1.2 — the new modal open across a change of account (OB-4; review L1-1).** A modal opened by an allowlisted player stays as it opened (R-34) when another tab signs this browser into another account (Firebase hands the new account to every tab). It shows only what the first account already had on screen: every request it makes after that carries the new account's token, and the read route refuses an account off the list, so nothing new loads into it. Built as OB-4 says; the other way is to close it back to today's modal when the signed-in account changes. The report's question Q-3.

**V1.2 — mark-number squares on the Battle chart's rows (FU-3; review L2-4).** On the Battle chart the check rows are plain text (FU-3), but each still shows its marks' number squares, though the Battle chart draws no marks (only the 20-day stub). The same on `main`. Kept as built (the numbers match the 1D chart one tap away); the other way is to hide them on Battle. The report's question Q-4.

### 1.5 The answers to the 19 Nov report (adopted 2 Dec 2026, V1.2)

| # | Answer | Built |
|---|---|---|
| R-13 – R-26 | **Approved as built.** | — |
| Q-1 | **Ship the candle-date fix as built.** | FU-1 (§7.2) |
| Q-2 | **Keep the clause and print the mark's price in it.** | FU-2 (§5.1) |
| Q-3 | **On the Battle chart, no hint and no lit rows.** | FU-3 (§6) |
| Q-4 | **The 160 px rule is approved.** | R-17, unchanged |
| Q-5 | **Accepted, with FU-5.** | FU-5 (§6) |
| Q-6 | **Approved.** Every row opened from Battle Research opens on Analysis. | R-13, unchanged |
| Q-7 | **Fix it on the read's path.** | FU-6 (§4) |

New in V1.2: FU-4 and FU-5 (§6), and OB-1 – OB-6 (§14).

### 1.6 Readings made in V1.2 (approve-by-default; the report lists them)

| # | Reading |
|---|---|
| R-27 | **A rebuilt chart keeps the range it meant (the read's path).** Each build records the range it set: fitted (an open, a change of timeframe), restored (a same-timeframe rebuild, back from compact) or the compact range. The next rebuild keeps that, unless the player touched this chart in between (a pointer, mouse, touch or wheel on it): then it keeps the range they left. Before, the library's provisional range from before its first layout was saved and restored, so a chart rebuilt as the read's headline landed showed a range it never meant. Off the read's path the save is today's. |
| R-28 | **A change of timeframe and the compact chart.** A change of timeframe while compact shows the new timeframe's last bars (30 sessions, 12 weeks). Back at full height after it, the chart is fitted, because the range the player kept belonged to the other timeframe. A change at full height fits, as before. |
| R-29 | **FU-4 applies where the read's headline is shown and measured.** Loading, a hidden read (not admitted, not ranked), a failed read and every view without the read keep today's plot height; so does 💣. jsdom never measures (its rows read today's height); the browser rows measure it. |
| R-30 | **FU-5 on the Battle chart.** A compact Battle chart draws no volume either: FU-5 names the compact chart, not a timeframe. Its range stays the Battle bars' own; the 30-session and 12-week ranges are 1D's and 1W's. |
| R-31 | **FU-3: Battle clears a lit check.** A row lit on 1D or 1W is cleared when the Battle pill shows (the Battle chart has no lit state); back on 1D or 1W, nothing is lit. |
| R-32 | **FU-7 uses the measure where one exists** (revised after review L2-2). The placeholders take the control row of the chart they stand in for, as last measured on the read's path — one measure for 1D and 1W (the Rule chip's 56 px, a wrapped battle bar), one for the Battle chart (no Rule chip; it wraps at another width). Before that chart's first measure (the first open, §1.4), and off the read's path, today's 44 px — and the plot above the placeholder takes the same row, so at full height a placeholder is the height of the chart that replaces it. |
| R-33 | **A battle mount (OB-2) is one of the agent Battle View's three mounts** (`AgentBattleScreen.jsx`, A1 – A3 of the report's table), marked `agentBattleMount`. They keep their battle's own verdict at every value. Every other mount is outside a battle and follows the viewer's verdict, as `'on'` would — the v1 Film Room's and the League's included, though they show a game. |
| R-34 | **The viewer's verdict is read once per modal, when it opens** (OB-4). A modal opened before the answer lands is today's modal for that open; a sign-out while one is open leaves it as it opened. |
| R-36 | **The bars in between a change of timeframe** (review L2-3). For a moment after a switch the hook still holds the previous timeframe's bars (1W over 52 daily bars). The compact chart's last-bars range is for the timeframe's own bars only (`barsMatchTimeframe`: a median gap of 4 days or less is 1D, 5 or more is 1W): the bars in between are fitted, as on `main`, and the bars that land get their own last 30 sessions or 12 weeks. A change of timeframe drops the kept full-height range whatever the bars (R-28). |

### 1.7 The founder's rulings of 3 Dec 2026 (V1.3, adopted)

| # | Ruling | Built |
|---|---|---|
| Q-1 – Q-4 of the 2 Dec report | Q-1 leave (§1.4, the first open's loading box: moot — the measured placeholders went with the compact chart). Q-2 fix the small controls on the new modal only. Q-3 keep (OB-4 as built). Q-4 hide the mark numbers on the Battle chart's rows. | Q-2 → ST-12; Q-4 → ST-11 (§15) |
| R-27 – R-34, R-36 | Approved. R-27 – R-30 and R-36 fall away with the compact chart. | R-31 – R-34 unchanged; R-42 |
| CL-1 | **The chart never resizes from scrolling.** | ST-1 (§15) |
| CL-2 | **The rules are a one-at-a-time strip under the chart.** Round 7's screen B on phones, screen J on wide screens. Screen G is not built. | ST-2 – ST-8, ST-13 (§15) |
| CL-3 | **One plan drawing,** fed by whichever plan exists: the setup's own levels, the Ideas book's stored plan, a battle's plan. Only the first is built here. | LV-9 (§16) |
| CL-4 | **The setup's levels show only when the pattern is present,** labelled as the strategy's levels and not a recommendation. | LV-2, LV-4 (§16) |
| CL-5 | **The levels rule comes from the archetype chat.** | §16.1 |
| CL-6 | The small-controls fix and the Battle rows ride this build. | ST-11, ST-12 |
| R7-1 | **The Levels card gets the room it needs on a phone,** and carries *the shape of the bet, not a recommendation*. | LV-4, LV-8 |
| R7-2 | **Reward against risk is shown from the record's close, and from today's price so far** when that line shows. | LV-4, LV-5 |
| R7-3 | **The plot's top line** shows "today so far" at rest and the candle's O/H/L/C while the chart is being touched. *Unadjusted* moves to the Read card's eyebrow. | ST-9 |
| R7-4 | **"Today so far" prints a time only where the app holds one** for that price. | ST-9 — no mount holds one (R-43) |
| R7-5 | **In a battle, on 1D and 1W, the record-day chips fold into the Battle pill** as a count. On the Battle chart they stay as chips. | ST-11 |
| R7-6 | **The built wording stays:** *Not in an uptrend —*, never *by Trend Follower's rule* (CR-8). | Unchanged |

The design of record for the strip and the levels is round 7 (`docs/design/research-modal/Research Modal - Round 7 (standalone).html`), screens B, D, E, I and J, as amended by R7-1 – R7-6 and the build prompt; its own samples and numbers are samples. CR-10 and CP-5 (*no plan in this build*; *a plan card … designed first*) give way to CL-3 – CL-5 for the setup's levels only.

### 1.8 Readings made in V1.3 (approve-by-default; the report lists them)

PR A (the strip):

| # | Reading |
|---|---|
| R-37 | **The one height's scope.** The 240 px plot applies wherever the read's path is admitted on a phone — a shown read, a quiet state and a failed read alike — so nothing jumps when the read lands; a wide screen keeps the shell's height; a player the read does not admit sees today's chart. |
| R-38 | **Admission is kept for the modal's life** (review RS2-6, RS3-6). Once the read route admitted the player, a later refusal for another reason (a 429, a network failure, another stock) keeps the strip's layout; a stock the game does not rank (400) keeps the 240 px plot with no strip. Under `'allowlist'` a 5xx before the route's admission check never counts as admission (RS3-4); under `'on'` everyone is admitted. |
| R-39 | **An edge whose neighbour has no number** (review RS1-7) names it in a word: *Read* for the read card, *More* for the not-read card. |
| R-40 | **The Battle pill keeps its count on the Battle chart** (review RS1-9): *Battle · n* everywhere on a battle mount with records; the chips show only on the Battle chart (R7-5). |
| R-41 | **The not-read card's three tabs** (review RS1-6): outside an uptrend the Pullback, Stretch and Breakout tabs all go to the one not-read card; the tab just tapped stays marked while that card shows; an edge or a swipe onto it marks the first. |
| R-42 | **The range after a rebuild** (review RS1-2, RS3-2). With R-27, R-28 and R-36 gone, a change of timeframe fits the bars and a same-timeframe rebuild restores the range saved as the chart was taken down — `main`'s behaviour before V1.2 (V1.3's plan room, R-55, adds one condition). |
| R-43 | *V1.4: replaced by FA-4 (§17).* **No time on the top line** (R7-4; the build prompt's Phase 0, point 5). The modal holds no observed time for the header's price on any mount: browse prices and fetched prices carry none; on a battle mount the Battle View holds its accepted quote's `marketTimeMs` but does not hand it to the modal. So ST-9 prints no time anywhere (the report's question Q-5). |
| R-44 | *V1.4: replaced by FA-5 (§17).* **The wide breakpoint** is the shell's own `useIsMobile()` (≤ 430 px a phone); above it the rules column beside the chart, `minmax(240px, 34%)` wide. |
| R-45 | **The focus ring** (review RS2-8). The strip's tabs and edges, the read path's control chips and the back bar reset their look with `all: unset`; each gets the browser's own focus ring back (`outline: revert`). |
| R-46 | **ST-12 on the read's path only.** The 44 px targets apply where the new modal's read path is admitted; today's modal and every mount off the list keep their controls exactly. |

PR B (the setup's levels):

| # | Reading |
|---|---|
| R-47 | **The plan's look** (LV-9 is silent on it). The target line in the app's positive token and the stop line in its negative token, solid 1.6 px, from an 8 px cap on the record's day to the right edge; *Target* above its line and *Stop* below its own, at the right end; the band in two parts — the close to the target in the target's colour, the close to the stop in the stop's — at 12 %; each line's tag on the price scale in its own colour on an opaque ground — the colour at 22 % over the paper, so the scale's own numbers never show through (review LB1-1, LB2-3). Never dashed: the idea line is dashed red, 💣's rungs dashed gold. |
| R-48 | **LV-6 draws the stop alone** — its line, word and tag — and no band (there is no target to bound it). |
| R-49 | **One rounding per number** (§5, "round only for display"). The risk, the reward, their shares of the close and the ratio are §5's full-precision values, each rounded once for print, so the printed risk can be a cent off the printed close minus the printed stop. |
| R-50 | **"Below 1:1 at this close." follows the ratio as printed:** 0.95 prints *1.0* and has no line, so the line never disagrees with the number beside it (BUILD_RULES §9). |
| R-51 | **LV-5 compares what the screen prints.** The header's price as the header prints it against the card's printed stop and target, to the cent (R-15's rule): at or below the stop, at or above the target. Between them the ratio is (Target − price) ÷ (price − Stop) on §5's unrounded levels and the header's printed price. It shows only where today so far shows (TD-1). |
| R-52 | **The Battle chart** shows the levels card as plain text — no ④ / ⑤ cites (ST-11's plain cards, Q-4) — and draws nothing for it, with no plan room. |
| R-53 | *V1.4: replaced by FA-2 (§16.2).* **"In view" on a wide screen (LV-10)** is at least half the card visible in the Chart view (an `IntersectionObserver` at 0.5); a browser without one draws the plan while the card exists. |
| R-54 | *V1.4: replaced by VW-1 (§16.4).* **`'allowlist'` (LV-1).** The card needs the read shown and the viewer on the cockpit allowlist. Under `CHART_READ_MODE = 'allowlist'` the read route admits only the list's players, so a shown read is the list's yes; under `'on'` the viewer's verdict (OB-4) decides. `'on'` needs the read shown only. |
| R-55 | **The plan's room** (review LV2-1). Fitted to the bars, the plan lines from the record's day to the right edge were a 6 – 11 px stub. While the levels exist, on 1D and 1W, the chart is built with room past its last bar for the plan's words (52 px, `planRoomPx`; the library's `rightOffsetPixels`) — on every card alike, so a step of the strip never moves the range. Where the range sits against the bars decides what the room does to it (review LB2-5), on a rebuild with a different room and when a chart already built is handed the room as the read lands: a range that shows every bar is fitted again with the room; one the player moved back from the latest bars is put back exactly; one at the latest bars keeps its zoom, the last bar given the room. Never on the Battle chart or 💣's. |
| R-56 | **Labels around today's price** (review LV2-2). While a plan is drawn, today's price label and the chart's own price-scale labels (S/R, a tapped level, the sheet's lines) stay where they are; the marks' and the plan's tags stack around them, so a tag never pushes a mark's label onto today's. The stacks are laid in the gaps between those fixed labels and the pane's edges, in order, with the least total movement, so a tag never leaves the pane and never covers a second fixed label (review LB2-4); a run that fits no gap is laid as if nothing were fixed. The volume's last-value label is not among the fixed ones (R-64). |
| R-57 | **The one place a stop sits beside a price** (RD-13, BC-5, SB-8). The levels card and its plan lines are the founder's exception (CL-3 – CL-5, LV-4): the strategy's levels from §5, labelled as such. Everything else on the Chart view keeps RD-13 — the read's lines, the checks, the marks (a mark never carries *stop* or *target*), today so far. |

PR B's review (§4.2 of the report):

| # | Reading |
|---|---|
| R-58 | **The plan's words keep off the chart's own lines** (review LB2-2). Where a word's place above or below its line's right end has a line the chart draws across the pane under it, or between it and its own line — S/R while on, a tapped level, today's price line, each price line drawn (the idea's while its pill is on) — the word takes the first place with none: its other side, centred on its own line, then a word's height further out either side; inside the pane, off the other plan line and the other word. A line of the chart's within 3 px of the plan line reads as one with it (`SAME_LINE`). Where no place is clear the word sits centred on its own line, which runs into it, and its box can cover the right ends of lines within half a word's height: on the battle fixture at 390 × 844, *Stop* covers the ends of the two lines 4.6 and 5.8 px from its own (Q-13); at 1280 × 800 the centred word is clear (the report's browser section). |
| R-59 | **A numbered square keeps off the plan's lines** (review LB1-3). A square's places are tried clear of everything; then clear of the squares and the plan's strokes (a mark's own lines may pass under it); only then over a line. With no plan the order is V1.2's. |
| R-60 | **L3 is mark ④'s own low** (review LB1-4). The levels need `pullbackLows` to be exactly three sessions, the newest the record's own session, and their lowest to equal the `pullback_touch` check's value — the low mark ④ prints. The store's evaluator always writes them so; a record that does not gets LV-7's line, and the read itself is unchanged. |
| R-61 | **A plan word only with its line in the pane** (review LB2-10). With the price scale dragged so a plan line leaves the pane, its word goes too, never pulled in alone; a moved tag's leader is drawn before the words, so a word's paper box covers it. |
| R-62 | **The wide card's reading order** (review LB2-9). On a wide screen the levels card sits under the chart (screen J), so in the page's order it comes before the rules column. It has nothing focusable, so the keyboard's order is unchanged; a screen reader hears it before the read. |
| R-63 | **Long prices** (review LB2-7). Every row of the card wraps (no `nowrap`; prices have no thousands separator). A five-digit price was not measured in the browser. |
| R-64 | **The volume's last-value label** is not a fixed label for the stacks (R-56). A stop tag in the pane's bottom fifth can sit on it, which takes a zoom; PR A's lit marks share that exposure. |
| R-65 | **A stop under half a cent** (review LB1-6) would print *$0.00*. It needs an average true range about four times the price, which the ranked stocks the read admits do not reach. |

### 1.9 Held for a ruling (V1.3; the report's questions)

- **Q-1 — round 7's proportion bar.** Round 7's Levels card draws the risk and the reward as a bar. Not built: LV-4 lists the card's lines and the bar adds none of them. The other way is to add it under the ratio.
- **Q-2 — the levels card on a battle mount (BC-5, SB-8).** On a battle mount the card shows the setup's stop and target — and on 1D and 1W its plan lines, beside the battle's idea line and 💣's rungs — beside a battle in which the agent holds its own position and its own exits (review LB1-5). Built as LV-4 says (the card is labelled as the strategy's, R-57); the other way is no levels card on a battle mount.
- **Q-3 — the wide card below the fold.** At 1280 × 800 the levels card under the chart is 28 – 46 % in view at rest, so the plan lines appear after about 130 – 150 px of scroll (LV-10, R-53). The other way is a lower threshold, or the card beside the chart.
- **Q-4 — 1W with SMA on (review RS1-8).** The top line shows there (ST-9 ties it to TD-1 alone) and can name ① ② while marks 1 – 3 are not drawn (FX-4). The other way is to drop those clauses on 1W with SMA on.
- **Q-5 — the time on the top line (R-43).** The battle mount's accepted quote time is one prop away; handing it would change what the Battle View hands the modal.
- **Q-6 — 431 – 700 px wide (review RS2-9).** Between the phone and the modal's 900 px box, the chart beside a 240 px column is narrow (210 px at 500 × 800). The other way is the phone's strip below some width.
- **Q-7 — a long press (review RS2-2).** The library's crosshair stays after a long press is lifted (its default exit mode), so the top line keeps the bar's O/H/L/C until the next tap. The other way is to set the crosshair to leave on lift.
- **Q-8 — ④ beside *Stop* at 1280 (review LB1-3a).** At 1280 × 800 the plan moves square ④ one step down, onto the *Stop* word's row and below the stop line, about 11 px from the word, so it can read *④ Stop*. A square is never on a word (R-19's rule with the words as obstacles). The other way is a wider keep-off around the words, or the place above first.
- **Q-9 — the strip's height at 664 (review LB2-6).** The strip is one box as tall as its tallest card (ST-1), so with the levels card every rule card's box grows (390 × 664: 143.5 → 186 / 210 px) and the scroll to clear a card grows from 25 to 67 / 91 px; at rest nothing is hidden. The other way is a shorter levels card, or a box per card.
- **Q-10 — the price range on a step onto the levels card (review LB2-8).** The chart's autoscale takes the plan in, so where the stop is the lowest price in view (a zoomed 1D, or 1W) the candles move up or down on a step onto or off the card; the time range never moves (R-55). With the Rule chip off PR A already does this for a mark outside the bars in view. The other way is to leave the plan out of the autoscale, so a line can fall off the pane.
- **Q-11 — the runway after PR C (review LB3-2).** Under `'allowlist'` the client takes a shown read under `CHART_READ_MODE = 'allowlist'` as the list's yes (R-54). If the read is later flipped to `'on'` while the levels stay `'allowlist'`, a tab opened before that deploy shows the card to players off the list until it reloads. Built: no change. The other way is to flip the levels to `'on'` no later than the read, or to have `'allowlist'` ask the viewer's own verdict (which brings Q-12).
- **Q-12 — the verdict under the read's `'on'` (review LB3-3).** Under `CHART_READ_MODE = 'on'` and levels `'allowlist'`, the card follows the viewer's verdict, which the modal asks for only while `RESEARCH_MODAL_SHEET_MODE` is `'allowlist'`, and reads once as it opens. With the sheet flag `'on'` no one sees the card, and a modal opened before the verdict arrives shows none. Both fail closed. Is `'allowlist'` meant to depend on the sheet flag?
- **Q-13 — a plan word in a dense band (R-58).** Where lines of the chart's crowd a plan line on both sides, no place beside it is clear, so the word sits centred on its own line and covers the right ends of the lines near it (the battle fixture at 390 × 844: two lines 4.6 and 5.8 px from the stop line). The other way is to leave the word out where no place is clear: the line and its tag on the price scale still show.

### 1.10 The founder's rulings of 4 and 5 Dec 2026 (V1.4 and V1.5, adopted)

**4 Dec 2026 (V1.4):**

| # | Ruling | Built |
|---|---|---|
| R-37 – R-65 | **Approved.** R-43, R-44, R-53 and R-54 give way to FA-4, FA-5, FA-2 and VW-1. | — |
| Q-1 | **No proportion bar.** | — |
| Q-2 | **The levels stay on a battle mount,** with FA-1. | FA-1 (§16.2) |
| Q-3 | **The plan lines while any part of the wide card is in view.** | FA-2 (§16.2) |
| Q-4 | **On 1W with SMA on, the top line is the O/H/L/C row.** | FA-3 (§17) |
| Q-5 | **Hand the accepted quote's time** to the modal; on a battle mount the top line reads *Today so far {price} · {h:mm AM ET} · above ①②*; no other mount prints a time. | FA-4 (§17) |
| Q-6 | **The rules column and the card under the chart from 700 px;** from 431 to 699 px the strip. | FA-5 (§17) |
| Q-7 | **The crosshair leaves on lift.** | FA-6 (§17) |
| Q-8 | **A square never shares a row with a plan word within 16 px;** it tries the far side of its tick first. | FA-7 (§4, §17) |
| Q-9 | **The Levels card's stop and target side by side from 360 px;** at 390 at most 16 px taller than the tallest rule card. | FA-8 (§16.2) — the 16 px not met for three variants (§1.12) |
| Q-10 | **The stop and the target count in the price scale on every card** where the Levels card exists; the plan lines only while it is shown. | FA-9 (§16.3) |
| Q-11, Q-12 | **`'allowlist'` asks the viewer's own verdict.** | VW-1 – VW-5 (§16.4, PR B) |
| Q-13 | **As built.** | R-58, unchanged |
| SE-1 – SE-5 | From the founder's DIS screenshot: the chart opens on its last N bars; unlit marks at about 40 % while any is lit; a square touches its own tick's end or sits at the nearest clear place with a hairline to it; no helper series carries a price-scale label; the last-price tag's colour follows the header's day change. | §4, §17 |

**5 Dec 2026 (V1.5) — on V1.4's questions (§1.12):**

| # | Ruling | Built |
|---|---|---|
| Q-1 | **Trim the Levels card.** | LT-1 (§18) |
| Q-2 | **As built:** in a crowd, a faded mark may lose its square (R-68). A lit mark never does. | R-68, unchanged |
| Q-3 | **As built:** FA-1's line names the player's agent on every battle mount, as the action row does. | R-72, unchanged |
| Q-4 | **Retry after a failed check, never after a no.** It replaces R-82. | VW-6 (§16.4, PR B) |
| Q-5 | **FA-4's time stays dark until `SHADOW_CPU_QUOTE_INTEGRITY_ENABLED` is on.** No time is printed for a price that doesn't carry one. | R-75, unchanged |
| R-66 – R-81, R-83 | **Approved.** | — |
| R-82 | **Replaced by VW-6.** | §16.4 |

**5 Dec 2026 (V1.5) — asked in the build's Phase 0:**

| # | Ruling | Built |
|---|---|---|
| NR-1's stop | Phase 0 found that the read's arrival moves candles the player can already see by up to 318 px (402 × 874: the plot 560 → 240, the price scale re-fitted, the time scale zoomed to the read's recent bars — about 200 px of it sideways, SE-1's, not NR-1's). **Build NR-1 as written;** the arrival's jump is a follow-up (§1.14 Q-1). | NR-1 (§18) |
| NR-4's stop | Where both sides of a dot's bar are taken (Phase 0: below the swing high's bar, mark ④'s tick 2.8 px away), **lift the dot clear above** its bar. Below the bar is still tried first; no dot is dropped. | NR-4 (§18) |

### 1.11 Readings made in V1.4 (approve-by-default; the report lists them — on 5 Dec 2026 R-66 – R-81 and R-83 approved, R-82 replaced by VW-6, §1.10)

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
| R-82 | **Replaced by VW-6** (5 Dec 2026, founder Q-4; §16.4). As it was: **A failed ask is kept like a no** for that uid while the page lives — no retry (OB-4, VW-2) — so at today's flags it hides the card on every mount until a reload, a sign-out and back, or another player signs in (review L2-2; §1.12 Q-4). |
| R-83 | **A battle whose gate said no** (no sheet context handed) is today's modal whatever the viewer's verdict says: no sheet, no card (review L2-3). |

### 1.12 Held for a ruling (V1.4; the report's questions — all five answered on 5 Dec 2026, §1.10)

Answered: Q-1 → LT-1 (§18); Q-2 and Q-3 as built; Q-4 → VW-6 (§16.4); Q-5 stays dark until `SHADOW_CPU_QUOTE_INTEGRITY_ENABLED` is on. The questions as they were asked:

- **Q-1 — FA-8's 16 px at 390 (Q-9).** Side by side, the Levels card at 390 is 9.7 px taller than the tallest rule card for a ratio at or above 1:1 (met), but 27.7 px with *Below 1:1 at this close.*, 29.9 px on a battle mount (FA-1's line) and 47.9 px with both (not met; the report §5 has every variant). Nothing overlaps or is cut at 390 or 320. At 390 × 844 the strip's cell is 292 px (browse) or 260 px (battle), set by the room above the action row, so the card's extra height does not show there; at 390 × 664 and 360 × 780 it sets the strip's height. Ways to meet it: *Below 1:1* in smaller type beside the ratio; FA-1's line beside the footer rather than under it; or reading the limit against the strip's room.
- **Q-2 — crowded marks: a square left off (SE-3).** Where no place of its own is left, a mark draws no square (R-68) rather than one whose hairline runs under another mark's square — review L1-1 found that showed square ② joined to square ⑦. On the screenshot's fixture with marks 1, 3 and 7 each within 4 px of mark 2 (2,592 layouts: three states, three zooms, three lit sets), no square fails SE-3 and one is left off in 72, every one where marks 1 and 7 sit on one line. In 400 random crowded scenes (seven marks within 20 or 40 px, three of them on one bar): at 6.2 px a bar 29 and 12 lose a square; pinched to 2.7 px, 115 and 63 (PR A before the review: 39, 13, 117, 42, with a hairline hidden in 96, 51, 181, 145; `main` draws all seven by ignoring whose square is whose). Never a lit mark. The other ways: a joined square counted as its mark's by its hairline alone (ownership relaxed), or a second hairline style for a crowd.
- **Q-3 — FA-1's name on a stock the agent does not hold.** On the Battle View, the opponent's stock (tapped on its half of the row), a bench stock or a chat ticker opens the same battle mount; the line names the player's agent — *Not Juno's plan. Juno sets its own exits.* — as the action row does (*Ask Juno*), while the sheet's stance says it is not held. Built as FA-1 says (review L2-1); the other way is the line only on the agent's own positions, or naming the side that holds it.
- **Q-4 — a failed verdict (VW-2).** At today's flags a failed ask (a 5xx, a cold start, offline at load) keeps the levels card off every mount until a reload, a sign-out and back, or another player signs in (R-82); before PR B the read's own admission showed it on the Battle View. VW-2 says once per page life, so there is no retry. The other way: ask again on the next modal opened after a failure (not after a no).
- **Q-5 — FA-4's time is dark today.** The held battle mount — the one mount whose price carries its own time (Phase 0 point 5) — renders only on the Battle View's quote-integrity path (`SHADOW_CPU_QUOTE_INTEGRITY_ENABLED`, `false`). At today's flags a battle position opens the Battle View's other mount, whose price carries no time, so no player sees the time yet (review L2-4). Built and tested as FA-4 says, on the held mount; it shows when that flag is on. The other way is a time for the other mount's price, which nothing hands it today.

### 1.13 Readings made in V1.5 (approve-by-default; the report lists them)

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

### 1.14 Held for a ruling (V1.5; the report's questions)

- **Q-1 — the read's arrival (NR-1's ruling).** Where the candles land before the read (the device's cache, or a slow read), the read's arrival still moves them: the plot from the shell's height to NR-1's (402 × 874: 560 → 400; 390 × 844: 534 → 371; 390 × 664: 354 → 240), the price scale re-fitted to the marks, and the time scale zoomed to the read's recent bars (SE-1), about 200 px sideways. NR-1 shrank the plot's part of the jump; the zoom is SE-1's. The other ways: hold the candles until the read answers, or open every admitted chart at the read's height and recent bars before it answers.
- **Q-2 — a dot within 3 px (NR-4).** In two scenes measured, both 1W with the plot at its 240 floor, one of F1D's dots stays above its bar, where the library puts it: at 320 × 640, 1.3 px into mark ⑦'s tick (1.8 px on *Within the stretch limit*'s card, where ⑦ is lit); at 390 × 664, 1.0 px (1.5). At 320 × 640: below the bar, bracket ④ and the ticks of ②, ③ and ⑥ are within 3 px; and a lift has no room, because the two-dot stack's top is already 8 px into the pane's top inset (the library's margin above the bars fits one marker, not a stack of two). At 390 × 664 likewise no place the layout may use clears 3 px; the place that clears most is above the bar. Every other size and timeframe measured clears 3 px (402 × 874, 390 × 844, 430 × 932 and 600 × 800 on 1D and 1W, and 1D at 320 × 640 and 390 × 664: 3.0 px or more; the report §5.4). Built: the place that clears most; no dot dropped. The other ways: a price-scale margin made for a lifted stack (the candles move down a few pixels on that chart), or the dot dropped there.
- **Q-3 — the Levels card at 390 (LT-1, FA-8's 16 px).** LT-1 takes 3.3 px off the full card where the ratio is below 1:1 (171.2 → 167.9) and 10.5 off a battle's card with FA-1's line (191.4 → 180.9). Against the tallest rule card (143.5) they are still +24.4 and +37.4, over FA-8's 16 px; the card at 1:1 or above (+9.7), with no target (−19.6) and unavailable are within it. *Below 1:1 at this close.* does not fit beside the ratio at 390 (the card's text is about 275 px wide and the three need about 305), so it wraps under the ratio, in the ratio's row. Since NR-1 sizes the strip to its tallest card (R-85), what the Levels card is over the rule cards comes off the plot in every open where it can show. Built: LT-1 as written. The other ways: a shorter note (*Below 1:1.*, about 70 px narrower; whether it then fits beside the ratio at 390 is not measured), the levels' cite on one line, or FA-8's limit raised to the battle's card (about 40 px).
- **Q-4 — the price scale steps between cards (found, not changed).** At 390 × 664 on 1D the price scale moves about 3 px (today's tag 162.4 → 165.2 px) on a step from the Read card to a rule card, on `main` too: the lit marks' labels change the scale's fit. Not NR-1's or NR-3's; nothing is covered. The other way is a scale fitted to every card's labels at once.

---

## 2. Phase 0

V1: the report `20261118_BUILD_CHART_READ.md` §2. V1.1: the report `20261119_BUILD_CHART_READ_ON_THE_PAGE.md` §2 (the eight findings, with the cost of a Chart open). V1.2: the report `20261202_BUILD_CHART_FOLLOW_UP.md` §2 (the eight findings, with the table of every mount and what a stock outside the 228 shows). V1.3: the report `20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS.md` §2 (the eight findings, with the measured room on every mount and size). V1.4: PR A's description and the report `20261204_BUILD_CHART_MARKS_YOU_CAN_SEE.md` §2 (the seven findings, from the founder's DIS screenshot). V1.5: PR A's description and the report `20261205_BUILD_CHART_ROOM_AND_TAGS.md` §2 (the seven findings, with the room on every phone size, the candles' move at the read's arrival, and the zero day's source).

---

## 3. The route's addition (V1 PR A) — RD-1 – RD-5

`GET /api/research/setup-read` gains one body key, `previous` (`SETUP_READ_BODY_KEYS`):

```
{ answer, symbol, servedAt, sessionsTried, read, previous }
previous: null | { session, verdict, reason, pattern, regime, patternsSatisfied, checks: [{ id, result }] }
```

- Copied through `projectPreviousRecord` (`api/_utils/setupRead/projection.js`), the projection's own copy, so the same refusals hold. No facts, no prices.
- The session before `read.session` is `sessionBefore()`; null outside the calendar.
- Reads: `read`'s one or two, then one more when `read` is a record: 0 to 3 a call, through the route's single `readSnapshot` call site and the same 60-second cache. Read-only.
- The client read (`setupRead.js`) accepts exactly this body.

Unchanged in V1.1.

---

## 4. The marks (MK-1 – MK-7)

`src/components/Research/ChartRead/marks.js`: one frozen table per rule set.

| # | Id | Value | Drawn as |
|---|---|---|---|
| 1 | `sma_fast` | `facts.SMA_fast` | a tick on the record's day |
| 2 | `sma_slow` | `facts.SMA_slow` | a tick on the record's day |
| 3 | `sma_slow_5ago` | `facts.SMA_slow_5ago` | a tick five sessions before |
| 4 | `touch_low` | the `pullback_touch` check's `lhs` | a bracket under the three sessions, a tick at the low |
| 5 | `swing_high` | `swingHigh.value` at `.date` | a tick at its bar |
| 6 | `swing_low` | `swingLow.value` at `.date` | a tick at its bar |
| 7 | `extension_limit` | the `extension` check's `rhs` | a tick on the record's day |

A mark exists only when its value is finite (MK-1). **Which marks show (MK-3, PG-3, V1.1):** at the chart's full height, the default set for the state — valid · Pullback 1, 4, 5, 6; valid · Breakout 1, 5; not in an uptrend 1, 2, 3; no pattern 1, 4, 5; stretched 1, 7 — with the Rule chip on, none with it off; with the chart compact, every mark that exists (the Rule chip pressed and disabled); and a tapped check's marks always, lit, whatever the chip says (`chartProps.js`). **FX-4:** on 1W with the SMA pill on (the chart draws 20- and 50-WEEK averages), marks 1, 2 and 3 are not drawn, lit or unlit; the checks' head says *On 1W the drawn averages are weekly; marks 1 to 3 are on 1D.*; a row still lists its numbers; SMA off or 1D brings them back (`weeklyAveragesHideMarks`; StockChart reports its SMA pill through `onToggleSMA`). A mark is cited as `tf-setup-v1 · 2026-11-17 · touch_low` (§12). **V1.3 (ST-7):** the default sets, the compact rule and R-23 are gone: the shown card of the strip (or a tapped rule in the wide column) lights its marks; with the Rule chip on every mark that exists is drawn, unlit unless lit; with it off, only the lit ones (§15).

**How they are drawn** (`ruleMarksPrimitive.js`): a lightweight-charts 5 series primitive on the candle series. The library calls its pane view in its own render pass; the view places each mark with `timeToCoordinate` / `priceToCoordinate` at that moment, so the marks stay on their bars through pan, zoom, resize, rotation, price-scale drags and the chart's change of height (measured, the reports' browser sections). Neutral ink, solid, never dashed; a tick seven bars wide centred on its bar; the number in a 13 px square; a lit mark 2.4 px with a filled square and its value on the price scale. **FX-8 (V1.1):** every line and bracket is drawn before every square (no line across a number); each square is placed by R-19; a square and a bracket stay inside the pane (never under the price scale); lit labels closer than a label's height are stacked by R-20 with a leader from each price. Re-attached when the chart rebuilds its series; lit / unlit is `setScene` + `requestUpdate`. 1D and 1W only (`placeMarks.js`); on the Battle chart only the 20-day stub at the right edge, *20-day · daily · {Tue} close* (MK-5). The idea line, 💣's rungs, the entry line and the S/R lines are unchanged; no stop is drawn (MK-6). **V1.3:** while the setup's levels card is shown the same primitive draws its plan lines (§16.3); a mark is never one of them, and no other stop is drawn. **V1.4 (SE-2, SE-3, FA-7; §17):** while any mark is lit the unlit ones draw at 40 %; each square touches its own tick's end or is joined to it by one hairline, in plain sight, never nearer another mark's stroke than its own (R-67 – R-70); never on a plan word's row within 16 px.

**FU-6 (V1.2, Q-7) — no mark under the OHLC row.** Where marks are drawn, the price scale's top margin is at least the lower of the OHLC row's bottom (measured; it wraps on a narrow plot, FX-10) and the *prices unadjusted* note's, plus one square; the series' own margins are kept (`StockChart.jsx`'s `autoscaleInfoProvider`). No square is placed above that height (the primitive's top inset). With no mark drawn, the scale is today's. On the read's path only (`OHLCDisplay`'s opt-in `rowRef`). After review L2-1 the scale takes a mark in while any of its strokes is in view — a tick its bar ± 3.5 bars, the touch its bracket (its sessions ± 0.5) and its low tick (± 1.5) — where before only a mark whose own bar was in view counted; so after a pan no tick is drawn above the scale, under the OHLC row, with its square apart from it (`ruleMarksPrimitive.js` `autoscaleInfo`).

---

## 5. The read (§5)

`chartRead.js` `readLineOf(body, { todayEt, todayIsSession, battle, sessionOpened, headerPrice })`, every word from `chartReadCopy.js`:

| State | When | Lead | Second line |
|---|---|---|---|
| `valid_pullback` | valid · pullback_resume | *Pullback and Resume · present — touched its 20-day ({1}) and closed back above it.* | *Volume isn't part of this pattern; participation is unconfirmed.* |
| `valid_breakout` | valid · breakout | *Trend Breakout · present — closed at or above the 20-session high ({5}) on {x}× average volume.* | — |
| `regime` | invalid · regime | *Not in an uptrend — {the failed checks}.* | **FX-2:** *It changes with {the failed checks as nouns}.* — *a close back above the 20-day*, *the 20-day back above the 50-day*, *the 50-day turning up*, in the checks' order, joined *a, b and c* — then *This is not a downtrend call.* unless `regime` is `downtrend` |
| `no_setup` | invalid · no_setup | *In an uptrend; no entry pattern today.* | *A pullback needs a low at or below the 20-day ({1}). A breakout needs a close at or above {5} on 1.5× average volume.* |
| `extended` | invalid · extended | *{pattern} pattern present, but stretched — the close is more than 2 ATR above the 20-day.* | *The check says wait.* |
| `unknown` | verdict unknown | *Not enough to read — {the missing facts}.* | — (no checks) |
| `refused` | answer refused | **FX-3:** *No read for this stock — {the reason}.* | — (no checks) |
| `absent` | answer absent | *Measured after each close; no read yet for this stock.* | — (no checks) |

The date: *as of Tue Nov 17 close*; behind (**FX-3**): *As of Mon Nov 16 close (the latest close isn't in yet)*. Footnotes: RD-8 *{Tuesday}'s close. Today's session is read after it ends.* on a trading day whose record is not in yet — never while the read is behind (**FX-3**), and replaced by today so far whenever that shows (TD-4); RD-10 *The split check couldn't run on this record.*; on Battle the R-7 note. A failed read: *Couldn't load the setup check* and *Try again* (RD-12). Never *will*, *likely*, *should buy*, *live*, or a stop or a target beside a price (RD-13; `sheetCopy.honesty.test.jsx` scans the copy). **V1.3:** the setup's levels card and its plan are the one exception (R-57, §16).

**What changed** (`changeOf`, CR-6): the first matching row of `CHANGE_TABLE` — **FX-1:** previous `invalid · extended` whose `patternsSatisfied` holds today's valid pattern → *Since {Mon}: back within the stretch limit.* (the two *New since* rows never match that pair); not valid → valid · pullback; not valid → valid · breakout; valid → extended; valid → no_setup; uptrend → not; not → uptrend. "Not valid" is `invalid` only; an unknown on either side, no previous record, or an unlisted pair shows nothing.

**Where:** the band under the pinned chart, after the record-day chips; the checks follow it (§6). **V1.3:** the strip's first card on a phone, the column's head on a wide screen (§15). It is no longer a button (PG-5). No slot for crypto, an index or a sector fund (the shell is off for them, R-35; no request).

### 5.1 Today so far (CP-3, TD-1 – TD-6; V1.1)

`todayLineOf` (`chartRead.js`), one line under the second line (under the lead on the Battle chart):

*Today so far: {price} — {above | below | at} {Wed}'s 20-day (1), {above | below | at} {Wed}'s 50-day (2). Today's own numbers are read after the close.* — with *, above {Wed}'s 20-session high ({price}) (5)* only when the price is above mark 5, and *, below {Wed}'s 20-session low ({price}) (6)* only when it is below mark 6. **FU-2 (V1.2, Q-2):** the price is the mark's own value through the marks' formatter (`format.js formatPrice`); marks 1 and 2 print none here, because their prices are already on the page.

- **When (TD-1):** the read shows its checks; today (ET) is a trading session later than the record's; today's regular session has opened (`getSessionForDate(todayEt).openMs`, early closes and holidays included); the header has a price. A mark that does not exist drops its clause; with neither 1 nor 2, no line.
- **The price (TD-2):** the header's own digits through the header's own formatter (`ChartHeader`: `$` + `priceText(enrichedAsset.price)`), handed in by the modal; it follows the header. "At" by R-15.
- **TD-4:** it replaces RD-8's footnote whenever it shows. **TD-5:** no glyph, no count, no *holds*, *passes*, *would*, *will*, *likely* or *live*; it changes no mark, check, lead or change chip (a sweep in `sheetCopy.honesty.test.jsx`, rows in `chartRead.test.js`). **TD-6:** the same on the Battle chart.

---

## 6. The checks on the page (CP-1, PG-1 – PG-10; V1.1 — replaces V1's sheet)

**V1.3 (CL-1, CL-2):** the pinned chart (item 1), PG-2, FU-4, FU-5, FU-7, R-17, R-18, R-22 and R-23 are removed with the compact chart. On a phone the checks are the strip's cards; on a wide screen the rules column; the page under them keeps the other reading, today so far, the context and the footer (§15: PG-3 → ST-7, PG-6 → ST-3, PG-7 → ST-14, PG-8 → ST-11, PG-10 → ST-13). The table of the other reading below stands.

`ChartReadChecks.jsx` over `checksOf(body, { sector, expanded })` (`chartRead.js`), a `<section aria-label="The checks">` of the Chart view under the read:

1. **The chart, pinned** (`[data-chart-pin]`, `position: sticky; top: 0`) at the top of the view — only while the checks show; with the read asked for, the chart sits in that wrapper from the start (it never remounts when the read lands); with the read off, today's markup (no wrapper, no listener).
2. **The record-day chips**, where a battle has them.
3. **The read** (§5).
4. **The checks**, in CR-3's order: one hint, *tap a check to light its mark* (and FX-4's line when it applies); **The uptrend** *{n} of 3*; **Pullback and Resume** *{n} of 2*; **The stretch guard**; **Trend Breakout** *the other pattern*; **Context, not part of the check** (the sector rank, `stockTechnicalScores/{SYM}.factors.sectorRSPercentile` and `updatedAt`, read once with `useTechnicalScore` when the checks render — PG-9 — or *no reading*); **The other reading** and **What separates them**; the footer.
5. **The Technical content**, as before.

- **PG-1 — no layer.** No dialog role, no focus trap, no Escape handling of its own; the action row and the Technical content stay. The V1 sheet (`ChartReadSheet.jsx`, the 42 % plot, the hidden action row, `readSheetFor`) is removed.
- **PG-2 — two heights.** Where the view has room to pin (R-17; on a short view the chart is not pinned and keeps its full height): at the top of the view, the shell's height; once the player scrolls into the checks (R-17), compact: a third of the view's height, never under 180 px (`min(shellChartH, max(180, round(view / 3)))`), still pinned; back at the top, full again. One change of height (one chart rebuild), never a resize per scroll frame; the page under the chart eases into place by the difference (R-18). Scroll anchoring off while the checks show. Never compact in a quiet state.
- **FU-4 — the whole headline on open (V1.2).** At the top of the Chart view, with the chart at its full height, the read's headline sits above the action row without scrolling: on a battle mount the record-day chips, then the eyebrow and its date, the change chip, the whole lead and the first line of today so far. The plot is the view's height less the measured control row and the measured headline, never under 220 px and never taller than the shell's height (`readFullH`, `AssetResearchModal.jsx`). Where both do not fit, the plot keeps 220 px and the page scrolls. Only while a read is shown and measured (R-29); otherwise today's height. The compact height is a third of the view, never under 180 px and never over the full height.
- **FU-5 — the compact chart (V1.2).** While compact (`StockChart`'s `compact`, handed only on the read's path): no volume series; on 1D the last 30 sessions and on 1W the last 12 weeks, or all the bars when there are fewer (`COMPACT_BARS`); the price scale fits those bars and every shown mark (the primitive's autoscale). Back at full height the range the player had returns, with the volume. A pan or a zoom while compact lasts while compact. The marks stay on their bars through each change (measured: the report's browser section). See R-27, R-28, R-30 and R-36.
- **FU-7 — the placeholders (V1.2).** The chart block's loading box, error box and Battle's loading box take the plot's height plus the control row of the chart they stand in for, as last measured on the read's path: one measure for 1D and 1W, one for Battle (review L2-2). Before that chart's first measure, and off the read's path, today's 44 px, in the plot above them too (R-32; §1.4). The chart that replaces a placeholder is measured as it lands, so the plot then gives way to its own row.
- **PG-3 — which marks show:** §4.
- **PG-4 — a tap** lights the row's marks and scrolls nothing; a second tap clears them; moving to another stock (or leaving the Chart view) clears it, collapses the patterns again and restores the full height.
- **PG-5 — the read opens nothing.** *Open the checks*, *Close the checks* and the sheet's own head are gone.
- **PG-6 — when the uptrend fails**, the pattern groups collapse to *Entry patterns are read only in an uptrend.*; a tap expands them (SH-3).
- **PG-7 — the quiet states** (unknown, refused, no record, an unknown rule set, a record that can't be shown, a failed read): one line, no checks, the chart at its full height, never pinned.
- **PG-8 — the Battle chart** keeps the read as built (the lead, the Battle note, today so far); the checks stay on the page; no mark but the one stub (MK-5). **FU-3 (V1.2, Q-3):** there the checks have no hint, and every row is plain text: no button role, no tap, no focus, no lit state. A row lit on 1D or 1W is cleared when Battle shows (R-31). 1D and 1W as built.
- **PG-10 — one column** at every width; at 1280 the checks span the modal's width.
- **Focus order:** R-22.

Each row: its name, both sides with their numbers, its plain definition, its mark numbers (only those that exist); a row with no mark is not a button (L3-6). The other reading and what separates them (SH-5, **FX-6**):

| State | The other reading | What separates them |
|---|---|---|
| valid · Pullback and Resume | *A failed bounce in a weakening trend.* | *The next close against that session's own 20-day. That number doesn't exist yet; mark 1 is {Tue}'s.* |
| valid · Trend Breakout | *A breakout that slips back under the high it cleared.* | **FX-6:** *The next closes against the high it cleared (mark 5).* |
| not in an uptrend (regime not downtrend) | *A dip inside a trend that hasn't turned.* | *The three uptrend checks: a close above the 20-day, the 20-day above the 50-day, and the 50-day rising. Marks 1 and 2 are {Tue}'s; mark 3 is the 50-day five sessions earlier.* |
| not in an uptrend, regime downtrend | **FX-6:** *A bottom forming before the trend turns.* | as the row above |
| in an uptrend, no pattern | *A trend that is tiring, not pausing.* | **FX-6:** *A low at or below the 20-day with a close back above it, or a close at or above the 20-session high on 1.5× average volume. Marks 1 and 5 are {Tue}'s; each session has its own.* |
| stretched | *Strength that keeps going without a pullback.* | *The close coming back within the stretch limit while the pattern still holds. Mark 7 is {Tue}'s limit; each session has its own.* |

---

## 7. The unadjusted candles (UC-1 – UC-5)

`prepareChartData(rawData, { basis: 'raw' })` draws each candle as traded; absent, the candles are scaled by adjusted close ÷ close exactly as before. The modal passes it on 1D wherever the read shows (`chartProps.js`), with *prices unadjusted* under the OHLC row. The hook's live patch keeps the stored adjusted close on today's row (`useResearchData.js`), so only the raw path draws the live price as the last close (UC-4). 1W rows carry no adjusted close and the Battle bars are unscaled: unchanged (UC-5). Unchanged in V1.1.

### 7.1 Two older faults, fixed for everyone (FX-10; V1.1)

These change what a player sees with `CHART_READ_MODE` off. **The control bar** of a battle mount (1D · 1W · Battle · SMA · S/R · Idea) wraps and never runs past the screen, with or without the read (`StockChart.jsx`: wrap whenever the bar carries the Battle pill). **The OHLC row** stops 8 px before the price scale and wraps (R-21; `OHLCDisplay`'s opt-in `right`, its one importer `StockChart`). No golden moved.

### 7.2 Today's candle is the market's (FU-1; V1.2)

These change what a player sees with `CHART_READ_MODE` off. **1D (FX-9, as built):** the live candle is dated by the ET session date, not the device's (`useResearchData.js`). **1W:** the live week is the Monday of the ET session date's week, the way the server dates weekly bars; crypto keeps the device's week. Before, a device east of UTC dated the current week's bar Sunday for 16 hours each week and opened the new week up to 34 hours early, and a device west of New York opened it up to 5 hours late (the report §2, point 2). Rows: six clocks × seven instants for each (`useResearchData.marketDay.jsdom.test.jsx`). No golden moved.

---

## 8. Flags and the one opening constant

| Flag | Where | Value |
|---|---|---|
| `CHART_READ_MODE` | `src/config/researchModalFlags.js`, resolved at call time by `resolveChartReadMode()` | `'allowlist'` (unchanged in V1.1 – V1.5) |
| `RESEARCH_MODAL_OPENING_VIEW` (V1.1, OV-4) | beside the flags in `researchModalFlags.js`, resolved by `resolveOpeningView()` (`Sheet/shellView.js`; any other value or a missing export reads `'analysis'`); pinned by `researchModalOpeningView.test.js` | `'chart'` |
| `CHART_LEVELS_MODE` (V1.3, LV-1) | `researchModalFlags.js`, resolved at call time by `resolveChartLevelsMode()` (`Sheet/chartLevelsMode.js`; any other value reads `'off'`); pinned by `chartLevelsFlag.test.js` | `'off'` in PR B; `'allowlist'` in PR C (§16.4); unchanged in V1.4 and V1.5; since V1.4 its `'allowlist'` reads the viewer's own verdict (VW-1) |

`'off'`: no request, no element, no wrapper, no listener, no library call; the Chart view and the opening view as before. `'allowlist'`: the route admits a player `isCockpitOwnerAllowlisted` names — the same players the shell's per-battle verdict admits at `RESEARCH_MODAL_SHEET_MODE = 'allowlist'`; the client asks and shows a slot only on a 200. **V1.2:** from search, and every other mount outside a battle, the read appears now for the allowlist's players, because the shell is on there for them (OB-1, §14). It appears for everyone once `RESEARCH_MODAL_SHEET_MODE` is `'on'` (a separate founder flip). `'on'` is a later one-line founder PR. No flag changes value in V1.2, and the viewer's verdict is not a flag (§14).

---

## 9. Display agreement (BUILD_RULES §9)

One field, one formatter: a mark's price, the lead's and the checks' are one string (`format.js formatPrice` on the record's field; the lit mark's axis label is the same formatter). The 20-day and 50-day marks against the chart's drawn averages: the same float mean of the same raw closes; the record keeps 4 decimals, the chart rounds to 2. They print the same cent except when the 4-decimal value ends in exactly *5* at the third decimal: the read prints one cent above where the drawn line sits, half a cent away. The drawn line carries no number. `smaAgreement.test.js` pins both facts on evaluator-made records. **V1.1:** today so far prints the header's own string (the header's formatter) and compares it with each mark as the read prints it (R-15).

---

## 10. Tests and guards

Pure: `marks.test.js`, `chartRead.test.js` (every state from evaluator-made records, RD-7 and FX-2 for each combination of failed checks and a downtrend, every printed number to the cent, the 64-pair change matrix with FX-1's row, FX-3, FX-6, today so far — every clause, equality to the cent, a missing mark, each of TD-1's conditions alone, TD-4 – TD-6 — and the honesty sweep), `format.test.js`, `placeMarks.test.js` (placement; FX-8's three faults and the compact scene as Edge drew it), `chartProps.test.js` (PG-3, FX-4), `smaAgreement.test.js`, `chartUtils.basis.test.js`. Route: `setup-read.test.js`, `projection.test.js`. Screen (jsdom): `AssetResearchModal.chartRead.jsdom.test.jsx` (off means off; the read and today so far; the checks on the page; the two heights; the marks; FX-4; the opening view; display agreement), `AssetResearchModal.shell.jsdom.test.jsx` (the opening view on the Battle View's mounts), `StockChart.ruleMarks.jsdom.test.jsx`, `StockChart.narrow.jsdom.test.jsx` (FX-10), `useChartRead.jsdom.test.jsx`, `AgentBattleScreen.battleResearch.jsdom.test.jsx` (`openedFromResearch`). Guards: `chartRead.guards.test.js` (no colour literal, no inline motion), `sheetCopy.honesty.test.jsx` (the chart read's copy and today so far's sweep), `setupRead.test.js`, `setupEvidenceImportGuard.test.js`, `flagPinGuard.test.js`, `researchModalOpeningView.test.js` and `chartReadFlag.test.js` (the pins). Real browser: the reports' browser sections (Edge at 390, 320 and 1280; screenshots in `docs/audits/20261118_BUILD_CHART_READ/`, `docs/audits/20261119_BUILD_CHART_READ_ON_THE_PAGE/` and `docs/audits/20261202_BUILD_CHART_FOLLOW_UP/`).

**V1.2:** `useResearchData.marketDay.jsdom.test.jsx` (FU-1, 1D and 1W); `chartRead.test.js` and `sheetCopy.honesty.test.jsx` (FU-2); `AssetResearchModal.chartFollowUp.jsdom.test.jsx` (FU-3, FU-4, FU-7, review L2-2); `StockChart.compact.jsdom.test.jsx` (FU-5, FU-6, R-27, R-28, R-36); `placeMarks.test.js` (FU-6's inset, review L2-1); `AssetResearchModal.sheetViewer.jsdom.test.jsx` (OB-1, OB-2, OB-4, OB-5: every mount's trace against `'on'` and `'off'`, with positive controls; and the modal off the list against a golden made at `main`, `__goldens__/AssetResearchModal.offList.golden.json`, review L1-6); `sheetViewer.test.js`, `SheetViewerAsk.jsdom.test.jsx`, `sheetViewer.authSwitch.jsdom.test.jsx` and `AssetResearchModal.sheetViewerSwitch.jsdom.test.jsx` (OB-4, with the token's owner, review L1-2 / L1-3); `AgentBattleScreen.bombModeOff.golden.test.jsx`, `AgentBattleScreen.sheetModeOff.golden.test.jsx` and `AgentBattleScreen.quoteAvailability.jsdom.test.jsx` (the Battle View's research props with the flags off: every one marked `agentBattleMount: true`, then the rest against the references made before this build); `api/research/sheet-viewer.test.js` (OB-3); `AssetResearchModal.chartRead.jsdom.test.jsx` (OB-6); `AgentBattleScreen.sheetMounts.static.test.js` (the three battle mounts, and only they, marked).

**V1.3:** PR A — `strip.test.js` (every state's cards, their order and counts, the failed lines, the not-read card, ST-7's lights), `chartRead.test.js` (ST-9's short form), `chartProps.test.js`, `marks.test.js`, `AssetResearchModal.ruleStrip.jsdom.test.jsx` (ST-1 – ST-14: one height under every scroll, the swipe, the edges, the tabs, the kept place, reduced motion, ST-11, ST-12, ST-13, the quiet states, the review's rows), `StockChart.readPath.jsdom.test.jsx` (ST-9's touch state, FU-6's rows, review RS2-2 and RS2-3), `AssetResearchModal.chartRead.jsdom.test.jsx` and `AssetResearchModal.chartReadOff.golden.test.jsx` (`'off'` against a golden made at `main`, `__goldens__/AssetResearchModal.chartReadOff.golden.json`); removed with the compact chart: `StockChart.compact.jsdom.test.jsx` (its FU-6 rows moved) and `AssetResearchModal.chartFollowUp.jsdom.test.jsx`. PR B — `setupLevels.test.js` (§16.1: the vector, `H20 ≤ Close`, each input missing, zero and negative, `Stop ≥ Close`, half-cent compares, L3 against mark ④), `levelsCard.test.js` (LV-2's variants, LV-4 – LV-7, LV-5 at each side and with each of TD-1's conditions off), `planLines.test.js` (the plan's drawing, the room, the pinned labels; the review's rows: opaque tags, squares off the plan's lines, labels inside the pane, words off the chart's lines, a word only with its line), `chartLevelsMode.test.js` and `chartLevelsFlag.test.js` (LV-1), `sheetCopy.honesty.test.jsx` (LV-11; no words of their own in the read's components), `StockChart.ruleMarks.jsdom.test.jsx` (the room through every rebuild), `AssetResearchModal.levels.jsdom.test.jsx` (LV-1 – LV-10, display agreement, R-57, `'off'` under the read's `'allowlist'`), `AssetResearchModal.levelsOff.golden.test.jsx` (`'off'` against PR A's head, `__goldens__/AssetResearchModal.levelsOff.golden.json`). Real browser: the report's browser section; screenshots in `docs/audits/20261203_BUILD_RULE_STRIP_AND_SETUP_LEVELS/`.

**V1.4:** PR A — `marksYouCanSee.test.js` (SE-2, SE-3 on the screenshot's fixture at SE-1's opening bars and pinched out, for three states and three lit sets; FA-7; the layout cache; FA-9's scale; review L1-1, L1-2: the crowded fixture, three and four ticks on one bar), `__fixtures__/marksGeometry.js` (SE-3's checks, written apart from the layout's own helpers: touching or one hairline, no crossing, no hairline under another square, ownership, inside the pane), `placeMarks.test.js` and `planLines.test.js` (judged by the same checks), `chartProps.test.js` (SE-1's N and range, `MARKS_ROOM`), `chartRead.test.js` and `format.test.js` (FA-4's clock), `levelsCard.test.js` (FA-1, FA-8), `sheetCopy.honesty.test.jsx` (FA-1's line), `StockChart.marksYouCanSee.jsdom.test.jsx` (SE-1, SE-4, SE-5, FA-6), `StockChart.readPath.jsdom.test.jsx` (FA-3; review L1-3), `AssetResearchModal.marksYouCanSee.jsdom.test.jsx` (FA-1 – FA-5, FA-8, FA-9 through the modal), `AssetResearchModal.levels.jsdom.test.jsx` (FA-2; review L1-5), `AssetResearchModal.ruleStrip.jsdom.test.jsx`, `AgentBattleScreen.quoteAvailability.jsdom.test.jsx` (FA-4's prop), `AssetResearchModal.chartReadOff.golden.test.jsx` and `AssetResearchModal.sheetViewer.jsdom.test.jsx` (off means off: SE-4's two keys checked, then stripped), `AssetResearchModal.levelsOff.golden.test.jsx`. PR B — `chartLevelsMode.test.js` (VW-1), `sheetViewer.test.js` (VW-2's nine flag pairs; review L2-2), `AssetResearchModal.viewerVerdict.jsdom.test.jsx` (VW-3, VW-5: 162 cells through the real modal and the real `sheetViewer.js`, every unchanged cell against `__goldens__/AssetResearchModal.viewerVerdict.prA.golden.json`, made at PR A's head; reviews L2-2, L2-3), `AssetResearchModal.levels.jsdom.test.jsx` (LV-1 as VW-1 reads it). Real browser: the report's browser section; screenshots in `docs/audits/20261204_BUILD_CHART_MARKS_YOU_CAN_SEE/`.

**V1.5:** PR A — `chartRoomAndTags.test.js` (NR-1's height, NR-3, LT-2, NR-4 and NR-5 on Phase 0's fixtures, through the module's seams), `chartRoomAndTags.units.test.jsx` (`readPlotHeight`, `sizersOf`, `levelsTodaySizes`, the one-line header, `placeDots`, `markersMargins`, `dotMarkers`), `StockChart.chartRoomDots.jsdom.test.jsx` (the dots through StockChart: the chip off as before, the hand-back, the autoscale's held margins, the primitive detached before the chart goes), `AssetResearchModal.chartRoom.jsdom.test.jsx` (NR-1 through the modal: the floor, the cap, the short room, once per open, again on a resize; NR-2), `strip.test.js`, `planLines.test.js`, `AssetResearchModal.levels.jsdom.test.jsx`, `AssetResearchModal.marksYouCanSee.jsdom.test.jsx` (LT-1), `AssetResearchModal.ruleStrip.jsdom.test.jsx` and `AssetResearchModal.chartRead.jsdom.test.jsx` (the old layout's rows to the new letter), `AssetResearchModal.chartReadOff.golden.test.jsx` (unchanged; its golden made at `main`), `AssetResearchModal.levelsOff.golden.test.jsx` and `AssetResearchModal.viewerVerdict.jsdom.test.jsx` (the goldens, after `chartRoomUndo.js`'s check-then-strip). PR B — `shellHeader.zeroDay.jsdom.test.jsx` (NR-6: 0, ±0.004 flat; ±0.005 up and down; the header and the tag), `sheetViewer.retry.test.js` and `sheetViewer.test.js` (VW-6), `AssetResearchModal.viewerVerdict.jsdom.test.jsx` and `AssetResearchModal.marksYouCanSee.jsdom.test.jsx` (VW-6 through the modal: the open that retries shows no card, the next one follows the answer; every off-list cell unchanged), `scripts/list-setup-pullback-names.test.js` (PB-1: the imports, the reader's member, the mask, the write-verb grep, the filter on records the store's own acquisition wrote, the text and its honesty sweep), `setupEvidenceImportGuard.test.js` (the script and its test listed). Real browser: the report's browser section; screenshots in `docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS/`.

---

## 11. Out of scope

The Ask's answer and *Save as a plan* (round 6 G); any archetype line, agent's fit group, identity check or rank (CP-4); a plan card, a stop, a target, reward against risk or game points (CP-5); a second detector; any change to the evaluator, its thresholds, the store, the sweep or the read route; a side-by-side layout on wide screens; the Technical content's own levels beyond the one line; the Battle chart's day label and the missing company names; any flag's value; any fenced file. **V1.2:** a read for stocks the game does not rank (the report §2, point 7, reports only); a view for the Ideas book or for Explore inside the modal; the Battle Research follow-up. **V1.3:** the setup's levels come in (§16), and with them a stop, a target and the reward against the risk on that card only; still out: a progress mark, a deadline, the Ideas book's stored plan, a battle's plan, game points, the Ask and *Save as a plan*, any archetype line or agent's fit group, the action row on any mount, tapping a mark to jump to its rule, round 7's screen G. **V1.4:** the levels rule itself, a player's own version of a pattern, progress marks, deadlines, stored plans, game points, the Ask and *Save as a plan*, a read for stocks the game does not rank, trend lines and S/R, any flag's value, the evaluator, the store, the sweep and the read route's body. **V1.5:** the levels rule, the evaluator, the store, the sweep, the read route's body, any flag's value, the source of the day's change (NR-6 changes only how a zero shows; the report §2), any fenced file; the read's arrival jump (§1.14 Q-1).

---

## 12. Built so trader v1 can use it (the contract other builds may rely on)

- **One evidence store.** The read comes only from the setup-evidence store through the read route. A later candidate list or decision receipt that shows a setup reads the same records.
- **Stable mark ids.** A plan or a receipt may cite a mark by rule set, session and id (`tf-setup-v1 · 2026-11-17 · touch_low`; `markCitation`). CP-5's plan card would pick its stop and target from these. **V1.3:** the setup's levels cite marks 4 and 5 (§16).
- **A read per family.** A new detector adds a table (`MARK_TABLES`) and a wording set (`RULE_SET_COPY`). It changes no existing one.
- **A fifth kind of line is reserved, not drawn:** a position's declared stop and target, when the game stores them. **V1.3 (CL-3):** the plan drawing (§16.3) is the one place such lines go; the setup's levels are the first plan it draws, and a stored plan or a battle's plan would feed the same drawing.

---

## 13. The opening view (CP-2, OV-1 – OV-5; V1.1)

`openingView({ opensOnBomb, onChart })` with `onChart = shellOn && opensOnChart({ chartReadMode: resolveChartReadMode(), fromBattleResearch })` (`Sheet/shellView.js`, decided once at open):

- **OV-1, OV-3:** a stock opens on the Chart view at 1D wherever the shell is on and the read is not `'off'` — at today's flags, the agent Battle View's mounts whose per-battle verdict is true (the read route admits the same players) and, for a player the cockpit allowlist names, every mount outside a battle (V1.2, §14); every browse mount for everyone once `RESEARCH_MODAL_SHEET_MODE` is `'on'`.
- **OV-2:** 💣's openings come first (FQ-9 in a zone, BD-7's door, BS-1's own defaultTab / defaultTimeframe); a row opened from Battle Research opens on Analysis (R-13); crypto, an index and a sector fund are not in the shell. A late shell appearance keeps `viewOnShellAppear` (R-14).
- **OV-4:** `RESEARCH_MODAL_OPENING_VIEW` — one line puts it back to Analysis.
- **OV-5:** with `CHART_READ_MODE` `'off'`, every mount opens exactly as before.

**What it costs (Phase 0):** every shell open already fetches the 1D/400-day daily series (one request; the 1D window and the series behind the Technical content are the same request). A Chart open adds the read route (the route's memory cache or 1 – 3 Firestore reads; `private, no-store`; never the provider) and the sector-rank document (one Firestore read). Provider requests per open: Analysis 0 warm / 1 cold; Chart 0 warm / 1 cold.

---

## 14. Outside a battle, for the allowlist (OB-1 – OB-6; V1.2)

- **OB-1 — what changes.** Under `RESEARCH_MODAL_SHEET_MODE = 'allowlist'`, a stock opened outside a battle shows the new modal to a player the cockpit allowlist names. It shows exactly what `'on'` shows that mount: the same views, tabs, action row, read and opening view. The modal asks the gate with `'on'` (`sheetModeOn`) when the viewer's verdict is yes and the mount is not a battle mount (`AssetResearchModal.jsx`).
- **OB-2 — nobody else.** A player off the list, a player signed out, and a player whose answer has not landed see today's modal, byte for byte, on every mount. `'off'` and `'on'` are the flag's own, whatever answer the page holds. The agent Battle View's three mounts (`agentBattleMount`, R-33) keep their battle's own verdict (`useSheetModeForBattle` → the `sheetContext` they hand) at every value. The mark is handed at every value; under `'off'` and `'on'` the modal does not read it, and every other prop the Battle View hands is `main`'s.
- **OB-3 — the verdict's route.** No answer the client already held says it (the report §2, point 6), so there is one read-only route: `GET /api/research/sheet-viewer` (`api/research/sheet-viewer.js`) → `{ allowlisted: boolean }` for the caller's own verified uid. The answer is `isCockpitOwnerAllowlisted`: the environment list read at call time, the same read as cockpit-status's `allowlisted`, the read route's admission and the Ask gate. In order: the security middleware with its per-IP limit (60 a minute); `Cache-Control: private, no-store` on every answer from there on; GET only (405); signed in (401); the per-user limit (30 a minute, 429). It reads and writes nothing (no Firestore, no provider, no model) and says nothing about anyone else.
- **OB-4 — when it is asked.** `SheetViewerAsk` (mounted once at the app root, inside `UserProvider`, `src/main.jsx`) hands the signed-in uid to `startSheetViewerVerdict` (`Sheet/sheetViewer.js`). It makes one request per uid per page life, and only while the flag reads `'allowlist'` — **V1.4 (VW-2):** or `CHART_LEVELS_MODE` does (§16.4) — none while both read `'off'` or `'on'`, none signed out. A second caller shares the ask in flight, then the kept answer; an account switch asks again; a sign-out drops the answer. The answer is true only on a 200 saying `allowlisted: true`; a refusal or a failure reads false. The answer is the signed-in Firebase user's own (review L1-2, L1-3): the ask goes out only when Firebase's current user is the uid asked about (the auth fetch sends that user's token), and a kept yes reads true only while that uid is still Firebase's current user. The modal reads it once, when it opens (R-34). **V1.5 (VW-6):** a failed ask is kept as a failure, not as a no, and the next modal opened asks again; a yes and a no are kept as before (§16.4).
- **OB-5 — which mounts.** Every mount `'on'` turns on: the v1 Film Room; Search and Explore (Markets, Rankings, Institutional, the screener, the search overlay); the news feed and a story; the Forge's Discover and watchlist analysis; the League's draft room and pre-open pod. The mounts with no live entry today (the BaggerBomb and snake-draft families, the old dashboard watchlist) are included too. Each keeps its own action row. Crypto, an index and a sector fund keep today's modal (the shell spec's R-35).
- **OB-6 — the read and the opening view follow their own flags.** The read route admits the same players with no battle (`CHART_READ_MODE = 'allowlist'`), so on a ranked stock the read shows and the modal opens on Chart (OV-1). `CHART_READ_MODE` `'off'` opens on Analysis with no read; `RESEARCH_MODAL_OPENING_VIEW = 'analysis'` opens on Analysis. A stock the game does not rank: the route refuses the symbol (400 `invalid_symbol`), so there is no read slot (R-2), and the chart, the Technical content and the Analysis tabs show as they do under `'on'` (the report §2, point 7).

**Not a flag.** The viewer's verdict changes no flag's value and reads no flag but `RESEARCH_MODAL_SHEET_MODE` and (V1.4) `CHART_LEVELS_MODE`. At the sheet's `'on'` every mount is on for everyone, and at its `'off'` nothing changes; in both the request stops unless `CHART_LEVELS_MODE` reads `'allowlist'` (VW-2), where the answer feeds only the levels card (§16.4) — the shell outside a battle still follows the sheet's own flag.

---

## 15. The rule strip (CL-1, CL-2, ST-1 – ST-14; V1.3 PR A — replaces §6's pinned chart)

The model is `strip.js` (`stripOf`: the cards and the tabs, pure); the phone's strip is `ChartReadStrip.jsx`, a card is `ChartReadCards.jsx`, the page under it `ChartReadPage.jsx`, the wide screen's column `ChartReadChecks.jsx`; the modal wires them (`AssetResearchModal.jsx`). Every word is `chartReadCopy.js`'s.

**The layout on a phone, top to bottom, where a read is measured:** the control row; the plot's top line (ST-9); the plot, at one height; the strip's tabs; the strip's card; the page — the other reading and what separates them, today so far, the context, the footer — then the Technical content.

- **ST-1 — one height (CL-1).** The plot is 240 px (`PHONE_PLOT_H`, `chartProps.js`) wherever the read's path is admitted on a phone (R-37); a wide screen keeps the shell's height. No scroll, tab or card changes it; nothing in the Chart view is sticky or compact. The strip's card takes what the view leaves above the action row, never less than the tallest card needs at that width; where that does not fit, the page scrolls. The placeholders (loading, error, Battle's loading) are the plot and one constant control row (`READ_CONTROL_ROW_H`). **V1.5 (NR-1, §18):** where the strip shows, it is as tall as its tallest card and the plot takes the spare room, 240 – 400 px.
- **ST-2 — the cards, in order:** the read card (the eyebrow *Setup check · daily · unadjusted*, the date — **V1.5 (NR-2):** one header line, *Daily · unadjusted · {day} close* — the change chip where one exists, the lead and the second line); one card per rule of each group that was read, in CR-3's order — *{n} of {total} · {group}*, the glyph, the rule's title, its two sides with their labels, its plain definition and its mark numbers; a failed rule adds *Not met: …* from the record's own two sides (*at* wording at equality, RD-7); then the setup's levels where they exist (§16).
- **ST-3 — not in an uptrend.** The read, the uptrend's three rules, then *Entry patterns · not read* — *Entry patterns are read only in an uptrend. Not read is not a fail.* The three pattern tabs read *not read*, dimmed, never a failure glyph, and go to that card (R-41). V1.1's expander is gone.
- **ST-4 — the tabs:** *Read · Uptrend {n} of 3 · Pullback {n} of 2 · Stretch {n} of 1 · Breakout {n} of 2*, and *Levels* where that card exists; each count from the record's own results. A tap jumps to the group's first card; the shown card's tab is marked.
- **ST-5 — moving.** A horizontal swipe on the card, or a tap on an edge. Each edge is at least 44 px wide, sits at the card's top and shows the neighbour's number (or a word, R-39); the first card has no left edge and the last no right edge, and a missing edge keeps its 44 px so the card is one width on every card (review RS2-4). A focused edge that goes hands the focus to the one that stays (RS2-7). With reduced motion the card changes without sliding.
- **ST-6.** A swipe on the strip never pans the chart; a drag on the chart never moves the strip.
- **ST-7 — lighting.** The shown card's marks are lit, with their prices on the scale; the read card lights *valid · Pullback* 1, 4; *valid · Breakout* 5; *stretched* 1, 7; *no pattern* 1, 5; *not in an uptrend* 1, 2, 3 (`READ_CARD_LIGHTS`). With the Rule chip on, every mark that exists is drawn, unlit unless the card lights it; with it off, only the shown card's marks. MK-3's default sets and the compact rule are gone (§4).
- **ST-8 — the strip keeps its place** across 1D and 1W and Chart → Analysis → Chart; a new stock returns it to the read card. FX-4 stands: on 1W with SMA on marks 1 – 3 are not drawn, and the cards that cite them carry its note.
- **ST-9 — the plot's top line (R7-3, R7-4).** At rest, where today so far shows (TD-1): *Today so far {price} · above ①②* — the short form of §5.1's sentence (mixed: *above ① · below ②*; marks 5 and 6 as in TD-3); no time (R-43). While the chart is touched: the bar's O/H/L/C, as before; a chart rebuilt mid-touch returns to rest (RS2-2). Where today so far does not show: the O/H/L/C row. The full sentence stays in the page. *Prices unadjusted* leaves the plot for the read card's eyebrow. The price scale's clearance (FU-6) is taken from the taller of the two rows, so the first touch never moves the scale (RS2-3).
- **ST-10 — the page below** is as built. Once the plot and the strip have scrolled out of view, one bar pins under the pills — *Back to the chart* and the lead's first clause — a button that scrolls back to the top; it clears on Chart → Analysis → Chart, and its own scroll never brings it back (RS1-1, RS2-1).
- **ST-11 — in a battle (R7-5, Q-4).** On 1D and 1W the record-day chips are not drawn and the Battle pill carries the count (*Battle · 5*; with none, as before; R-40). On the Battle chart the chips show as before, and the cards are plain text: no mark numbers, nothing lit, the top line as built for Battle; the edges and the swipe still step.
- **ST-12 — 44 px targets (Q-2),** on the new modal's read path only (R-46): the control row's chips, the Technical section headers and the strip's tabs; their look kept; the chart library's logo link left alone.
- **ST-13 — wide screens (screen J),** above the shell's breakpoint (R-44): no strip. The rules are a column beside the chart (`minmax(240px, 34%)`): the read, then every group and rule as a list; a tap on a rule lights its marks, a second tap clears them. The chart keeps one height; the other reading and today so far sit under it.
- **ST-14 — the quiet states** (unknown, refused, no record, an unknown rule set, a record that can't be shown, a failed read): one line, as built; no strip, no tabs; the layout closes up.

**Off.** With `CHART_READ_MODE` `'off'` the Chart view is `main`'s byte for byte on a browse and a battle mount (`AssetResearchModal.chartReadOff.golden.test.jsx`, its golden made at `main`); a player the read does not admit sees today's chart, with only the invisible wrappers of R-26.

---

## 16. The setup's levels (CL-3 – CL-5, R7-1, R7-2, LV-1 – LV-11; V1.3 PR B)

### 16.1 The rule — `pullback-resume-levels/v0.1` (the archetype chat, 3 Dec 2026)

`src/components/Research/ChartRead/setupLevels.js` — pure and Node-clean (no React, no UI module, no clock, no I/O), so a server route can import the same file later, the way `api/_utils/setupRead/projection.js` imports `Sheet/setupReadContract.js` (BUILD_RULES §4). Nothing else computes a level (LV-3). Provisional and uncalibrated: the card cites the version, and a later card replaces it. The detector stays `tf-setup-v1`.

- **Inputs, all from the record:** `Close` = `facts.C`; `L3` = the lowest of `pullbackLows` (the three completed sessions ending on the record's day — mark 4's sessions); `ATR14` = `facts.ATR`; `H20` = `facts.swingHigh` (mark 5).
- **The rule:** `Stop = L3 − 0.25 × ATR14`; `Target = H20`; `Risk = Close − Stop`; `Reward = Target − Close`; reward against risk `= Reward ÷ Risk`.
- **`H20 ≤ Close`:** no target and no ratio (LV-6).
- **No levels (LV-7):** any input missing, not a number or not positive (a `pullbackLows` entry included); `pullbackLows` not exactly three sessions with the newest the record's own, or their lowest not mark ④'s value (R-60); `Stop ≥ Close`; or `Stop ≤ 0`.
- The same levels for every archetype. Compared at full precision; rounded only for display (R-49).
- **The test vector:** close $100, three-session low $97, ATR $4, prior high $106 → stop **$96.00**, target **$106.00**, reward against risk **1.5** (`setupLevels.test.js`).

Not in this build: a progress mark, a deadline, any check against a fill.

### 16.2 The card

`levelsCard.js` (`levelsCardOf`, pure) → `LevelsCard` (`ChartReadCards.jsx`):

- **LV-2 — when.** The record's verdict is `valid` **and** `patternsSatisfied` holds `pullback_resume` — the day the evaluator lists the breakout first included. Otherwise no card and no *Levels* tab.
- **LV-4 — the card,** the strip's last, after the rules: *The setup's levels* and *as of {Tue Nov 17} close*; **Stop** *{price}* · *below ④* · *risk {$} · {%}*; **Target** *{price}* · *at ⑤* · *reward {$} · {%}*; **Reward against risk** *{ratio}* to one decimal; below 1.0 (as printed, R-50) *Below 1:1 at this close.* in the ratio's own type and colour (**V1.5, LT-1:** in the ratio's row, in the note's smaller type, R-87); the footer *Pullback and Resume · levels v0.1 · the shape of the bet, not a recommendation*. A cite's square shows only where that mark exists. No button.
- **LV-5 — from today's price (R7-2).** Where today so far shows: *From today's {price} so far: {ratio}* between the levels; *Today's {price} so far is at or below the stop.*; *Today's {price} so far has reached the target.* — the header's price through the header's formatter, compared as printed (R-51). It never changes the card's numbers and never says *live*.
- **LV-6:** the stop and its risk, and *Prior high already reached* in place of the target, the ratio and LV-5's line; mark 4 lit; the plan a stop alone (R-48).
- **LV-7:** one line, *Levels unavailable for this record.*; no number, nothing lit, no line, no room.
- **LV-8 — room (R7-1).** The card may be taller than the rule cards; at 390 and 320 nothing on it overlaps or is cut (measured for every state: the report's browser section). Round 7's small card is not copied.
- **LV-10 — wide screens.** No strip: the card sits under the chart (screen J), a region named for assistive tech, and the plan is drawn while at least half of it is in view (R-53). Not on the Battle chart.
- **LV-11 — words.** No *will*, *likely*, *should*, *buy*, *sell*, *odds*, *win* or *live* on the card or the chart's plan; no game points (`sheetCopy.honesty.test.jsx` sweeps every line the card and the plan can show).
- **On a battle mount**, on the Battle chart, the card is plain text with no cites, and nothing is drawn (R-52); on 1D and 1W as on a browse mount (Q-2).
- **V1.4 (§17).** FA-1: on a battle mount, *Not {Agent}'s plan. {Agent} sets its own exits.* under the footer (R-72, R-73; **V1.5, LT-1:** in the footer's row). FA-2 replaces R-53: the plan while any part of the wide card is in view (R-74). FA-8: from 360 px the stop and the target side by side (R-78; the 16 px limit, §1.12 Q-1).

### 16.3 On the chart (LV-9)

`chartReadProps` (`chartProps.js`) hands the plan only while the levels card is shown (the strip's card on a phone; in view on a wide screen), on 1D and 1W, never on the Battle chart; `ruleMarksPrimitive.js` draws it (`layoutPlan`) in the marks' own primitive:

- **Two plan lines,** solid, from the record's day to the right edge, *Target* and *Stop* at their right ends, the band between them, a tag for each on the price scale (R-47; LV-6's stop alone, R-48). Marks 4 and 5 lit. On any other card no plan line; the marks are unchanged — a mark never carries *stop* or *target*, and a plan line is never a numbered square. Not red-dashed, not gold-dashed.
- **Order:** the band and the lines under the marks; the marks' lines; the tags' leaders; the plan's words; then the squares, which are never placed on a word (R-19's rule with the words as obstacles) and keep off the plan's lines where a near place allows (R-59).
- **The words** keep off the lines the chart draws itself (R-58) and show only while their line is in the pane (R-61).
- **The room (R-55):** while the levels exist, a 1D or 1W chart keeps 52 px past its last bar (`planRoomPx`; `StockChart`'s `planRoom`), on every card.
- **The labels (R-56):** while the plan is drawn, today's price label and the chart's own labels stay put and the tags stack around them, inside the pane; every tag is opaque (R-47).
- **Display agreement (§9):** a tag prints the card's own string — the same `formatPrice` on the same value.
- **V1.4 (FA-9, Q-10).** Where the card exists its stop and target count in the price scale on 1D and 1W on every card (`planScale`), so stepping onto or off the card moves no candle; the lines and tags are still drawn only while the card is shown (R-79).
- **V1.5 (NR-3, LT-2; §18).** Today's price tag and every price line's tag are never under a mark's label, on any card, plan or none; where the target prints as mark ⑤'s value, mark ⑤'s scale label goes and the Target's stays.

### 16.4 The flag (LV-1)

`CHART_LEVELS_MODE` (`src/config/researchModalFlags.js`, resolved at call time by `resolveChartLevelsMode()`; `'off' | 'allowlist' | 'on'`, any other value `'off'`), pinned by `chartLevelsFlag.test.js` and `flagPinGuard.test.js`. `chartLevelsOn(mode, { viewerAllowlisted })` (`Sheet/chartLevelsMode.js`): `'off'` no one; `'allowlist'` the read shown and the signed-in viewer's own verdict true (VW-1; V1.3's R-54 took a shown read under `CHART_READ_MODE = 'allowlist'` as the list's yes); `'on'` wherever the read shows. With `'off'` the Chart view is PR A's byte for byte — its HTML, every chart call and option, the marks' scene and their price-scale labels — on every card, mount, width and timeframe (`AssetResearchModal.levelsOff.golden.test.jsx`, its golden made at PR A's head). Shipped `'off'` in PR B; `'allowlist'` in PR C. `'on'` is a later founder flip.

**V1.4 — who sees the card under `'allowlist'` (VW-1 – VW-5, PR B; founder Q-11, Q-12):**

- **VW-1.** `'allowlist'` means the signed-in viewer is on the cockpit allowlist: the viewer's own verdict (`GET /api/research/sheet-viewer`, OB-3 — `isCockpitOwnerAllowlisted`, the same list), never the mode of `CHART_READ_MODE` or of `RESEARCH_MODAL_SHEET_MODE`.
- **VW-2.** The verdict is asked once per uid per page life whenever the sheet's flag or the levels' flag reads `'allowlist'` (`startSheetViewerVerdict`, `Sheet/sheetViewer.js`; OB-4's rules otherwise unchanged — the signed-in Firebase user's own, a failure or a refusal reads false and is kept for that uid (no retry, R-82 — **V1.5:** replaced by VW-6, below), a sign-out drops it).
- **VW-3.** On every mount — outside a battle and the Battle View's three — the card needs the verdict true, as the modal read it when it opened (R-34). A modal opened before the answer lands shows no card for its life; the next one opened follows the answer.
- **VW-4.** `'off'` and `'on'` as before. No flag changes value; at today's values (read, sheet and levels all `'allowlist'`) the one change a player sees is VW-3's on the Battle View's mounts: before, the read's own admission showed the card to a listed player before the verdict landed; now a modal opened before it shows none.
- **VW-5.** The table of every read × sheet × levels mode, an allowlisted and an off-list viewer, on a browse mount, the Battle View's mount and the held mount, before and after: the report §3.2; as rows, `AssetResearchModal.viewerVerdict.jsdom.test.jsx` (162 cells through the real modal and the real `sheetViewer.js`, each unchanged cell's screen equal to a golden made at PR A's head). Three cells change: an allowlisted viewer under read `'on'`, sheet `'on'`, levels `'allowlist'`, on each mount — no card → the card.

**V1.5 — VW-6: a failed check is retried (founder Q-4; replaces R-82; PR B):**

- `sheetViewer.js` keeps three answers for the uid: a yes, a no and a failed ask (R-96). A yes and a no are kept for the uid's page life, as before.
- After a failed ask, the next modal that opens asks again (`retrySheetViewerVerdict`, from `AssetResearchModal`'s mount), while a flag reads `'allowlist'` and the token is the uid's. At most one ask is in flight — a second modal, and the root's ask for the same uid, share it; never a loop, never a timer.
- The modal that starts a retry keeps the verdict it read at its open (VW-3: no card for that open); the next one reads the answer.
- Every reader reads a failure as a no until a yes lands. A sign-out drops all three answers; an ask still out at a sign-out is dropped.
- No flag changes value; a player off the list sees nothing new (every off-list cell of VW-5's table unchanged).

---

## 17. Marks you can see, and the strip's follow-up (SE-1 – SE-5, FA-1 – FA-9; V1.4 PR A)

From the founder's DIS phone screenshot (4 Dec 2026): seven crowded marks at about 3 px a bar, square ③ apart from its tick, a red *0* tag on the price scale, a red $130.14 last-price tag under a header reading ▲ 0.14 %. Everything here applies only where the read is admitted (the read's path, R-37), except SE-4, which is for every chart. With `CHART_READ_MODE` `'off'` the Chart view is `main`'s byte for byte apart from SE-4 (`AssetResearchModal.chartReadOff.golden.test.jsx`: SE-4's two keys checked, then stripped; nothing else).

**The chart**

- **SE-1 — the last N bars on open.** On open and on a change of timeframe the read's 1D and 1W charts show their last N bars, N = the plot's width ÷ 7 px (`RECENT_BAR_PX`), at least 30 (`RECENT_MIN_BARS`), never more than exist (then fitted, as before) — `chartProps.js` `recentBarCount`, `recentRange`; `StockChart`'s `recentBars`. Once per timeframe, a frame after the chart lays out, and only to a range still showing every bar: a range the player moved is kept, and every rebuild after restores the saved range (R-42). Never on the Battle chart or 💣's (R-66).
- **SE-4 — no helper series on the price scale.** Both volume series are built with `lastValueVisible: false, priceLineVisible: false` (`StockChart.jsx` `HELPER_SERIES`), on 1D, 1W, the Battle chart and the legacy 💣 chart, for everyone: the one change that reaches today's modal (its own commit). The SMA, trend-line and zone series already carried none; the candles keep theirs.
- **SE-5 — the last-price tag follows the day.** On the read's 1D and 1W the candle series' `priceLineColor` is the candles' up or down colour by the day's change the header prints (`ShellHeader.dayToneOf`, the header's own ▲ / ▼ — up at 0 or more); with no change known, the library's own colour. Never on the Battle chart or 💣's (R-71). **V1.5 (NR-6):** where the change prints 0.00 %, the price scale's neutral grey (R-95).
- **FA-6 — the crosshair leaves on lift (Q-7).** On the read's path (the Battle chart included) the chart's `trackingMode.exitMode` is the library's `OnTouchEnd`; off it, the library's default (`OnNextTap`), as before. A touch shows the bar's O/H/L/C (ST-9) and the lift brings back today so far, or the last bar's row where no top line is handed (R-77).

**The marks (§4)**

- **SE-2 — the lit marks stand out.** While any mark is lit, every unlit mark — its tick or bracket, its square, its number and its hairline — draws at 40 % (`UNLIT_STRENGTH`: the ink mixed over the paper, opaque). With none lit, or the Rule chip off (only the lit marks drawn), nothing recedes.
- **SE-3 — a square at its own tick.** Each square touches an end of its own tick at the tick's height (the touch's bracket: a lower corner), or sits at the nearest place of its own — no other mark's stroke nearer it than its own — joined to the tick's end by one 1 px hairline that crosses no other mark's stroke and runs under no other square (R-67; review L1-1, L1-2). Where no place of its own is left the mark draws no square (R-68, §1.12 Q-2). The read's 1D and 1W charts keep 41 px past the last bar while marks can be drawn (`MARKS_ROOM`; the plan's 52 px wins while the levels can be), so the last day's ticks keep a place on their right (R-69). The layout is reused while nothing it reads changes (R-70).
- **FA-7 — the squares off the plan's words (Q-8).** A square never shares a row with a *Target* or *Stop* word within 16 px (`WORD_ROW_CLEAR`); it tries the far side of its tick from that word first.

**The top line (ST-9)**

- **FA-3 — 1W with SMA on (Q-4).** Where marks 1 – 3 are not drawn (FX-4), the top line is the O/H/L/C row; elsewhere today so far as before (R-80).
- **FA-4 — the quote's time (Q-5).** The Battle View hands its accepted quote's own time with the held mount's `controlledQuote` (`marketTimeMs`, `AgentBattleScreen.jsx`). On that mount the header prints exactly the accepted price (§9), so the top line reads *Today so far {price} · {h:mm AM ET} · …* (`format.js` `etClockLabel`) while the quote's ET date is today (R-75). No other mount holds its price's time, so none prints one; the full sentence (§5.1) has no time.

**The rules on wider screens**

- **FA-5 — the column from 700 px (Q-6).** The rules column beside the chart and the levels card under it from a window 700 px wide (`READ_WIDE_MIN`); from 431 to 699 px the phone's strip, in the modal's box (R-76).

**The levels (§16)**

- **FA-1 — the agent's line (Q-2).** On a battle mount the levels card adds, under its footer, *Not {Agent}'s plan. {Agent} sets its own exits.* — the name the action row prints (R-72). Not on LV-7's one line. **V1.5 (LT-1):** in the footer's row and type, on the footer's line where it fits.
- **FA-2 — in view (Q-3).** On a wide screen the plan lines are drawn while any part of the card under the chart is in view (an `IntersectionObserver` at 0, read by `isIntersecting`, R-74).
- **FA-8 — side by side (Q-9).** From a window 360 px wide (`LEVELS_TWO_COL_MIN`) a card with a target sets Stop and Target in two columns, each its word, price, cite and risk or reward; then the ratio (with *Below 1:1 at this close.* in its row), LV-5's line, the footer, FA-1's line. Below 360 they stack as before (R-78). LV-6 and LV-7 keep their shapes. The 16 px limit at 390 is met for one variant of four (§1.12). **V1.5 (LT-1):** the full card below 1:1 is 3.3 px shorter and a battle's card 10.5; the limit is met by the card at 1:1 or above, with no target and unavailable, not by the full card below 1:1 (+24.4) or a battle's (+37.4) (§1.14 Q-3).
- **FA-9 — the levels in the scale (Q-10).** Where the card exists, its stop and target are in the price scale on 1D and 1W on every card (`planScale`), so a step onto or off the card moves no candle; the plan lines are still drawn only while the card is shown (R-79).

---

## 18. Room for the chart, and tags you can trust (NR-1 – NR-6, LT-1, LT-2, PB-1; V1.5)

From the founder's META phone screenshots (5 Dec 2026): a 240 px plot over a strip with room to spare, a Read card whose header took two lines, today's price tag under the marks' labels, a battle dot on a mark's tick, the 20-day stub's words over the open pin's caption, and ▲ 0.00 % on a Saturday. PR A (NR-1 – NR-5, LT-1, LT-2) applies only where the read is admitted, on the read's 1D and 1W and the Battle chart's read path; with `CHART_READ_MODE` `'off'` the Chart view is `main`'s byte for byte (`AssetResearchModal.chartReadOff.golden.test.jsx`, its golden made at `main`, unchanged; R-94). PR B: NR-6, VW-6 (§16.4) and PB-1. No flag changes value.

**Room for the chart (PR A)**

- **NR-1 — the plot takes the strip's spare room.** On a phone (below `READ_WIDE_MIN`) the strip is as tall as its tallest card, unstretched, and the plot takes the rest of the view above the action row (`chartProps.js` `readPlotHeight`): the view less the chart's control row and the strip (its tabs and its cell); the time axis is inside the plot's height (R-84). Never under 240 px (`PHONE_PLOT_H`) nor over 400 (`READ_PLOT_MAX`); where the room is short the plot is 240 and the page scrolls, as before. The tallest card is taken over every state the strip can show in that open (`ChartReadStrip.jsx` `sizersOf`; R-85). Set once per open, in the commit where the strip first replaces its placeholder, over the chart's own control row (a room taken over the loading box is taken again, once, before the chart builds; R-99); after that only a resize or a rotation changes it — never a scroll, a swipe, a tab, a card, a pill, a timeframe or the Levels card — and a resize that leaves the room as it was builds nothing again (R-100). Where a phone's chart draws no Rule chip (a battle's Battle chart) its bar keeps the chip's place, hidden and inert, so the control row is one height in every chart of the open (R-98). CL-1 holds; the wide layout is unchanged. Measured (before = 240), outside a battle: 402 × 874 → 400 (the cap), 390 × 844 → 371, 430 × 932 → 400, 600 × 800 → 280, 390 × 664 and 320 × 640 → 240 (the floor); a battle mount (two control rows): 402 × 874 → 349, 390 × 844 → 319, 430 × 932 → 400, 390 × 664 and 320 × 640 → 240 (the report §5.1).
- **NR-2 — the Read card's header in one line.** *Daily · unadjusted · {Fri Dec 4} close*, in the eyebrow's style (`chartReadCopy.js` `readHeader`), one line at 320 px (R-86); FX-3's behind line keeps its own words, on a line of its own, only while the record is behind. `CARD_BOX` loses `height: '100%'`: every card is laid out on its own content, with round 7's padding.
- **LT-1 — the Levels card trimmed (Q-1).** *Below 1:1 at this close.* in the ratio's row, in the note's smaller type (R-87); FA-1's line in the footer's row and type, on the footer's line where it fits. At 390, before → after, against the tallest rule card (143.5): the full card below 1:1 171.2 → 167.9 (+24.4); at 1:1 or above 153.2, unchanged (+9.7); no target 123.9; unavailable 35.5; a battle's card with FA-1's line 191.4 → 180.9 (+37.4). At 390 × 844 every card's last line clears the action row without a scroll; at 390 × 664 (the floor) the full card's last line ends 36.9 px under the action row's top, the 1:1 card's 22.2 and a battle's 81.9 (`main`: 40.2, 22.2, 93.2), and the other two clear (§1.14 Q-3).

**Tags you can trust (PR A)**

- **NR-3 — today's price is never covered.** `axisLabels` gets the library's last-value tag (the last bar in view) and every price line's tag as `fixed` on every card, plan or none (`ruleMarksPrimitive.js`); a run of mark labels that reaches one is laid around it (R-88). Measured on Phase 0's fixture (today's price between ① and ③): on every card, 1D and 1W, at 402 × 874 and 390 × 664, the nearest label 22 px from today's tag (`main`: 0.9 – 6.7 px, the tag under them).
- **LT-2 — one tag for one price.** While the plan is in the scene and the target prints as mark ⑤'s value (R-89), the price scale carries one label there, the Target's; mark ⑤'s square, tick and number stay. A cent apart, both labels, stacked as before.

**The plot's furniture (PR A)**

- **NR-4 — the record-day dots off the marks.** On the read's 1D and 1W, while marks are drawn, the marks' layout places the record-day dots (`placeDots`, `dotMarkers`): above the bar, as before, where the dot is 3 px clear (`DOT_CLEAR`) of every mark's tick, square and hairline; else below the bar; else lifted clear above it (the founder's ruling, §1.10). No dot is dropped, and the squares and hairlines treat the dots as taken places (R-90); a lift is kept only while it is still its bar's (R-101). While a dot is moved the price scale keeps the markers' margins as the library built them (`markersMargins`), so a dot's move never rescales the chart (R-91). With the Rule chip off, the dots are as before. Two scenes measured leave a dot within 3 px, both 1W with the plot at its 240 floor: 320 × 640 and 390 × 664 (§1.14 Q-2).
- **NR-5 — a clear bottom edge.** On the Battle chart's read path, where the 20-day stub's words would meet the open pin's caption, they move to the other side of their line; the caption keeps its place, clear of the attribution logo as before. The words sit on the caption's dark backing, opaque, so no volume bar runs through them (R-92). Measured on F1D's Battle chart opened from the Read card at 402 × 874, 390 × 844 and 320 × 640: no overlap (`main`: 51 × 4, 63 × 4 and 133 × 4 px); at 402 and 390 NR-1's taller plot keeps them apart, at 320 the words move. Also no overlap at 390 × 664 (the words move), 430 × 932 and 600 × 800.

**PR B**

- **NR-6 — no arrow at no change.** Where the day's change prints as 0.00 % (its absolute value rounds to 0.00 at two places), `dayToneOf` (`Sheet/ShellHeader.jsx`) reads `'flat'`: the header prints no ▲ or ▼ and the figure is in the neutral ink (`ST.ink2`); the read's last-price tag (SE-5) is the price scale's neutral grey. Every other change shows as before (R-95). Phase 0's finding on the zero's source (on a Saturday, a Sunday or a market holiday the previous close taken is the latest close itself) is reported, not changed (the report §2).
- **VW-6 — a failed check is retried (Q-4).** §16.4.
- **PB-1 — a session's pullbacks, for the founder.** `scripts/list-setup-pullback-names.mjs [--session YYYY-MM-DD]` prints the ranked stocks whose record for the session reads `verdict` `'valid'` with `pullback_resume` in `patternsSatisfied` — the Levels card's own test (`setupLevels.js` `levelsApply`, imported, not restated) — sorted, with their count and what could not be read; no price, no document id. With no `--session`, each stock as its Chart view reads it now, the session before's record marked `*` where the newest session has none for it yet (R-97). Read-only by construction, in `census-setup-evidence-sweep.mjs`'s shape: a restricted reader (one field-masked `getAll`); credentials loaded lazily inside `main()`; `list-setup-pullback-names.test.js` pins the imports, the reader's member and a write-verb grep, and runs the filter on records the store's own acquisition wrote. The founder runs it; no build session runs it against production.
