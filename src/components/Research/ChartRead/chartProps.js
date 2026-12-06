// src/components/Research/ChartRead/chartProps.js
//
// The Chart view's read — WHAT THE CHART IS HANDED (build prompt §4, §7, MK-5, MK-7, UC-1 – UC-5, CR-5, CR-7; spec
// docs/specs/CHART_READ_SPEC_V1.md). One pure function, so the modal holds no logic of its own and every case is
// a row:
//   1D with the read      candleBasis 'raw' (UC-1; the basis is said in the read's eyebrow, R7-3); the Rule chip; the marks
//   1W with the read      the Rule chip and the marks (1W bars are raw already, UC-5: no basis)
//   Battle with the read  one stub for the 20-day at the right edge, nothing else (MK-5; no chip, MK-7)
//   no read (off, loading, hidden, failed, a quiet state)  nothing at all — today's chart
// ST-7 (build prompt of 3 Dec 2026): the shown card lights its marks. With the Rule chip on every mark that exists is
// drawn, unlit unless the card lights it; with it off only the card's own marks are drawn, lit.
// LV-9: while the levels card is shown, its plan ({ stop, target, close, day }, levelsCard.js) rides with the marks on 1D
// and 1W — `ruleMarks.plan`, with the words that label its lines — and never on the Battle chart. No plan, no key.
// SE-1 (build prompt of 4 Dec 2026): on 1D and 1W with checks, `recentBars` — the chart opens on its last bars.

import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { weekdayShort } from './format.js';
import { planRoomPx, TICK_BARS, SQUARE } from './ruleMarksPrimitive.js';

/**
 * ST-1 (build prompt of 3 Dec 2026, CL-1): the plot's one height on a phone on the read's path — set by the view, never
 * by a scroll, a tab or a card. NR-1 (build prompt of 5 Dec 2026): the floor of the plot's height where the strip shows,
 * and the plot's height where it does not (a quiet or failed read) and before the strip is first laid out. The chart's
 * `height` (its time axis inside it).
 */
export const PHONE_PLOT_H = 240;
/** NR-1: the cap on the plot's height on a phone where the strip shows (px, the chart's `height`, as PHONE_PLOT_H). */
export const READ_PLOT_MAX = 400;
/**
 * NR-1: the plot's height on a phone where the strip shows — the rest of the view above the action row once the chart's
 * control row and the strip (its tabs and its tallest card, unstretched) are taken out: `view` the shell's body (the screen
 * under the header, less the action row), `above` everything of the chart's block that is not the plot (its control
 * row), `strip` the strip's own height. The time axis is inside the chart's `height`. Never under PHONE_PLOT_H (the room is
 * short: the page scrolls, as before) nor over READ_PLOT_MAX; where anything is unknown, PHONE_PLOT_H. Pure.
 */
