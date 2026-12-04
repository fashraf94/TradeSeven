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

import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { weekdayShort } from './format.js';
import { planRoomPx } from './ruleMarksPrimitive.js';

/**
 * ST-1 (build prompt of 3 Dec 2026, CL-1): the plot's one height on a phone on the read's path — set by the view, never
 * by a scroll, a tab or a card. The strip under it takes what the view leaves above the action row.
 */
export const PHONE_PLOT_H = 240;
/**
 * The chart's control row on the read's path before it is first measured: the pills and the Rule chip in one row of
 * 44 px tap targets (ST-12), as measured at 390 wide (Phase 0: 57 px). A placeholder is the plot and this row.
 */
export const READ_CONTROL_ROW_H = 57;

/** FX-4 (founder Q-4): the marks the weekly averages would contradict — the 20-day, the 50-day, the 50-day five sessions ago. */
export const WEEKLY_AVERAGES_HIDE = Object.freeze([1, 2, 3]);
/**
 * FX-4: on 1W with the SMA pill on, the chart draws 20- and 50-WEEK averages, which marks 1 – 3 (daily values) cannot
 * sit on (CR-4) — so those three are not drawn, lit or unlit, and the checks' head says why. Pure.
 */
export const weeklyAveragesHideMarks = ({ timeframe, smaOn }) => timeframe === '1W' && smaOn === true;

/**
 * @param {{ line: object|null, timeframe: string, battle: boolean, ruleOn: boolean, lit: number[], dailyDates: string[],
 *   smaOn?: boolean, plan?: object|null }} p   `line` is readLineOf's, or null when there is no read to show; `lit` the marks
 *   the shown card (or the tapped rule, on a wide screen) lights; `smaOn` the chart's SMA pill as it reports it (FX-4);
 *   `plan` the levels card's plan while that card is shown (LV-9, LV-10), else null
 * @returns {object|null} StockChart's read props, or null
 */
export function chartReadProps({ line, timeframe, battle, ruleOn, lit, dailyDates, smaOn = false, plan = null, planRoom = false }) {
  if (!line || line.hasChecks !== true) return line ? rawOnly(line, timeframe, battle) : null;
  if (battle) {
    const m1 = line.marks.find((m) => m.n === 1);
    return m1 ? { dailyStub: { value: m1.value, label: C.dailyStub(weekdayShort(m1.session)) } } : null;
  }
  if (timeframe !== '1D' && timeframe !== '1W') return null;
  const out = timeframe === '1D' ? { candleBasis: 'raw' } : {};
  // LV-9 (V1.3's reading; review LV2-1): while the record's levels can be drawn, the range leaves them their room on every
  // card alike (StockChart: the time scale's right offset in px). Never on the Battle chart (returned above).
  if (planRoom === true) out.planRoom = planRoomPx([C.levels.stop, C.levels.target]);
  if (line.marks.length > 0) {
    out.ruleChip = { on: ruleOn === true, label: C.ruleChip };
    const exist = [...new Set(line.marks.map((m) => m.n))].sort((a, b) => a - b);
    const lights = (Array.isArray(lit) ? lit : []).filter((n) => exist.includes(n));
    // ST-7: the Rule chip on — every mark that exists; off — the card's own marks; the card's marks always lit.
    const base = ruleOn === true ? exist : [];
    const keep = weeklyAveragesHideMarks({ timeframe, smaOn }) ? (n) => !WEEKLY_AVERAGES_HIDE.includes(n) : () => true;
    const shown = [...new Set([...base, ...lights])].sort((a, b) => a - b).filter(keep);
    const withPlan = plan && typeof plan === 'object' ? { plan: { ...plan, words: { stop: C.levels.stop, target: C.levels.target } } } : {};
    if (shown.length > 0 || withPlan.plan) {
      out.ruleMarks = { marks: line.marks, shown, lit: lights.filter(keep), dailyDates: Array.isArray(dailyDates) ? dailyDates : [], ...withPlan };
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
