import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { motion, animate, useReducedMotion } from 'framer-motion';
import { HOLO_COLORS, CATEGORY_CONFIG, getSectorColor, getRatingColor } from '../../constants/holoTheme';
import { getCompanyProfile } from '../../services/fundamentalsService';
import { getStockPrice } from '../../services/eodhdAPI';
import { formatLargeNumber } from '../../utils/formatters';
import ChartHeader from '../Research/ChartHeader';
import WhyMovingPopup from '../Research/WhyMovingPopup';
import StockChart from '../Research/StockChart';
import useResearchData, { sessionDateOf, sideLevelsAt, sideOfShownPrice } from '../Research/useResearchData';
import AnalysisDrawer from '../Research/AnalysisDrawer';
import TechnicalTabV2 from '../Research/TechnicalTabV2';
import { useIsMobile } from '../../hooks/useIsMobile';
import TechnicalAnalysisTab from './ResearchTabs/TechnicalAnalysisTab';
import BaggerBombTab from './ResearchTabs/BaggerBombTab';
import HealthTab from '../Research/HealthTab';
import { CRYPTO_SYMBOLS } from '../../services/sessionScoringService';
import AnalysisQATab from '../Research/AnalysisQATab';
import CompeteTab from './CompeteTab';
import SectorTab from './SectorTab';
import { isIndex, INDEX_REGISTRY } from '../../constants/indexRegistry';
import MarketContextTab from '../Research/MarketContextTab';
import { SECTORS } from '../../constants/sectors';
import HoldingsTab from '../Research/HoldingsTab';
import SectorETFRanksTab from '../Research/SectorETFRanksTab';
import SmartMoneyTab from '../Research/SmartMoneyTab';
import { getVolatilityThresholds } from '../../services/volatilityService';
import { resolveBombMode } from '../Research/BombMode/bombModeGate';
import useBombView from '../Research/BombMode/useBombView';
import { readAtrReading } from '../Research/BombMode/atrReading';
import BombPlot, { RedZoneChip } from '../Research/BombMode/BombPlot';
import BombSheet from '../Research/BombMode/BombSheet';
import { isZoneMode } from '../Research/BombMode/redZone';
import useSheetView from '../Research/Sheet/useSheetView';
import useBattleSeries from '../Research/Sheet/useBattleSeries';
import { SheetActionRow, AnalysisBlocks, battleBlocks, browseBlocks, WallStLine, BrowseAsk, voiceName } from '../Research/Sheet/AnalysisSheet';
import ShellTabs from '../Research/Sheet/ShellTabs';
import { BR_COPY } from '../Research/BattleResearch/battleResearchCopy.js';
import { ST, MONO as SHEET_MONO } from '../Research/Sheet/sheetTheme';
import { SHELL_COPY } from '../Research/Sheet/sheetCopy';
import { visibleViewportHeight } from '../Research/Sheet/sheetViewport';
import { opensInRedZone } from '../Research/Sheet/sheetOpen';
import { resolveSheetMode, sheetModeOn } from '../Research/Sheet/sheetMode';
import { sheetViewerVerdict, retrySheetViewerVerdict } from '../Research/Sheet/sheetViewer.js';
import { shellViewsFor, openingView, opensOnChart, bombOnlyOpensOnBomb, switchView, seeOnChartTimeframe, isChartTimeframe, isLiveZoneMode, viewOnShellAppear, shellChartHeight } from '../Research/Sheet/shellView';
import { resolveChartReadMode } from '../Research/Sheet/chartReadMode';
import { resolveChartLevelsMode, chartLevelsOn } from '../Research/Sheet/chartLevelsMode';
import { dayToneOf } from '../Research/Sheet/ShellHeader';
import { priceText } from '../Research/priceFormat';
import { motionToken } from '../../theme/motion';
// The Chart view's read (spec docs/specs/CHART_READ_SPEC_V1.md): the stored setup check under a plot of one height — the
// rule strip on a phone, a rules column beside the chart on a wide screen (build prompt of 3 Dec 2026).
import { useChartRead } from '../Research/ChartRead/useChartRead';
import { readLineOf, backLineOf } from '../Research/ChartRead/chartRead';
import { CHART_READ_COPY } from '../Research/ChartRead/chartReadCopy';
import { etDateOf, etClockLabel } from '../Research/ChartRead/format';
import { chartReadProps, barsMatchTimeframe, weeklyAveragesHideMarks, readPlotHeight, PHONE_PLOT_H, READ_CONTROL_ROW_H, READ_WIDE_MIN, LEVELS_TWO_COL_MIN } from '../Research/ChartRead/chartProps';
import { stripOf } from '../Research/ChartRead/strip';
import { levelsCardOf, levelsTodaySizes, withLevels } from '../Research/ChartRead/levelsCard';
import { LevelsCard, READ_HEADER_FULL_MIN } from '../Research/ChartRead/ChartReadCards';
import ChartReadBand from '../Research/ChartRead/ChartReadBand';
import ChartReadChecks from '../Research/ChartRead/ChartReadChecks';
import ChartReadStrip, { TopLine } from '../Research/ChartRead/ChartReadStrip';
import ChartReadPage from '../Research/ChartRead/ChartReadPage';
import { getSessionForDate } from '../../utils/marketCalendar';

/**
 * AssetResearchModal - Detailed asset research view (reusable across screens)
 *
 * Shows comprehensive asset information with AI Analysis:
 * - Stock hero section (symbol, name, price, change)
 * - AI Analysis with Fundamental/Technical/News tabs
 * - Key metrics: Market Cap, P/E Ratio, Revenue Growth, Profit Margin
 * - Strengths & Weaknesses
 * - Real-time news from EODHD API
 * - Flexible action button (draft acquire, custom actions, or research-only mode)
 *
 * Props:
 * - asset: { symbol, name, price, percentChange?, change?, sector? }
 * - sector: string (for sector badge color)
 * - category: 'neutral' | 'aggressive' | 'defensive' (optional, for draft context)
 * - isMyTurn: boolean (default: false) - shows ON THE CLOCK alert
 * - timeRemaining: number (default: 0) - seconds remaining in draft
 * - canPick: boolean (default: false) - enables acquire button in draft
 * - onAcquire: (asset) => void (optional) - acquire handler for draft
 * - onClose: () => void - close handler
 * - actionConfig: { label, onClick, variant, disabled? } (optional) - custom action button
 *   - variant: 'primary' | 'danger' | 'secondary'
 * - showActionButton: boolean (default: true) - show/hide action section
 * - controlledQuote / onNavigateAdmission: optional battle-screen contracts
 *   (Shadow vs CPU quote integrity) — see the note at the component.
 * - bombContext: optional Bomb mode contract (Research Modal Build A) — see the
 *   note at the component.
 * - opensOnBomb: optional (Bomb mode refinement BD-7) — with bombContext, open on
 *   💣 even when the sheet is on (the Battle View's "See all levels ›" door).
 * - sheetContext: optional in-battle sheet contract (Research Modal Build C) —
 *   see the note at the component.
 */

// Mock fundamental data (in production, fetch from API)
const getMockFundamentals = (symbol) => {
  const defaults = {
    marketCap: '$500B',
    peRatio: '25x',
    revenueGrowth: '+15%',
    profitMargin: '20%',
    strengths: ['Strong market position', 'Growing revenue', 'Solid fundamentals'],
    weaknesses: ['Valuation concerns', 'Market competition', 'Economic sensitivity'],
    low52w: 100,
    high52w: 200,
  };

  // Custom data for popular stocks
  const stockData = {
    'AAPL': { marketCap: '$3.0T', peRatio: '30x', revenueGrowth: '+8%', profitMargin: '25%', low52w: 164, high52w: 199, strengths: ['Strong ecosystem', 'Brand loyalty', 'Services growth'], weaknesses: ['iPhone dependency', 'China exposure', 'Premium pricing'] },
    'MSFT': { marketCap: '$2.9T', peRatio: '35x', revenueGrowth: '+15%', profitMargin: '36%', low52w: 309, high52w: 430, strengths: ['Cloud dominance', 'AI integration', 'Enterprise strength'], weaknesses: ['Gaming struggles', 'Regulatory scrutiny', 'Valuation'] },
    'GOOGL': { marketCap: '$2.0T', peRatio: '25x', revenueGrowth: '+12%', profitMargin: '24%', low52w: 120, high52w: 180, strengths: ['Search dominance', 'YouTube growth', 'Cloud expansion'], weaknesses: ['Ad market risks', 'Antitrust concerns', 'AI competition'] },
    'AMZN': { marketCap: '$1.9T', peRatio: '60x', revenueGrowth: '+11%', profitMargin: '7%', low52w: 118, high52w: 201, strengths: ['AWS leadership', 'E-commerce scale', 'Prime ecosystem'], weaknesses: ['Thin retail margins', 'Labor costs', 'Competition'] },
    'NVDA': { marketCap: '$1.2T', peRatio: '65x', revenueGrowth: '+122%', profitMargin: '55%', low52w: 108, high52w: 505, strengths: ['AI chip dominance', 'Data center growth', 'CUDA ecosystem'], weaknesses: ['Concentration risk', 'Competition', 'Valuation'] },
    'TSLA': { marketCap: '$800B', peRatio: '70x', revenueGrowth: '+19%', profitMargin: '11%', low52w: 138, high52w: 299, strengths: ['EV leadership', 'Manufacturing scale', 'Energy business'], weaknesses: ['Competition growing', 'Execution risks', 'Valuation premium'] },
    'META': { marketCap: '$1.3T', peRatio: '28x', revenueGrowth: '+23%', profitMargin: '29%', low52w: 274, high52w: 531, strengths: ['User engagement', 'Ad efficiency', 'AI investment'], weaknesses: ['Metaverse losses', 'Privacy concerns', 'Competition'] },
    'JPM': { marketCap: '$550B', peRatio: '11x', revenueGrowth: '+8%', profitMargin: '33%', low52w: 135, high52w: 200, strengths: ['Scale advantage', 'Diverse revenue', 'Strong management'], weaknesses: ['Rate sensitivity', 'Regulatory burden', 'Credit risk'] }
  };

  return { ...defaults, ...(stockData[symbol] || {}) };
};

// Bomb mode: an in-battle mount always shows the 💣 pill (BA-5), even before a
// ladder can be drawn (the plot then says why) — this stands in for bombData.
const BOMB_MODE_PILL = Object.freeze({ bombMode: true });