export function readPlotHeight({ view, above, strip }) {
  if (![view, above, strip].every((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0) || !(view > 0)) return PHONE_PLOT_H;
  return Math.min(READ_PLOT_MAX, Math.max(PHONE_PLOT_H, Math.floor(view - above - strip)));
}
/**
 * The chart's control row on the read's path before it is first measured: the pills and the Rule chip in one row of
 * 44 px tap targets (ST-12), as measured at 390 wide (Phase 0: 57 px). A placeholder is the plot and this row.
 */
export const READ_CONTROL_ROW_H = 57;
/**
 * FA-5 (build prompt of 4 Dec 2026, founder Q-6): the window width (px) from which the read uses the rules column beside the
 * chart and the levels card under it. Below it the phone's strip — on a phone, and from 431 to 699 in the modal's box.
 */
export const READ_WIDE_MIN = 700;
/**
 * FA-8 (build prompt of 4 Dec 2026, founder Q-9): the window width (px) from which the levels card sets the stop and the
 * target side by side (the strip's card on a phone, and the card under the chart). Below it they stack as before.
 */
export const LEVELS_TWO_COL_MIN = 360;

/** FX-4 (founder Q-4): the marks the weekly averages would contradict — the 20-day, the 50-day, the 50-day five sessions ago. */
export const WEEKLY_AVERAGES_HIDE = Object.freeze([1, 2, 3]);
/**
 * FX-4: on 1W with the SMA pill on, the chart draws 20- and 50-WEEK averages, which marks 1 – 3 (daily values) cannot
 * sit on (CR-4) — so those three are not drawn, lit or unlit, and the checks' head says why. Pure.
 */
export const weeklyAveragesHideMarks = ({ timeframe, smaOn }) => timeframe === '1W' && smaOn === true;

/**
 * SE-1 (build prompt of 4 Dec 2026): on open and on a change of timeframe the read's 1D and 1W charts show the last N bars,
 * N = the plot's width ÷ RECENT_BAR_PX, never fewer than RECENT_MIN_BARS, never more than exist (Phase 0 point 1: the
 * whole 1D window fitted is about 2.7 px a bar at a phone's 335 px plot, and the seven marks crowd its last 20 bars).
 */
export const RECENT_BAR_PX = 7;
export const RECENT_MIN_BARS = 30;
/** SE-1: how many bars a plot `width` px wide opens on — before the cap of the bars that exist. Pure. */
export const recentBarCount = (width) => Math.max(RECENT_MIN_BARS, Math.floor(width / RECENT_BAR_PX));
/**
 * SE-1: the logical range that opens a chart of `count` bars on its last N, on a time scale `width` px wide that keeps
 * `room` px past the last bar (R-55's plan room; 0 without it). Each bar spans (width − room) / N px and the last bar ends
 * `room` px short of the right edge, so the room is kept (the library's setVisibleLogicalRange takes no right offset of
 * its own). Null where every bar fits (N ≥ count: the chart is fitted, as today) or nothing is known. Pure.
 * @param {{ count: number, width: number, room?: number }} p
 * @returns {{ from: number, to: number }|null}
 */
export function recentRange({ count, width, room = 0 }) {
  if (!(Number.isFinite(count) && count > 0) || !(Number.isFinite(width) && width > 0)) return null;
  const n = recentBarCount(width);
  if (n >= count) return null;
  const r = Number.isFinite(room) && room > 0 && room < width ? room : 0;
  const last = count - 1;
  return { from: last - n + 0.5, to: last + 0.5 + (r * n) / (width - r) };
}

/**
 * SE-3 (V1.4's reading): the room (px) the read's 1D and 1W charts keep past the last bar while marks can be drawn — half a
 * tick at the opening spacing, a square and 3 px — so the last day's ticks keep a touching place for their squares on the
 * right (without it, pinched out or on a wide screen, a square can have no place nearer its own tick than another's). The
 * plan's room (LV-9) is wider and wins while the levels can be drawn. On every card alike: a step never moves the range.
 */
export const MARKS_ROOM = Math.ceil((TICK_BARS / 2) * RECENT_BAR_PX + SQUARE + 3);

/**
 * @param {{ line: object|null, timeframe: string, battle: boolean, ruleOn: boolean, lit: number[], dailyDates: string[],
 *   smaOn?: boolean, plan?: object|null }} p   `line` is readLineOf's, or null when there is no read to show; `lit` the marks
 *   the shown card (or the tapped rule, on a wide screen) lights; `smaOn` the chart's SMA pill as it reports it (FX-4);
 *   `plan` the levels card's plan while that card is shown (LV-9, LV-10), else null; `planScale` the levels card's plan
 *   wherever the card exists, shown or not (FA-9: its stop and target in the price scale on every card), else null
 * @returns {object|null} StockChart's read props, or null
 */
export function chartReadProps({ line, timeframe, battle, ruleOn, lit, dailyDates, smaOn = false, plan = null, planRoom = false, planScale = null }) {
  if (!line || line.hasChecks !== true) return line ? rawOnly(line, timeframe, battle) : null;
  if (battle) {
    const m1 = line.marks.find((m) => m.n === 1);
    return m1 ? { dailyStub: { value: m1.value, label: C.dailyStub(weekdayShort(m1.session)) } } : null;
  }
  if (timeframe !== '1D' && timeframe !== '1W') return null;
  const out = timeframe === '1D' ? { candleBasis: 'raw' } : {};
  // SE-1: the read's 1D and 1W charts open on their last bars (StockChart applies it once per open and per timeframe).
  out.recentBars = true;
  // LV-9 (V1.3's reading; review LV2-1): while the record's levels can be drawn, the range leaves them their room on every
  // card alike (StockChart: the time scale's right offset in px). Never on the Battle chart (returned above).
  // SE-3: the marks' room whenever the read has marks; the plan's room (wider) while the levels can be drawn.
  const room = Math.max(planRoom === true ? planRoomPx([C.levels.stop, C.levels.target]) : 0, line.marks.length > 0 ? MARKS_ROOM : 0);
  if (room > 0) out.planRoom = room;
  if (line.marks.length > 0) {
    out.ruleChip = { on: ruleOn === true, label: C.ruleChip };
    const exist = [...new Set(line.marks.map((m) => m.n))].sort((a, b) => a - b);
    const lights = (Array.isArray(lit) ? lit : []).filter((n) => exist.includes(n));
    // ST-7: the Rule chip on — every mark that exists; off — the card's own marks; the card's marks always lit.
    const base = ruleOn === true ? exist : [];
    const keep = weeklyAveragesHideMarks({ timeframe, smaOn }) ? (n) => !WEEKLY_AVERAGES_HIDE.includes(n) : () => true;
    const shown = [...new Set([...base, ...lights])].sort((a, b) => a - b).filter(keep);
    const withPlan = plan && typeof plan === 'object' ? { plan: { ...plan, words: { stop: C.levels.stop, target: C.levels.target } } } : {};
    // FA-9 (build prompt of 4 Dec 2026, founder Q-10): where the levels card exists its stop and target are in the price
    // scale on every card — with no mark shown too — so a step never moves a candle; its lines only with `plan`.
    const withScale = planScale && typeof planScale === 'object' && Number.isFinite(planScale.stop)
      ? { planScale: { stop: planScale.stop, target: Number.isFinite(planScale.target) ? planScale.target : null, day: planScale.day } } : {};
    if (shown.length > 0 || withPlan.plan || withScale.planScale) {
      out.ruleMarks = { marks: line.marks, shown, lit: lights.filter(keep), dailyDates: Array.isArray(dailyDates) ? dailyDates : [], ...withPlan, ...withScale };
    }
  }
  return out;
}

const DAY_MS = 86_400_000;
/**
 * Are these bars (oldest first, the hook's ohlcvData) the timeframe's own (review L2-1)? The hook flips its timeframe at
 * once and keeps the previous series until the new one lands, so for a moment 1W can hold 52 daily bars (adjusted) and
 * 1D a weekly series. The median gap between bars decides: a day series ≤ 4 days, a week series ≥ 5. Pure.
 */
export function barsMatchTimeframe(bars, timeframe) {
  if (timeframe !== '1D' && timeframe !== '1W') return false;
  const ms = (Array.isArray(bars) ? bars : []).map((b) => Date.parse(String(b?.date || b?.datetime || '').slice(0, 10))).filter(Number.isFinite);
  if (ms.length < 3) return false;
  const gaps = ms.slice(1).map((t, i) => (t - ms[i]) / DAY_MS).sort((a, b) => a - b);
  const median = gaps[Math.floor(gaps.length / 2)];
  return timeframe === '1D' ? median <= 4 : median >= 5;
}

/** A read that shows no checks (unknown, refused, absent, …) still shows: the 1D candles are unadjusted under it (CR-7). */
function rawOnly(line, timeframe, battle) {
  return !battle && timeframe === '1D' ? { candleBasis: 'raw' } : null;
}
