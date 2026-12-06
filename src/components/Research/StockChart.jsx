import React, { useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react';
import { createChart, createSeriesMarkers, CandlestickSeries, HistogramSeries, LineSeries, AreaSeries } from 'lightweight-charts';
import { HOLO_COLORS } from '../../constants/holoTheme';
import { barTimeOf } from './Sheet/battleChart.js';
import { prepareChartData, formatTime, calculateBombLevels, measuredBombLevels, detectBombCrossings, calculateNearestLevel } from './chartUtils';
import { detectTrendlines } from './trendlineDetection';
import OHLCDisplay from '../shared/OHLCDisplay';
import { getDailyHL } from '../../services/websocketService';
import { priceDecimals } from './priceFormat';
import { RuleMarksPrimitive, SQUARE, dotMarkers, dotBarsOf, markersMargins } from './ChartRead/ruleMarksPrimitive.js';
import { placeMarks, placePlan } from './ChartRead/placeMarks.js';
import { formatPriceBare } from './ChartRead/format.js';
import { recentRange } from './ChartRead/chartProps.js';
import { readToken } from '../../theme/cssTokens.js';

const TIMEFRAMES = [
  { key: '1D', label: '1D' },
  { key: '1W', label: '1W' },
];

// ── Controlled held research (Shadow vs CPU quote integrity) ────────────────
// SHADOW_CPU_PLACEHOLDER_PRICE_SPEC_V1_6.md §7.2 E-1, §7.2.1, B-10; build
// record docs/audits/20261002_SHADOW_CPU_QUOTE_INTEGRITY_BUILD_REVIEW.md.
// Opt-in through `controlledSession` (only the research modal's controlled
// held view passes it); absent, none of this is reached.
const ET_SESSION = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' });
/** V-11 session date of an instant: ET for stocks, UTC for crypto. */
const sessionDateOf = (ms, crypto) => (crypto ? new Date(ms).toISOString().slice(0, 10) : ET_SESSION.format(new Date(ms)));
/** A daily/weekly chart time is a local-midnight parse of a calendar date
 *  (chartUtils.formatTime); this recovers that calendar date. */
const calendarDateOf = (time) => {
  const d = new Date(time * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
/** The Monday (YYYY-MM-DD) of the week holding a session date. */
const weekStartOf = (dateKey) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const positive = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
// LV-9 (review LV2-1): the plan's room (px past the last bar) a chart keeps — only on 1D and 1W (so never on Battle's bars,
// a bomb's or a spectated chart); 0 when there is none.
const planRoomOf = (room, timeframe) => (typeof room === 'number' && room > 0 && (timeframe === '1D' || timeframe === '1W') ? room : 0);
// Review LB2-5: where a range sits against the bars (`last` = the last bar's index) when the plan's room comes or goes —
// 'all' (every bar in view: fitted, so fitted again with the room; no range yet reads so too), 'edge' (the reader zoomed at
// the latest bars: the zoom kept, the last bar given the room) or 'back' (the reader moved back from them: kept exactly).
const rangeAt = (r, last) => (!r || (r.from <= 0.5 && r.to >= last - 0.5) ? 'all' : r.to >= last - 0.5 ? 'edge' : 'back');
// The same span of bars moved right by a change of room (px) on a time scale `width` px wide: the zoom kept.
const roomShifted = (r, px, width) => { const bars = width > 0 ? (px * (r.to - r.from)) / width : 0; return { from: r.from + bars, to: r.to + bars }; };
// A phone's tap target around a pill (the Rule chip's since review L3-3; every control on the read's path, ST-12).
const TAP_TARGET = Object.freeze({ all: 'unset', boxSizing: 'border-box', outline: 'revert', cursor: 'pointer', minHeight: 44, minWidth: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' });
// FU-6: the right price scale's own top margin (the library's default scaleMargins.top, never changed here).
const SCALE_TOP = 0.2;
// SE-4 (build prompt of 4 Dec 2026; Phase 0 point 3): the volume is a helper series on its own overlay scale, and the
// library draws an overlay series' last value on the RIGHT price scale (its default visible scale) with a price line across
// the pane: the founder's DIS screenshot shows today's zero-volume live bar as a red "0" tag over the scale's own numbers.
// No helper series carries a label on the price scale or a price line, on any chart (the SMA and trend lines already did not).
const HELPER_SERIES = Object.freeze({ lastValueVisible: false, priceLineVisible: false });
// The price scale's numbers: the chart's layout textColor (white at 70 % over the chart's paper, HOLO bgDeep).
const SCALE_TEXT = 'rgba(255, 255, 255, 0.7)';
/** An `rgba(r, g, b, a)` drawn over a `#rrggbb` paper, made opaque: `rgb(r, g, b)`. Pure. */
const opaqueOver = (rgba, paper) => {
  const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number);
  const p = paper.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));
  return `rgb(${[r, g, b].map((c, i) => Math.round(a * c + (1 - a) * p[i])).join(', ')})`;
};
// SE-5: the last-price tag's colours — the candles' own up and down colours (the normal view's series below); NR-6 (build
// prompt of 5 Dec 2026): a change that prints as 0.00 % ('flat') in the scale's neutral grey — its numbers' own colour over
// the chart's paper, opaque, since the library draws a last-value label without its alpha (review RT2-2: rgb(182, 183, 185)).
const TAG_TONE = Object.freeze({ up: HOLO_COLORS.green, down: '#ff4757', flat: opaqueOver(SCALE_TEXT, HOLO_COLORS.bgDeep) });
// FA-6 (build prompt of 4 Dec 2026, founder Q-7): the library's trackingMode.exitMode values — TrackingModeExitMode.OnTouchEnd
// (0) and its default OnNextTap (1). Held here as numbers: the suite's factory mocks of lightweight-charts export no enum.
const TRACKING_EXIT = Object.freeze({ onTouchEnd: 0, onNextTap: 1 });

/**
 * StockChart - Interactive candlestick chart with volume, timeframe selector, and overlays.
 * Uses lightweight-charts v5 API.
 */
const StockChart = ({
  ohlcvData,         // Oldest-first processed OHLCV from useResearchData
  rawData,           // Newest-first raw data for SMA computation
  timeframe,         // Current timeframe: '1D' | '1W' | 'bomb' | 'spectate'
  onTimeframeChange, // (tf) => void
  levels,            // { support: [], resistance: [], currentPrice } from detectLevels
  smaData,           // { sma20: [{date,value}], sma50: [{date,value}] } (newest-first)
  activeHighlight,   // Optional: { price, type } for highlighted level
  height = 300,
  bombData,          // { threshold: number, baselinePrice: number } | null
  symbol,            // Stock/crypto ticker for getDailyHL lookup
  todayDailyCandle,  // Today's daily OHLCV candle with authoritative high/low
  realtimeExtremes,  // Battle hook's real-time intraday high/low { high, low } (optional backup)
  controlledSession, // Optional { crypto }: controlled held research. Absent = legacy.
  onToggleSR,        // Optional (isOn) => void, called when the S/R pill flips
  onToggleSMA,       // Optional (isOn) => void, called when the SMA pill flips (the Chart view's read, FX-4)
  // Research Modal Build A (spec docs/specs/RESEARCH_MODAL_BUILD_A_BOMB_MODE_SPEC_V1.md
  // §4.4): with Bomb mode on, the modal hands a plot (the Fuse or the red zone)
  // and the RED ZONE chip. On the bomb and spectate views the plot area is
  // then that plot — no chart is created and no candle is drawn. Absent
  // (every mode-off caller), nothing below changes.
  bombPlot = null,   // Optional React node: the bomb/spectate plot area
  bombChip = null,   // Optional React node: the control bar's state chip
  // Research Modal Build C (spec docs/specs/RESEARCH_MODAL_BUILD_C_SHEET_SPEC_V1.md
  // BC-8, BC-9; Phase 0 §H, §L, §N): the agent's record pinned to the chart.
  // Absent (every caller but the sheet), none of the code below is reached and
  // the chart makes no new library call.
  //   markers     [{ id, day: 'YYYY-MM-DD', color, text?, position?, shape? }] —
  //               drawn on 1D only, through the library's createSeriesMarkers
  //               (v5 has no series.setMarkers), each at the time of ITS OWN
  //               daily bar (a day with no bar draws nothing), re-applied on
  //               every series rebuild. The caller sets `text` on the one open pin.
  //   priceLines  [{ id, price, color, title, group: 'record'|'idea'|'pin', emphasis? }]
  //               — drawn on 1D and 1W; the 'idea' group follows the Idea pill
  //               (on by default, a clone of the S/R pill and effect).
  markers = null,
  priceLines = null,
  // The research sheet's Battle chart (build prompt of Nov 13, 2026, BC2-1 – BC2-5; spec
  // RESEARCH_MODAL_SHELL_SPEC_V1.md §12). Absent (every caller but the sheet in battle), nothing
  // below changes.
  //   battlePill   { label } — a third timeframe pill, key 'battle': the caller then hands
  //                timeframe 'battle' with the battle's intraday bars; markers carry `atMs` and
  //                sit on the bar that holds their instant; price lines are drawn; no trend lines.
  //   onMarkerTap  (id) => void — a tap on a marker (the library's hit test, hoveredObjectId).
  battlePill = null,
  onMarkerTap = null,
  // The Chart view's read (spec docs/specs/CHART_READ_SPEC_V1.md; build prompt §4, §7, CR-4, CR-5, CR-7). Absent
  // (every caller but the shell's Chart view with the read admitted), nothing below changes and the chart makes
  // no new library call.
  //   candleBasis  'raw' — the candles as traded (prepareChartData's one option, UC-1 – UC-2), 1D only by the caller.
  //   ruleMarks    { marks, shown, lit, dailyDates } — the read's marks (ChartRead/marks.js), the numbers to draw
  //                and to light, and the daily series' dates; placed on THIS chart's bars (ChartRead/placeMarks.js)
  //                and drawn by a series primitive on 1D and 1W (MK-4 – MK-6). With `plan` (LV-9, while the levels card is
  //                shown): the setup's plan lines from the record's day's bar, drawn by the same primitive (placePlan).
  //   dailyStub    { value, label } — the Battle chart's one stub at the right edge (MK-5).
  //   ruleChip     { on, onToggle } — the "Rule" chip beside SMA · S/R · Idea (CR-5, MK-7).
  //   ruleSlot     { label } — where no chip is handed, its place kept in the bar: hidden, inert, the chip's label and
  //                target, so the bar's rows are the same in every chart of the open (review RT1-1). Absent: nothing.
  //   readPath     true while the read is asked for (build prompt of 3 Dec 2026): every control of the bar a phone's tap
  //                target, 44 × 44 at least, around the same pill (ST-12); the overlays re-applied to a chart rebuilt for
  //                a new height. Absent (false) everywhere else: today's bar.
  //   topLine      ST-9: a node drawn in the OHLC row's place while no bar is touched (today so far, short); while a
  //                bar is touched the OHLC row shows that bar, as today. Absent (null): the OHLC row, as today.
  //   planRoom     LV-9: px the 1D / 1W range leaves past the last bar while the setup's levels can be drawn (the same
  //                on every card). Absent (null): no call to the time scale — the range as today.
  //   recentBars   SE-1 (build prompt of 4 Dec 2026): true on the read's 1D and 1W charts — on open and on a change of
  //                timeframe the chart shows its last N bars (chartProps.recentRange), unless the player has moved the
  //                range by then; a range the player sets is kept. Absent (false): the range as today.
  //   holdBuild    NR-1 (build prompt of 5 Dec 2026): true for the one commit in which the modal measures a phone's plot
  //                room — the chart is not built in it, so it is built once, at that room. Absent (false): as today.
  //   lastPriceTone  SE-5: 'up' or 'down' — the day's change as the header's ▲ / ▼ reads it (ShellHeader.dayToneOf); on
  //                1D and 1W the last-price tag and its line take the candles' up or down colour from it, not from the
  //                last candle's open; NR-6: 'flat' (the header prints 0.00 % with no arrow) — the chart's neutral grey.
  //                Absent (null): the library's own (the last candle's), as today.
  candleBasis = null,
  ruleMarks = null,
  dailyStub = null,
  ruleChip = null,
  ruleSlot = null,
  readPath = false,
  topLine = null,
  planRoom = null,
  recentBars = false,
  lastPriceTone = null,
  holdBuild = false,
}) => {
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const smaSeriesRefs = useRef([]);
  const levelLinesRef = useRef([]);
  const highlightLineRef = useRef(null);
  const bombPriceLinesRef = useRef([]);
  const volumeSeriesRef = useRef(null);
  const trendlineSeriesRef = useRef([]);
  const lastCrosshairUpdateRef = useRef(0);
  const isHoveringCandleRef = useRef(false);
  const savedRangeRef = useRef(null);
  // LV-9 (review LV2-1): the plan's room each chart was built with, and the room a saved range was taken with — a range
  // saved without the room is not restored onto a chart built with it (the chart is fitted with the room instead) unless the
  // reader moved it (review LB2-5: the saved range's last bar index and time-scale width tell where it sat).
  const savedRoomRef = useRef(0);
  const savedBarsRef = useRef({ last: -1, width: 0 });
  const builtRoomRef = useRef({ chart: null, room: 0 });
  const planRoomRef = useRef(null);
  // SE-1: the timeframe the opening range was last settled for (applied, or the player's own range kept); a change of
  // timeframe unsettles it.
  const recentRef = useRef({ timeframe: null, settled: false });
  const lastTimeframeRef = useRef(null);
  // ST-9: is a bar touched (the crosshair on a bar)? Kept as state only where a top line is handed (the ref below), so
  // every other chart renders as today.
  const [overBar, setOverBar] = useState(false);
  const topLineWantedRef = useRef(false);
  topLineWantedRef.current = topLine != null;
  // Review L1-3: on the read's path a crosshair that leaves the bars (FA-6: a lift clears it) is never dropped by the
  // throttle, top line or not (1W with SMA on, FA-3; the Battle chart), so the O/H/L/C row never keeps a bar the crosshair
  // has left.
  const readPathRef = useRef(false);
  readPathRef.current = readPath === true;
  // FU-6: the OHLC row (measured) and the height under the plot's top edge the price scale keeps clear of marks.
  const ohlcRowRef = useRef(null);
  const ohlcGhostRef = useRef(null);
  const overlayClearRef = useRef({ key: null, px: 0 });

  const [ohlcData, setOhlcData] = useState(null);
  // FX-10: the right price scale's width as the library measures it (null until it can say).
  const [axisWidth, setAxisWidth] = useState(null);
  const [showSMA, setShowSMA] = useState(false);
  const [showSR, setShowSR] = useState(false);
  // Build C: the Idea pill (Amendment B-2: on by default when the stock is in an idea).
  const [showIdea, setShowIdea] = useState(true);
  const sheetLinesRef = useRef({ series: null, lines: [] });
  const markersPluginRef = useRef(null);
  const ruleMarksRef = useRef(null); // { series, primitive } — the read's marks on the current candle series
  // NR-4 (build prompt of 5 Dec 2026): the record-day dots while the read's marks are drawn with the Rule chip on — the
  // marks' layout places them (above the bar as today; else below; else lifted clear) and hands back their sides; with
  // the chip off, or no marks drawn, every dot is exactly as built.
  const dotSidesRef = useRef(new Map()); // dot key → { side: 'belowBar' } | { side: 'lift', price }
  const dotBaseRef = useRef({ series: null, list: [] }); // the markers as built, on that series
  const dotsOnRef = useRef(false);
  const dotInRef = useRef(null); // { bars, sides } for the marks' layout, or null
  // NR-5: the open pin's caption's box in the pane, for the Battle stub's words to keep off.
  const captionElRef = useRef(null);
  const captionBoxRef = useRef(null);
  const [isSpectateMode, setIsSpectateMode] = useState(false);
  const [spectateLevel, setSpectateLevel] = useState(null);


  const isBombView = timeframe === 'bomb' || timeframe === 'spectate';
  const isSpectateView = timeframe === 'spectate';
  const isBattleView = timeframe === 'battle' && battlePill != null;
  // Bomb mode owns the plot area on the bomb and spectate views (the red zone
  // IS the spectate view there): the chart container is not rendered, so the
  // chart effect below finds no container and creates nothing.
  const plotOwned = isBombView && bombPlot != null;

  // Controlled held research: "today" is the session date (UTC for crypto),
  // the readout shows only observed current-session values ("—" otherwise),
  // and the hook's no-body scaffold is recognised from the RAW last element —
  // prepareChartData keeps only time/OHLCV — by its chart time (B-10).
  const controlled = !!controlledSession;
  const controlledCrypto = !!controlledSession?.crypto;
  const scaffoldTime = useMemo(() => {
    if (!controlled || !ohlcvData || ohlcvData.length === 0) return null;
    const rawLast = ohlcvData[ohlcvData.length - 1];
    if (!rawLast?._scaffold) return null;
    return formatTime(rawLast.date || rawLast.datetime || rawLast.timestamp);
  }, [controlled, ohlcvData]);
  const isScaffold = (c) => scaffoldTime != null && !!c && c.time === scaffoldTime && c.open === c.close;

  // v2 Ruling 15: a measured-model position draws its committed context's six
  // exact targets from the fill (bombData.measured); legacy is unchanged.
  const bombLevels = useMemo(() => {
    if (isBombView && bombData?.measured) return measuredBombLevels(bombData.baselinePrice, bombData.targets);
    if (!isBombView || !bombData?.threshold || !bombData?.baselinePrice) return [];
    return calculateBombLevels(bombData.baselinePrice, bombData.threshold);
  }, [isBombView, bombData?.threshold, bombData?.baselinePrice, bombData?.measured, bombData?.targets]);

  // Determine which bomb levels have been triggered from TODAY's chart data only
  // (previous days' candles were at different baselines so they'd cause false HITs)
  const triggeredLevels = useMemo(() => {
    // v2 Ruling 15: a measured-model position's HITs are exactly the committed
    // context's crossed tiers — never session candles (which include pre-entry
    // prints and cannot prove when a level was touched).
    if (bombData?.measured) return isBombView && Array.isArray(bombData.crossedTiers) ? [...bombData.crossedTiers] : [];
    if (!isBombView || bombLevels.length === 0 || !ohlcvData || ohlcvData.length === 0) return [];
    const triggered = new Set();
    const baseline = bombData?.baselinePrice;
    if (!baseline || baseline <= 0) return [];

    // Only consider candles from today's trading session (ET boundary)
    const nowET = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const todayStartET = new Date(nowET.getFullYear(), nowET.getMonth(), nowET.getDate());
    const todayStartUnix = Math.floor(todayStartET.getTime() / 1000);

    // Controlled: today's session by its session date (UTC for crypto).
    const controlledToday = controlled ? sessionDateOf(Date.now(), controlledCrypto) : null;
    const todayCandles = controlled ? ohlcvData.filter(candle => {
      const t = candle.timestamp || formatTime(candle.date || candle.datetime);
      return typeof t === 'number' && sessionDateOf(t * 1000, controlledCrypto) === controlledToday;
    }) : ohlcvData.filter(candle => {
      // Handle both unix timestamp and date string formats
      const t = candle.time || candle.timestamp;
      if (typeof t === 'number') return t >= todayStartUnix;
      const dateStr = candle.date || candle.datetime || '';
      if (!dateStr) return false;
      const candleDate = new Date(dateStr);
      return candleDate >= todayStartET;
    });

    // Check if any of today's candles crossed each level
    todayCandles.forEach(candle => {
      const high = Number(candle.high);
      const low = Number(candle.low);
      bombLevels.forEach(level => {
        if (level.tier === 'baseline') return;
        if (level.points > 0 && high >= level.price) triggered.add(level.tier);
        if (level.points < 0 && low <= level.price) triggered.add(level.tier);
      });
    });
    return [...triggered];
  }, [isBombView, bombLevels, ohlcvData, bombData?.baselinePrice, bombData?.measured, bombData?.crossedTiers, controlled, controlledCrypto]);

  // Nearest bomb level to current price (for distance indicator)
  // Filters out already-triggered levels so the annotation advances to the next uncrossed target
  const nearestLevel = useMemo(() => {
    if (!isBombView || bombLevels.length === 0 || !ohlcvData || ohlcvData.length === 0) {
      return { above: null, below: null };
    }
    // Get latest close price (ohlcvData is oldest-first, last element is most recent)
    const latestClose = ohlcvData[ohlcvData.length - 1]?.close;
    if (!latestClose) return { above: null, below: null };
    return calculateNearestLevel(Number(latestClose), bombLevels, triggeredLevels);
  }, [isBombView, bombLevels, ohlcvData, triggeredLevels]);

  // Auto-switch back to 1D if bombData removed while viewing bomb tab
  useEffect(() => {
    if ((timeframe === 'bomb' || timeframe === 'spectate') && !bombData) onTimeframeChange('1D');
  }, [timeframe, bombData, onTimeframeChange]);

  // Prepare chart-ready data
  const chartData = useMemo(() => {
    if (!ohlcvData || ohlcvData.length === 0) return [];
    return candleBasis === 'raw' ? prepareChartData(ohlcvData, { basis: 'raw' }) : prepareChartData(ohlcvData);
  }, [ohlcvData, candleBasis]);

  // The bar a record marker sits on (Build C BC-8; BC2-3): 1D — its day's own bar (a day with no bar
  // draws nothing); 1W — the week bar holding its day (with the sheet's Battle pill only); Battle — the
  // bar holding its instant (battleChart.barTimeOf: an instant before the first bar sits on the first).
  const markerBarTime = (m) => {
    if (!m) return null;
    const bars = chartData || [];
    if (isBattleView) return barTimeOf(m.atMs, bars.map((b) => b.time));
    if (timeframe === '1W') {
      const wk = typeof m.day === 'string' ? weekStartOf(m.day) : null;
      const bar = wk ? bars.find((b) => weekStartOf(calendarDateOf(b.time)) === wk) : null;
      return bar ? bar.time : null;
    }
    const bar = bars.find((b) => calendarDateOf(b.time) === m.day);
    return bar ? bar.time : null;
  };

  // Auto-trendlines (1D and 1W only)
  const trendlines = useMemo(() => {
    if (!chartData || chartData.length < 15) return [];
    if (timeframe !== '1D' && timeframe !== '1W') return [];
    const lookback = timeframe === '1W' ? 3 : 5;
    return detectTrendlines(chartData, { lookback });
  }, [chartData, timeframe]);

  // Bomb view: compute today's daily aggregate OHLC from intraday candles + WS daily H/L
  const bombDailyOhlc = useMemo(() => {
    if (!isBombView || !chartData || chartData.length === 0) return null;

    if (controlled) {
      // Today's aggregate from TODAY's bars only — a prior-session bar never
      // stands in — plus the hook's session-qualified todayDailyCandle. No
      // WebSocket daily high/low and no realtimeExtremes prop (E-1 items 2, 5).
      const today = sessionDateOf(Date.now(), controlledCrypto);
      const todays = chartData.filter(c => sessionDateOf(c.time * 1000, controlledCrypto) === today);
      let high = todays.length > 0 ? Math.max(...todays.map(c => c.high)) : null;
      let low = todays.length > 0 ? Math.min(...todays.map(c => c.low)) : null;
      const tdHigh = positive(todayDailyCandle?.high);
      const tdLow = positive(todayDailyCandle?.low);
      if (tdHigh != null) high = high == null ? tdHigh : Math.max(high, tdHigh);
      if (tdLow != null) low = low == null ? tdLow : Math.min(low, tdLow);
      // The open slot: the first real bar of today's session, else an
      // observed open the hook carries; never the scaffold's, never a prior
      // bar's — and never for crypto (V-11).
      let open = null;
      if (!controlledCrypto) {
        if (todays.length > 0 && !isScaffold(todays[0])) open = todays[0].open;
        else open = positive(todayDailyCandle?.open);
      }
      return {
        open,
        high,
        low,
        close: todays.length > 0 ? todays[todays.length - 1].close : null,
        volume: todays.reduce((sum, c) => sum + (c.volume || 0), 0),
      };
    }

    // Determine "today" in ET (handles DST, works regardless of user timezone)
    const etDateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' });
    const todayET = etDateFmt.format(new Date());

    const todayCandles = chartData.filter(c =>
      etDateFmt.format(new Date(c.time * 1000)) === todayET
    );
    // Fall back to the last candle if no today candles found (e.g. after hours, weekend)
    const candles = todayCandles.length > 0 ? todayCandles : [chartData[chartData.length - 1]];

    let aggHigh = Math.max(...candles.map(c => c.high));
    let aggLow = Math.min(...candles.map(c => c.low));
    const aggOpen = candles[0].open;
    const aggClose = candles[candles.length - 1].close;

    // Enhance with WebSocket daily H/L
    if (symbol) {
      const wsHL = getDailyHL(symbol);
      if (wsHL) {
        aggHigh = Math.max(aggHigh, wsHL.high);
        aggLow = Math.min(aggLow, wsHL.low);
      }
    }

    // Use daily OHLCV endpoint's authoritative high/low — intraday candles
    // can miss fast spikes between intervals, but the daily endpoint captures them.
    // todayDailyCandle now prefers real-time API data (live during market hours).
    if (todayDailyCandle) {
      if (todayDailyCandle.high > 0) aggHigh = Math.max(aggHigh, todayDailyCandle.high);
      if (todayDailyCandle.low > 0) aggLow = Math.min(aggLow, todayDailyCandle.low);
    }

    // Battle hook's real-time extremes as additional backup source
    if (realtimeExtremes) {
      if (realtimeExtremes.high > 0) aggHigh = Math.max(aggHigh, realtimeExtremes.high);
      if (realtimeExtremes.low > 0) aggLow = Math.min(aggLow, realtimeExtremes.low);
    }

    return {
      open: aggOpen,
      high: aggHigh,
      low: aggLow,
      close: aggClose,
      volume: candles.reduce((sum, c) => sum + (c.volume || 0), 0),
    };
  }, [isBombView, chartData, symbol, todayDailyCandle, realtimeExtremes, controlled, controlledCrypto, scaffoldTime]);

  // OHLC header display logic:
  // - When hovering a specific candle: show that candle's exact OHLC (no daily merge)
  // - When resting (no hover): merge with daily aggregate for best-known H/L
  const displayOhlc = useMemo(() => {
    if (!ohlcData) return null;

    // When hovering a specific candle, show that candle's exact OHLC
    if (isHoveringCandleRef.current) {
      return ohlcData;
    }
    // Battle: the bar's own values — never today's daily high and low merged into a 5- or 30-minute bar.
    if (isBattleView) return ohlcData;

    if (controlled) {
      if (isBombView) return bombDailyOhlc;
      // 1D / 1W at rest: the last bar only when it is the CURRENT session's
      // (1D) or week's (1W) — supplied today values are never merged into a
      // prior-session candle. Today's open slot holds only an observed open:
      // 1W never takes today's open as the week's; crypto never has one.
      const lc = chartData[chartData.length - 1];
      const today = sessionDateOf(Date.now(), controlledCrypto);
      const lcDate = lc ? calendarDateOf(lc.time) : '';
      const current = !!lc && (timeframe === '1W' ? lcDate >= weekStartOf(today) : lcDate === today);
      const tdHigh = positive(todayDailyCandle?.high);
      const tdLow = positive(todayDailyCandle?.low);
      const tdOpen = timeframe === '1W' ? null : positive(todayDailyCandle?.open);
      if (!current) {
        return { open: controlledCrypto ? null : tdOpen, high: tdHigh, low: tdLow, close: null, volume: 0 };
      }
      let open = null;
      if (!controlledCrypto) open = tdOpen ?? (isScaffold(lc) ? null : lc.open);
      return {
        open,
        high: tdHigh != null ? Math.max(lc.high, tdHigh) : lc.high,
        low: tdLow != null ? Math.min(lc.low, tdLow) : lc.low,
        close: lc.close,
        volume: lc.volume || 0,
      };
    }

    // Resting state: merge with daily aggregate for best-known H/L
    // Bomb view: use bombDailyOhlc (aggregates intraday candles + WS + realtime)
    if (isBombView && bombDailyOhlc) {
      return {
        open: bombDailyOhlc.open > 0 ? bombDailyOhlc.open : ohlcData.open,
        high: Math.max(ohlcData.high || 0, bombDailyOhlc.high || 0),
        low: (ohlcData.low > 0 && bombDailyOhlc.low > 0)
          ? Math.min(ohlcData.low, bombDailyOhlc.low)
          : (bombDailyOhlc.low > 0 ? bombDailyOhlc.low : ohlcData.low),
        close: ohlcData.close,
        volume: ohlcData.volume,
      };
    }

    // Non-bomb views (1D, 1W): correct with todayDailyCandle real-time data
    if (todayDailyCandle) {
      return {
        open: todayDailyCandle.open > 0 ? todayDailyCandle.open : ohlcData.open,
        high: Math.max(ohlcData.high || 0, todayDailyCandle.high || 0),
        low: (ohlcData.low > 0 && todayDailyCandle.low > 0)
          ? Math.min(ohlcData.low, todayDailyCandle.low)
          : (todayDailyCandle.low > 0 ? todayDailyCandle.low : ohlcData.low),
        close: ohlcData.close,
        volume: ohlcData.volume,
      };
    }

    return ohlcData;
  }, [ohlcData, isBombView, isBattleView, bombDailyOhlc, todayDailyCandle, controlled, controlledCrypto, chartData, timeframe, scaffoldTime]);

  // LV-9 (review LV2-1): the room the chart setup reads as it builds a chart (synced before any passive effect runs).
  useLayoutEffect(() => { planRoomRef.current = planRoom; }, [planRoom]);

  // Main chart setup
  useEffect(() => {
    if (holdBuild || !chartContainerRef.current || chartData.length === 0) return;

    const container = chartContainerRef.current;
    // LV-9 (V1.3's reading; review LV2-1): on 1D and 1W, while the setup's levels can be drawn, the chart is built with the
    // plan's room past its last bar (px), so every fit — at once or once the chart has its width — keeps it.
    const roomAtBuild = planRoomOf(planRoomRef.current, timeframe);

    const accentColor = isBombView ? 'rgba(245, 158, 11, ' : 'rgba(0, 255, 255, ';

    // For intraday bomb/spectate views (and Battle's bars), format times in ET
    const useETTimezone = isBombView || isBattleView;
    const etTimeFormatter = (timestamp) => {
      const date = new Date(timestamp * 1000);
      return date.toLocaleTimeString('en-US', {
        timeZone: 'America/New_York',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
    };

    const chart = createChart(container, {
      layout: {
        background: { type: 'solid', color: HOLO_COLORS.bgDeep },
        textColor: SCALE_TEXT,
      },
      grid: {
        vertLines: { color: accentColor + '0.03)' },
        horzLines: { color: accentColor + '0.03)' },
      },
      crosshair: {
        mode: 0,
        vertLine: { color: accentColor + '0.3)', width: 1, style: 2, labelBackgroundColor: HOLO_COLORS.bgDeep },
        horzLine: { color: accentColor + '0.3)', width: 1, style: 2, labelBackgroundColor: HOLO_COLORS.bgDeep },
      },
      ...(useETTimezone ? {
        localization: {
          timeFormatter: etTimeFormatter,
        },
      } : {}),
      timeScale: {
        ...(roomAtBuild > 0 ? { rightOffsetPixels: roomAtBuild } : {}),
        borderColor: accentColor + '0.15)',
        timeVisible: timeframe === '1D' || isBombView || isBattleView,
        secondsVisible: false,
        ...(useETTimezone ? {
          tickMarkFormatter: (time, tickMarkType) => {
            // Day boundaries (Year=0, Month=1, DayOfMonth=2): show date
            if (tickMarkType <= 2) {
              return new Date(time * 1000).toLocaleDateString('en-US', {
                timeZone: 'America/New_York',
                weekday: 'short',
                month: 'numeric',
                day: 'numeric',
              });
            }
            // Time within day: show time only
            return etTimeFormatter(time);
          },
        } : {}),
      },
      rightPriceScale: {
        borderColor: accentColor + '0.15)',
      },
      width: container.clientWidth,
      height: height,
      handleScroll: { vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: true },
    });

    chartRef.current = chart;
    builtRoomRef.current = { chart, room: roomAtBuild };

    if (isBombView) {
      // Bomb view: Background zones between bomb levels (added first for z-order)
      const zoneConfigs = [];
      if (bombLevels.length >= 7) {
        // Sort levels by price descending for zone pairing
        const sorted = [...bombLevels].sort((a, b) => b.price - a.price);
        // Zone pairs: [tenBagger→top], [doubleBagger→tenBagger], [bagger→doubleBagger], [baseline→bagger], [bust→baseline], [crash→bust], [meltdown→crash]
        const zoneDefs = [
          { upper: sorted[0], lower: sorted[1], color: 'rgba(255, 215, 0, 0.04)' },    // gold zone (tenBagger → doubleBagger)
          { upper: sorted[1], lower: sorted[2], color: 'rgba(255, 149, 0, 0.05)' },    // orange zone (doubleBagger → bagger)
          { upper: sorted[2], lower: sorted[3], color: 'rgba(0, 255, 136, 0.04)' },    // green zone (bagger → baseline)
          { upper: sorted[3], lower: sorted[4], color: 'rgba(255, 255, 255, 0.02)' },  // neutral zone (baseline → bust)
          { upper: sorted[4], lower: sorted[5], color: 'rgba(239, 68, 68, 0.06)' },    // light red (bust → crash)
          { upper: sorted[5], lower: sorted[6], color: 'rgba(239, 68, 68, 0.10)' },    // medium red (crash → meltdown)
        ];
        zoneDefs.forEach(z => zoneConfigs.push(z));
      }

      // Render zone AreaSeries (before candles for z-order)
      zoneConfigs.forEach(zone => {
        try {
          const areaSeries = chart.addSeries(AreaSeries, {
            topColor: zone.color,
            bottomColor: 'transparent',
            lineColor: 'transparent',
            lineWidth: 0,
            priceLineVisible: false,
            lastValueVisible: false,
            crosshairMarkerVisible: false,
            autoscaleInfoProvider: () => null,
          });
          // Fill the zone at the upper level price across all time points
          const zoneData = chartData.map(c => ({
            time: c.time,
            value: zone.upper.price,
          }));
          areaSeries.setData(zoneData);
          areaSeries.applyOptions({
            baseValue: { type: 'price', price: zone.lower.price },
          });
        } catch (zoneErr) {
          console.warn('[StockChart] Zone render error:', zoneErr);
        }
      });

      // Bomb view: CandlestickSeries (hourly) with bomb level price lines
      const bombSeries = chart.addSeries(CandlestickSeries, {
        upColor: HOLO_COLORS.green,
        downColor: '#ff4757',
        borderUpColor: HOLO_COLORS.green,
        borderDownColor: '#ff4757',
        wickUpColor: HOLO_COLORS.green,
        wickDownColor: '#ff4757',
        autoscaleInfoProvider: () => {
          if (isSpectateView && spectateLevel && chartData.length > 0) {
            // Spectate: tight Y-axis around current price, threshold, AND all visible candle data
            const latestClose = chartData[chartData.length - 1]?.close;
            if (latestClose) {
              const thresholdPrice = spectateLevel.price;
              // Include all candle highs/lows so no data is clipped
              const allHighs = chartData.map(c => c.high);
              const allLows = chartData.map(c => c.low);
              const lo = Math.min(latestClose, thresholdPrice, ...allLows);
              const hi = Math.max(latestClose, thresholdPrice, ...allHighs);
              const range = hi - lo;
              // 15% padding, minimum 0.2% of current price
              const padding = Math.max(range * 0.15, latestClose * 0.002);
              return { priceRange: { minValue: lo - padding, maxValue: hi + padding } };
            }
          }
          // Normal bomb view: fit all bomb levels
          if (bombLevels.length === 0) return null;
          const prices = bombLevels.map(l => l.price);
          const min = Math.min(...prices);
          const max = Math.max(...prices);
          const padding = (max - min) * 0.1;
          return { priceRange: { minValue: min - padding, maxValue: max + padding } };
        },
      });
      candleSeriesRef.current = bombSeries;

      try {
        bombSeries.setData(chartData);
      } catch (err) {
        console.error('[StockChart] bomb setData error:', err);
      }

      // Bomb crossing markers (safety: setMarkers may not exist in all versions)
      try {
        // v2 Ruling 15: no candle-derived crossing arrows on a measured-model position.
        const markers = bombData?.measured ? [] : detectBombCrossings(chartData, bombLevels);
        if (markers.length > 0 && typeof bombSeries.setMarkers === 'function') {
          bombSeries.setMarkers(markers.sort((a, b) => a.time - b.time));
        }
      } catch (markerErr) {
        console.warn('[StockChart] Bomb markers error:', markerErr);
      }

      // Volume histogram (same as normal chart)
      try {
        const volumeSeries = chart.addSeries(HistogramSeries, {
          priceFormat: { type: 'volume' },
          priceScaleId: 'volume',
          ...HELPER_SERIES,
        });
        volumeSeriesRef.current = volumeSeries;
        volumeSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.8, bottom: 0 },
        });
        volumeSeries.setData(chartData.map(c => ({
          time: c.time,
          value: c.volume || 0,
          color: c.close >= c.open
            ? 'rgba(0, 255, 136, 0.3)'
            : 'rgba(255, 71, 87, 0.3)',
        })));
      } catch (volErr) {
        console.warn('[StockChart] Bomb volume error:', volErr);
      }

      // Draw 7 bomb level price lines (with triggered-level styling)
      bombLevels.forEach(level => {
        try {
          const isTriggered = triggeredLevels.includes(level.tier);
          const isSpectateTarget = isSpectateView && spectateLevel?.tier === level.tier;
          const line = bombSeries.createPriceLine({
            price: level.price,
            color: isSpectateView
              ? (isSpectateTarget ? level.color : 'rgba(255,255,255,0.15)')
              : level.color,
            lineWidth: isTriggered ? 3 : (isSpectateTarget ? 4 : level.lineWidth),
            lineStyle: isTriggered ? 0 : level.lineStyle,
            axisLabelVisible: isTriggered || isSpectateTarget,
            title: isTriggered
              ? (level.points > 0 ? `\u2705 ${level.label} HIT!` : `\u274C ${level.label} HIT!`)
              : level.label,
          });
          bombPriceLinesRef.current.push(line);
        } catch (e) {
          console.warn('[StockChart] Bomb level error:', e);
        }
      });

      // Spectate mode: add starting price context line
      if (isSpectateView && bombData?.baselinePrice) {
        try {
          bombSeries.createPriceLine({
            price: bombData.baselinePrice,
            color: 'rgba(255, 255, 255, 0.35)',
            lineWidth: 1,
            lineStyle: 2, // Dashed
            axisLabelVisible: true,
            title: 'Start',
          });
        } catch (e) {
          console.warn('[StockChart] Start line error:', e);
        }
      }
    } else {
      // Normal view: Candlestick + volume. A sub-dollar asset's axis — and so the
      // labels of the S/R and tapped-level lines drawn on this series — takes
      // the modal's price precision; $1 and up keep the default two decimals.
      const decimals = priceDecimals(chartData[chartData.length - 1]?.close);
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: HOLO_COLORS.green,
        downColor: '#ff4757',
        borderUpColor: HOLO_COLORS.green,
        borderDownColor: '#ff4757',
        wickUpColor: HOLO_COLORS.green,
        wickDownColor: '#ff4757',
        ...(decimals > 2 ? { priceFormat: { type: 'price', precision: decimals, minMove: 1 / 10 ** decimals } } : {}),
      });
      candleSeriesRef.current = candleSeries;

      try {
        candleSeries.setData(chartData);
      } catch (err) {
        console.error('[StockChart] setData error:', err);
      }

      // Volume histogram
      try {
        const volumeSeries = chart.addSeries(HistogramSeries, {
          priceFormat: { type: 'volume' },
          priceScaleId: 'volume',
          ...HELPER_SERIES,
        });
        volumeSeriesRef.current = volumeSeries;

        volumeSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.8, bottom: 0 },
        });

        const volumeData = chartData.map(c => ({
          time: c.time,
          value: c.volume || 0,
          color: c.close >= c.open
            ? 'rgba(0, 255, 136, 0.3)'
            : 'rgba(255, 71, 87, 0.3)',
        }));

        volumeSeries.setData(volumeData);
      } catch (volErr) {
        console.warn('[StockChart] Volume error:', volErr);
      }
    }

    const isTimeframeChange = lastTimeframeRef.current !== timeframe;
    lastTimeframeRef.current = timeframe;

    if (isSpectateView) {
      // Spectate: wider candles, right margin, fit all returned candles
      // barSpacing 12+ makes hourly fallback candles large and readable
      chart.timeScale().applyOptions({ barSpacing: 12, rightOffset: 3 });
      // Wait a frame for chart to process data before fitting
      requestAnimationFrame(() => {
        if (chartRef.current) {
          chart.timeScale().fitContent();
          chart.timeScale().scrollToRealTime();
        }
      });
      savedRangeRef.current = null;
    } else if (!isTimeframeChange && savedRangeRef.current && (savedRoomRef.current === roomAtBuild || rangeAt(savedRangeRef.current, savedBarsRef.current.last) !== 'all')) {
      // Same timeframe, data-only update — restore user's zoom/pan position. Taken with another plan room (LV2-1, LB2-5): a
      // fitted range is fitted with this one (below); a range moved back is restored exactly; one at the latest bars keeps
      // its zoom, shifted by the change of room.
      const saved = savedRangeRef.current;
      const range = savedRoomRef.current === roomAtBuild || rangeAt(saved, savedBarsRef.current.last) === 'back' ? saved : roomShifted(saved, roomAtBuild - savedRoomRef.current, savedBarsRef.current.width);
      try {
        chart.timeScale().setVisibleLogicalRange(range);
      } catch {
        chart.timeScale().fitContent();
      }
    } else {
      // Initial load or timeframe change — auto-fit to show all data
      chart.timeScale().fitContent();
      savedRangeRef.current = null;
    }

    // OHLC: set default to latest candle (bomb view: daily aggregate)
    const lastCandle = chartData[chartData.length - 1];
    if (isBombView && bombDailyOhlc) {
      setOhlcData(bombDailyOhlc);
    } else if (lastCandle) {
      setOhlcData({
        open: lastCandle.open,
        high: lastCandle.high,
        low: lastCandle.low,
        close: lastCandle.close,
        volume: lastCandle.volume || 0,
      });
    }

    // OHLC: update on crosshair move (throttled to ~20fps)
    chart.subscribeCrosshairMove((param) => {
      const now = Date.now();
      // ST-9: where a top line is handed, leaving a bar is never dropped by the throttle (the top line comes back); on the
      // read's path, never at all (review L1-3).
      if (now - lastCrosshairUpdateRef.current < 50 && !((topLineWantedRef.current || readPathRef.current) && !param.time)) return;
      lastCrosshairUpdateRef.current = now;

      if (param.time && candleSeriesRef.current) {
        const candle = param.seriesData.get(candleSeriesRef.current);
        if (candle) {
          const vol = volumeSeriesRef.current
            ? param.seriesData.get(volumeSeriesRef.current)
            : null;
          isHoveringCandleRef.current = true;
          if (topLineWantedRef.current) setOverBar(true);
          setOhlcData({
            // B-10 / E-1 item 4: the scaffold's open is rendering only.
            open: controlled && isScaffold({ time: param.time, open: candle.open, close: candle.close }) ? null : candle.open,
            high: candle.high,
            low: candle.low,
            close: candle.close,
            volume: vol?.value || 0,
          });
        }
      } else {
        isHoveringCandleRef.current = false;
        if (topLineWantedRef.current) setOverBar(false);
        if (isBombView && bombDailyOhlc) {
          setOhlcData(bombDailyOhlc);
        } else if (lastCandle) {
          setOhlcData({
            open: lastCandle.open,
            high: lastCandle.high,
            low: lastCandle.low,
            close: lastCandle.close,
            volume: lastCandle.volume || 0,
          });
        }
      }
    });

    // FX-10: the OHLC row stops short of the right price scale, whose width the library sets from its labels — read
    // after each layout (the first frame, a resize, a pan or zoom that changes the labels). A chart that cannot say
    // (0 px before its first layout, or a test's fake) leaves the row as it was.
    const measureAxis = () => {
      try {
        const w = chart.priceScale('right').width();
        if (Number.isFinite(w) && w > 0) setAxisWidth((p) => (p === w ? p : w));
      } catch { /* not measurable: the row keeps today's style */ }
    };
    const axisFrame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(measureAxis) : null;
    try { chart.timeScale().subscribeVisibleLogicalRangeChange?.(measureAxis); } catch { /* none */ }

    // ResizeObserver for responsive
    const resizeObserver = new ResizeObserver(() => {
      if (chartRef.current && container) {
        chartRef.current.applyOptions({ width: container.clientWidth });
        measureAxis();
      }
    });
    resizeObserver.observe(container);

    return () => {
      if (axisFrame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(axisFrame);
      // Save visible range before destruction so data-only updates can restore it
      try {
        if (chartRef.current) {
          savedRangeRef.current = chart.timeScale().getVisibleLogicalRange();
          savedRoomRef.current = builtRoomRef.current.chart === chart ? builtRoomRef.current.room : 0;
          // LB2-5: where the range sat; the width read only where a plan room is in play (no new call anywhere else).
          const roomInPlay = savedRoomRef.current > 0 || planRoomOf(planRoomRef.current, timeframe) > 0;
          savedBarsRef.current = { last: chartData.length - 1, width: roomInPlay && typeof chart.timeScale().width === 'function' ? chart.timeScale().width() : 0 };
        }
      } catch { /* chart may already be disposed */ }
      resizeObserver.disconnect();
      smaSeriesRefs.current = [];
      trendlineSeriesRef.current = [];
      levelLinesRef.current = [];
      highlightLineRef.current = null;
      bombPriceLinesRef.current = [];
      volumeSeriesRef.current = null;
      // ST-9 (review RS2-2): no bar is touched on a chart that is going. A phone's crosshair outlives the lift and the
      // library unsubscribes its handlers before it removes the chart, so no leave event comes: the top line is reset
      // here. (overBar is only ever true where a top line is handed, so elsewhere this sets false to false: no render.)
      setOverBar(false);
      // NR-4 / NR-5 (the build's browser run): the library never tells a series' primitive that its chart went, and a
      // primitive still holding the chart's requestUpdate makes the removed chart draw ("Object is disposed"). The marks'
      // primitive is told here, before the chart goes: no refresh and no deferred hand-back reach it after.
      { const rm = ruleMarksRef.current; if (rm) { try { rm.primitive.detached?.(); } catch { /* ok */ } } }
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
    };
  }, [chartData, height, holdBuild, timeframe, isBombView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // The read's path: the chart is rebuilt when its height changes (a wide view resized; a phone's plot is one height,
  // ST-1); the overlays below re-apply to the new chart then. Off the read's path (null) their dependencies are today's.
  // NR-1: none while the build is held (no chart to re-apply to); the height once it is built.
  const overlayRebuild = readPath ? (holdBuild ? null : height) : null;

  // Bomb view: subtle style enhancement when price is within 0.5% of a threshold
  // No animation — just thicker line + brighter color to signal proximity
  useEffect(() => {
    if (!isBombView || bombLevels.length === 0 || bombPriceLinesRef.current.length === 0) return;
    if (!chartData || chartData.length === 0) return;

    const latestClose = chartData[chartData.length - 1]?.close;
    if (!latestClose) return;

    bombLevels.forEach((level, idx) => {
      if (level.tier === 'baseline') return;
      const line = bombPriceLinesRef.current[idx];
      if (!line) return;
      const dist = Math.abs(latestClose - level.price) / level.price;
      const isClose = dist < 0.005;
      try {
        if (isClose) {
          line.applyOptions({
            lineWidth: 3,
            lineStyle: 0, // Solid when close
          });
        }
      } catch { /* line may be removed */ }
    });
  }, [isBombView, bombLevels, chartData]);

  // SMA overlay
  useEffect(() => {
    if (!chartRef.current || !candleSeriesRef.current) return;
    if (isBombView) return;

    // Remove existing SMA series
    smaSeriesRefs.current.forEach(s => {
      try { chartRef.current.removeSeries(s); } catch { /* already removed */ }
    });
    smaSeriesRefs.current = [];

    if (!showSMA || !smaData) return;

    // Detect intraday
    const sampleDate = ohlcvData?.[0]?.date || ohlcvData?.[0]?.datetime || '';
    const isIntraday = typeof sampleDate === 'string' && (sampleDate.includes('T') || sampleDate.includes(':'));

    const configs = [
      { key: 'sma20', color: '#00d9ff', width: 1 },
      { key: 'sma50', color: '#f59e0b', width: 1 },
    ];

    configs.forEach(({ key, color, width }) => {
      const data = smaData[key];
      if (!data || data.length === 0) return;

      try {
        const series = chartRef.current.addSeries(LineSeries, {
          color,
          lineWidth: width,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });

        // SMA data is newest-first, reverse for chart
        const formatted = [...data].reverse()
          .map(d => ({
            time: formatTime(d.date, isIntraday),
            value: d.value,
          }))
          .filter(d => d.time != null && Number.isFinite(d.value));

        if (formatted.length > 0) {
          series.setData(formatted);
          smaSeriesRefs.current.push(series);
        } else {
          chartRef.current.removeSeries(series);
        }
      } catch (e) {
        console.warn(`[StockChart] SMA ${key} error:`, e);
      }
    });
  }, [showSMA, smaData, chartData, ohlcvData, isBombView, overlayRebuild]);

  // S/R level overlay
  useEffect(() => {
    if (!candleSeriesRef.current) return;
    if (isBombView) return;

    // Remove existing level lines
    levelLinesRef.current.forEach(line => {
      try { candleSeriesRef.current.removePriceLine(line); } catch { /* ok */ }
    });
    levelLinesRef.current = [];

    if (!showSR || !levels) return;

    const allLevels = [
      ...(levels.support || []).map(l => ({ ...l, type: 'SUPPORT' })),
      ...(levels.resistance || []).map(l => ({ ...l, type: 'RESISTANCE' })),
    ];

    allLevels.forEach(level => {
      try {
        const isSupport = level.type === 'SUPPORT';
        const line = candleSeriesRef.current.createPriceLine({
          price: level.price,
          color: isSupport ? 'rgba(0, 255, 136, 0.5)' : 'rgba(255, 71, 87, 0.5)',
          lineWidth: 1,
          lineStyle: 2, // Dashed
          axisLabelVisible: true,
          title: '',
        });
        levelLinesRef.current.push(line);
      } catch (e) {
        console.warn('[StockChart] Level line error:', e);
      }
    });
  }, [showSR, levels, chartData, isBombView, overlayRebuild]);

  // Trendline overlay (auto-drawn, 1D and 1W only)
  useEffect(() => {
    if (!chartRef.current) return;

    // Remove existing trendline series
    trendlineSeriesRef.current.forEach(s => {
      try { chartRef.current.removeSeries(s); } catch { /* already removed */ }
    });
    trendlineSeriesRef.current = [];

    if (!trendlines || trendlines.length === 0) return;

    trendlines.forEach(tl => {
      try {
        const series = chartRef.current.addSeries(LineSeries, {
          color: tl.type === 'support'
            ? 'rgba(100, 180, 255, 0.6)'   // Soft blue (Finviz support)
            : 'rgba(180, 120, 255, 0.6)',   // Soft purple (Finviz resistance)
          lineWidth: 2,
          lineStyle: 0, // Solid
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });

        series.setData([tl.startPoint, tl.endPoint]);
        trendlineSeriesRef.current.push(series);
      } catch (e) {
        console.warn('[StockChart] Trendline error:', e);
      }
    });
  }, [trendlines, chartData, overlayRebuild]);

  // Active highlight line (from TechnicalTabV2 tap)
  useEffect(() => {
    if (!candleSeriesRef.current) return;
    if (isBombView) return;

    if (highlightLineRef.current) {
      try { candleSeriesRef.current.removePriceLine(highlightLineRef.current); } catch { /* ok */ }
      highlightLineRef.current = null;
    }

    if (!activeHighlight?.price) return;

    try {
      const isSupport = activeHighlight.type === 'SUPPORT';
      highlightLineRef.current = candleSeriesRef.current.createPriceLine({
        price: activeHighlight.price,
        color: isSupport ? HOLO_COLORS.green : '#ff4757',
        lineWidth: 2,
        lineStyle: 0, // Solid
        axisLabelVisible: true,
        title: '',
      });
    } catch (e) {
      console.warn('[StockChart] Highlight line error:', e);
    }
  }, [activeHighlight, chartData, isBombView, overlayRebuild]);

  // Build C (BC-8, BC-9): the record's price lines — the measured entry, the
  // idea's conditions behind the Idea pill, a tapped pack item's price. Absent
  // or empty: nothing is drawn and no library call is made. The chart effect
  // above rebuilds the series whenever ANY of its dependencies change, so this
  // effect and the markers' carry the same dependencies (declared after it, they
  // run after it in the same commit and re-apply to the new series — review
  // C1/D4); lines left on a series that no longer exists are simply forgotten,
  // never removed from it. Only the open line shows a price-axis tag (D8).
  const hasIdeaLines = Array.isArray(priceLines) && priceLines.some((l) => l?.group === 'idea');
  useEffect(() => {
    const series = candleSeriesRef.current;
    const held = sheetLinesRef.current;
    if (held.series === series && series) {
      held.lines.forEach((line) => { try { series.removePriceLine(line); } catch { /* ok */ } });
    }
    sheetLinesRef.current = { series, lines: [] };
    if (!series || isBombView || !Array.isArray(priceLines) || priceLines.length === 0) return;
    // Battle (BC2-1 / BC2-5): an intraday day's range can sit inside a rung step, so the entry line and
    // the next rung each way would fall off the scale — Battle's scale takes them in (record and rung lines).
    if (isBattleView) {
      const inScale = priceLines.filter((l) => (l?.group === 'record' || l?.group === 'rung') && Number.isFinite(l.price) && l.price > 0).map((l) => l.price);
      if (inScale.length) {
        try {
          series.applyOptions({
            autoscaleInfoProvider: (base) => {
              const r = base();
              if (!r || !r.priceRange) return r;
              return { ...r, priceRange: { minValue: Math.min(r.priceRange.minValue, ...inScale), maxValue: Math.max(r.priceRange.maxValue, ...inScale) } };
            },
          });
        } catch { /* the series is gone */ }
      }
    }
    for (const l of priceLines) {
      if (!l || typeof l.price !== 'number' || !Number.isFinite(l.price) || l.price <= 0) continue;
      if (l.group === 'idea' && !showIdea) continue;
      try {
        sheetLinesRef.current.lines.push(series.createPriceLine({
          price: l.price,
          ...(l.color ? { color: l.color } : {}),
          lineWidth: l.emphasis ? 2 : 1,
          lineStyle: l.group === 'record' ? 0 : 2, // record solid, idea / pin dashed
          // The open line's price tag (D8) — and Battle's rung lines always (their price is 💣's string, BC2-5).
          axisLabelVisible: l.emphasis === true || l.group === 'rung',
          title: l.title || '',
        }));
      } catch (e) {
        console.warn('[StockChart] Sheet line error:', e);
      }
    }
  }, [priceLines, showIdea, chartData, height, holdBuild, timeframe, isBombView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // NR-4: the dots handed to the library again, each where the marks' layout put it (no sides: as built).
  const pushDots = () => {
    const plugin = markersPluginRef.current;
    const base = dotBaseRef.current;
    if (!plugin || plugin.series !== candleSeriesRef.current || base.series !== plugin.series) return;
    try { plugin.api.setMarkers(dotMarkers(base.list, dotSidesRef.current)); } catch { /* the dots stay */ }
  };
  // NR-4: what the marks' layout is handed — the dots' bars and their sides, while the Rule chip is on and marks are
  // drawn; else nothing, and any dot moved goes back to its place. The bars are kept (the same object) while they are the
  // same, so a hand-back's new sides alone never restart the primitive's count of hand-backs (DOT_PUSH_MAX).
  const syncDots = () => {
    const base = dotBaseRef.current;
    const on = dotsOnRef.current && !!base.series && base.series === candleSeriesRef.current && base.list.length > 0;
    if (!on && dotSidesRef.current.size > 0) { dotSidesRef.current = new Map(); pushDots(); }
    const prev = dotInRef.current;
    const bars = on ? dotBarsOf(base.list, chartData) : null;
    const next = on ? { bars: prev && JSON.stringify(prev.bars) === JSON.stringify(bars) ? prev.bars : bars, sides: dotSidesRef.current } : null;
    const same = prev === next || (prev && next && prev.sides === next.sides && prev.bars === next.bars);
    if (same) return;
    dotInRef.current = next;
    ruleMarksRef.current?.primitive?.refresh?.();
  };
  // NR-5: the open pin's caption's box in the pane, for the stub's words; true where it changed.
  const measureCaption = () => {
    const el = captionElRef.current;
    const host = chartContainerRef.current;
    let box = null;
    if (el && host && ruleMarksRef.current) {
      const r = el.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) box = { x0: r.left - h.left, x1: r.right - h.left, y0: r.top - h.top, y1: r.bottom - h.top };
    }
    const prev = captionBoxRef.current;
    if (prev === box || (prev && box && ['x0', 'x1', 'y0', 'y1'].every((k) => Math.abs(prev[k] - box[k]) < 0.5))) return false;
    captionBoxRef.current = box;
    ruleMarksRef.current?.primitive?.refresh?.();
    return true;
  };
  const onDotsRef = useRef(null);
  onDotsRef.current = (sides) => {
    if (!dotsOnRef.current || !(sides instanceof Map)) return;
    dotSidesRef.current = sides;
    pushDots();
    syncDots();
  };

  // Build C (BC-8): the record as dots, 1D only (1W draws the price pins only),
  // through createSeriesMarkers — re-applied whenever the series is rebuilt
  // (a new series gets a new markers plugin; the effect carries the chart
  // effect's dependencies — review C1/D4). A marker's time IS its day's bar
  // time (Phase 0 §N); a day with no bar on the chart draws nothing. Markers
  // are dots: the ONE open label is a caption over the chart (below), never
  // canvas text the pane clips at its right edge (review D6).
  useEffect(() => {
    const series = candleSeriesRef.current;
    const plugin = markersPluginRef.current;
    const want = !!series && !isBombView && (timeframe === '1D' || (battlePill != null && (timeframe === '1W' || isBattleView))) && Array.isArray(markers) && markers.length > 0;
    if (!want) {
      dotBaseRef.current = { series, list: [] };
      syncDots();
      if (plugin && plugin.series === series && series) { try { plugin.api.setMarkers([]); } catch { /* ok */ } }
      return;
    }
    const list = markers
      .map((m) => ({ m, time: markerBarTime(m) }))
      .filter(({ m, time }) => m && time != null)
      .map(({ m, time }) => ({
        time,
        position: m.position || 'aboveBar',
        shape: m.shape || 'circle',
        ...(m.color ? { color: m.color } : {}),
        ...(m.text ? { size: 1.5 } : {}),
        ...(m.id ? { id: m.id } : {}),
      }))
      .sort((a, b) => a.time - b.time);
    // NR-4: each dot where the marks' layout last put it (none: as built).
    if (dotBaseRef.current.series !== series) dotSidesRef.current = new Map();
    dotBaseRef.current = { series, list };
    const shown = dotMarkers(list, dotSidesRef.current);
    try {
      if (plugin && plugin.series === series) plugin.api.setMarkers(shown);
      else markersPluginRef.current = { series, api: createSeriesMarkers(series, shown) };
    } catch (e) {
      console.warn('[StockChart] Markers error:', e);
    }
    syncDots();
  }, [markers, chartData, height, holdBuild, timeframe, isBombView, isBattleView, battlePill, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]); // eslint-disable-line react-hooks/exhaustive-deps -- markerBarTime reads chartData, timeframe and isBattleView, all listed

  // A tap on a marker (BC2-3: the 1D / 1W counted marker opens Battle): the library's own hit test.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || typeof onMarkerTap !== 'function' || typeof chart.subscribeClick !== 'function') return undefined;
    const onClick = (param) => { if (typeof param?.hoveredObjectId === 'string') onMarkerTap(param.hoveredObjectId); };
    chart.subscribeClick(onClick);
    return () => { try { chart.unsubscribeClick(onClick); } catch { /* the chart is gone */ } };
  }, [onMarkerTap, chartData, height, holdBuild, timeframe, isBombView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // The Chart view's read (MK-4 – MK-6): the rule's marks, as one series primitive on the candle series, re-attached
  // whenever the series is rebuilt (this effect carries the chart effect's dependencies, as the markers' does —
  // review C1/D4), updated in place otherwise (lit / unlit: setScene + requestUpdate, never a rebuild). The
  // library repaints it on every pan, zoom, resize and price-scale drag. Absent props: no library call at all.
  // Review LV2-2: the prices whose own tags the price scale shows (S/R while on, a tapped level, an opened line), for the
  // marks' primitive to stack its labels around while the plan is drawn. A ref, read at paint time; no library call.
  // Review LB2-2: and the price of every line the chart draws across the pane (S/R while on, a tapped level, each price
  // line drawn — the idea's while its pill is on), for the plan's words to keep off.
  const axisFixedRef = useRef([]);
  const linePricesRef = useRef([]);
  useEffect(() => {
    const out = [];
    const lines = [];
    const num = (p) => typeof p === 'number' && Number.isFinite(p);
    if (showSR && levels) for (const l of [...(levels.support || []), ...(levels.resistance || [])]) { out.push(l?.price); lines.push(l?.price); }
    if (activeHighlight?.price) { out.push(activeHighlight.price); lines.push(activeHighlight.price); }
    for (const l of Array.isArray(priceLines) ? priceLines : []) {
      if (!l || (l.group === 'idea' && !showIdea)) continue;
      if (l.emphasis === true) out.push(l.price);
      if (num(l.price) && l.price > 0) lines.push(l.price);
    }
    axisFixedRef.current = out.filter(num);
    linePricesRef.current = lines.filter(num);
  }, [showSR, levels, activeHighlight, priceLines, showIdea]);
  const ruleOn = ruleChip?.on === true;
  const wantsRuleMarks = (ruleMarks != null && typeof ruleMarks === 'object' && Array.isArray(ruleMarks.shown) && (ruleMarks.shown.length > 0 || (ruleMarks.plan != null && typeof ruleMarks.plan === 'object') || (ruleMarks.planScale != null && typeof ruleMarks.planScale === 'object'))) || (dailyStub != null && typeof dailyStub === 'object');
  useEffect(() => {
    const series = candleSeriesRef.current;
    const held = ruleMarksRef.current;
    if (held && held.series !== series) ruleMarksRef.current = null; // the old series went with its chart
    const want = !!series && !isBombView && wantsRuleMarks;
    if (!want) {
      const cur = ruleMarksRef.current;
      if (cur && cur.series === series && series) { try { series.detachPrimitive(cur.primitive); } catch { /* ok */ } }
      ruleMarksRef.current = null;
      if (dotsOnRef.current) { dotsOnRef.current = false; syncDots(); }
      return;
    }
    if (typeof series.attachPrimitive !== 'function') return;
    let cur = ruleMarksRef.current;
    if (!cur) {
      const token = (name, fallback) => { try { return readToken(name) || fallback; } catch { return fallback; } };
      const primitive = new RuleMarksPrimitive({ ink: token('ink', 'white'), paper: token('bg-dashboard', 'black'), font: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', format: formatPriceBare, plan: { stop: token('neg', 'white'), target: token('pos', 'white') }, fixedPrices: () => axisFixedRef.current, linePrices: () => linePricesRef.current, dots: () => dotInRef.current, onDots: (sides) => onDotsRef.current?.(sides), caption: () => captionBoxRef.current, stubBack: { fill: HOLO_COLORS.bgDeep, stroke: HOLO_COLORS.borderSubtle } });
      try { series.attachPrimitive(primitive); } catch (e) { console.warn('[StockChart] Rule marks error:', e); return; }
      cur = { series, primitive };
      ruleMarksRef.current = cur;
    }
    const onDaily = (timeframe === '1D' || timeframe === '1W') && !isBattleView;
    const items = onDaily && ruleMarks ? placeMarks({ ...ruleMarks, barTimes: chartData.map((b) => b.time), timeframe }) : [];
    // LV-9: the setup's plan lines, on 1D and 1W only (never the Battle chart); no plan, no key in the scene.
    const plan = onDaily && ruleMarks?.plan ? placePlan({ plan: ruleMarks.plan, barTimes: chartData.map((b) => b.time), timeframe, words: ruleMarks.plan.words }) : null;
    // FA-9: the levels card's stop and target for the price scale on every card (drawn only with `plan`); 1D and 1W only.
    const scaled = onDaily && ruleMarks?.planScale ? placePlan({ plan: ruleMarks.planScale, barTimes: chartData.map((b) => b.time), timeframe, words: null }) : null;
    const planScale = scaled ? { stop: scaled.stop, target: scaled.target, time: scaled.time } : null;
    // FU-6: no mark under the OHLC row or the basis note. Where marks are drawn, the price scale's top margin is at
    // least that height and a square (the series' own margins kept — the markers' among them); with none drawn the
    // scale is the base one. The squares themselves keep below it too (the primitive's top inset).
    if (!cur.provider) {
      const primitive = cur.primitive;
      const chart = chartRef.current;
      cur.provider = (base) => {
        let r = base();
        // NR-4 (the build's browser run): while the layout has moved a dot, the scale keeps the markers' margins as built —
        // the library sizes them from the sides its markers are on, so a dot's new side moved the scale, the marks with it,
        // and so the dots again (on 1W at 390 × 844, without end). The markers' are the series' only margins.
        if (r && dotSidesRef.current.size > 0) {
          let bs = null;
          try { bs = chart?.timeScale?.()?.options?.()?.barSpacing ?? null; } catch { bs = null; }
          const held = markersMargins(dotBaseRef.current.list, bs);
          if (held) r = { priceRange: r.priceRange, margins: held };
        }
        const sc = primitive.scene || {};
        // FA-9: the levels in the scale count as drawn, so the margin is the same on every card where they exist.
        const drawn = (Array.isArray(sc.items) && sc.items.length > 0) || !!sc.stub || !!sc.plan || !!sc.planScale;
        const clear = overlayClearRef.current.px;
        if (!r || !primitive.attachedTo || !drawn || !(clear > 0)) return r;
        let h = null;
        try { h = chart?.paneSize?.()?.height ?? null; } catch { h = null; }
        if (!(typeof h === 'number' && h > 0)) return r;
        const need = Math.max(0, clear + SQUARE - SCALE_TOP * h);
        const m = r.margins || null;
        return { priceRange: r.priceRange, margins: { above: Math.max(m?.above ?? 0, need), below: m?.below ?? 0 } };
      };
      try { series.applyOptions({ autoscaleInfoProvider: cur.provider }); } catch { /* the base scale stays */ }
    }
    cur.primitive.setTopInset?.(overlayClearRef.current.px);
    // NR-4: the dots are the layout's to place only with the Rule chip on and marks drawn.
    dotsOnRef.current = ruleOn && items.length > 0;
    syncDots();
    measureCaption();
    cur.primitive.setScene({ items, stub: isBattleView && dailyStub ? dailyStub : null, ...(plan ? { plan } : {}), ...(planScale ? { planScale } : {}) });
  }, [ruleMarks, ruleOn, dailyStub, wantsRuleMarks, chartData, height, holdBuild, timeframe, isBombView, isBattleView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]); // eslint-disable-line react-hooks/exhaustive-deps -- syncDots reads refs and chartData, listed

  // LV-9 (V1.3's reading; review LV2-1): while the record's levels can be drawn, the 1D / 1W range leaves the plan its room
  // past the last bar — on every card alike, so a step of the strip never moves the range — and the plan lines run from
  // the record's day into it, their words clear of the candles (round 7 D, J). A chart is built with the room (the chart
  // setup above); this hands it to a chart already built when the room comes or goes without a rebuild (the read
  // arriving, the card going). Absent on a chart built without it: no call at all — the range as before.
  useEffect(() => {
    const chart = chartRef.current;
    const built = builtRoomRef.current;
    if (!chart || built.chart !== chart) return;
    const room = planRoomOf(planRoom, timeframe);
    if (room === built.room) return;
    // The room came or went on a chart built without it (or with it): handed to the same chart. A fitted range (or one not
    // yet laid out) is fitted again with it, every bar still shown. The library moves the range's right edge to the room
    // (review LB2-5): a range the reader moved back from the latest bars is put back exactly; one at the latest bars keeps
    // its zoom, the last bar given the room.
    try {
      const ts = chart.timeScale();
      const r = ts.getVisibleLogicalRange();
      const at = rangeAt(r, chartData.length - 1);
      ts.applyOptions({ rightOffsetPixels: room });
      if (at === 'all') ts.fitContent();
      else if (at === 'back') ts.setVisibleLogicalRange(r);
      built.room = room;
    } catch { /* the range as it is */ }
  }, [planRoom, chartData, height, holdBuild, timeframe, isBombView, isBattleView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // SE-1 (build prompt of 4 Dec 2026): on open and on a change of timeframe, the read's 1D and 1W charts show their last N
  // bars (N = the plot's width ÷ 7 px, at least 30, at most every bar: chartProps.recentRange), the plan's room kept. Once
  // per timeframe: applied only to a range still showing every bar (the chart's own fit); a range the player has moved is
  // kept, and so is every range after (a rebuild restores the saved range, the chart setup above). The plot's width is the
  // time scale's, known only once the chart has laid out — so it is read a frame later. Absent (false): nothing here runs.
  useEffect(() => {
    const st = recentRef.current;
    if (st.timeframe !== timeframe) { st.timeframe = timeframe; st.settled = false; }
    const chart = chartRef.current;
    if (!recentBars || st.settled || !chart || (timeframe !== '1D' && timeframe !== '1W') || typeof requestAnimationFrame !== 'function') return undefined;
    let frame = null;
    let tries = 0;
    const settle = () => {
      frame = null;
      if (chartRef.current !== chart) return;
      try {
        const ts = chart.timeScale();
        const width = ts.width();
        // not laid out yet: a few frames more, then the fit stays
        if (!(Number.isFinite(width) && width > 0)) { if (++tries < 5) frame = requestAnimationFrame(settle); return; }
        st.settled = true;
        const last = chartData.length - 1;
        if (rangeAt(ts.getVisibleLogicalRange(), last) !== 'all') return; // the player's own range
        const range = recentRange({ count: chartData.length, width, room: builtRoomRef.current.chart === chart ? builtRoomRef.current.room : 0 });
        if (range) ts.setVisibleLogicalRange(range);
      } catch { st.settled = true; /* the range as it is */ }
    };
    frame = requestAnimationFrame(settle);
    return () => { if (frame !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame); };
  }, [recentBars, planRoom, chartData, height, holdBuild, timeframe, isBombView, isBattleView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // SE-5 (build prompt of 4 Dec 2026; Phase 0 point 4): the last-price tag's colour follows the day's change — the header's
  // ▲ / ▼ (ShellHeader.dayToneOf), handed as `lastPriceTone` — not the last candle's open (the library's default, which on
  // the founder's DIS screen read red at ▲ 0.14 %). On 1D and 1W only; handed to each chart as it is built. A tone that goes
  // (the change no longer known) hands the series back to the library's own colour.
  const toneSeriesRef = useRef(null);
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;
    const tone = (timeframe === '1D' || timeframe === '1W') && (lastPriceTone === 'up' || lastPriceTone === 'down' || lastPriceTone === 'flat') ? TAG_TONE[lastPriceTone] : null;
    try {
      if (tone) { series.applyOptions({ priceLineColor: tone }); toneSeriesRef.current = series; }
      else if (toneSeriesRef.current === series) { series.applyOptions({ priceLineColor: '' }); toneSeriesRef.current = null; }
    } catch { /* the library's own colour */ }
  }, [lastPriceTone, chartData, height, holdBuild, timeframe, isBombView, isBattleView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // FA-6 (build prompt of 4 Dec 2026, founder Q-7): on the read's path a touch's crosshair leaves when the finger lifts — the
  // library's own setting (its default keeps it until the next tap, so the top line stayed on a bar's O/H/L/C). Handed to
  // every chart the read's path builds or reaches; off the path, nothing (the library's default, as today).
  const trackChartRef = useRef(null);
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    try {
      if (readPath) { chart.applyOptions({ trackingMode: { exitMode: TRACKING_EXIT.onTouchEnd } }); trackChartRef.current = chart; }
      else if (trackChartRef.current === chart) { chart.applyOptions({ trackingMode: { exitMode: TRACKING_EXIT.onNextTap } }); trackChartRef.current = null; }
    } catch { /* the library's own */ }
  }, [readPath, chartData, height, holdBuild, timeframe, isBombView, isBattleView, isSpectateView, bombLevels, triggeredLevels, spectateLevel, bombDailyOhlc, symbol, controlled, scaffoldTime]);

  // FU-6: the height the price scale keeps clear — the bottom of the plot's top line (the OHLC row, or ST-9's today so
  // far; it wraps on a narrow plot, FX-10); held at its largest for this plot's height and width, so a crosshair that
  // changes the row's words never moves the scale. Measured only while the read's marks are wanted.
  useLayoutEffect(() => {
    if (!wantsRuleMarks) return;
    const row = ohlcRowRef.current;
    const width = chartContainerRef.current?.clientWidth ?? 0;
    const key = `${height}|${width}`;
    const bottomOf = (el) => (el ? el.offsetTop + el.offsetHeight : 0);
    // review RS2-3: at rest beside the top line, the O/H/L/C row a touch will show (laid out unseen) counts too
    const px = Math.max(bottomOf(row), bottomOf(ohlcGhostRef.current));
    const held = overlayClearRef.current;
    const next = held.key === key ? Math.max(held.px, px) : px;
    if (held.key === key && next === held.px) return;
    overlayClearRef.current = { key, px: next };
    const cur = ruleMarksRef.current;
    if (!cur) return;
    cur.primitive.setTopInset?.(next);
    if (cur.provider) { try { cur.series.applyOptions({ autoscaleInfoProvider: cur.provider }); } catch { /* ok */ } }
  });

  // The open marker's label (BC-8: one open label), when its marker has a bar on the chart.
  const openPin = (() => {
    if (isBombView || !Array.isArray(markers)) return null;
    if (timeframe !== '1D' && !(battlePill != null && (timeframe === '1W' || isBattleView))) return null;
    const m = markers.find((x) => x && typeof x.text === 'string' && x.text);
    if (!m || markerBarTime(m) == null) return null;
    return m;
  })();
  // NR-5: after each render, while the marks' primitive is on the chart, the open pin's caption's box (in the chart's
  // box, the pane's frame) — handed on only when it moves; none without a caption.
  useLayoutEffect(() => { measureCaption(); });

  const pillStyle = (active, variant) => {
    const isBomb = variant === 'bomb';
    return {
      padding: '4px 10px',
      borderRadius: '12px',
      border: active
        ? `1px solid ${isBomb ? 'rgba(245, 158, 11, 0.5)' : 'rgba(0, 217, 255, 0.5)'}`
        : `1px solid ${HOLO_COLORS.borderSubtle}`,
      background: active
        ? (isBomb ? 'rgba(245, 158, 11, 0.2)' : 'rgba(0, 217, 255, 0.2)')
        : HOLO_COLORS.borderSubtle,
      color: active ? (isBomb ? '#f59e0b' : HOLO_COLORS.primary) : HOLO_COLORS.textSecondary,
      fontSize: '11px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.2s',
    };
  };
  // ST-12 (build prompt of 3 Dec 2026): on the read's path every control of the bar is a phone's tap target, 44 × 44 at
  // least, around the same pill (its look kept; its label the buttons' size, as the Rule chip's); everywhere else, today's
  // pill. `key` for a mapped pill.
  const pillButton = (key, active, variant, props, label) => (readPath
    ? <button key={key} type="button" {...props} style={TAP_TARGET}><span style={{ ...pillStyle(active, variant), fontSize: 'inherit' }}>{label}</span></button>
    : <button key={key} {...props} style={pillStyle(active, variant)}>{label}</button>);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', background: HOLO_COLORS.bgDeep }}>
      {/* Control bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '6px 12px',
        background: HOLO_COLORS.bgCard,
        borderBottom: `1px solid ${isBombView ? 'rgba(245, 158, 11, 0.1)' : 'rgba(0, 255, 255, 0.05)'}`,
        // A battle mount's bar (1D 1W Battle · SMA S/R Idea, and the read's Rule) is wider than a 320 px phone — it wraps
        // rather than run past the screen, with or without the read (FX-10). A browse mount's bar, as today.
        // ST-12: on the read's path the controls are 44 px tall already — the wrapped rows sit flush.
        ...(ruleChip || battlePill ? { flexWrap: 'wrap', rowGap: readPath ? '0px' : '6px' } : {}),
      }}>
        {/* Timeframe pills */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {(battlePill ? [...TIMEFRAMES, { key: 'battle', label: battlePill.label }] : TIMEFRAMES).map(tf => pillButton(
            tf.key, timeframe === tf.key, undefined,
            { ...(battlePill ? { 'data-chart-pill': tf.key } : {}), onClick: () => { setIsSpectateMode(false); setSpectateLevel(null); onTimeframeChange(tf.key); } },
            tf.label,
          ))}
          {bombData && pillButton(
            undefined, isBombView && (!isSpectateView || plotOwned), 'bomb',
            { onClick: () => { setIsSpectateMode(false); setSpectateLevel(null); onTimeframeChange('bomb'); } },
            '\uD83D\uDCA3',
          )}
        </div>

        {/* Overlay toggles - hidden in bomb view */}
        {!isBombView && (
          <div style={ruleChip || battlePill ? { display: 'flex', gap: '4px', marginLeft: 'auto', alignItems: 'center' } : { display: 'flex', gap: '4px' }}>
            {pillButton(undefined, showSMA, undefined, { onClick: () => { setShowSMA(v => !v); onToggleSMA?.(!showSMA); } }, 'SMA')}
            {pillButton(undefined, showSR, undefined, { onClick: () => { setShowSR(v => !v); onToggleSR?.(!showSR); } }, 'S/R')}
            {hasIdeaLines && pillButton(undefined, showIdea, undefined, { 'data-idea-pill': showIdea ? 'on' : 'off', onClick: () => setShowIdea(v => !v) }, 'Idea')}
            {ruleChip && typeof ruleChip.onToggle === 'function' && (
              // A phone's tap target, 44 × 44 at least, around the same pill as SMA · S/R (its label the buttons' size); the
              // bar grows to hold it (review L3-3).
              <button type="button" data-rule-pill={ruleChip.on ? 'on' : 'off'} aria-pressed={!!ruleChip.on} onClick={ruleChip.onToggle} style={TAP_TARGET}>
                <span style={{ ...pillStyle(!!ruleChip.on), fontSize: 'inherit' }}>
                {ruleChip.label}</span>
              </button>
            )}
            {!(ruleChip && typeof ruleChip.onToggle === 'function') && ruleSlot && (
              <span data-rule-slot aria-hidden="true" style={{ ...TAP_TARGET, visibility: 'hidden', cursor: 'default' }}>
                <span style={{ ...pillStyle(false), fontSize: 'inherit' }}>{ruleSlot.label}</span>
              </span>
            )}
          </div>
        )}
        {plotOwned && bombChip}
      </div>

      {/* Chart container with distance indicator overlay */}
      <div style={{ position: 'relative', width: '100%', height: `${height}px` }}>
        {plotOwned ? bombPlot : <>
        <div
          ref={chartContainerRef}
          style={{ width: '100%', height: '100%' }}
        />

        {/* OHLC overlay — hidden in spectate view (back button uses same position). ST-9: where a top line is handed it
            stands in the row's place while no bar is touched; a touched bar's O / H / L / C as today. */}
        {!isSpectateView && (topLine != null && !overBar
          ? <>
            <OHLCDisplay line={topLine} {...(axisWidth !== null ? { right: axisWidth + 8 } : {})} {...(wantsRuleMarks ? { rowRef: ohlcRowRef } : {})} />
            {wantsRuleMarks && <OHLCDisplay ghost data={displayOhlc} showUnavailable={controlled} {...(axisWidth !== null ? { right: axisWidth + 8 } : {})} rowRef={ohlcGhostRef} />}
          </>
          : <OHLCDisplay data={displayOhlc} showUnavailable={controlled} {...(axisWidth !== null ? { right: axisWidth + 8 } : {})} {...(wantsRuleMarks ? { rowRef: ohlcRowRef } : {})} />)}

        {/* Build C: the open pin's label, bottom-left above the time axis, clear of the
            library's attribution logo (x 10–45 px at every size; review D6) */}
        {openPin && (
          <div ref={captionElRef} data-pin-caption={openPin.id || ''} style={{
            position: 'absolute', left: 52, bottom: 30, zIndex: 2, pointerEvents: 'none',
            maxWidth: 'calc(100% - 120px)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            fontSize: 10.5, fontWeight: 700, lineHeight: 1.3, padding: '1px 6px', borderRadius: 6,
            color: openPin.color || HOLO_COLORS.textSecondary, background: HOLO_COLORS.bgDeep,
            border: `1px solid ${HOLO_COLORS.borderSubtle}`,
          }}>
            ● {openPin.text}
          </div>
        )}

        {/* Spectate mode: Back button */}
        {isSpectateView && (
          <button
            onClick={() => {
              setIsSpectateMode(false);
              setSpectateLevel(null);
              onTimeframeChange('bomb');
            }}
            style={{
              position: 'absolute',
              top: '8px',
              left: '8px',
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '8px',
              padding: '4px 12px',
              color: '#e0e0e0',
              fontSize: '13px',
              cursor: 'pointer',
              zIndex: 10,
            }}
          >
            {'\u2190'} Bomb Chart
          </button>
        )}

        {/* Spectate mode: empty data message */}
        {isSpectateView && chartData.length === 0 && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: '#a0a0a0',
            fontSize: '14px',
            textAlign: 'center',
            zIndex: 5,
          }}>
            <div>1-minute data not available after market hours</div>
            <div style={{ fontSize: '12px', marginTop: '4px', color: '#6e7681' }}>
              Spectate mode is available during market hours (9:30 AM – 4:00 PM ET)
            </div>
          </div>
        )}

        {/* Distance-to-next-level indicator (bomb/spectate view) */}
        {isBombView && (nearestLevel.above || nearestLevel.below) && (() => {
          const above = nearestLevel.above;
          const below = nearestLevel.below;
          const closest = above && below
            ? (Math.abs(above.pctAway) <= Math.abs(below.pctAway) ? above : below)
            : (above || below);
          if (!closest) return null;
          const absPct = Math.abs(closest.pctAway);
          const isClose = absPct < 0.5;
          const direction = closest.distance > 0 ? '\u2191' : '\u2193';
          const priceDist = Math.abs(closest.distance).toFixed(2);

          if (isSpectateView) {
            // Spectate mode: compact indicator at top-right, not covering candles
            const urgencyColor = absPct < 0.1 ? '#ef4444' : absPct < 0.3 ? '#ff9500' : '#e0e0e0';
            const urgencyBg = absPct < 0.1 ? 'rgba(239,68,68,0.3)' : absPct < 0.3 ? 'rgba(255,149,0,0.25)' : 'rgba(255,255,255,0.1)';
            const urgencyBorder = absPct < 0.1 ? '#ef4444' : absPct < 0.3 ? '#ff9500' : 'rgba(255,255,255,0.2)';
            const tierLabel = closest.tier ? closest.tier.charAt(0).toUpperCase() + closest.tier.slice(1) : '';
            return (
              <div style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: urgencyBg,
                border: `1px solid ${urgencyBorder}`,
                borderRadius: '10px',
                padding: '6px 14px',
                fontSize: '13px',
                fontWeight: 700,
                fontFamily: 'monospace',
                color: urgencyColor,
                animation: absPct < 0.2 ? 'bombPulse 0.8s infinite' : absPct < 0.5 ? 'bombPulse 1.5s infinite' : 'none',
                zIndex: 10,
                textAlign: 'center',
              }}>
                <div>{direction} {absPct.toFixed(2)}% to {tierLabel} ({closest.points > 0 ? '+' : ''}{closest.points} pts)</div>
                <div style={{ fontSize: '10px', color: '#a0a0a0', marginTop: '2px' }}>
                  ${priceDist} from ${closest.price?.toFixed(2)} {'\u2022'} SPECTATING
                </div>
              </div>
            );
          }

          // Normal bomb view: small indicator in corner, clickable for spectate
          return (
            <div
              onClick={() => {
                setIsSpectateMode(true);
                setSpectateLevel(closest);
                onTimeframeChange('spectate');
              }}
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                padding: '4px 10px',
                borderRadius: '8px',
                background: 'rgba(0, 0, 0, 0.75)',
                border: `1px solid ${closest.color}`,
                color: closest.color,
                fontSize: '11px',
                fontWeight: '700',
                fontFamily: 'monospace',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                zIndex: 10,
                cursor: 'pointer',
                animation: isClose ? 'bombPulse 1.5s ease-in-out infinite' : 'none',
              }}
            >
              <span>{direction}</span>
              <span>{absPct.toFixed(2)}%</span>
              <span style={{ opacity: 0.7 }}>to {closest.points > 0 ? '+' : ''}{closest.points}</span>
              <span style={{ fontSize: '9px', color: '#6e7681', marginLeft: '2px' }}>TAP</span>
            </div>
          );
        })()}
        </>}
      </div>

      {/* Pulse animation for close-to-level indicator */}
      {isBombView && (
        <style>{`
          @keyframes bombPulse {
            0%, 100% { opacity: 1; box-shadow: 0 0 4px rgba(245, 158, 11, 0.3); }
            50% { opacity: 0.7; box-shadow: 0 0 12px rgba(245, 158, 11, 0.6); }
          }
        `}</style>
      )}
    </div>
  );
};

export default StockChart;