const AssetResearchModal = ({
  asset,
  sector,
  category,
  // Draft-specific props - optional with safe defaults
  isMyTurn = false,
  timeRemaining = 0,
  canPick = false,
  onAcquire = null,
  // Optional per-DISPLAYED-symbol draft gate: (symbol) => boolean. When provided,
  // the acquire CTA shows only if the currently-displayed asset passes it — so a
  // modal that navigates internally to an off-board name goes research-only.
  // Absent (default) → today's behavior for every existing caller.
  isAcquirable = null,
  onClose,
  // Flexible action button configuration
  // actionConfig: { label: string, onClick: fn, variant: 'primary'|'danger'|'secondary', disabled?: boolean }
  actionConfig = null,
  showActionButton = true,
  isGameContext: isGameContextProp,
  version = 2,
  defaultTab = null,
  defaultTimeframe = null,
  realtimeExtremes = null,
  wsPrice = null,
  // Shadow vs CPU quote integrity (SHADOW_CPU_PLACEHOLDER_PRICE_SPEC_V1_6.md
  // §7.2 items 2–5, A-3, B-9; build record
  // docs/audits/20261002_SHADOW_CPU_QUOTE_INTEGRITY_BUILD_REVIEW.md). Both
  // are supplied only by the gated battle screen; absent, nothing changes.
  //
  // controlledQuote: { posKey, symbol, price, extremes, marketTimeMs } for a HELD position
  //   whose current quote qualified. The modal then shows exactly the parent's
  //   payload (no symbol-keyed saved price), never fetches a price (both fill
  //   effects and the hook's extremes poll are off), ignores wsPrice, hands
  //   the session-qualified extremes to the research hook, allows no internal
  //   navigation or back history, and sends "Why is it moving?" the hook's
  //   daily change only when finite. A malformed contract fails closed.
  //   `marketTimeMs` (FA-4): the accepted quote's own time — the read's top
  //   line prints it beside the price while it is today in ET; never checked
  //   for validity (absent or malformed, no time is printed).
  // onNavigateAdmission(symbol, name) → boolean: for a NON-held view; every
  //   internal navigation (forward or back) asks first. `false` means the
  //   screen took the held name through its own admission — the modal stays
  //   put and makes no request for it.
  controlledQuote = null,
  onNavigateAdmission = null,
  // Research Modal Build A — Bomb mode (spec
  // docs/specs/RESEARCH_MODAL_BUILD_A_BOMB_MODE_SPEC_V1.md §4.2). Passed ONLY by
  // the in-battle mounts, and only when RESEARCH_MODAL_BOMB_MODE resolves on
  // for them: { kind: 'agent', battleId, held, record } (the agent Battle View;
  // `record` from selectBombRecord) | { kind: 'v4', dailyLevels } (a V4
  // BaggerBomb battle) | { kind: 'bench' } (a name in a battle the player does
  // not hold). With it, the 💣 view is the Fuse / red zone and the Bomb tab is
  // the one sheet. Without it and with the mode 'on', this mount shows no 💣
  // pill and no Bomb tab (BA-5). With the mode off nobody passes it and nothing
  // here changes.
  bombContext = null,
  opensOnBomb = false,
  // Research Modal Build C — the sheet in battle (spec
  // docs/specs/RESEARCH_MODAL_BUILD_C_SHEET_SPEC_V1.md §4.2, BC-1). Passed ONLY
  // by the agent Battle View's three mounts, and only when
  // RESEARCH_MODAL_SHEET_MODE resolves on for them: { battleId, agentId,
  // archetype, agentName, row: { held, posKey | positionId }, incumbent?,
  // onOpenCockpit?, battle, calls?, standing, directive, openedFromResearch? } — `battle` is the
  // screen's own subscribed document (no second listener), `calls` its cockpit
  // reader when it holds one, `standing` the score pair its header shows,
  // `directive` the slot its THIS TURN strip shows, `openedFromResearch` that the
  // row came from the Battle Research surface (CP-2, OV-2). With it, the modal opens
  // on the Analysis tab and 1D (the Chart view under CP-2, opensOnChart, unless the
  // row came from Battle Research), and that tab is the sheet (the archetype's lens:
  // stance, latest sentence, questions, packs, the Ask) — the profile and the
  // preset questions are not shown there. Without it nothing here changes.
  sheetContext = null,
  // The research modal outside a battle (OB-2): the agent Battle View's three mounts say so. Their shell follows
  // the battle's own verdict (sheetContext above) at every value of the flag; without this every other mount is
  // "outside a battle", where the viewer's own allowlist verdict (sheetViewer.js) counts under 'allowlist'.
  agentBattleMount = false,
}) => {
  const controlledMode = controlledQuote != null;
  const controlledValid = controlledMode
    && typeof controlledQuote === 'object'
    && typeof controlledQuote.posKey === 'string' && controlledQuote.posKey.length > 0
    && typeof controlledQuote.symbol === 'string' && controlledQuote.symbol === asset?.symbol
    && typeof controlledQuote.price === 'number' && Number.isFinite(controlledQuote.price) && controlledQuote.price > 0
    && (controlledQuote.extremes == null
      || (typeof controlledQuote.extremes === 'object' && typeof controlledQuote.extremes.sessionDate === 'string'));
  const failClosed = controlledMode && !controlledValid;
  const controlledPrice = controlledValid ? controlledQuote.price : null;

  // Stock navigation — allows swapping to a different stock via leaderboard
  const [navAsset, setCurrentAsset] = useState(asset);
  const [stockHistory, setStockHistory] = useState([]);
  // Controlled: the CURRENT parent payload, bound to the qualified current.
  const controlledAsset = useMemo(() => (
    controlledPrice != null ? { ...asset, price: controlledPrice, currentPrice: controlledPrice } : null
  ), [asset, controlledPrice]);
  const currentAsset = controlledMode ? controlledAsset : navAsset;

  // Sync when the external prop changes (modal opened for a different stock)
  useEffect(() => {
    setCurrentAsset(asset);
    setStockHistory([]);
    // Assets opened without a price (index ETFs, stocks from FantasyTimes) — fetch from EODHD
    if (!controlledMode && !(asset?.price > 0)) {
      getStockPrice(asset.symbol).then(data => {
        if (!data?.price || isNaN(data.price)) return;
        setCurrentAsset(prev => {
          if (prev?.symbol !== data.symbol) return prev;
          return { ...prev, price: data.price, percentChange: data.percentChange || 0 };
        });
      }).catch(err => console.warn('[AssetPrice] Failed:', err.message));
    }
  }, [asset?.symbol]);

  const isCrypto = useMemo(() => (
    currentAsset?.isCrypto || currentAsset?.category === 'crypto' || CRYPTO_SYMBOLS.has(currentAsset?.symbol)
  ), [currentAsset?.symbol, currentAsset?.isCrypto, currentAsset?.category]);

  const isIndexAsset = useMemo(() => isIndex(currentAsset?.symbol), [currentAsset?.symbol]);
  const isSectorETF = useMemo(() => !!SECTORS[currentAsset?.symbol], [currentAsset?.symbol]);
  // The two-view shell (Amendment C; spec docs/specs/RESEARCH_MODAL_SHELL_SPEC_V1.md SB-1, SB-2),
  // under RESEARCH_MODAL_SHEET_MODE. Every v2 mount resolves through sheetModeOn, on its DISPLAYED
  // asset: a crypto, an index or a sector ETF keeps today's modal at every value (R-35). An agent
  // Battle View mount whose per-battle gate resolved on hands over sheetContext — that IS its
  // verdict; every other mount is browse, on at 'on' only. Off, nothing below changes.
  const shellAsset = isCrypto ? 'crypto' : isIndexAsset ? 'index' : isSectorETF ? 'sectorEtf' : 'stock';
  const battleSheet = sheetContext != null && typeof sheetContext === 'object';
  // OB-1 – OB-5: outside a battle (no sheetContext, not one of the Battle View's mounts), under 'allowlist', a player the
  // server calls allowlisted gets exactly what 'on' shows this mount — the gate is asked with 'on' (a crypto, an index or
  // a sector ETF stays off there too, R-35). The verdict is read ONCE, when the modal opens: one that lands later never
  // changes an open modal (OB-4). Under 'off' and 'on', and for a battle mount, the mode is the flag's own.
  const [viewerAllowlisted] = useState(() => sheetViewerVerdict());
  // VW-6 (build prompt of 5 Dec 2026, founder Q-4): after a failed ask, this open asks again — once, at most one ask in
  // flight; this open keeps the verdict read above (no Levels card, VW-3), and the next open reads the answer.
  useEffect(() => { retrySheetViewerVerdict().catch(() => {}); }, []);
  const sheetMode = resolveSheetMode();
  const viewerShell = sheetMode === 'allowlist' && !battleSheet && agentBattleMount !== true && viewerAllowlisted === true;
  const shellOn = version >= 2 && sheetModeOn(viewerShell ? 'on' : sheetMode, { agentBattle: battleSheet, verdict: battleSheet, asset: shellAsset });
  // Build C's content — the archetype's lens on the stock — is the battle mounts' Analysis view.
  const sheetOn = shellOn && battleSheet;
  // FQ-9 (founder ruling 2026-11-08): with Bomb mode also on, a measured held stock
  // inside a zone's band when the modal OPENS opens on 💣 in that zone, not on the
  // Analysis view. Decided ONCE, at open, from the price the screen already holds
  // (none yet → Analysis); never switched after open (this state is never set again).
  // Bomb mode refinement (BD-7, 2026-11-10): the Battle View's "See all levels ›"
  // door asks for 💣 by name (`opensOnBomb`), so it lands on the levels table.
  // BS-1 (2026-11-12): a mount with Bomb mode but no sheet opens on 💣 when its own
  // defaultTab / defaultTimeframe asks for the bomb. Off the shell the mount's own defaultTab decides.
  const [sheetOpensOnBomb] = useState(() => shellOn && version >= 2 && bombContext != null && typeof bombContext === 'object'
    && (opensOnBomb === true || (!battleSheet && bombOnlyOpensOnBomb({ defaultTab, defaultTimeframe })) || opensInRedZone({ bombContext, symbol: asset?.symbol, live: controlledMode ? controlledPrice : (wsPrice || asset?.price || asset?.currentPrice || null), nowMs: Date.now(), isCrypto })));
  // The shell's state (SB-4): the view on screen, the Analysis view's tab, the Chart view's last timeframe.
  // CP-2 (OV-1 – OV-5): a stock opens on the Chart view (1D) where the shell is on and the read is not 'off' — but 💣's
  // openings above, and a row opened from the Battle Research surface (the screen says so: `openedFromResearch`; a
  // research question's row also carries `research`, state 2), open as before.
  const [shellView, setShellView] = useState(() => openingView({
    opensOnBomb: sheetOpensOnBomb,
    onChart: shellOn && opensOnChart({ chartReadMode: resolveChartReadMode(), fromBattleResearch: battleSheet && (sheetContext.openedFromResearch === true || (sheetContext.research != null && typeof sheetContext.research === 'object')) }),
  }));
  const [shellTab, setShellTab] = useState('moving');
  const [chartTf, setChartTf] = useState('1D');
  // BC2-1: the Chart view's Battle pill (the battle's sessions in intraday bars) — never on open.
  const [battleOn, setBattleOn] = useState(false);
  const reducedMotion = useReducedMotion() === true;
  const openTab = sheetOpensOnBomb ? 'baggerbomb' : sheetOn ? 'fundamental' : defaultTab;

  const isGameContext = isGameContextProp !== undefined
    ? isGameContextProp
    : (onAcquire !== null || showActionButton);
  // Bomb mode: on for a mount that passes bombContext; under 'on', a mount that
  // does not is a browse / acquire mount and loses the 💣 pill and the Bomb tab.
  const bombOn = version >= 2 && bombContext != null && typeof bombContext === 'object';
  const bombHidden = !bombOn && resolveBombMode() === 'on';
  const [activeTab, setActiveTab] = useState(openTab || (isCrypto ? 'health' : isIndexAsset ? 'marketContext' : isSectorETF ? 'holdings' : 'fundamental'));
  const [whyMovingOpen, setWhyMovingOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [profileSymbol, setProfileSymbol] = useState(null); // the symbol `profile` was fetched for
  const [profileLoading, setProfileLoading] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [highlightedLevel, setHighlightedLevel] = useState(null);
  // The chart's S/R pill, as the chart reports it (onToggleSR).
  const [srOn, setSrOn] = useState(false);
  // The chart's SMA pill, as the chart reports it (onToggleSMA): on 1W the read's marks 1 – 3 give way to it (FX-4).
  const [smaOn, setSmaOn] = useState(false);
  const [drawerSnapState, setDrawerSnapState] = useState('mid');
  const [v2ContainerHeight, setV2ContainerHeight] = useState(600);
  const v2ContainerRef = useRef(null);
  const isInternalNavRef = useRef(false);
  const { isMobile, isTablet, width: viewportW } = useIsMobile();

  // A new symbol gets a new chart (key) with S/R off and nothing tapped, so the
  // old symbol's S/R state and tapped level are dropped in the same render,
  // before that chart mounts.
  const [chartSymbol, setChartSymbol] = useState(currentAsset?.symbol);
  if (chartSymbol !== currentAsset?.symbol) {
    setChartSymbol(currentAsset?.symbol);
    setHighlightedLevel(null);
    setSrOn(false);
    setSmaOn(false);
    setBattleOn(false); // BC2-4: a new stock's Chart view starts on its 1D / 1W pill, never on Battle
  }
  // BA-5: a hidden Bomb tab is never the open one.
  if (bombHidden && activeTab === 'baggerbomb') {
    setActiveTab(isCrypto ? 'health' : isIndexAsset ? 'marketContext' : isSectorETF ? 'holdings' : 'fundamental');
  }

  const handleNavigateToStock = useCallback((ticker, name) => {
    if (controlledMode) return;
    if (typeof onNavigateAdmission === 'function' && onNavigateAdmission(ticker, name) === false) return;
    isInternalNavRef.current = true;
    setStockHistory(prev => [...prev, currentAsset]);
    setCurrentAsset({ symbol: ticker, name: name || ticker });
  }, [currentAsset, controlledMode, onNavigateAdmission]);

  const handleNavigateBack = useCallback(() => {
    if (controlledMode) return;
    if (stockHistory.length === 0) return;
    const prev = stockHistory[stockHistory.length - 1];
    if (typeof onNavigateAdmission === 'function' && onNavigateAdmission(prev?.symbol, prev?.name) === false) return;
    isInternalNavRef.current = true;
    setStockHistory(h => h.slice(0, -1));
    setCurrentAsset(prev);
  }, [stockHistory, controlledMode, onNavigateAdmission]);

  const canGoBack = !controlledMode && stockHistory.length > 0;
  const isOriginalAsset = currentAsset?.symbol === asset?.symbol;

  const handleClose = useCallback(() => {
    setStockHistory([]);
    onClose();
  }, [onClose]);

  // v2: Responsive chart height — scale to container so date axis clears drawer at mid snap.
  // Drawer mid-top sits at 55% (desktop/tablet) or 62% (mobile) of container.
  // Mobile: 50% of container (min 280) + 40px padding — clears the 62% drawer line.
  // Desktop/tablet: capped at old fixed max but shrinks to 45% when container is small,
  // guaranteeing ≥5% gap (~30px) between chart bottom and drawer top.
  const chartHeight = version >= 2
    ? isMobile
      ? Math.max(Math.round(v2ContainerHeight * 0.5), 280)
      : Math.min(isTablet ? 260 : 300, Math.round(v2ContainerHeight * 0.45))
    : isMobile ? 200 : isTablet ? 260 : 300;
  // The shell's Chart and 💣 views: the plot at the view's own measured height (SB-8, SB-9).
  const shellBodyRef = useRef(null);
  const analysisScrollRef = useRef(null);
  const [shellBodyHeight, setShellBodyHeight] = useState(0);
  const shellChartH = shellChartHeight(shellBodyHeight);

  // One price for the whole sheet (BUILD_RULES §9): the live price the header's
  // "% today" and the chart's live candle follow — wsPrice for the original
  // asset, the fetched price for a navigated stock — or, in a held view, the
  // accepted observation. The header price, "Current", the level sides and
  // distances and the chart's S/R colors all read `shownAsset.price`.
  const sheetPrice = controlledMode
    ? (controlledPrice ?? 0)
    : (isOriginalAsset ? wsPrice : null) || currentAsset?.price || currentAsset?.currentPrice || 0;
  const shownAsset = useMemo(() => (
    currentAsset && sheetPrice > 0 && sheetPrice !== currentAsset.price ? { ...currentAsset, price: sheetPrice } : currentAsset
  ), [currentAsset, sheetPrice]);

  // v2: Research data hook for chart + enhanced technical tab
  const researchData = useResearchData(version >= 2 && !failClosed ? currentAsset?.symbol : null, {
    currentPrice: sheetPrice,
    isCrypto: isCrypto,
    // A mount that loses the 💣 view (BA-5) opens on 1D, never fetching the bomb series it cannot show;
    // the shell opens on 1D (the Chart view's, the record's pins are drawn on), or on 💣 (FQ-9, BD-7).
    initialTimeframe: sheetOpensOnBomb ? 'bomb' : shellOn || (bombHidden && (defaultTimeframe === 'bomb' || defaultTimeframe === 'spectate')) ? '1D' : defaultTimeframe,
    // The shell shows the Technical content below the chart in the Chart view (SQ-1).
    technicalActive: shellOn ? shellView === 'chart' : activeTab === 'technical',
    srRequested: srOn,
    ...(controlledMode ? { controlled: { extremes: controlledValid ? (controlledQuote.extremes || null) : null } } : {}),
    ...(bombOn ? { bombMode: true } : {}),
  });

  // The chart is on screen exactly when it has bars; it starts with S/R off
  // each time it mounts (after a failed request it unmounts), so the pill's
  // reported state goes with it.
  const chartShown = version >= 2 && !!researchData.ohlcvData && researchData.ohlcvData.length > 0;
  if (srOn && !chartShown) setSrOn(false);
  if (smaOn && !chartShown) setSmaOn(false);
  // The Chart view's last timeframe: leaving 💣 restores it (SB-4).
  if (shellOn && isChartTimeframe(researchData.timeframe) && chartTf !== researchData.timeframe) setChartTf(researchData.timeframe);

  // The chart's S/R lines and its highlighted level are sided from the same
  // shown price as the Technical tab's rows ("Current"), by the same helper —
  // never by the close detectLevels used. The chart redraws its lines whenever
  // the levels object changes, so a new one is made only when a level changes
  // side: a live tick that moves no level across redraws nothing here (a
  // throttled live-candle update rebuilds the chart, and its lines, anyway).
  const shownPrice = shownAsset?.price;
  const sidedLevels = sideLevelsAt(researchData.levels, shownPrice);
  const sidesKey = sidedLevels
    ? `${(sidedLevels.support || []).map(l => l.price).join(',')}|${(sidedLevels.resistance || []).map(l => l.price).join(',')}`
    : '';
  const chartLevels = useMemo(() => sidedLevels, [researchData.levels, sidesKey]); // eslint-disable-line react-hooks/exhaustive-deps -- the shown price reaches it through sidesKey
  const tappedSide = highlightedLevel && typeof shownPrice === 'number' && Number.isFinite(shownPrice) && shownPrice > 0
    ? sideOfShownPrice(highlightedLevel.price, shownPrice)
    : highlightedLevel?.type;
  const chartHighlight = useMemo(() => (
    highlightedLevel ? { ...highlightedLevel, type: tappedSide } : null
  ), [highlightedLevel, tappedSide]);

  // Always prefer daily change from OHLCV data over parent-provided percentChange.
  // Parent components (BaggerBomb, Snake Draft) pass entry-based cumulative % change
  // for scoring context, but the research modal should show today's daily change.
  const enrichedAsset = useMemo(() => {
    if (researchData.dailyChange != null) {
      return { ...shownAsset, percentChange: researchData.dailyChange };
    }
    return shownAsset;
  }, [shownAsset, researchData.dailyChange]);

  // v2: Bomb chart data — only available when asset has battle context (threshold + baseline price)
  // Prefer previousClose from OHLCV daily data (most accurate daily baseline) over
  // asset properties. This ensures the bomb chart and BaggerBombTab use yesterday's close
  // as the starting point, matching the scoring engine's daily reset behavior.
  // BaggerBomb stock thresholds v2, Ruling 15: a measured-model position's
  // chart draws its committed context's six exact targets from the fill, and
  // its HITs are that context's crossed tiers (StockChart `measured`). An
  // unavailable context draws nothing. Keyed on the context's CONTENT, not its
  // identity: the screen rebuilds an equal context on every render, and a new
  // object here would tear the chart down each time (review B3-2).
  const measuredContext = currentAsset?.stockRewardRoute ? currentAsset.rewardContext : null;
  const measuredBombKey = currentAsset?.stockRewardRoute
    ? (measuredContext?.status === 'valid'
      ? JSON.stringify([measuredContext.fill, measuredContext.targets.map(t => [t.key, t.target]), measuredContext.crossedTiers])
      : 'unavailable')
    : null;
  const bombData = useMemo(() => {
    if (measuredBombKey) {
      if (measuredBombKey === 'unavailable') return null;
      const [fill, targets, crossedTiers] = JSON.parse(measuredBombKey);
      return { measured: true, baselinePrice: fill, targets: targets.map(([key, price]) => ({ key, price })), crossedTiers };
    }
    const threshold = currentAsset?.threshold;
    const baselinePrice =
      researchData.previousClose || // OHLCV-derived yesterday's close (most accurate)
      currentAsset?.baselinePrice ||
      currentAsset?.lockedPrice ||
      currentAsset?.startPrice ||
      currentAsset?.startingPrice ||
      currentAsset?.basePrice ||
      currentAsset?.draftPrice ||
      currentAsset?.price ||          // Fallback to current price (aligns with BaggerBombTab)
      currentAsset?.currentPrice ||
      null;
    if (!threshold || threshold <= 0 || !baselinePrice || baselinePrice <= 0) return null;
    return { threshold, baselinePrice };
  }, [researchData.previousClose, currentAsset?.threshold, currentAsset?.lockedPrice, currentAsset?.baselinePrice,
      currentAsset?.startPrice, currentAsset?.startingPrice, currentAsset?.basePrice, currentAsset?.draftPrice,
      currentAsset?.price, currentAsset?.currentPrice, measuredBombKey]);

  // Bomb mode's one view model (Fuse / red zone / sheet), or null when off. A
  // measured position's ladder IS bombData.measured (spec §3.1); a preview —
  // and, by the 2026-11-07 ruling on §0.4(a), a held legacy-scored position
  // (bombView.buildLadder) — takes yesterday's close for the chart and the
  // sheet alike (BA-1), never the fallback chain above (which stays the
  // mode-off chart's, byte for byte).
  const [bombThreshold, setBombThreshold] = useState(null); // { symbol, threshold } — the sheet's thresholds answer
  // BS-4 (founder ruling Q3, 2026-11-12): a stock the agent does not hold, in a battle scored by the
  // measured ATR model, previews its rungs at the rankings' ATR reading — ONE read of
  // stockTechnicalScores/{SYM} per stock (atrReading.js), only while its 💣 view or Bomb tab shows —
  // never the screen's threshold (atrPercentile × 8, or the 2.5 default) and never the thresholds
  // request below. Never for a held name, a crypto, a legacy-scored battle, a bench or V4 context,
  // or with Bomb mode off (no bombContext).
  const atrArm = bombOn && bombContext.kind === 'agent' && bombContext.stockModel === 'corrected' && !isCrypto
    && !(isOriginalAsset && bombContext.record != null && bombContext.record.symbol === currentAsset?.symbol)
    // Refuter NEW-1: a held MEASURED row the agent's record does not name — the CPU's position, or the
    // agent's own after the battle ends — carries its committed reward route; it is not a candidate,
    // so it keeps what it showed before ("No ladder yet"), never an "if it entered" preview.
    && !currentAsset?.stockRewardRoute;
  // Kept per symbol for the modal's life (review B3: a stock left and returned to is not read again);
  // a FAILED read is not kept as an answer, so the next time 💣 opens it is asked again (review A5, B1).
  // Battle Research Slice 1 (BRS-10, LA-3): a stock opened from a research row starts with THAT row's ATR
  // reading — the result's frozen number and time — so 💣 prints the row's own and makes no second read.
  const [atrReads, setAtrReads] = useState(() => {
    // …and a row of the opening's "as they stand" list hands its own reading as `atrSeed` (review BL2-10).
    const seed = sheetContext?.research?.atrReading ?? sheetContext?.atrSeed ?? null;
    if (!seed || typeof asset?.symbol !== 'string') return {};
    return { [asset.symbol]: { status: seed.pct === null ? 'none' : 'ready', pct: seed.pct, asOfMs: seed.asOfMs } };
  }); // symbol → { status, pct, asOfMs }
  const atrRead = atrReads[currentAsset?.symbol] ?? null;
  // Refuter NEW-2: a failed read is the answer only until the view, the tab or the timeframe next
  // changes — off the shell the battle mounts sit on the Bomb tab AND the bomb series, so leaving
  // and reopening 💣 never dropped the ask there. The change is counted (viewN) and the failure
  // remembers the count it failed at; viewN is NOT in the read's deps, so a view change never cancels
  // and re-sends a read in flight (refuter NEW-R2-1). One read per change, never an immediate re-ask.
  const viewToken = `${shellView}|${activeTab}|${researchData.timeframe}`;
  const [viewSeen, setViewSeen] = useState({ token: viewToken, n: 0 });
  if (viewSeen.token !== viewToken) setViewSeen({ token: viewToken, n: viewSeen.n + 1 });
  const viewN = viewSeen.token === viewToken ? viewSeen.n : viewSeen.n + 1;
  const haveAtr = !!atrRead && (atrRead.status !== 'failed' || atrRead.failedAtView === viewN);
  // The count at the moment a failure LANDS, not when it was asked: a view change while a read is in
  // flight would otherwise stamp a count that never comes back, and the preview would sit on "loading".
  const viewNRef = useRef(viewN);
  useEffect(() => { viewNRef.current = viewN; });
  const bombSeries = researchData.timeframe === 'bomb' || researchData.timeframe === 'spectate';
  const askAtr = atrArm && !haveAtr && (shellOn ? bombSeries : (activeTab === 'baggerbomb' || bombSeries));
  useEffect(() => {
    if (!askAtr) return undefined;
    const symbol = currentAsset?.symbol;
    if (!symbol) return undefined;
    let cancelled = false;
    readAtrReading(symbol).then((r) => { if (!cancelled) setAtrReads((m) => ({ ...m, [symbol]: r.status === 'failed' ? { ...r, failedAtView: viewNRef.current } : r })); });
    return () => { cancelled = true; };
  }, [askAtr, currentAsset?.symbol]); // a view change is never a reason to re-send a read in flight (NEW-R2-1)
  // While a retry after a failure is in flight the preview says the reading is loading, not that it failed (NEW-R2-2).
  const atrShown = atrRead && !(atrRead.status === 'failed' && askAtr) ? atrRead : null;
  const atrReading = atrArm ? (atrShown ? { status: atrShown.status, pct: atrShown.pct, asOfMs: atrShown.asOfMs } : { status: 'loading', pct: null, asOfMs: null }) : null;
  const bombView = useBombView({
    on: bombOn,
    context: bombContext,
    symbol: currentAsset?.symbol,
    isOriginal: isOriginalAsset,
    bombData,
    assetThreshold: currentAsset?.threshold,
    fetchedThreshold: bombThreshold && bombThreshold.symbol === currentAsset?.symbol ? bombThreshold.threshold : null,
    isCrypto,
    previousClose: researchData.previousClose,
    live: shownAsset?.price,
    timeframe: researchData.timeframe,
    setTimeframe: researchData.setTimeframe,
    bars: researchData.ohlcvData,
    atrReading,
  });
  // The sheet asks for a threshold exactly when BaggerBombTab does today (the
  // tab is showing, the asset carries none, it is not a measured position) —
  // and once when the 💣 view opens without one, which the Fuse needs as much
  // as the sheet does (review B, N2: otherwise the 💣 view says "no ladder yet"
  // until the tab is opened). The same request.
  const bombViewOpen = researchData.timeframe === 'bomb' || researchData.timeframe === 'spectate';
  const haveBombThreshold = !!bombThreshold && bombThreshold.symbol === currentAsset?.symbol;
  // Under the shell the sheet IS the 💣 view: asked only when that view is open without one.
  // (BS-4: never on the ATR arm, whose rungs take the ATR reading instead — that request can reach a provider.)
  const askBombThreshold = bombOn && !atrArm && (shellOn ? bombViewOpen && !haveBombThreshold : (activeTab === 'baggerbomb' || (bombViewOpen && !haveBombThreshold)));
  useEffect(() => {
    if (!askBombThreshold) return undefined;
    if (currentAsset?.stockRewardRoute || currentAsset?.threshold) return undefined;
    const symbol = currentAsset?.symbol;
    if (!symbol) return undefined;
    let cancelled = false;
    getVolatilityThresholds([symbol], currentAsset?.isCrypto ? 'crypto' : 'stock')
      .then(result => { if (!cancelled && result?.[symbol]) setBombThreshold({ symbol, threshold: result[symbol].threshold }); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [askBombThreshold, currentAsset?.symbol, currentAsset?.threshold, currentAsset?.isCrypto, currentAsset?.stockRewardRoute]);

  // Build C: the sheet's view model, or null when off (no clock, no listener, no read).
  // Under the shell the record's pins are the Chart view's (Amendment C §4), so they are
  // handed to the chart whenever the sheet is on — the chart is only drawn in that view.
  const sheetActive = sheetOn;
  const sheetView = useSheetView({
    on: sheetOn,
    context: sheetContext,
    symbol: currentAsset?.symbol,
    isOriginal: isOriginalAsset,
    live: shownAsset?.price,
    rawData: researchData.rawData,
    // 'battle' only while Battle SHOWS (PR 2 review B7): off the Chart view the sheet keeps reading the 1D series.
    timeframe: battleOn && shellView === 'chart' ? 'battle' : researchData.timeframe,
    isCrypto,
    analysisActive: sheetActive,
  });
  // Battle Research (BRS-18, BRS-19; review BL2-2): the holding picked in Compare is the modal's, so the
  // comparison's Draft and the action row's Draft are the same door — both draft against the pick.
  const [researchPick, setResearchPick] = useState(null);
  const researchKey = sheetView?.research ? `${sheetView.research.openedStepId}|${sheetView.research.row?.symbol}` : null;
  useEffect(() => { setResearchPick(null); }, [researchKey]);
  const researchView = sheetView?.research
    ? { ...sheetView, research: { ...sheetView.research, compareSelected: researchPick ?? sheetView.research.compareDefault, onPickHolding: setResearchPick } }
    : sheetView;
  // BC2-1 / BC2-2: the Battle bars load only while the Battle pill shows on the Chart view.
  const battleSpec = sheetView?.battle ?? null;
  const battleShown = battleOn && !!battleSpec && shellView === 'chart';
  const battleSeries = useBattleSeries({ symbol: currentAsset?.symbol, spec: battleSpec, active: battleShown });
  // The chart unmounts while Battle's bars load: its S/R pill goes with it (§3; PR 2 review B4).
  if (srOn && battleShown && battleSeries.status !== 'ready') setSrOn(false);
  if (smaOn && battleShown && battleSeries.status !== 'ready') setSmaOn(false);
  // The Chart view's read (spec docs/specs/CHART_READ_SPEC_V1.md; build prompt §5 – §7): asked for only on the
  // shell's Chart view of a stock — never crypto, an index or a sector fund (RD-11; the shell is off for them, R-35)
  // — and only while CHART_READ_MODE resolves on; 'off' makes no request and draws nothing (useChartRead).
  const chartRead = useChartRead({ symbol: currentAsset?.symbol, enabled: shellOn && shellAsset === 'stock' && !failClosed && shellView === 'chart' });
  const readReady = chartRead.status === 'ready';
  const readNowMs = readReady ? Date.now() : null;
  const readTodayEt = readReady ? etDateOf(readNowMs) : null;
  const readSession = readReady ? getSessionForDate(readTodayEt) : null;
  // CP-3 (TD-2): the header's price as the header prints it (ChartHeader: $ + priceText) — one source (§9), for today so
  // far and for the levels card's line from today's price (LV-5).
  const readHeaderPrice = readReady && Number(enrichedAsset?.price) > 0 ? priceText(enrichedAsset.price) ?? null : null;
  // FA-4 (build prompt of 4 Dec 2026, founder Q-5): on the held battle mount the header's price is the accepted quote's
  // (controlledPrice, §9) — that quote's own time beside it on the top line, while the time is today in ET. No other mount
  // holds the price's own time, so none prints one (R7-4).
  const readQuoteMs = readReady && controlledValid && Number.isFinite(controlledQuote.marketTimeMs) ? controlledQuote.marketTimeMs : null;
  const readTime = readQuoteMs != null && etDateOf(readQuoteMs) === readTodayEt ? etClockLabel(readQuoteMs) : null;
  const readLine = readReady ? readLineOf(chartRead.body, {
    todayEt: readTodayEt, todayIsSession: readSession?.isTradingDay === true, battle: battleShown,
    // CP-3 (TD-1, TD-2): today's regular session has opened (the calendar's own open, early closes and holidays
    // included), and the header's price.
    sessionOpened: readSession?.isTradingDay === true && Number.isFinite(readSession.openMs) && readNowMs >= readSession.openMs,
    headerPrice: readHeaderPrice,
    time: readTime,
  }) : null;
  // The rule strip (build prompt of 3 Dec 2026, ST-1 – ST-14; CL-1, CL-2): on a phone the rules are one card at a time
  // under the chart; above the shell's own breakpoint a column beside it (ST-13). Only a read that shows its checks has
  // them (PG-8: on the Battle chart too, as plain text); a quiet state shows its one line (ST-14).
  const checksShown = readReady && readLine?.hasChecks === true && shellView === 'chart';
  // FA-5 (build prompt of 4 Dec 2026, founder Q-6): the rules column and the levels card under the chart from READ_WIDE_MIN
  // (the window's width, followed as it changes); below it the phone's strip, in the modal's box from 431 to 699.
  const readWide = viewportW >= READ_WIDE_MIN;
  // FA-8 (founder Q-9): from LEVELS_TWO_COL_MIN wide the levels card sets the stop and the target side by side.
  const levelsTwoCol = viewportW >= LEVELS_TWO_COL_MIN;
  // The setup's levels (build prompt of 3 Dec 2026, LV-1 – LV-10): CHART_LEVELS_MODE for this player (under 'allowlist'
  // the viewer's own verdict, read when the modal opened, on every mount — VW-1, VW-3), on a read that shows its checks,
  // where the record carries the card (LV-2). A phone: the strip's last card; a wide screen: the card under the chart
  // (LV-10). Off: nothing here changes a byte (no card, no tab, no plan, no key).
  const levelsCard = checksShown && chartLevelsOn(resolveChartLevelsMode(), { viewerAllowlisted: viewerAllowlisted === true })
    // FA-1 (build prompt of 4 Dec 2026): on a battle mount (the sheet's context), the agent the action row names.
    ? levelsCardOf(chartRead.body, readLine, { headerPrice: readHeaderPrice, agent: sheetView ? voiceName(sheetView) : null })
    : null;
  const readStrip = checksShown ? withLevels(stripOf(chartRead.body, readLine), readWide ? null : levelsCard) : null;
  // NR-1 (build prompt of 5 Dec 2026): on a battle mount's phone the other chart's strip (Battle's plain text, or 1D's with its
  // numbers and notes) — never shown, only sized for, so the strip is as tall as its tallest card in every state of this open.
  const readOtherLine = readStrip && !readWide && battleSpec ? readLineOf(chartRead.body, {
    todayEt: readTodayEt, todayIsSession: readSession?.isTradingDay === true, battle: !battleShown,
    sessionOpened: readSession?.isTradingDay === true && Number.isFinite(readSession.openMs) && readNowMs >= readSession.openMs,
    headerPrice: readHeaderPrice,
    time: readTime,
  }) : null;
  const readOtherCards = readOtherLine?.hasChecks === true
    ? withLevels(stripOf(chartRead.body, readOtherLine), levelsCard ? levelsCardOf(chartRead.body, readOtherLine, { headerPrice: readHeaderPrice, agent: sheetView ? voiceName(sheetView) : null }) : null)
    : null;
  const readOthers = readOtherCards ? { cards: readOtherCards.cards, battle: !battleShown } : null;
  // NR-1: the levels card's line from today's price in every sentence a live price can give it, sized for in the strip.
  const readTodaySizes = levelsCard && !readWide ? levelsTodaySizes(chartRead.body) : null;
  const [readRuleOn, setReadRuleOn] = useState(true); // CR-5: the Rule chip, on by default
  const [readLit, setReadLit] = useState(null); // ST-13: the tapped rule on a wide screen — { key, marks } (PG-4)
  const [stripIndex, setStripIndex] = useState(0); // ST-8: the strip's place, kept across 1D / 1W and Chart → Analysis → Chart
  const [readBack, setReadBack] = useState(false); // ST-10: the back bar shows (the plot and the strip scrolled out of view)
  const [readFor, setReadFor] = useState(currentAsset?.symbol ?? null);
  // ST-8 / PG-4: another stock returns the strip to its read card and clears a tapped rule (review L2-3).
  if (readFor !== (currentAsset?.symbol ?? null)) { setReadFor(currentAsset?.symbol ?? null); setReadLit(null); setStripIndex(0); setReadBack(false); }
  // FU-3 (founder Q-3) / ST-11: the Battle chart has no lit state — a rule lit on 1D or 1W is cleared when Battle shows.
  if (battleShown && readLit) setReadLit(null);
  const stripAt = readStrip ? Math.min(Math.max(0, stripIndex), readStrip.cards.length - 1) : 0;
  const chartViewRef = useRef(null);
  const stripRef = useRef(null);
  // Admission ("never … change anything for a player off the allowlist"): under 'allowlist' the client learns that a
  // player is admitted only from the read's own answer — a read (ready). A failed read proves it only under 'on', where
  // every player is admitted: under 'allowlist' a 5xx can come from the platform before the route's admission check (a
  // gateway, a cold start, a crash; review RS3-4). Until then everything the player sees is today's: the plot's height,
  // the record-day chips, the control row, the Technical headers. Once known it is kept for the modal's life (review
  // RS3-6), so Try again, another stock's loading or answer, a 429 or a network failure moves nothing; only invisible
  // wrappers differ from 'off' (so the chart never remounts when the read lands).
  const [readAdmittedOnce, setReadAdmittedOnce] = useState(false);
  const readAnswered = chartRead.status === 'ready' || (chartRead.status === 'failed' && resolveChartReadMode() === 'on');
  if (readAnswered && !readAdmittedOnce) setReadAdmittedOnce(true);
  const readAdmitted = chartRead.status !== 'off' && (readAnswered || readAdmittedOnce);
  // ST-1 (CL-1): the plot is one height, set by the view — never by a scroll, a tab or a card. For an admitted player a
  // phone's is PHONE_PLOT_H (quiet and failed reads alike) and a wide screen keeps the shell's; otherwise today's. A
  // placeholder is the plot and one control row.
  // NR-1 (build prompt of 5 Dec 2026): where the strip shows on a phone, the plot takes the rest of the view above the action
  // row once the chart's control row and the strip (its tabs and its tallest card in every state, unstretched) are out —
  // PHONE_PLOT_H at least (a short view: the page scrolls), READ_PLOT_MAX at most. Measured in the commit where the strip
  // first lays out on the Chart view (a layout effect, before the frame paints); laid out again only for a new window size
  // (a resize, a rotation). Never a scroll, a swipe, a tab, a card, a pill, a timeframe, a placeholder or the Levels card.
  // The control row is the chart's own (review RT1-1): the same in every chart of the open, since the bar keeps the Rule
  // chip's place where the chip is not drawn (`ruleSlot`); a room first taken over a placeholder (its constant row — review
  // RS3-2, L2-2: a placeholder never takes a measured row) is taken again, once, in the commit where the chart's own bar
  // first lays out, before the chart is built — the block keeps its height, so the strip never moves. A quiet or failed
  // read (no strip): PHONE_PLOT_H, as before.
  const [readRoom, setReadRoom] = useState(null); // { key: the stock, win: the window it was taken in, h, bar: over the chart's own bar }
  const [readWin, setReadWin] = useState(() => (typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : ''));
  const readRoomKey = readAdmitted && readStrip && !readWide ? (currentAsset?.symbol ?? '') : null;
  const readRoomH = readRoom && readRoom.key === readRoomKey ? readRoom.h : null;
  const lastPlotHRef = useRef(null);
  const plotH = readAdmitted && !readWide
    ? (readRoomH ?? (readRoomKey && lastPlotHRef.current != null ? lastPlotHRef.current : PHONE_PLOT_H))
    : shellChartH;
  lastPlotHRef.current = plotH;
  // NR-1: the one commit in which a stock's room is first measured over the chart's own bar (on the laid-out Chart view): the
  // chart is not built in it (its control row is drawn, its box keeps the height it had), so the read's arrival builds it
  // once, at its room, as before. A new window's room (review RT1-5) holds nothing: the chart is built again only where
  // the room's height changed.
  const readHold = readRoomKey !== null && (readRoomH === null || readRoom.bar !== true) && shellView === 'chart' && shellBodyHeight > 0;
  // A placeholder stands in for the whole chart block: the plot and one control row — on the read's path the constant
  // READ_CONTROL_ROW_H (Phase 0 point 1: the placeholders' measured rows came out with the compact chart, review
  // RS3-2); before admission and off the read's path, today's 44 px.
  const ctrlRowH = readAdmitted ? READ_CONTROL_ROW_H : 44;
  // R7-5 / ST-11: for an admitted player, in a battle on 1D and 1W, the record-day chips fold into the Battle pill as the
  // record's count (every chip's count added up); with none, the pill as today. Otherwise today's chips.
  const readDayCount = readAdmitted && battleSpec ? (sheetView?.chart?.days || []).reduce((n, g) => n + (Number(g?.count) > 0 ? Number(g.count) : 0), 0) : 0;
  const readBackLine = checksShown ? backLineOf(readLine) : null;
  // LV-10: on a wide screen the levels card sits under the chart; while it is in view (FA-2, build prompt of 4 Dec 2026: any
  // part of it, in the page's own scroll — was half) its plan lines are drawn and its marks lit. Where the browser has no
  // IntersectionObserver it counts as in view.
  const [levelsInView, setLevelsInView] = useState(false);
  const levelsWideRef = useCallback((el) => {
    if (!el || typeof IntersectionObserver !== 'function') return undefined;
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      // Review L1-5: whether it intersects, never its ratio — a card edge to edge with the view is reported intersecting at
      // ratio 0, and scrolling it in crosses no threshold of [0], so no further entry comes.
      setLevelsInView(!!e && e.isIntersecting);
    }, { threshold: [0] });
    io.observe(el);
    return () => { io.disconnect(); setLevelsInView(false); };
  }, []);
  const levelsWideShown = readWide && !!levelsCard && !battleShown && (levelsInView || typeof IntersectionObserver !== 'function');
  // ST-7: the shown card lights its marks (a phone); the tapped rule lights its marks (a wide screen); nothing on Battle.
  // LV-9 / LV-10: the levels card lights marks 4 and 5 — on a wide screen with the tapped rule's, while it is in view.
  const readLights = battleShown || !readStrip ? [] : readWide
    ? (levelsWideShown ? [...new Set([...(readLit?.marks ?? []), ...levelsCard.lit])] : (readLit?.marks ?? []))
    : (readStrip.cards[stripAt]?.lit ?? []);
  // LV-9: the plan lines while the levels card is shown (a phone: its card in the strip; a wide screen: in view); never on
  // Battle (chartReadProps draws none there either).
  const readPlan = battleShown || !levelsCard ? null : readWide
    ? (levelsWideShown ? levelsCard.plan : null)
    : (readStrip?.cards[stripAt]?.kind === 'levels' ? levelsCard.plan : null);
  // What the chart is handed (ChartRead/chartProps.js): UC-1's unadjusted 1D candles exactly where the read shows,
  // the Rule chip and the marks on 1D and 1W, the one 20-day stub on Battle; nothing without a read.
  // Only on bars that ARE the timeframe's (review L2-1: the hook keeps the old series until the new one lands).
  const readChartBase = chartReadProps({
    line: readLine, timeframe: battleShown || barsMatchTimeframe(researchData.ohlcvData, researchData.timeframe) ? researchData.timeframe : null,
    battle: battleShown, ruleOn: readRuleOn, smaOn,
    lit: readLights, dailyDates: (researchData.dailyData || []).map((d) => String(d?.date || '').slice(0, 10)),
    plan: readPlan,
    // The plan's room past the last bar whenever the card has a plan (shown or not), so a step never moves the range.
    planRoom: !battleShown && !!levelsCard?.plan,
    // FA-9: the same card's stop and target in the price scale on every card, so a step never moves a candle.
    planScale: !battleShown && levelsCard?.plan ? levelsCard.plan : null,
  });
  const readChart = readChartBase?.ruleChip ? { ...readChartBase, ruleChip: { ...readChartBase.ruleChip, onToggle: () => setReadRuleOn((v) => !v) } } : readChartBase;
  // FX-4 / ST-8: on 1W with SMA on (the weeks drawn), marks 1 – 3 are not drawn; the cards and the column say where.
  const readWeeklyHide = !battleShown && weeklyAveragesHideMarks({ timeframe: researchData.timeframe, smaOn }) && barsMatchTimeframe(researchData.ohlcvData, '1W');
  // ST-9: the plot's top line at rest — today so far, short — on 1D and 1W (the Battle chart's row as built). FA-3 (build
  // prompt of 4 Dec 2026, founder Q-4): on 1W with SMA on, where marks 1 – 3 are not drawn (FX-4), the O/H/L/C row instead.
  const readTop = checksShown && !battleShown && !readWeeklyHide ? (readLine.top ?? null) : null;
  // SE-5 (build prompt of 4 Dec 2026): on the read's path, the chart's last-price tag follows the day's change the header
  // prints (the same value: researchData.dailyChange, ▲ / ▼) — on 1D and 1W, never on the Battle chart (a reading).
  const readTone = readAdmitted && !battleShown ? dayToneOf(researchData.dailyChange) : null;
  // ST-10: once the plot and the strip are scrolled out of view, one bar under the pills goes back to the top. A scroll
  // only shows or hides that bar: it never changes the chart.
  // Review RS2-1: after a tap the smooth scroll's own events never bring the bar back on their way up; the player
  // scrolling down again, or the strip back in view, ends that.
  const readReturnRef = useRef({ on: false, top: 0 });
  const onReadScroll = () => {
    const view = chartViewRef.current;
    const strip = stripRef.current;
    const away = !!(view && strip && view.scrollTop > 0 && strip.getBoundingClientRect().bottom <= view.getBoundingClientRect().top + 0.5);
    const ret = readReturnRef.current;
    const top = view ? view.scrollTop : 0;
    if (ret.on && away && top <= ret.top) { ret.top = top; return; }
    ret.on = false;
    ret.top = top;
    setReadBack((b) => (b === away ? b : away));
  };
  const onReadBack = () => {
    const view = chartViewRef.current;
    readReturnRef.current = { on: true, top: view ? view.scrollTop : 0 };
    if (view) { try { view.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }); } catch { view.scrollTop = 0; } }
    setReadBack(false);
  };
  // (Build C's drawer geometry — the shorter chart above the drawer, its mid snap and
  // footer — is replaced by the shell, R-28: the sheet now lives only in the shell.)

  // v2: Measure container height for drawer snap points (the drawer exists only off the shell;
  // a stock → sector-ETF navigation under the shell mounts it later, so it re-measures then).
  useEffect(() => {
    if (version < 2 || !v2ContainerRef.current) return;
    const measure = () => {
      if (v2ContainerRef.current) {
        setV2ContainerHeight(v2ContainerRef.current.clientHeight);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(v2ContainerRef.current);
    return () => observer.disconnect();
  }, [version, shellOn]);

  // NR-1: the plot's height where the strip shows on a phone — measured in the commit where the strip first lays out on the
  // Chart view (a layout effect: before the frame paints), and again only for another stock's read, a new window size, or
  // (once) the chart's own bar laying out where the room was taken over a placeholder (review RT1-1). The view's height is
  // read here, in the same layout pass (a rotation's new size before its observer reports it). Unmeasured (the Chart view
  // hidden, or not yet laid out) it keeps the height it had; another view never measures (its boxes are not laid out).
  const readPlotWrapRef = useRef(null);
  const readChartUp = battleShown ? battleSeries.status === 'ready' : chartShown;
  React.useLayoutEffect(() => {
    if (!readRoomKey || shellView !== 'chart') return;
    const mine = readRoom?.key === readRoomKey;
    if (mine && readRoom.win === readWin && readRoom.bar === true) return;
    const view = shellBodyRef.current ? shellBodyRef.current.clientHeight : 0;
    if (!(view > 0)) return;
    const strip = stripRef.current;
    const wrap = readPlotWrapRef.current;
    // Nothing to measure (no strip or plot in the page): the height it has (PHONE_PLOT_H at first), so the hold above never
    // outlives this commit.
    if (!strip || !wrap) { setReadRoom({ key: readRoomKey, win: readWin, h: mine ? readRoom.h : PHONE_PLOT_H, bar: true }); return; }
    const bar = !wrap.querySelector('[data-shell-chart-state]');
    // Taken over a placeholder in this window already: nothing new until the chart's own bar lays out.
    if (mine && readRoom.win === readWin && !bar) return;
    const above = wrap.getBoundingClientRect().height - plotH;
    setReadRoom({ key: readRoomKey, win: readWin, h: readPlotHeight({ view, above, strip: strip.getBoundingClientRect().height }), bar });
  }, [readRoomKey, readRoom, readWin, readChartUp, shellView, plotH, shellBodyHeight]);
  // NR-1: a resize or a rotation is the one thing that lays the plot out again — followed only on the read's path.
  useEffect(() => {
    if (!readAdmitted) return undefined;
    const on = () => setReadWin(`${window.innerWidth}x${window.innerHeight}`);
    on();
    window.addEventListener('resize', on);
    window.addEventListener('orientationchange', on);
    return () => { window.removeEventListener('resize', on); window.removeEventListener('orientationchange', on); };
  }, [readAdmitted]);

  // The shell: its views' measured height (the Chart and 💣 plots take it — SB-8, SB-9).
  useEffect(() => {
    if (!shellOn || !shellBodyRef.current) return undefined;
    const measure = () => { if (shellBodyRef.current) setShellBodyHeight(shellBodyRef.current.clientHeight); };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shellBodyRef.current);
    return () => observer.disconnect();
  }, [shellOn]);
  // The Analysis view fades in each time it is shown (SB-14: `fade`, instant under reduced
  // motion). It stays mounted while hidden, so its tab and what that tab loaded are kept
  // (the Chart and 💣 views mount on show and fade in through their own motion wrapper).
  // A layout effect: the fade starts before the first paint, so the view never flashes in whole.
  React.useLayoutEffect(() => {
    if (!shellOn || shellView !== 'analysis' || !analysisScrollRef.current) return undefined;
    let controls = null;
    try {
      controls = animate(analysisScrollRef.current, { opacity: [0, 1] }, motionToken('fade', { reducedMotion }));
    } catch {
      analysisScrollRef.current.style.opacity = '1';
    }
    return () => { if (controls && typeof controls.stop === 'function') controls.stop(); };
  }, [shellOn, shellView]); // eslint-disable-line react-hooks/exhaustive-deps -- reduced motion is read at each show
  // A stock reached by navigation (Ranks, Sector) starts at the top of the Analysis view.
  useEffect(() => {
    if (shellOn && analysisScrollRef.current) analysisScrollRef.current.scrollTop = 0;
  }, [currentAsset?.symbol]); // eslint-disable-line react-hooks/exhaustive-deps -- a new symbol only

  // The shell's views (SB-4): 💣 exists only with Bomb mode's view model for this mount.
  const shellViews = shellViewsFor({ bomb: !!bombView });
  const shownView = shellView === 'bomb' && !bombView ? 'analysis' : shellView;
  // A view switch and the timeframe it needs, in the pill's own handler (never an effect):
  // 💣 sets 'bomb'; leaving it restores the Chart view's last timeframe; Analysis ↔ Chart sets none.
  const onShellView = (to) => {
    const next = switchView({ to, timeframe: researchData.timeframe, lastChartTf: chartTf });
    if (next.timeframe) researchData.setTimeframe(next.timeframe);
    if (shownView === 'chart' && to !== 'chart') { setSrOn(false); setSmaOn(false); } // the chart unmounts with its S/R and SMA pills
    // BC2-4: the Chart view opened on its own starts on its 1D / 1W pill (§3), never on Battle.
    if (to === 'chart' && shownView !== 'chart') setBattleOn(false);
    // A tapped rule (a wide screen) goes with the Chart view; the strip keeps its place (ST-8). The back bar goes too: the
    // Chart view comes back at its top (review RS1-1 / RS2-1).
    if (to !== 'chart') { setReadLit(null); setReadBack(false); readReturnRef.current = { on: false, top: 0 }; }
    setShellView(next.view);
  };
  // The chart's own pills: Battle is the modal's (its bars are not the research hook's); 1D and 1W the hook's.
  const onChartTimeframe = (tf) => {
    if (tf === 'battle') { if (battleSpec) setBattleOn(true); return; }
    setBattleOn(false);
    researchData.setTimeframe(tf);
  };
  // BC2-3: a day's counted marker (or its chip) opens Battle.
  const onRecordDay = () => { if (battleSpec) setBattleOn(true); };
  // "See on chart ›" (Amendment C §3 item 4): that item's pin open, on the Chart view.
  const onSeeOnChart = (i, item) => {
    if (!sheetView) return;
    if (sheetView.activeItem !== i) sheetView.tapItem(i); // tapItem toggles: never close the pin being opened
    if (item?.pin?.type === 'time' && battleSpec) {
      // BC2-4: a timed item (a call, an answer, a check) opens Battle, its caption open.
      setBattleOn(true);
    } else if (!(item?.pin?.type === 'price' && battleOn)) {
      // A price item opens on the current pill (Battle stays Battle); with no Battle pill, as before.
      const tf = seeOnChartTimeframe({ pin: item?.pin, timeframe: researchData.timeframe });
      if (tf) researchData.setTimeframe(tf);
    }
    setShellView('chart');
  };
  // The Ask is pinned under every view, but its answer (and a failed turn's warning) is a card in
  // the Analysis view's pack: an Ask sent from Chart or 💣 brings the player to that card.
  const sheetActionView = researchView && shownView !== 'analysis'
    ? { ...researchView, ask: () => { onShellView('analysis'); sheetView.ask(); } }
    : researchView;
  // …and an answer (or a failed turn) that lands while the player looks at Chart or 💣 brings
  // them to it too: never a warning left unseen while the row goes back to ready (refuter, A1).
  const replyStatus = sheetView?.reply?.status ?? 'idle';
  const replyWasRef = useRef(replyStatus);
  React.useLayoutEffect(() => {
    const was = replyWasRef.current;
    replyWasRef.current = replyStatus;
    if (shellOn && was === 'sending' && (replyStatus === 'answered' || replyStatus === 'failed') && shownView !== 'analysis') onShellView('analysis');
  }, [replyStatus]); // eslint-disable-line react-hooks/exhaustive-deps -- acts on the reply's landing only
  // The view and the hook's timeframe agree when the shell APPEARS on an open modal (review B2) —
  // a late per-battle verdict at 'allowlist', or a stock reached from an index or a sector ETF:
  // the shell shows the view of the series today's modal was on (💣 on the bomb series when
  // Bomb mode draws it; the Chart view for the legacy bomb chart; else Analysis), never Analysis
  // over the 30-minute series or the red zone's 1-minute poll. Inside the shell the pill and
  // "see on chart" handlers keep the two together.
  const shellWasRef = useRef(shellOn);
  React.useLayoutEffect(() => {
    const was = shellWasRef.current;
    shellWasRef.current = shellOn;
    if (shellOn && !was) setShellView(viewOnShellAppear({ timeframe: researchData.timeframe, bomb: !!bombView }));
  }, [shellOn]); // eslint-disable-line react-hooks/exhaustive-deps -- decided once, as the shell appears

  const handleDrawerSnapChange = useCallback((state) => {
    setDrawerSnapState(state);
  }, []);

  // Reset tab default when asset or defaultTab changes (e.g. "View Chart" click while modal is open)
  // Skip reset on internal navigation (leaderboard tap / back button) to preserve tab context,
  // UNLESS the asset type changed (e.g. index → stock), in which case reset to avoid showing
  // an invalid tab (marketContext for a stock, or fundamental for an index).
  useEffect(() => {
    const correctTab = openTab || (isCrypto ? 'health' : isIndexAsset ? 'marketContext' : isSectorETF ? 'holdings' : 'fundamental');
    if (isInternalNavRef.current) {
      isInternalNavRef.current = false;
      // Reset tab if it's invalid for the new asset type
      if (
        (activeTab === 'marketContext' && !isIndexAsset) ||
        (activeTab === 'health' && !isCrypto) ||
        (activeTab === 'holdings' && !isSectorETF) ||
        (isIndexAsset && activeTab !== 'marketContext' && activeTab !== 'technical') ||
        (isSectorETF && !['holdings', 'compete', 'sector', 'technical'].includes(activeTab)) ||
        (isCrypto && activeTab !== 'health' && !(sheetOn && activeTab === 'fundamental'))
      ) {
        setActiveTab(correctTab);
      }
      return;
    }
    setActiveTab(correctTab);
  }, [currentAsset?.symbol, openTab]);

  useEffect(() => {
    if (failClosed) return;
    // A symbol change clears the previous symbol's profile — and its analyst
    // rating — at once, and a late answer for the old symbol is dropped.
    let cancelled = false;
    const symbol = currentAsset?.symbol;
    setProfile(null);
    setProfileSymbol(null);
    if (symbol && !isCrypto) {
      setProfileLoading(true);
      setDescExpanded(false);
      getCompanyProfile(symbol)
        .then(data => { if (!cancelled) { setProfile(data); setProfileSymbol(symbol); } })
        .finally(() => { if (!cancelled) setProfileLoading(false); });
    } else {
      setProfileLoading(false);
    }
    return () => { cancelled = true; };
  }, [currentAsset?.symbol]);

  // Fetch current price for internally-navigated stocks (not the original asset).
  // The original asset gets wsPrice from parent; navigated stocks need their own price fetch.
  useEffect(() => {
    if (controlledMode) return; // Controlled held research never fetches a price.
    if (isOriginalAsset || !currentAsset?.symbol) return;
    if (currentAsset?.price > 0) return; // Already has price (e.g., restored from history)

    let cancelled = false;
    getStockPrice(currentAsset.symbol).then(data => {
      if (cancelled || !data?.price) return;
      setCurrentAsset(prev => {
        if (prev?.symbol !== data.symbol) return prev;
        return { ...prev, price: data.price, percentChange: data.percentChange || 0 };
      });
    });
    return () => { cancelled = true; };
  }, [currentAsset?.symbol, isOriginalAsset]);

  if (!asset) return null;
  if (failClosed) return null;

  const sectorColor = getSectorColor(sector);
  const fundamentals = getMockFundamentals(currentAsset.symbol);
  const priceChange = enrichedAsset.percentChange || enrichedAsset.change || 0;

  // The Analysis-tab rating is Wall Street analyst consensus, labeled as such,
  // from the resolved profile of the DISPLAYED symbol alone: nothing while it
  // is pending or missing, and "no coverage" when no analyst covers the stock
  // (the server's rating reads "Hold" there).
  const analystTotal = profile?.analystConsensus?.totalAnalysts;
  const analystChip = profile && !profileLoading && profileSymbol === currentAsset?.symbol
    && typeof analystTotal === 'number' && Number.isFinite(analystTotal)
    ? (analystTotal === 0
      ? { text: 'Wall St: no coverage', color: HOLO_COLORS.textMuted }
      : profile.ratingText
        ? { text: `Wall St: ${profile.ratingText} · ${analystTotal} analyst${analystTotal === 1 ? '' : 's'}`, color: getRatingColor(profile.ratingText) }
        : null)
    : null;
  const analystChipEl = analystChip && (
    <span style={{
      color: analystChip.color, fontWeight: '600', fontSize: '12px',
      padding: '2px 8px', borderRadius: '8px',
      background: `${analystChip.color}15`, border: `1px solid ${analystChip.color}40`,
    }}>
      {analystChip.text}
    </span>
  );

  // Whether the CURRENTLY-DISPLAYED asset can be drafted right now: the draft
  // preconditions (your turn + canPick + an onAcquire handler) AND, when the
  // caller supplies isAcquirable, that predicate for the displayed symbol. So a
  // modal that navigates to an off-board name hides the draft CTA and falls back
  // to the research-only Close button below.
  const acquirePreconditions = isMyTurn && canPick && !!onAcquire;
  const acquirable = acquirePreconditions
    && (typeof isAcquirable === 'function' ? !!isAcquirable(currentAsset?.symbol) : true);
  // The acquire preconditions are met but the per-symbol gate hid the CTA (the
  // displayed name is off-board) — the ONLY new state this prop introduces, so
  // it gets the research-only Close fallback below. When isAcquirable is absent,
  // acquirable === acquirePreconditions, so gatedOut is always false and every
  // existing caller's action section is byte-identical.
  const gatedOut = acquirePreconditions && !acquirable;

  // Category styles derived from CATEGORY_CONFIG
  const getCategoryStyle = (cat) => {
    const config = CATEGORY_CONFIG[cat] || CATEGORY_CONFIG.neutral;
    const color = config.color;
    // Convert hex to rgba for backgrounds/borders
    const hexToRgba = (hex, alpha) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };
    return {
      bg: hexToRgba(color, 0.2),
      color: color,
      border: hexToRgba(color, 0.4),
    };
  };
  const catStyle = getCategoryStyle(category);

  // v2: Compute responsive modal size overrides
  const v2ModalStyle = version >= 2 ? (
    isMobile ? {
      width: '100vw',
      // FQ-6 (2026-11-08), kept by the shell (SB-10): under the shell, the visible viewport
      // (100dvh, else 100vh) — the pinned action row is never under Safari's toolbar. Off: 100vh, as before.
      height: shellOn ? visibleViewportHeight() : '100vh',
      // … and its 1 px border counted inside that height (the app ships content-box), so
      // the whole action row sits inside the visible viewport (the fold row at 390×664).
      ...(shellOn ? { boxSizing: 'border-box' } : {}),
      top: 0,
      left: 0,
      transform: 'none',
      borderRadius: 0,
      maxHeight: 'none',
    } : {
      width: '90vw',
      maxWidth: '900px',
      height: '90vh',
      maxHeight: '90vh',
      borderRadius: '12px',
    }
  ) : {};

  // ── The two-view shell's body (Amendment C §3–§5; SB-4–SB-9) ──
  // Built only under the shell; off it, the content area below renders as it always has.
  let shellBody = null;
  if (shellOn) {
    // The quiet line's consensus: the analyst chip's own source and conditions (BUILD_RULES §9).
    const wallStText = analystChip ? (analystTotal === 0 ? SHELL_COPY.wallStNone : SHELL_COPY.wallSt(profile.ratingText, analystTotal)) : null;
    const aboutReady = !!profile && !profileLoading && profileSymbol === currentAsset?.symbol
      && !!(profile.description || (profile.sector && profile.sector !== 'Unknown'));
    const aboutBody = aboutReady ? (
      <div data-sheet-about-body style={{ padding: '10px 12px', borderRadius: '10px', background: ST.surface, border: `1px solid ${ST.hair}` }}>
        {(profile.sector && profile.sector !== 'Unknown') && (
          <div style={{ fontFamily: SHEET_MONO, fontSize: '10.5px', fontWeight: 600, color: ST.ink2, marginBottom: profile.description ? '6px' : 0 }}>
            {[profile.sector, profile.industry && profile.industry !== 'Unknown' ? profile.industry : null].filter(Boolean).join(' · ')}
          </div>
        )}
        {profile.description && <p style={{ color: ST.ink2, fontSize: '12.5px', lineHeight: 1.55, margin: 0 }}>{profile.description}</p>}
      </div>
    ) : null;
    const wallStLine = <WallStLine key={currentAsset?.symbol} wallSt={wallStText} aboutName={aboutReady ? (profile?.Name || currentAsset?.name || currentAsset?.symbol) : null} about={aboutBody} />;
    const tabs = (
      <ShellTabs
        tab={shellTab}
        onTab={setShellTab}
        symbol={currentAsset?.symbol}
        isMobile={isMobile}
        onNavigateToStock={handleNavigateToStock}
        // The view's height less the strip's (45 px): a short tab still fills the view (review D3).
        bodyMinHeight={Math.max(0, shellBodyHeight - 45)}
        // Battle Research's state 2 (BRS-17): the Ranks tab's one line, and the strip under the research strip.
        {...(sheetView?.research ? { ranksNote: BR_COPY.ranksLine(sheetView.research.times.ranksAt, sheetView.research.times.ranksOlder), stickyTop: 'var(--research-strip-h, 0px)' } : {})}
        // What's moving: the Why? popup's own props as the modal hands them below, but for `change`
        // and `price`: the day's change and the price the shell's header shows (BUILD_RULES §9 —
        // the title prints the change beside the header), the change only once known, as the
        // controlled view's popup already sends it. (A battle asset's own percentChange can be its
        // change since entry; the shell's header never shows that.) WhatsMoving freezes the
        // request's inputs at the tap, so a live tick never re-sends it.
        moving={{
          symbol: currentAsset?.symbol,
          name: currentAsset?.name,
          change: Number.isFinite(researchData.dailyChange) ? researchData.dailyChange : undefined,
          price: enrichedAsset?.price,
          open: researchData.todayDailyCandle?.open,
          high: researchData.todayDailyCandle?.high,
          low: researchData.todayDailyCandle?.low,
          close: researchData.todayDailyCandle?.close,
          who: sheetView ? (sheetView.agentName || sheetView.archetype || null) : null,
        }}
      />
    );
    // R-34: the Analysis view is an ordered list of blocks (a later build prepends state 2's).
    // In battle, Build C's content; in browse, the stock's facts. A battle mount whose sheet has
    // no model yet shows the browse blocks without today's preset questions (BC-1: in battle
    // nothing answers for the agent).
    const blocks = sheetView
      ? battleBlocks({ view: sheetView, wallSt: wallStLine, tabs, onSeeOnChart, research: researchView?.research ?? null })
      : browseBlocks({
        ask: sheetOn ? null : (
          <BrowseAsk key={currentAsset?.symbol}>
            <AnalysisQATab symbol={currentAsset?.symbol} companyName={profile?.Name || currentAsset?.name} />
          </BrowseAsk>
        ),
        wallSt: wallStLine,
        tabs,
      });
    const viewScroll = { flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain' };
    const fadeIn = { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: motionToken('fade', { reducedMotion }) };
    shellBody = (
      <div ref={shellBodyRef} data-shell-view={shownView} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: ST.bg, color: ST.ink }}>
        {/* Analysis: kept mounted while hidden, so its tab and what that tab loaded survive a switch */}
        <div ref={analysisScrollRef} data-shell-scroll="analysis" style={{ ...viewScroll, display: shownView === 'analysis' ? 'block' : 'none' }}>
          <div style={{ padding: '16px 16px 28px' }}>
            <AnalysisBlocks blocks={blocks} layer={sheetView ? (sheetView.question ? 1 : 0) : null} />
          </div>
        </div>
        {shownView === 'chart' && (
          <motion.div key="chart" ref={chartViewRef} data-shell-scroll="chart" {...fadeIn} style={viewScroll} {...(readStrip && !readWide ? { onScroll: onReadScroll } : {})}>
            {(() => {
              const chartBlock = (<>
            {battleShown && battleSeries.status !== 'ready' && (
              // BC2-1: the Battle bars' own states — loading, a refused or failed request (Retry is a tap), none yet.
              <div data-shell-chart-state={`battle-${battleSeries.status}`} style={{ height: `${plotH + ctrlRowH}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', background: ST.bg }}>
                {battleSeries.status === 'loading' || battleSeries.status === 'idle'
                  ? <div style={{ width: '90%', height: `${Math.max(60, plotH - 24)}px`, borderRadius: '8px', background: ST.surface }} />
                  : <span style={{ color: ST.ink2, fontSize: '14px', textAlign: 'center', padding: '0 16px' }}>{battleSeries.status === 'empty' ? SHELL_COPY.battleEmpty : SHELL_COPY.battleUnavailable}</span>}
                {(
                  // Always a way back to the 1D / 1W pill, loading included (PR 2 review B2).
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {(battleSeries.status === 'error' || battleSeries.status === 'empty') && (
                      <button type="button" data-battle-retry onClick={battleSeries.retry} style={{ padding: '6px 16px', borderRadius: '6px', border: `1px solid ${ST.hair}`, background: ST.surface, color: ST.teal, fontWeight: 600, cursor: 'pointer' }}>
                        <span style={{ fontSize: '12px' }}>{SHELL_COPY.chartRetry}</span>
                      </button>
                    )}
                    <button type="button" data-battle-back onClick={() => onChartTimeframe(chartTf)} style={{ padding: '6px 16px', borderRadius: '6px', border: `1px solid ${ST.hair}`, background: ST.surface, color: ST.ink2, fontWeight: 600, cursor: 'pointer' }}>
                      <span style={{ fontSize: '12px' }}>{chartTf}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
            {!battleShown && researchData.loading && !researchData.ohlcvData && (
              <div data-shell-chart-state="loading" style={{ height: `${plotH + ctrlRowH}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', background: ST.bg }}>
                <div style={{ width: '90%', height: `${Math.max(60, plotH - 24)}px`, borderRadius: '8px', background: ST.surface }} />
              </div>
            )}
            {!battleShown && researchData.error && !researchData.ohlcvData && (
              <div data-shell-chart-state="error" style={{ height: `${plotH + ctrlRowH}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', background: ST.bg }}>
                <span style={{ color: ST.ink2, fontSize: '14px' }}>{SHELL_COPY.chartUnavailable}</span>
                <button type="button" onClick={researchData.retry} style={{ padding: '6px 16px', borderRadius: '6px', border: `1px solid ${ST.hair}`, background: ST.surface, color: ST.teal, fontWeight: 600, cursor: 'pointer' }}>
                  <span style={{ fontSize: '12px' }}>{SHELL_COPY.chartRetry}</span>
                </button>
              </div>
            )}
            {(battleShown ? battleSeries.status === 'ready' : chartShown) && (
              <StockChart
                key={currentAsset?.symbol}
                ohlcvData={battleShown ? battleSeries.candles : researchData.ohlcvData}
                // Battle draws intraday bars: no daily SMA over them (the 1D series' own).
                rawData={battleShown ? null : researchData.rawData}
                timeframe={battleShown ? 'battle' : researchData.timeframe}
                onTimeframeChange={battleSpec ? onChartTimeframe : researchData.setTimeframe}
                levels={chartLevels}
                smaData={battleShown ? null : researchData.smaData}
                activeHighlight={chartHighlight}
                // ST-1 (CL-1): one height, set by the view — never by a scroll (a phone on the read's path: PHONE_PLOT_H).
                height={plotH}
                // 💣 is a view of its own here (the header's pill), never a pill inside the chart;
                // with Bomb mode rolled back the legacy bomb chart keeps its pill (bombData).
                bombData={bombOn || bombHidden ? null : bombData}
                symbol={currentAsset?.symbol}
                todayDailyCandle={researchData.todayDailyCandle}
                realtimeExtremes={isOriginalAsset && !controlledMode ? realtimeExtremes : null}
                controlledSession={controlledMode ? { crypto: !!isCrypto } : undefined}
                onToggleSR={setSrOn}
                onToggleSMA={setSmaOn}
                {...(sheetView?.chart ? { markers: sheetView.chart.markers, priceLines: sheetView.chart.priceLines } : {})}
                {...(battleSpec ? { battlePill: { label: readDayCount > 0 ? SHELL_COPY.timeBattleCount(readDayCount) : SHELL_COPY.timeBattle }, onMarkerTap: (id) => { if (typeof id === 'string' && id.startsWith('day:')) onRecordDay(); } } : {})}
                {...(readChart || {})}
                // RT1-1 (review): where the room is held on a phone and the read has marks, the Rule chip's place kept in the
                // bar wherever the chip is not drawn (the Battle chart; a timeframe's bars on their way; StockChart draws the
                // place only where it draws no chip), so the bar's rows — and the room the plot took — are the same in every
                // chart of the open.
                {...(readRoomKey !== null && checksShown && readLine.marks.length > 0 ? { ruleSlot: { label: CHART_READ_COPY.ruleChip } } : {})}
                // An admitted player (ST-9, ST-12): 44 px tap targets in the control row, and the plot's top line at rest
                // where today so far shows; every other chart is handed neither.
                // NR-1: `holdBuild` only in the commit where the plot's room is measured.
                {...(readAdmitted ? { readPath: true, ...(readHold ? { holdBuild: true } : {}), ...(readTop ? { topLine: <TopLine top={readTop} /> } : {}), ...(readTone ? { lastPriceTone: readTone } : {}) } : {})}
              />
            )}
              </>);
              // SQ-1: today's Technical tab, below the chart in the same scroll; a level tapped here still lights on the chart.
              const technical = (
            <div data-shell-technical style={{ padding: '16px 16px 28px' }}>
              <TechnicalTabV2
                asset={shownAsset}
                dailyData={researchData.dailyData}
                indicators={researchData.indicators}
                levels={researchData.levels}
                sessionDate={sessionDateOf(Date.now(), !!isCrypto)}
                onLevelHighlight={setHighlightedLevel}
                {...(readReady ? { levelsNote: CHART_READ_COPY.levelsApart } : {})}
                {...(readAdmitted ? { tapTargets: true } : {})}
              />
            </div>
              );
              // BC2-3: on 1D and 1W, each day of the record with its count — a tap opens Battle. Folded into the Battle pill
              // for an admitted player (R7-5).
              const chips = battleSpec && !battleShown && chartShown && sheetView?.chart?.days?.length > 0 && (
            <div data-shell-record-days aria-label={SHELL_COPY.dayChipsLabel} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '8px 12px 0' }}>
              {sheetView.chart.days.map((g) => (
                <button key={g.day} type="button" data-record-day={g.day} onClick={onRecordDay}
                  style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', minHeight: 36, padding: '0 12px', borderRadius: 999, border: `1px solid ${ST.hair}`, color: ST.teal, display: 'inline-flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{g.label}</span>
                </button>
              ))}
            </div>
              );
              // Off: today's markup — the chart, the record-day chips, the Technical content.
              if (chartRead.status === 'off') return (<>{chartBlock}{chips}{technical}</>);
              // The read's path: one structure on a phone and a wide screen, before and after the read lands, so the chart
              // keeps its place in the tree and never remounts. A quiet state or a failed read: its one line under the
              // chart, no strip, no tabs (ST-14).
              const band = (readReady && !checksShown) || chartRead.status === 'failed'
                ? <ChartReadBand line={readLine} status={chartRead.status} onRetry={chartRead.retry} />
                : null;
              const stripped = readStrip && !readWide;
              // ST-1 / ST-2 (CL-1, CL-2): on a phone the chart at one height, then the strip, which takes what the view
              // leaves above the action row (never less than its tallest card needs: then the page scrolls). ST-13: on a
              // wide screen the rules column beside the chart; it scrolls inside, so it never makes the row taller.
              const firstStyle = readStrip && readWide
                ? { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(240px, 34%)' }
                : stripped && shellBodyHeight > 0 ? { minHeight: `${shellBodyHeight}px`, display: 'flex', flexDirection: 'column' } : undefined;
              return (<>
            {readBack && stripped && (
              // ST-10: once the plot and the strip are scrolled out of view, one bar under the pills goes back to the top
              // — a button, never a chart. It takes no room in the page (it sits over the page's top edge).
              <div data-chart-read-back-wrap style={{ position: 'sticky', top: 0, zIndex: 4, height: 0 }}>
                <button type="button" data-chart-read-back onClick={onReadBack}
                  style={{ all: 'unset', boxSizing: 'border-box', outline: 'revert', cursor: 'pointer', width: '100%', minHeight: 44, display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px', background: ST.surface, borderBottom: `1px solid ${ST.hair}` }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: ST.teal, whiteSpace: 'nowrap' }}>{CHART_READ_COPY.backToChart}</span>
                  {readBackLine && <span data-chart-read-back-line style={{ fontSize: 12.5, color: ST.ink2, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{readBackLine}</span>}
                </button>
              </div>
            )}
            <div data-chart-read-first style={firstStyle}>
              <div ref={readPlotWrapRef} data-chart-read-plot style={{ minWidth: 0, flexShrink: 0 }}>
                {chartBlock}
                {/* LV-10: on a wide screen the setup's levels sit under the chart (screen J). */}
                {readWide && levelsCard && (
                  <section ref={levelsWideRef} aria-label={CHART_READ_COPY.levels.label} data-chart-levels-wide="" style={{ padding: '12px 16px 4px', maxWidth: 460 }}>
                    <LevelsCard card={levelsCard} battle={battleShown} twoCol={levelsTwoCol} />
                  </section>
                )}
              </div>
              {readStrip && readWide && (
                <div data-chart-read-column style={{ position: 'relative', minWidth: 0, borderLeft: `1px solid ${ST.hair}` }}>
                  <div style={{ position: 'absolute', inset: 0, overflowY: 'auto', overflowX: 'hidden', overscrollBehavior: 'contain' }}>
                    <ChartReadChecks
                      body={chartRead.body}
                      readCard={readStrip.cards[0]}
                      litKey={readLit?.key ?? null}
                      onRow={(row) => setReadLit((l) => (l?.key === row.key ? null : { key: row.key, marks: row.marks }))}
                      battle={battleShown}
                      note={readWeeklyHide ? CHART_READ_COPY.weeklyAveragesNote : null}
                    />
                  </div>
                </div>
              )}
              {!readAdmitted && chips}
              {band}
              {stripped && (
                // NR-1: the strip as tall as its tallest card in every state of this open (`others`: a battle mount's other chart),
                // never stretched; NR-2: the header's tight form under READ_HEADER_FULL_MIN.
                <ChartReadStrip ref={stripRef} strip={readStrip} index={stripAt} onIndex={setStripIndex} battle={battleShown}
                  weeklyHide={readWeeklyHide} levelsTwoCol={levelsTwoCol} headerTight={viewportW < READ_HEADER_FULL_MIN} others={readOthers} todaySizes={readTodaySizes} reducedMotion={reducedMotion} />
              )}
            </div>
            {/* ST-10: the page — the other reading and what separates them, today so far, the context, the footer. */}
            {checksShown && <ChartReadPage body={chartRead.body} symbol={currentAsset?.symbol} today={readLine.today} />}
            {technical}
              </>);
            })()}
          </motion.div>
        )}
        {shownView === 'bomb' && bombView && (
          <motion.div key="bomb" data-shell-scroll="bomb" {...fadeIn} style={viewScroll}>
            {isZoneMode(bombView.mode) && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 12px 6px' }}>
                <RedZoneChip mode={bombView.mode} />
              </div>
            )}
            <BombPlot view={bombView} height={shellChartH} />
            <div data-shell-bomb-sheet style={{ padding: '12px 12px 28px' }}>
              <BombSheet view={bombView} />
            </div>
          </motion.div>
        )}
      </div>
    );
  }

  // Use Portal to render at document.body level, bypassing any parent CSS constraints
  return ReactDOM.createPortal(
    <>
      {/* Backdrop - matches TopPerformersModal pattern */}
      <div
        onClick={handleClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 1100,
          animation: 'fadeIn 0.2s ease-out',
        }}
      />

      {/* Modal - matches TopPerformersModal pattern */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 'min(calc(100vw - 40px), 480px)',
          maxHeight: 'calc(100vh - 40px)',
          background: '#0d1117',
          borderRadius: '16px',
          border: '1px solid rgba(0, 255, 255, 0.3)',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), 0 0 40px rgba(0, 255, 255, 0.15)',
          zIndex: 1101,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'modalSlideIn 0.3s ease-out',
          ...v2ModalStyle,
        }}
      >
        {/* ON THE CLOCK Alert - Shows when it's user's turn */}
        {isMyTurn && (
          <div
            className={timeRemaining <= 15 ? 'on-the-clock-urgent' : 'on-the-clock-alert'}
            style={{
              background: timeRemaining <= 15
                ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                : 'linear-gradient(90deg, #ff9500, #ff6b00)',
              padding: '12px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '20px' }}>{timeRemaining <= 15 ? '🚨' : '⏰'}</span>
              <div>
                <div style={{
                  fontWeight: 'bold',
                  color: timeRemaining <= 15 ? '#fff' : '#000',
                  fontSize: '14px',
                }}>
                  {timeRemaining <= 15 ? 'HURRY! TIME ALMOST UP!' : "YOU'RE ON THE CLOCK!"}
                </div>
                <div style={{
                  color: timeRemaining <= 15 ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.7)',
                  fontSize: '12px',
                }}>
                  Make your pick before time runs out
                </div>
              </div>
            </div>

            {/* Time remaining */}
            <div style={{
              background: timeRemaining <= 15 ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.2)',
              padding: '8px 16px',
              borderRadius: '8px',
              fontWeight: 'bold',
              color: timeRemaining <= 15 ? '#fff' : '#000',
              fontSize: '18px',
              fontFamily: 'monospace',
              minWidth: '60px',
              textAlign: 'center',
            }}>
              {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
            </div>
          </div>
        )}

        {/* CSS for ON THE CLOCK animations */}
        <style>{`
          @keyframes pulse-alert {
            0%, 100% {
              box-shadow: 0 0 0 0 rgba(255, 149, 0, 0.7);
            }
            50% {
              box-shadow: 0 0 0 8px rgba(255, 149, 0, 0);
            }
          }

          @keyframes pulse-urgent {
            0%, 100% {
              box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.8);
            }
            50% {
              box-shadow: 0 0 0 10px rgba(239, 68, 68, 0);
            }
          }

          .on-the-clock-alert {
            animation: pulse-alert 1.5s ease-in-out infinite;
          }

          .on-the-clock-urgent {
            animation: pulse-urgent 0.5s ease-in-out infinite;
          }

          @media (prefers-reduced-motion: reduce) {
            .on-the-clock-alert,
            .on-the-clock-urgent {
              animation: none !important;
            }
          }
        `}</style>

        {/* Header: v2 compact header vs v1 original header */}
        {version >= 2 ? (
          <ChartHeader asset={enrichedAsset} sector={sector} category={category} isIndex={isIndexAsset} onClose={handleClose} onWhyMoving={() => setWhyMovingOpen(true)} onBack={canGoBack ? handleNavigateBack : undefined} {...(shellOn ? { shell: { views: shellViews, active: shownView, onView: onShellView, warm: !!bombView && isLiveZoneMode(bombView.mode), change: Number.isFinite(researchData.dailyChange) ? researchData.dailyChange : null } } : {})} />
        ) : (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              flexShrink: 0,
            }}
          >
            {canGoBack && (
              <button
                onClick={handleNavigateBack}
                style={{
                  background: 'rgba(0, 217, 255, 0.1)', border: '1px solid rgba(0, 217, 255, 0.2)',
                  borderRadius: '6px', color: '#00d9ff', fontSize: '11px', fontWeight: '600',
                  padding: '4px 10px', cursor: 'pointer', marginRight: '8px',
                  display: 'flex', alignItems: 'center', gap: '4px',
                }}
              >
                {'\u2190'} Back
              </button>
            )}
            <button
              onClick={handleClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#00d9ff',
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
              Close
            </button>
            <button
              onClick={handleClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'rgba(255, 255, 255, 0.4)',
                cursor: 'pointer',
                padding: '4px',
                fontSize: '20px',
              }}
            >
              ✕
            </button>
          </div>
        )}

        {/* The two-view shell (SB-4): one view at a time, full height — no drawer, no chart on Analysis */}
        {shellOn ? shellBody : (
        /* Content Area — v2: positioned container for chart+drawer, v1: scrollable */
        <div
          ref={version >= 2 ? v2ContainerRef : undefined}
          style={version >= 2
            ? { flex: 1, position: 'relative', overflow: 'visible' }
            : { flex: 1, overflowY: 'auto' }
          }
        >

          {/* v1: Stock Hero Section */}
          {version < 2 && (
            <div
              style={{
                padding: '24px',
                margin: '16px',
                background: `linear-gradient(180deg, ${sectorColor}15 0%, transparent 100%)`,
                border: `1px solid ${sectorColor}40`,
                borderRadius: '16px',
                textAlign: 'center',
              }}
            >
              <h1
                style={{
                  fontSize: '32px',
                  fontWeight: '800',
                  color: '#ffffff',
                  margin: 0,
                  textShadow: `0 0 20px ${sectorColor}40`,
                }}
              >
                {currentAsset.symbol}
              </h1>
              <p
                style={{
                  color: 'rgba(255, 255, 255, 0.6)',
                  margin: '4px 0 0',
                  fontSize: '14px',
                }}
              >
                {currentAsset.name}
              </p>

              {/* Sector Badge */}
              {sector && (
                <div
                  style={{
                    display: 'inline-block',
                    marginTop: '8px',
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: '600',
                    background: `${sectorColor}20`,
                    color: sectorColor,
                    border: `1px solid ${sectorColor}40`,
                  }}
                >
                  {sector}
                </div>
              )}

              <div
                style={{
                  fontSize: '36px',
                  fontWeight: '700',
                  color: '#ffffff',
                  margin: '16px 0 8px',
                  fontFamily: 'monospace',
                }}
              >
                ${currentAsset.price?.toFixed(2) || '\u2014'}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: '600',
                  background: priceChange >= 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                  color: priceChange >= 0 ? '#10b981' : '#ef4444',
                }}
              >
                {priceChange >= 0 ? '\u25B2' : '\u25BC'} {Math.abs(priceChange)?.toFixed(2)}% today
              </div>
            </div>
          )}

          {/* v1: Draft Category Section */}
          {version < 2 && category && (
            <div
              style={{
                padding: '16px 20px',
                margin: '0 16px 16px',
                background: 'rgba(255, 255, 255, 0.03)',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ color: 'rgba(255, 255, 255, 0.6)', fontSize: '13px' }}>Draft Category</span>
              <span
                style={{
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  background: catStyle.bg,
                  color: catStyle.color,
                  border: `1px solid ${catStyle.border}`,
                }}
              >
                {category}
              </span>
            </div>
          )}

          {/* v2: Chart Section */}
          {version >= 2 && (
            <div style={{ flexShrink: 0, position: 'relative', zIndex: 1, paddingBottom: '40px' }}>
              {researchData.loading && !researchData.ohlcvData && (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  height: `${chartHeight}px`, background: '#0a0e14',
                }}>
                  <div style={{
                    width: '90%', height: '200px', borderRadius: '8px',
                    background: 'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'shimmer 1.5s infinite',
                  }} />
                </div>
              )}
              {researchData.error && !researchData.ohlcvData && (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  height: `${chartHeight}px`, background: '#0a0e14', gap: '12px',
                }}>
                  <span style={{ color: HOLO_COLORS.textSecondary, fontSize: '14px' }}>
                    Chart data unavailable
                  </span>
                  <button
                    onClick={researchData.retry}
                    style={{
                      padding: '6px 16px', borderRadius: '6px',
                      border: '1px solid rgba(0, 217, 255, 0.3)',
                      background: 'rgba(0, 217, 255, 0.1)',
                      color: '#00d9ff', fontSize: '12px', fontWeight: '600', cursor: 'pointer',
                    }}
                  >
                    Retry
                  </button>
                </div>
              )}
              {chartShown && (
                <StockChart
                  key={currentAsset?.symbol}
                  ohlcvData={researchData.ohlcvData}
                  rawData={researchData.rawData}
                  timeframe={researchData.timeframe}
                  onTimeframeChange={researchData.setTimeframe}
                  levels={chartLevels}
                  smaData={researchData.smaData}
                  activeHighlight={chartHighlight}
                  height={chartHeight}
                  bombData={bombHidden ? null : bombOn ? (bombData || BOMB_MODE_PILL) : bombData}
                  symbol={currentAsset?.symbol}
                  todayDailyCandle={researchData.todayDailyCandle}
                  realtimeExtremes={isOriginalAsset && !controlledMode ? realtimeExtremes : null}
                  controlledSession={controlledMode ? { crypto: !!isCrypto } : undefined}
                  onToggleSR={setSrOn}
                  {...(bombView ? { bombPlot: <BombPlot view={bombView} height={chartHeight} />, bombChip: <RedZoneChip mode={bombView.mode} /> } : {})}
                />
              )}
            </div>
          )}

          {/* v2: Chart dim overlay when drawer is at full */}
          {version >= 2 && drawerSnapState === 'full' && (
            <div
              onClick={() => setDrawerSnapState('mid')}
              style={{
                position: 'absolute',
                top: 0, left: 0, right: 0, bottom: 0,
                background: 'rgba(10, 14, 20, 0.7)',
                zIndex: 5,
                transition: 'opacity 0.3s ease',
              }}
            />
          )}

          {/* v2: AnalysisDrawer with tab content inside */}
          {version >= 2 && (
            <AnalysisDrawer
              containerHeight={v2ContainerHeight}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              onSnapStateChange={handleDrawerSnapChange}
              isCrypto={isCrypto}
              isIndex={isIndexAsset}
              isSectorETF={isSectorETF}
              hasBombData={bombOn ? true : bombHidden ? false : !!bombData}
              isGameContext={bombHidden ? false : isGameContext}
            >
              {activeTab === 'fundamental' && (
                <div style={{ padding: '8px 0' }}>
                  {/* Wall Street analyst consensus */}
                  {analystChipEl && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                      {analystChipEl}
                    </div>
                  )}
                  {/* Company profile: sector/industry pills + description */}
                  {profileLoading && (
                    <div style={{ marginBottom: '12px', padding: '10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)' }}>
                      <div style={{ height: '12px', width: '40%', borderRadius: '6px', background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite', marginBottom: '8px' }} />
                      <div style={{ height: '10px', width: '90%', borderRadius: '5px', background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
                    </div>
                  )}
                  {profile && !profileLoading && (profile.sector !== 'Unknown' || profile.description) && (
                    <div style={{ marginBottom: '12px', padding: '10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: profile.description ? '8px' : 0 }}>
                        {profile.sector && profile.sector !== 'Unknown' && (
                          <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '600' }}>
                            {profile.sector}
                          </span>
                        )}
                        {profile.industry && profile.industry !== 'Unknown' && (
                          <span style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#818cf8', padding: '2px 8px', borderRadius: '8px', fontSize: '10px', fontWeight: '600' }}>
                            {profile.industry}
                          </span>
                        )}
                      </div>
                      {profile.description && (
                        <>
                          <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '11px', lineHeight: '1.5', margin: 0, overflow: 'hidden', maxHeight: descExpanded ? 'none' : '48px' }}>
                            {profile.description}
                          </p>
                          {profile.description.length > 150 && (
                            <button
                              onClick={() => setDescExpanded(!descExpanded)}
                              style={{ color: '#14b8a6', background: 'none', border: 'none', fontSize: '10px', cursor: 'pointer', padding: '4px 0 0', fontWeight: '500' }}
                            >
                              {descExpanded ? 'Show less' : 'Read more'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                  {/* Q&A Cards — Ask About This Stock */}
                  <AnalysisQATab
                    symbol={currentAsset?.symbol}
                    companyName={profile?.Name || currentAsset?.name}
                  />
                </div>
              )}

              {activeTab === 'health' && (
                <HealthTab asset={currentAsset} symbol={currentAsset?.symbol} />
              )}

              {activeTab === 'technical' && (
                <TechnicalTabV2
                  asset={shownAsset}
                  dailyData={researchData.dailyData}
                  indicators={researchData.indicators}
                  levels={researchData.levels}
                  sessionDate={sessionDateOf(Date.now(), !!isCrypto)}
                  onLevelHighlight={setHighlightedLevel}
                />
              )}

              {activeTab === 'baggerbomb' && (
                bombView ? <BombSheet view={bombView} /> : <BaggerBombTab asset={currentAsset} />
              )}

              {activeTab === 'holdings' && isSectorETF && (
                <HoldingsTab
                  symbol={currentAsset?.symbol}
                  onNavigateToStock={handleNavigateToStock}
                />
              )}

              {activeTab === 'compete' && !isSectorETF && (
                <CompeteTab
                  symbol={currentAsset?.symbol}
                  isMobile={isMobile}
                  onNavigateToStock={handleNavigateToStock}
                />
              )}

              {activeTab === 'compete' && isSectorETF && (
                <SectorETFRanksTab
                  symbol={currentAsset?.symbol}
                  onNavigateToStock={handleNavigateToStock}
                />
              )}

              {activeTab === 'smartMoney' && (
                <SmartMoneyTab symbol={currentAsset?.symbol} isMobile={isMobile} />
              )}

              {activeTab === 'sector' && (
                <SectorTab
                  symbol={currentAsset?.symbol}
                  isMobile={isMobile}
                  onNavigateToStock={handleNavigateToStock}
                />
              )}

              {activeTab === 'marketContext' && (
                <MarketContextTab
                  symbol={currentAsset?.symbol}
                  onNavigateToStock={handleNavigateToStock}
                />
              )}
            </AnalysisDrawer>
          )}

          {/* v1: AI Analysis Section (original layout) */}
          {version < 2 && (
          <div
            style={{
              padding: '20px',
              margin: '0 16px 16px',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
                color: '#ffffff',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="M18 17V9" />
                <path d="M13 17V5" />
                <path d="M8 17v-3" />
              </svg>
              <h2 style={{ fontSize: '14px', fontWeight: '700', letterSpacing: '0.5px', margin: 0 }}>
                AI ANALYSIS
              </h2>
            </div>

            {/* Tabs - Horizontal scroll carousel for mobile */}
            <div
              className="ai-tabs-scroll"
              style={{
                display: 'flex',
                gap: '6px',
                marginBottom: '16px',
                overflowX: 'auto',
                overflowY: 'hidden',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                marginLeft: '-20px',
                marginRight: '-20px',
                paddingLeft: '20px',
                paddingRight: '20px',
                paddingBottom: '4px',
              }}
            >
              <style>{`
                .ai-tabs-scroll::-webkit-scrollbar {
                  display: none;
                }
              `}</style>
              {isCrypto && (
              <button
                onClick={() => setActiveTab('health')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: activeTab === 'health' ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: activeTab === 'health' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: activeTab === 'health' ? '#f59e0b' : 'rgba(255, 255, 255, 0.6)',
                  fontWeight: '600',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'center',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                {'\u26D3\uFE0F'} Health
              </button>
              )}
              {!isCrypto && (
              <button
                onClick={() => setActiveTab('fundamental')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: activeTab === 'fundamental' ? '1px solid #00d9ff' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: activeTab === 'fundamental' ? 'rgba(0, 217, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: activeTab === 'fundamental' ? '#00d9ff' : 'rgba(255, 255, 255, 0.6)',
                  fontWeight: '600',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'center',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                Analysis
              </button>
              )}
              {!isCrypto && (
              <button
                onClick={() => setActiveTab('compete')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: activeTab === 'compete' ? '1px solid #a78bfa' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: activeTab === 'compete' ? 'rgba(167, 139, 250, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: activeTab === 'compete' ? '#a78bfa' : 'rgba(255, 255, 255, 0.6)',
                  fontWeight: '600',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'center',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                Ranks
              </button>
              )}
              {!isCrypto && (
              <button
                onClick={() => setActiveTab('sector')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: activeTab === 'sector' ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: activeTab === 'sector' ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: activeTab === 'sector' ? '#f59e0b' : 'rgba(255, 255, 255, 0.6)',
                  fontWeight: '600',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'center',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                Sector
              </button>
              )}
              <button
                onClick={() => setActiveTab('technical')}
                style={{
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: activeTab === 'technical' ? '1px solid #00d9ff' : '1px solid rgba(255, 255, 255, 0.1)',
                  background: activeTab === 'technical' ? 'rgba(0, 217, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                  color: activeTab === 'technical' ? '#00d9ff' : 'rgba(255, 255, 255, 0.6)',
                  fontWeight: '600',
                  fontSize: '11px',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  textAlign: 'center',
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}
              >
                Technical
              </button>
              {(bombData || isGameContext) && (
                <button
                  onClick={() => setActiveTab('baggerbomb')}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: activeTab === 'baggerbomb' ? '1px solid #00ff88' : '1px solid rgba(255, 255, 255, 0.1)',
                    background: activeTab === 'baggerbomb' ? 'rgba(0, 255, 136, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    color: activeTab === 'baggerbomb' ? '#00ff88' : 'rgba(255, 255, 255, 0.6)',
                    fontWeight: '600',
                    fontSize: '11px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    textAlign: 'center',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  💣 Bomb
                </button>
              )}
            </div>

            {activeTab === 'fundamental' && (
              <div>
                {/* Wall Street analyst consensus */}
                {analystChipEl && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '16px',
                    }}
                  >
                    {analystChipEl}
                  </div>
                )}

                {/* Company Profile Section */}
                {profileLoading && (
                  <div style={{
                    padding: '16px',
                    marginBottom: '16px',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.03)',
                  }}>
                    <div style={{
                      height: '14px', width: '40%', borderRadius: '7px',
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)',
                      backgroundSize: '200% 100%',
                      animation: 'shimmer 1.5s infinite',
                      marginBottom: '10px',
                    }} />
                    <div style={{
                      height: '12px', width: '90%', borderRadius: '6px',
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)',
                      backgroundSize: '200% 100%',
                      animation: 'shimmer 1.5s infinite',
                      marginBottom: '6px',
                    }} />
                    <div style={{
                      height: '12px', width: '70%', borderRadius: '6px',
                      background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.1) 50%, rgba(255,255,255,0.05) 75%)',
                      backgroundSize: '200% 100%',
                      animation: 'shimmer 1.5s infinite',
                    }} />
                    <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
                  </div>
                )}

                {profile && !profileLoading && (profile.sector !== 'Unknown' || profile.description) && (
                  <div style={{
                    padding: '14px 16px',
                    marginBottom: '16px',
                    borderRadius: '12px',
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                  }}>
                    {/* Sector · Industry pills */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: profile.description ? '10px' : 0 }}>
                      {profile.sector && profile.sector !== 'Unknown' && (
                        <span style={{
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#10b981',
                          padding: '3px 10px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: '600',
                        }}>
                          {profile.sector}
                        </span>
                      )}
                      {profile.industry && profile.industry !== 'Unknown' && (
                        <span style={{
                          background: 'rgba(139, 92, 246, 0.15)',
                          color: '#818cf8',
                          padding: '3px 10px',
                          borderRadius: '10px',
                          fontSize: '11px',
                          fontWeight: '600',
                        }}>
                          {profile.industry}
                        </span>
                      )}
                    </div>
                    {/* Company description */}
                    {profile.description && (
                      <>
                        <p style={{
                          color: 'rgba(255, 255, 255, 0.55)',
                          fontSize: '12px',
                          lineHeight: '1.55',
                          margin: 0,
                          overflow: 'hidden',
                          maxHeight: descExpanded ? 'none' : '54px',
                        }}>
                          {profile.description}
                        </p>
                        {profile.description.length > 150 && (
                          <button
                            onClick={() => setDescExpanded(!descExpanded)}
                            style={{
                              color: '#14b8a6',
                              background: 'none',
                              border: 'none',
                              fontSize: '11px',
                              cursor: 'pointer',
                              padding: '4px 0 0',
                              fontWeight: '500',
                            }}
                          >
                            {descExpanded ? 'Show less' : 'Read more'}
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* Q&A Cards — Ask About This Stock */}
                <AnalysisQATab
                  symbol={currentAsset?.symbol}
                  companyName={profile?.Name || currentAsset?.name}
                />
              </div>
            )}

            {activeTab === 'health' && (
              <HealthTab asset={currentAsset} symbol={currentAsset?.symbol} />
            )}

            {activeTab === 'technical' && (
              <TechnicalAnalysisTab asset={currentAsset} fundamentals={fundamentals} />
            )}

            {activeTab === 'baggerbomb' && (
              <BaggerBombTab asset={currentAsset} />
            )}

            {activeTab === 'compete' && (
              <CompeteTab
                symbol={currentAsset?.symbol}
                isMobile={isMobile}
                onNavigateToStock={handleNavigateToStock}
              />
            )}

            {activeTab === 'sector' && (
              <SectorTab
                symbol={currentAsset?.symbol}
                isMobile={isMobile}
                onNavigateToStock={handleNavigateToStock}
              />
            )}
          </div>
          )}
        </div>
        )}

        {/* Action Button Section - Flexible Configuration. Under the shell in battle, Build C's
            action row (the Ask with its cost, → Cockpit — SB-10, R-29), pinned under every view;
            in browse, the mount's own action below, unchanged. */}
        {/* The Chart view's read: while its sheet is open the action row gives way to it (round 6 B). */}
        {shellOn && sheetView ? <SheetActionRow view={sheetActionView} onAnalysis={shownView === 'analysis'} /> : showActionButton && (
          <div
            style={{
              padding: '16px 20px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              background: 'rgba(0, 0, 0, 0.3)',
              flexShrink: 0,
            }}
          >
            {/* Draft Mode: ON THE CLOCK - drafts the DISPLAYED asset (follows
                internal navigation); gated by `acquirable` so it hides for an
                off-board displayed name. */}
            {acquirable && (
              <button
                onClick={() => {
                  onAcquire(currentAsset);
                  handleClose();
                }}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'linear-gradient(135deg, rgba(0, 255, 136, 0.3) 0%, rgba(0, 255, 136, 0.1) 100%)',
                  border: '2px solid #00ff88',
                  borderRadius: '10px',
                  color: '#e6edf3',
                  fontWeight: 700,
                  fontSize: '15px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                }}
              >
                Acquire {currentAsset.symbol}
              </button>
            )}

            {/* Custom Action Button - New flexible option */}
            {!isMyTurn && actionConfig && (
              <button
                onClick={actionConfig.onClick}
                disabled={actionConfig.disabled}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: actionConfig.variant === 'danger'
                    ? 'linear-gradient(135deg, rgba(255, 51, 102, 0.3) 0%, rgba(255, 51, 102, 0.1) 100%)'
                    : actionConfig.variant === 'secondary'
                    ? 'transparent'
                    : 'linear-gradient(135deg, rgba(0, 255, 136, 0.3) 0%, rgba(0, 255, 136, 0.1) 100%)',
                  border: `2px solid ${
                    actionConfig.variant === 'danger'
                      ? '#ff3366'
                      : actionConfig.variant === 'secondary'
                      ? '#374151'
                      : '#00ff88'
                  }`,
                  borderRadius: '10px',
                  color: actionConfig.variant === 'secondary'
                    ? '#8b949e'
                    : '#e6edf3',
                  fontWeight: 700,
                  fontSize: '15px',
                  cursor: actionConfig.disabled ? 'not-allowed' : 'pointer',
                  opacity: actionConfig.disabled ? 0.5 : 1,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  transition: 'all 0.2s ease',
                }}
              >
                {actionConfig.label}
              </button>
            )}

            {/* Research Only Mode - Just close button. Original condition
                (!isMyTurn) plus the new gated-out case (your turn, but the
                displayed name is off-board → research-only). */}
            {!actionConfig && (!isMyTurn || gatedOut) && (
              <button
                onClick={handleClose}
                style={{
                  width: '100%',
                  padding: '14px',
                  background: 'transparent',
                  border: '1px solid #374151',
                  borderRadius: '10px',
                  color: '#8b949e',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                Close
              </button>
            )}
          </div>
        )}

        {/* Animations - matches TopPerformersModal */}
        <style>{`
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          @keyframes modalSlideIn {
            from {
              opacity: 0;
              transform: translate(-50%, -45%);
            }
            to {
              opacity: 1;
              transform: translate(-50%, -50%);
            }
          }
        `}</style>
      </div>

      {/* Why is it moving? bottom sheet */}
      <WhyMovingPopup
        symbol={currentAsset?.symbol}
        name={currentAsset?.name}
        change={controlledMode
          ? (Number.isFinite(researchData.dailyChange) ? researchData.dailyChange : undefined)
          : currentAsset?.percentChange || currentAsset?.change}
        price={currentAsset?.price}
        isOpen={whyMovingOpen}
        onClose={() => setWhyMovingOpen(false)}
        open={researchData.todayDailyCandle?.open}
        high={researchData.todayDailyCandle?.high}
        low={researchData.todayDailyCandle?.low}
        close={researchData.todayDailyCandle?.close}
      />
    </>,
    document.body
  );
};

export default AssetResearchModal;
