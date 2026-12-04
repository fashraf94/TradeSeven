// AgentBattleScreen - Redesigned with 3-tab layout:
// Matchups (BaggerBomb matchup rows) | Command Center (agent controls + feed) | Game Tape (post-review)
//
// Data sources:
//   1. `battle` prop (training battle) — both portfolios + starting prices
//   2. useAgentBattle (agentBattles doc) — status feed, controls, scores, trades, thresholds
//   3. useWebSocketPrices + EODHD polling — live prices for matchup view

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { stockModelRoute, isStock, committedStockContext, validCommittedStockScores } from '../utils/stockThresholdModel.js';
import { StockRewardDetails } from '../components/draft/ResearchTabs/BaggerBombTab.jsx';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronLeft, Activity, Bot, Bookmark } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import useAgentBattleId from '../hooks/useAgentBattleId';
import useAgentBattle from '../hooks/useAgentBattle';
import AnimatedScore, { formatScoreDisplay } from '../components/shared/AnimatedScore';
import { AgentPresenceMount } from '../components/AgentPresence';
import { isAgentPresenceOn, isMatchupsBackdropOn, isBattleViewControllerOn, isCharacterPaneOn, isShowItOn, isShadowCpuQuoteIntegrityOn, isCockpitUiOn, ARCHETYPE_INTEGRITY_MODE } from '../config/featureFlags';
// Cockpit Build 2b (S-11): read at render, never module scope.
import { isCockpit2bOn } from '../config/featureFlags';
import { getAuth } from 'firebase/auth';
// Phase C §1 — the door's count, from the ONE cap display function (D-122).
import { countResearchUsed } from '../data/researchCap';
import { TAB_KEYS, tabLabels } from './agentBattleTabs';
// Battle View controller, Phase A (BATTLE_VIEW_CONTROLLER_ENABLED — dark).
// Everything imported from ./battleView renders ONLY under the flag; flag-off
// the screen is byte-identical to the tabbed screen it was before Phase A.
import { getMarketState } from '../utils/marketSchedule';
import { etDateOf, firstTradingDayOf } from '../utils/tieredFirstTradingDay.js';
import { deriveTurnLine } from './battleView/deriveTurnLine';
import { selectSymbolRoster } from './battleView/selectSymbolRoster';
import { countMentions, mergeRecordedTape } from './battleView/scopeTape';
import { deriveChatMessages, gateCockpitFilings } from '../components/Agent/deriveChatMessages';
import useCoarseNow from './battleView/useCoarseNow';
import { useLandingKey } from './battleView/landing';
import LandingWash from './battleView/LandingWash';
import TurnLine from './battleView/TurnLine';
import WhyPanel from './battleView/WhyPanel';
import { selectWhyState, selectTradesForSymbol, deriveTierPrices } from './battleView/selectWhyState';
import { selectEvidence } from './battleView/selectEvidence';
import { useIntradayView } from './battleView/useIntradayView';
import { selectDeployPlan, selectDeployPlanForSymbol } from './battleView/selectDeployPlan';
import { buildTape, checkEntryId } from './battleView/buildTape';
import { BATTLE_VIEW_COPY } from './battleView/battleViewCopy';
import { deriveReceipts } from './battleView/deriveReceipts';
import { deriveHeard } from './battleView/deriveHeard';
import ThisTurnStrip from './battleView/ThisTurnStrip';
import useContentStable from './battleView/useContentStable';
import ChatSheet from './battleView/ChatSheet';
import { PeekStrip } from './battleView/PeekStrip';
import { derivePeekLine } from './battleView/derivePeekLine';
import { useChatSheet, useViewportHeight, viewportInsetFrom, isSheetOpen, SHEET_DETENT, sheetPeekPx } from './battleView/useChatSheet';
import { computeTugOfWarWidth } from './battleView/computeTugOfWarWidth';
import ArenaHeader, { SwitchCounter } from './battleView/ArenaHeader';
// Shadow vs CPU quote integrity (SHADOW_CPU_QUOTE_INTEGRITY_ENABLED — dark).
// The pure gate; read only when isShadowCpuQuoteIntegrityOn() is true. Contract
// SHADOW_CPU_PLACEHOLDER_PRICE_SPEC_V1_6.md; build record
// docs/audits/20261002_SHADOW_CPU_QUOTE_INTEGRITY_BUILD_REVIEW.md.
import {
  QUOTE_INTEGRITY_COPY,
  EMPTY_POSITION_QUOTE,
  interpretQuote,
  lastQuoteLabel,
  sessionExtremes,
  gatedRequestedId,
  resolveGate,
  buildBattleContext,
  advanceReceived,
  reconcileLineage,
  positionToken,
  applyQuoteArrival,
  selectComparison,
  duelFor,
  resolveResearchTarget,
} from './battleView/shadowCpuQuoteIntegrity';
import CharacterAvatar from './battleView/CharacterAvatar';
import CharacterPane, { ARCHETYPE_MIN_VIEWPORT_PX, ARCHETYPE_MIN_VIEWPORT_COCKPIT_PX } from './battleView/CharacterPane';
import PaneBench from './battleView/PaneBench';
import PaneTape from './battleView/PaneTape';
import PaneOverflow from './battleView/PaneOverflow';
import { selectBench } from './battleView/selectBench';
import { useCharacterPane, PANE_SECTION, paneSectionsFor } from './battleView/useCharacterPane';
// Cockpit Build 2a (COCKPIT_UI_ENABLED — dark). Everything below renders ONLY
// while the battle is cockpit-on (the flag AND the server's answer); with the
// flag off no reader runs, no request is sent, and both shells are the
// shipped ones.
import { useCockpitStatus } from '../hooks/useCockpitStatus';
import { useCalls, useMonitoring, useCallEvents, useCallObservation } from '../hooks/useCockpitRecords';
import { useCockpitAnswer } from '../hooks/useCockpitAnswer';
import CockpitFeed from './battleView/CockpitFeed';
import CockpitSheet from './battleView/CockpitSheet';
import { CockpitSwitch, BoardCockpitTrack, PHONE_SCREEN } from './battleView/BoardCockpit';
import { buildCockpitFeed, monitoringRow, sheetOf, eventsByCall, latestPromptBuiltAt, checkOf, liveCallSlotOf, staleRefusalIds } from './battleView/cockpitModel';
// Cockpit Build 2b (spec §8, from merge): the server's clock for deadlines.
import { useServerNow } from './battleView/useServerClock';
// Cockpit Build 2b (spec §5–§6, flag on): the V5 screen, its bench sheet and its answer flow.
import Cockpit2b from './battleView/Cockpit2b';
import CockpitBenchSheet from './battleView/CockpitBenchSheet';
import { useCockpit2bAnswer } from './battleView/useCockpit2bAnswer';
import { useCockpitBench } from '../hooks/useCockpitBench';
import { cardKeyOf, liveCommandOf, rowMarksOf, replaceLineOf, meterOf, agentListsOf, benchSheetOf, pickAnswerFor, sheetButtonsOf } from './battleView/cockpit2bModel';
import { cockpitRefusalLine } from './battleView/battleViewCopy';
import { battleExpiryMs } from '../../api/_utils/callRecords/horizon.js';
import { BATTLE_CHAT_BUDGET } from '../../api/_utils/directiveFiling.js';
import { useBaggerMoment } from './battleView/useBaggerMoment';
import { baggerMomentFacts, persistedMaxMultiplier, BAGGER_LINE } from './battleView/deriveBaggerMoment';
import { deriveBubble, baggerBubble } from './battleView/deriveBubble';
import { cssVar } from '../theme/cssTokens';
import { motionToken } from '../theme/motion';
// PRESERVED FOR POST-LAUNCH (2026-05-19): authority mode UX is auto-pilot only at launch.
// See AUTHORITY_MODE_POST_LAUNCH_BACKLOG.md. Uncomment to revive.
// import ExecutionModeToggle from '../components/Agent/ExecutionModeToggle';
import StrategyPresetBadge from '../components/Agent/StrategyPresetBadge';
import HypothesisTicker from '../components/Agent/HypothesisTicker';
import GameTapeView from '../components/Agent/GameTapeView';
import AgentChat from '../components/Agent/AgentChat';
import ForgeCitationCard from '../components/Agent/ForgeCitationCard';
// PRESERVED FOR POST-LAUNCH (2026-05-19): authority mode UX is auto-pilot only at launch.
// See AUTHORITY_MODE_POST_LAUNCH_BACKLOG.md. Uncomment to revive.
// import ProposalBanner from '../components/Agent/ProposalBanner';
import DebateModal from '../components/Agent/DebateModal';
import TacticalRow from '../components/BaggerBomb/TacticalRow';
import ClosedTradesSection from '../components/BaggerBomb/ClosedTradesSection';
import BaggerBombBackground from '../components/BaggerBomb/BaggerBombBackground';
import { useWebSocketPrices } from '../hooks/useWebSocketPrices';
import { stockAPI, POPULAR_CRYPTO } from '../services/eodhdAPI';
import { calculateAssetScoreV3 } from '../utils/baggerBombUtils';
import { DEFAULT_THRESHOLD, buildResearchAsset } from '../utils/researchAssetBuilder';
import AssetResearchModal from '../components/draft/AssetResearchModal';
import useBombModeForBattle from '../components/Research/BombMode/useBombModeForBattle';
import { agentBombContext } from '../components/Research/BombMode/selectBombRecord';
import { BOMB_COPY } from '../components/Research/BombMode/bombCopy';
import { BT as BOMB_TOKENS, MONO as BOMB_MONO } from '../components/Research/BombMode/bombTheme';
import { useSheetModeForBattle } from '../components/Research/Sheet/sheetGate';
import { incumbentOfCall, lensOf } from '../components/Research/Sheet/packs';
import BattleResearchSurface from '../components/Research/BattleResearch/BattleResearchSurface';
import useBattleResearch, { subsetDoc as brSubsetDoc } from '../components/Research/BattleResearch/useBattleResearch';
import { rungEstimateOf } from '../components/Research/BattleResearch/result';
import { BR_COPY } from '../components/Research/BattleResearch/battleResearchCopy';
import { useBattleResearchModeForBattle, battleResearchAvailable } from '../components/Research/BattleResearch/battleResearchGate';
import { researchContextOf } from '../components/Research/BattleResearch/researchContext';
import { currentStep as brCurrentStep, currentResult as brCurrentResult } from '../components/Research/BattleResearch/investigation';
import { isLeagueBattle } from './battleViewRouting';
import { agentNameOf } from './battleView/agentName';
import TermResearchModal from '../components/shared/TermResearchModal';
import ScoreBreakdownPopover from '../components/draft/ScoreBreakdownPopover';
import FilmRoomBanner from '../components/FilmRoom/FilmRoomBanner';
import { CONVICTION_MULTIPLIERS, THRESHOLD_POINTS } from '../constants/baggerBombScoring';
import { TOURNAMENT_GAME_MODE } from '../constants/leagueTournament';
import { getEquippedWatchlistLabel } from '../utils/watchlistEquipUI';
import { AGENT_FORM_BATTLE_ENABLED } from '../config/agentFormFlags';
import { BattleAgentFormScope } from './battleView/battleAgentFormSlot';

// ─── Constants ────────────────────────────────────────────────────────────────

const PRICE_POLL_INTERVAL = 60000; // 60s

// A2.4 (review RB-F11): the desktop chat column's id, so the two controls that
// expand and collapse it — the strip's whole top row and the column's own ▾ —
// can NAME what their `aria-expanded` is about. They live in each other's
// chrome, and the column is the one region that contains both the strip and
// the collapsed chat beneath it. One constant, because two spellings of an
// `aria-controls` target is a broken reference that nothing renders.
const CHAT_COLUMN_ID = 'battle-chat-column';

const TIERS = [
  { key: 'star', label: 'Star Picks', emoji: '⭐', allocation: '2x', slots: 2 },
  { key: 'core', label: 'Core Holds', emoji: '💎', allocation: '1.5x', slots: 2 },
  { key: 'support', label: 'Support Plays', emoji: '📊', allocation: '1x', slots: 3, hasCrypto: true },
];

// P4 flat6 (companion c): tournament battles are six stocks, flat 1x, no
// crypto slot — the tier rows render as honest lineup slots so the existing
// screen neither crashes nor lies pre-P7 (the full tournament view).
const FLAT6_TIERS = [
  { key: 'star', label: 'Lineup 1–2', emoji: '📈', allocation: '1x', slots: 2 },
  { key: 'core', label: 'Lineup 3–4', emoji: '📈', allocation: '1x', slots: 2 },
  { key: 'support', label: 'Lineup 5–6', emoji: '📈', allocation: '1x', slots: 2 },
];

const TIER_HEADER_COLORS = {
  star:    { color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.12)' },
  core:    { color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.12)' },
  support: { color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)' },
};

// Matchups backdrop palette — teal/mint accent (NOT the PvP view's cyan).
const BACKDROP_COLORS = [{ r: 94, g: 234, b: 212 }, { r: 45, g: 212, b: 191 }]; // #5eead4, #2dd4bf
const BACKDROP_LINE = { r: 94, g: 234, b: 212 };
const BACKDROP_GLOW = [
  'radial-gradient(ellipse 800px 800px at 25% 20%, rgba(94, 234, 212, 0.16), transparent 70%)',
  'radial-gradient(ellipse 700px 700px at 75% 15%, rgba(45, 212, 191, 0.12), transparent 70%)',
];

// Tab identity lives in ./agentBattleTabs so it can be tested against the
// real flag rather than re-implemented in a test (D-1 / D-15).

const isCryptoSymbol = (symbol) => {
  return POPULAR_CRYPTO.some(c => c.symbol === symbol) || symbol?.endsWith('-USD');
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function computeDayLabel(timing) {
  if (!timing) return '';
  const { tradingDays, currentTradingDay } = timing;
  const total = tradingDays?.length || 0;
  if (total <= 1) return '';
  const current = currentTradingDay || 1;
  return `Day ${current} of ${total}`;
}

// ─── Held-position scoring (shared by the legacy and gated paths) ───────────

/** Entry precedence within one snapshot, unchanged: swapPrice, then the shared
 *  starting-price map, then the position's recorded price (§3.2). */
const entryPriceOf = (asset, startingPrices) => asset.swapPrice || startingPrices[asset.symbol] || asset.price || 0;

/**
 * One held (non-cash) position, scored by the canonical scorer from a current
 * price and a previous close. The legacy enrichment passes the merged price map
 * and the symbol-keyed closes exactly as before; the gated path passes only the
 * position's qualified current and its retained GENUINE close. Same arithmetic,
 * one copy (the scoring-copy lesson, BUILD_RULES §4).
 */
export function StockDispatchRow({ onSeeAllLevels = null, ...props }) {
  if (!props.leftAsset?.stockRewardRoute && !props.rightAsset?.stockRewardRoute) return <TacticalRow {...props} />;
  // The model selects facts, not a replacement design. Keep the normal row,
  // side-aware research door, price, badges, gauge, footer and Why interaction.
  // The legacy breakdown reconstructs ATR targets, so measured points open
  // the existing research view, which already understands committed context.
  //
  // Bomb mode refinement (BD-7, 2026-11-10): when Bomb mode is on for the
  // viewer the screen hands `onSeeAllLevels`, and the Why? panel keeps the
  // proximity line but swaps the old stats table for ONE row, "See all levels ›",
  // which opens the research modal on 💣 (the levels table lives under the bar).
  // Without it (Bomb mode off) the panel is exactly as before.
  const renderWhy = props.renderWhy && props.leftAsset?.stockRewardRoute
    ? proximity => <>
      {props.renderWhy(proximity)}
      {typeof onSeeAllLevels === 'function'
        ? (
          <div data-why-levels-door="1" style={{ padding: '8px 12px 10px', minWidth: 0 }}>
            {/* Review D10: index.css forces every button to 16 px (!important), so the size lives on a span; the padding makes the tap target. */}
            <button type="button" data-see-all-levels={props.leftAsset.symbol} onClick={() => onSeeAllLevels(props.leftAsset)}
              style={{ background: 'none', border: 'none', padding: '8px 0', cursor: 'pointer', fontFamily: BOMB_MONO, fontWeight: 700, color: BOMB_TOKENS.teal, lineHeight: 1 }}>
              <span style={{ fontSize: 12 }}>{BOMB_COPY.seeAllLevels}</span>
            </button>
          </div>
        )
        : (
          <div style={{ padding: 12, minWidth: 0, overflowX: 'auto' }}>
            <StockRewardDetails context={props.leftAsset.rewardContext} symbol={props.leftAsset.symbol} />
          </div>
        )}
    </>
    : props.renderWhy;
  return <TacticalRow {...props} renderWhy={renderWhy} onPointsClick={(asset, ...args) => {
    if (asset.stockRewardRoute) props.onSymbolClick?.(asset, ...args);
    else props.onPointsClick?.(asset, ...args);
  }} />;
}

export function enrichHeldPosition(asset, tier, { curPrice, previousClose, startingPrices, thresholds, thresholdHistory, activatedAt, createdAt, stockBattle, stockSide = 'agent', stockSlot = 0 }) {
  const route = stockModelRoute(stockBattle);
  if (route.status === 'unavailable' || (route.status === 'corrected' && isStock(asset))) {
    const context = route.status === 'corrected' ? committedStockContext(stockBattle, asset, stockSide, tier, stockSlot) : route;
    const score = calculateAssetScoreV3({ ...asset, tier }, null, {}, {}, null, context);
    return { ...asset, stockRewardRoute: true, rewardContext: context, points: score.totalPoints, badges: score.badges, history: score.history, priceChange: score.priceChange ?? null, currentPrice: context.currentPrice ?? null, openPrice: asset.stockThresholdReceipt?.fill ?? null };
  }
  const openPrice = entryPriceOf(asset, startingPrices);
  const threshold = thresholds[asset.symbol] || {};
  const baseATR = threshold.threshold || DEFAULT_THRESHOLD;

  let priceChange = openPrice > 0
    ? ((curPrice - openPrice) / openPrice) * 100
    : 0;

  if (asset.direction === 'short') {
    priceChange = -priceChange;
  }

  // Day-1 activation gate — mirrors the server boundary at
  // api/cron/agent-evaluate.js:303 (and agent-daily-scores.js:60-64): compare
  // today's ET calendar date to the battle's activation date. On the activation
  // day the threshold/badge baseline is the ENTRY price (startingPrices), so a
  // stock that gapped from its prior close and then sat flat from entry can't
  // fabricate Bust/Crash/Meltdown while the display reads +0.00%. previousClose
  // only takes over on day 2+.
  //
  // A wall-clock ET-date comparison is used on purpose, NOT timing.currentTradingDay:
  // currentTradingDay is a denormalized value the daily-scores cron writes only
  // when it runs (agent-daily-scores.js:51,188 — calendar-derived but
  // idempotency-gated with no missed-day catch-up), so a skipped nightly run
  // would leave it stale at 1 while the server's date-based gate had already
  // rolled to day 2 — a full-day client/server divergence. The date comparison
  // advances with the clock, exactly like the server's authoritative gate.
  // Falls back to "activation day" when no timestamp exists (conservative: entry
  // baseline, never a phantom badge).
  //
  // activatedAt/createdAt are ISO strings on the agentBattles doc
  // (agentBattleService.js:44,75-76), so new Date(it) is correct today. The
  // .toDate?.() normalization is defensive: were either ever stored as a
  // Firestore Timestamp, new Date(timestamp) would be Invalid Date and the gate
  // would silently fall to false → phantom badges return. .toDate?.() is a no-op
  // for strings/numbers (?. short-circuits) and unwraps a Timestamp if present.
  const toEtDate = (raw) => {
    const d = raw?.toDate?.() ?? new Date(raw);
    return d.toLocaleDateString('en-US', { timeZone: 'America/New_York' });
  };
  const activationTs = activatedAt || createdAt;
  // BaggerBomb cleanup C2 (review CL1-1): a tiered battle's activation day is its first trading day (BR-2: a
  // battle deployed in the last 45 minutes before a close plays the NEXT session), exactly as agent-evaluate.js
  // and agent-daily-scores.js now read it; `activatedAt` only when the battle names none. Tournaments and other
  // modes name none here, so they keep the `activatedAt` comparison unchanged. `stockBattle` is the battle
  // document at both call sites.
  const firstDay = firstTradingDayOf(stockBattle);
  const isActivationDay = firstDay
    ? etDateOf(Date.now()) === firstDay
    : (activationTs ? toEtDate(Date.now()) === toEtDate(activationTs) : true);

  // Threshold baseline must match the asset's entry into the portfolio.
  // For swapped-in assets, swapPrice prevents retroactive BaggerBomb credit
  // for pre-swap moves since previousClose (first in both branches, regardless
  // of day). On the activation day entry beats previousClose; on day 2+ the
  // original previousClose-first order is preserved.
  const thresholdBaseline = asset.swapPrice
    || (isActivationDay
      ? (startingPrices[asset.symbol] || previousClose || openPrice)
      : (previousClose || startingPrices[asset.symbol] || openPrice));
  let thresholdPriceChange = thresholdBaseline > 0
    ? ((curPrice - thresholdBaseline) / thresholdBaseline) * 100
    : priceChange;

  if (asset.direction === 'short') {
    thresholdPriceChange = -thresholdPriceChange;
  }

  const multiplier = baseATR > 0 ? thresholdPriceChange / baseATR : 0;

  // Merge server-persisted peaks (maintained by the agent-evaluate cron) with
  // the live multiplier so threshold bonus points stay visible when the price
  // reverses between cron ticks. Core invariant: maxMultiplier monotonically
  // increases, minMultiplier monotonically decreases.
  const persistedHistory = thresholdHistory?.[asset.symbol] || {};
  const history = {
    maxMultiplier: Math.max(persistedHistory.maxMultiplier || 0, multiplier > 0 ? multiplier : 0),
    minMultiplier: Math.min(persistedHistory.minMultiplier || 0, multiplier < 0 ? multiplier : 0),
  };

  // P8 hygiene item 1 — apply the direction sign EXACTLY ONCE. priceChange,
  // thresholdPriceChange, multiplier and history above are already in
  // position-P&L terms (the two `direction === 'short'` adjustments). The
  // canonical scorer ALSO negates priceChange/thresholdPriceChange internally
  // for a short, so it is called WITHOUT `direction`: forwarding it would
  // double-negate and silently flip a short's score to a long's. Dormant for
  // long-only agents (the only portfolios this screen renders today), but the
  // contract is load-bearing the moment any short reaches here. Note we keep
  // the caller-owns-direction convention (not flat6's scorer-owns) because the
  // scorer negates the scalar args but NOT the caller-supplied `history`,
  // which is already adjusted above. Locked by agentBattleScoring.test.js —
  // do NOT add `direction` back to this call.
  // LOAD-BEARING full-asset spread: on tournament docs the D2 flat6
  // `tierMultiplier: 1.0` stamp rides `...asset` into the scorer's override —
  // narrowing this to a field subset re-scores flat6 display at slot labels
  // (the C-2 server defect class, fixed 2026-08).
  const score = calculateAssetScoreV3(
    { ...asset, baseATR, tier, direction: undefined },
    priceChange,
    history,
    {},
    thresholdPriceChange
  );

  return {
    ...asset,
    priceChange,
    thresholdPriceChange,
    baseATR,
    points: score.totalPoints,
    badges: score.badges,
    history,
    currentPrice: curPrice,
    // Phase A: the entry the row's % is computed from, carried so the Why?
    // facts read the ROW's number (never the adapter's book — rulings §3.3).
    openPrice,
    // A2.1 (ruling 1): the baseline the THRESHOLD percent is measured from —
    // the one field the Why? tier lines need. `Bagger $ · Bust $` is
    // `thresholdBaseline × (1 ± baseATR/100)`, the exact inverse of the
    // percent the row renders beside it (deriveTierPrices). Computed here
    // already; before A2.1 it was simply not returned.
    thresholdBaseline,
  };
}

/** A cash position, exactly as the legacy enrichment returns it. */
const enrichCash = (asset) => ({
  ...asset,
  priceChange: 0,
  baseATR: 0,
  points: 0,
  badges: [],
  history: { maxMultiplier: 0, minMultiplier: 0 },
});

// ─── Quote integrity: screen-local lifecycle helpers (gated path only) ───────

const EMPTY_ENRICHED = Object.freeze({ star: [], core: [], support: [] });
const EMPTY_QUOTE_BOOK = Object.freeze({ lineage: null, quotes: Object.freeze({}) });

/**
 * The retained evidence of the slots a lineage still has (§4.3 rule 1). A slot
 * that vanished — a malformed tier, a shrunk one — restarts at generation 1
 * when it returns, so its token can repeat a retired one: what it held goes
 * with it, and the returning position starts EMPTY. Same object if all stay.
 */
function keepLiveSlots(quotes, lineage) {
  const keys = Object.keys(quotes);
  const live = keys.filter((k) => lineage.positions[k]);
  return live.length === keys.length ? quotes : Object.fromEntries(live.map((k) => [k, quotes[k]]));
}

/**
 * A position as a gated row may show it. TacticalRow renders `symbol` and a
 * cash row's `previousAsset` as text, and reads `isCash` by truthiness; the
 * gated context holds a position by a string symbol and `isCash === true`. A
 * malformed field is dropped (or set to that rule) rather than rendered, so a
 * malformed admitted portfolio cannot throw, and a row never contradicts its
 * scoring (§3.1, BUILD_RULES §9). Well-formed positions come back unchanged.
 */
function gatedRowAsset(asset) {
  const badSymbol = asset.symbol != null && typeof asset.symbol !== 'string';
  const badPrevious = asset.isCash === true && asset.previousAsset != null && typeof asset.previousAsset !== 'string';
  const badCashFlag = asset.isCash !== true && !!asset.isCash;
  if (!badSymbol && !badPrevious && !badCashFlag) return asset;
  const row = { ...asset };
  if (badSymbol) delete row.symbol;
  if (badPrevious) delete row.previousAsset;
  if (badCashFlag) row.isCash = false;
  return row;
}

/** useAgentBattle's derived fields, from the IDENTIFIED snapshot (gated path). */
function identifiedFields(identified) {
  return {
    battle: identified,
    statusFeed: identified?.statusFeed || [],
    executionMode: identified?.executionMode || 'copilot',
    pendingProposal: identified?.pendingProposal || null,
    strategyPreset: identified?.strategyPreset || 'balanced',
    gameplanMeeting: identified?.gameplanMeeting || null,
    chatExchanges: identified?.chatExchanges || [],
    chatBudgetUsed: identified?.chatBudgetUsed || 0,
    feedBookmarks: identified?.feedBookmarks || [],
    loading: false,
    error: null,
  };
}

/** The gated path's WebSocket symbol list: none (a stable identity). */
const NO_WS_SYMBOLS = Object.freeze([]);
/** The legacy symbol list on the gated path: none (a stable identity). */
const NO_LEGACY_SYMBOLS = Object.freeze([]);

/**
 * The screen's loading indicator, shared verbatim by the legacy loading return
 * and the gated pending shell, so the gated path adds no motion or colour of
 * its own (BUILD_RULES §10/§11). Flag off it renders exactly the shipped markup.
 */
function BattleLoadingIndicator({ tokens }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 12,
    }}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
      >
        <Bot size={24} color="#5eead4" />
      </motion.div>
      <span style={{ fontSize: 13, color: tokens.textMuted }}>Loading agent battle...</span>
    </div>
  );
}

/**
 * The gated screen's pending / "No active battle" / "Battle unavailable"
 * shell (R-5): no rows, scores, details or quote requests — the existing back
 * control and one line.
 */
function GatedShell({ mode, error = null, tokens, onBack }) {
  const text = mode === 'no-battle'
    ? QUOTE_INTEGRITY_COPY.noActiveBattle
    : mode === 'unavailable'
      ? QUOTE_INTEGRITY_COPY.battleUnavailable
      : null;
  // "Battle unavailable" carries the CURRENT lookup's or subscription's error
  // identity (C-2) — exposed as data only, never as user-facing copy.
  const errorCode = mode === 'unavailable' && error ? String(error.code ?? 'unknown') : undefined;
  return (
    <div data-battle-shell={mode} data-battle-error={errorCode} style={{
      minHeight: '100vh',
      background: tokens.bgApp || cssVar('bg-dashboard'),
      display: 'flex',
      flexDirection: 'column',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '8px 12px 0' }}>
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            color: cssVar('teal'),
            fontSize: 13,
            fontWeight: 600,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: '8px 6px',
            minHeight: 44,
            borderRadius: 8,
          }}
        >
          <ChevronLeft size={16} />
          <span>Back</span>
        </button>
      </div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {text ? (
          <span role="status" style={{ fontSize: 14, fontWeight: 600, color: tokens.textMuted }}>{text}</span>
        ) : (
          <div role="status">
            <BattleLoadingIndicator tokens={tokens} />
          </div>
        )}
      </div>
    </div>
  );
}

/** §7.2 item 1: a held name whose quote is not qualified opens no priced view —
 *  this notice instead, with the recorded entry still labeled "Entry". */
function QuoteUnavailableNotice({ notice, onDismiss }) {
  return (
    <div
      role="status"
      data-quote-notice={notice.symbol}
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 24,
        transform: 'translateX(-50%)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 14px',
        borderRadius: 10,
        background: cssVar('bg-agent'),
        border: `1px solid rgba(${cssVar('scrim-rgb')}, 0.16)`,
        color: cssVar('text-secondary'),
        fontSize: 12,
        maxWidth: 'calc(100vw - 32px)',
      }}
    >
      <span style={{ fontWeight: 700, color: cssVar('text-primary') }}>{notice.symbol}</span>
      <span>{QUOTE_INTEGRITY_COPY.priceDetailsUnavailable}</span>
      {notice.entryLabel && <span data-quote-notice-entry="1">{notice.entryLabel}</span>}
      <button
        type="button"
        onClick={onDismiss}
        style={{
          background: 'transparent',
          border: `1px solid rgba(${cssVar('scrim-rgb')}, 0.2)`,
          borderRadius: 8,
          color: cssVar('teal'),
          fontSize: 11,
          fontWeight: 700,
          padding: '4px 8px',
          cursor: 'pointer',
        }}
      >
        {QUOTE_INTEGRITY_COPY.dismiss}
      </button>
    </div>
  );
}

// ─── Responsive hook ──────────────────────────────────────────────────────────

/**
 * One min-width query. `useIsDesktop` is this at 768; the pane asks a second
 * one at ARCHETYPE_MIN_VIEWPORT_PX for the founder's F2 ordering ruling.
 *
 * Semantics are unchanged from the hook this generalises — seeded from
 * `innerWidth`, then driven by `change` alone, with no mount-time resync. That
 * is deliberate: `useIsDesktop` runs on the flag-off path too, and this is a
 * generalisation, not a fix.
 */
function useMinWidth(px) {
  const [matches, setMatches] = useState(
    typeof window !== 'undefined' && window.innerWidth >= px
  );
  React.useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`);
    const handler = (e) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [px]);
  return matches;
}

function useIsDesktop() {
  return useMinWidth(768);
}

/**
 * useMinWidth, SUBSCRIBED ONLY WHILE `enabled` (Cockpit Build 2a, review
 * L3-4): the four-tab archetype threshold is read only while the desktop is
 * cockpit-on, so with the flag off no listener exists and crossing the width
 * re-renders nothing. Off → false.
 */
function useMinWidthWhen(px, enabled) {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.innerWidth >= px);
  React.useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    const mq = window.matchMedia(`(min-width: ${px}px)`);
    setMatches(mq.matches);
    const handler = (e) => setMatches(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [px, enabled]);
  return Boolean(enabled) && matches;
}

/** The phone cockpit's floor: below it the page scrolls rather than squeezing the two screens to a strip (review L5-4). */
const PHONE_COCKPIT_MIN_HEIGHT_PX = 480;

const staggerSpring = { type: 'spring', stiffness: 200, damping: 20 };

/**
 * A3.1 — the board's bottom reservation under the pane flag: the floating
 * mark's own hit target plus its inset from the bottom plus a row's breathing
 * room. With AGENT_FORM_BATTLE_ENABLED on the mark grows with its form
 * (battleAgentFormSlot.jsx BATTLE_FORM_PX.mark): 50 + 14 on the phone (64),
 * 55 + 16 on the desktop (71). Off, it is the 48 px tap floor (48 + 14 and
 * 48 + 16). 96 clears each by 25 px or more. Pane-off the board still
 * reserves SHEET_PEEK_PX + 32 for the sheet.
 */
const AVATAR_CLEARANCE_PX = 96;

// ─── Tier Header ──────────────────────────────────────────────────────────────

function TierHeader({ tier }) {
  const colors = TIER_HEADER_COLORS[tier.key] || TIER_HEADER_COLORS.support;
  // Flag-on: adopt the PvP view's bolder gradient-header treatment (uppercase,
  // 15px/800/1.5px) in the teal/mint accent, plus a subtle teal band wash.
  // Flag-off: the current flat-dark band + subtler teal→purple label (unchanged).
  const backdropOn = isMatchupsBackdropOn();
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '10px 12px 6px',
      position: 'sticky',
      top: 0,
      zIndex: 5,
      background: backdropOn
        ? 'linear-gradient(90deg, rgba(94, 234, 212, 0.10), rgba(13, 14, 18, 0.95) 55%)'
        : 'rgba(13, 14, 18, 0.95)',
      backdropFilter: 'blur(8px)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: backdropOn ? 15 : 14 }}>{tier.emoji}</span>
        <span style={{
          fontSize: backdropOn ? 15 : 13,
          fontWeight: backdropOn ? 800 : 700,
          background: backdropOn
            ? 'linear-gradient(90deg, #5eead4, #2dd4bf)'
            : 'linear-gradient(90deg, #5eead4, #a78bfa)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          letterSpacing: backdropOn ? '1.5px' : '0.02em',
          textTransform: backdropOn ? 'uppercase' : undefined,
        }}>
          {tier.label}
        </span>
      </div>
      <span style={{
        fontSize: 10,
        fontWeight: 700,
        color: colors.color,
        background: colors.bg,
        padding: '2px 8px',
        borderRadius: 6,
        textTransform: 'uppercase',
        letterSpacing: '0.04em',
      }}>
        {tier.emoji} {tier.allocation} each
      </span>
    </div>
  );
}

// ─── Score Header ─────────────────────────────────────────────────────────────

function ScoreHeader({
  agentBattle, tokens, isDesktop, playerScore, opponentScore, statusFeed,
  // Phase A (controller flag): the turn line and its landing tick. All null /
  // zero flag-off, which renders nothing extra.
  turnLine = null, landingKey = null, rowCount = 0, reducedMotion = false,
  // Phase A: tap the score header → the book-level Why? (D-53: Direct is
  // book-level; Why? on the header is the book's own panel). Absent flag-off.
  // A4.3 (review F16): a SHORT accessible name for that button instead of
  // its whole content (names, scores, the day label).
  onOpenBook = null, bookOpen = false, bookName = null,
  // Shadow vs CPU quote integrity (§5.3, A-2, V-1–V-4, C-1, B-1, P8): the ONE
  // selected comparison from the gated screen, or undefined — this header
  // exactly as shipped. Branched HERE, before the `??`, `|| 0`, tug and
  // presence paths below, so an unavailable comparison never reaches a
  // numeric default.
  comparison = undefined,
}) {
  const gated = comparison !== undefined;
  const available = !gated || comparison.available === true;
  const myScore = gated ? (available ? comparison.pair[0] : null) : (playerScore ?? (agentBattle?.scoreState?.currentScore || 0));
  const oppScore = gated ? (available ? comparison.pair[1] : null) : (opponentScore ?? (agentBattle?.scoreState?.opponentScore || 0));
  const dayLabel = computeDayLabel(agentBattle?.timing);
  const agentName = agentBattle?.agentContext?.agentName || 'Your Agent';
  const tradeCount = agentBattle?.scoreState?.tradeCount || 0;

  // Gated: the selected comparison's two-branch width, never a second
  // derivation; the tint follows the three-way lead (a tie emphasizes neither).
  const myWidth = gated ? (available ? comparison.barWidth : null) : computeTugOfWarWidth(myScore, oppScore);
  const isLeading = myScore >= oppScore;
  const tealStrong = gated ? comparison.lead === 'player' : isLeading;
  const redStrong = gated ? comparison.lead === 'cpu' : !isLeading;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...staggerSpring, delay: 0 }}
      style={{
        padding: isDesktop ? '14px 24px 10px' : '10px 16px 8px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      {/* Names + Scores row — under the controller flag this is the book's
          Why? tap surface (role=button, keyboard-reachable). Flag-off: no
          extra attribute, byte-identical. */}
      <div
        {...(typeof onOpenBook === 'function' ? {
          role: 'button',
          tabIndex: 0,
          'aria-expanded': bookOpen ? 'true' : 'false',
          // D-89: the panel's close hands focus back HERE, and this is how it
          // finds the control — the same query-by-attribute idiom the panel's
          // own landing used. Controller-gated with the rest of this spread,
          // so a flag-off render emits none of it. AFTER `aria-expanded`
          // deliberately: `AgentBattleScreen.controller.test.jsx` counts the
          // tap surfaces with a regex over the rendered attribute ORDER, and
          // that triple is the contract it means to guard.
          'data-why-book-toggle': '1',
          // The short name, DESCRIBED by the names and scores it contains
          // (review CR2): button children are presentational, so without the
          // description the scores would leave the accessibility tree.
          ...(bookName ? { 'aria-label': bookName, 'aria-describedby': 'why-book-agent why-book-day why-book-cpu' } : {}),
          onClick: onOpenBook,
          onKeyDown: (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenBook(); }
          },
        } : {})}
        style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        ...(typeof onOpenBook === 'function' ? { cursor: 'pointer' } : {}),
      }}>
        {/* Left: Agent — face → name → score (mirrors the CPU side on the right).
            The reactive presence face lives HERE now, immediately left of the name
            and score it reflects (mood = standingFromDuel(myScore, oppScore)); it
            replaces the old lucide Bot glyph. Flag-off omits the face entirely. */}
        <div {...(bookName ? { id: 'why-book-agent' } : {})} style={{ display: 'flex', alignItems: 'center', gap: isDesktop ? 12 : 8 }}>
          {isAgentPresenceOn() && agentBattle && (
            <AgentPresenceMount
              surface="duel"
              agent={agentBattle}
              // Gated (admitted battles, founder decision v1.5): static and deaf
              // to the feed in BOTH branches, fed the selected pair or — when
              // unavailable — no score keys at all (neutral standing).
              duel={gated ? duelFor(comparison) : { playerScore: myScore, opponentScore: oppScore, statusFeed }}
              size={isDesktop ? 60 : 44}
              enableEnvironment={false}
              {...(gated ? { reactivityLevel: 'static' } : {})}
            />
          )}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              color: tokens.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: 2,
            }}>
              {agentName}
            </span>
            {!gated && <AnimatedScore value={myScore} defaultColor="#5eead4" size={28} />}
            {gated && available && (
              <SwitchCounter key={comparison.switchKey} value={myScore} defaultColor={cssVar('teal')} size={28} fractionDigits={comparison.fractionDigits} />
            )}
          </div>
        </div>

        {/* Center: Day label + trade count */}
        <div {...(bookName ? { id: 'why-book-day' } : {})} style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}>
          {dayLabel && (
            <span style={{
              fontSize: 10,
              fontWeight: 600,
              color: tokens.textFaint,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}>
              {dayLabel}
            </span>
          )}
          {tradeCount > 0 && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              fontSize: 10,
              color: tokens.textFaint,
            }}>
              <Activity size={9} />
              <span>{tradeCount} trade{tradeCount !== 1 ? 's' : ''}</span>
            </div>
          )}
        </div>

        {/* Right: CPU */}
        <div {...(bookName ? { id: 'why-book-cpu' } : {})} style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            marginBottom: 2,
          }}>
            <span style={{
              fontSize: 11,
              fontWeight: 600,
              color: tokens.textMuted,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
            }}>
              {BATTLE_VIEW_COPY.opponentLabel}
            </span>
          </div>
          {!gated && (
            <AnimatedScore
              value={oppScore}
              defaultColor={tokens.textFaint || '#64748b'}
              size={28}
            />
          )}
          {gated && available && (
            <SwitchCounter key={comparison.switchKey} value={oppScore} defaultColor={tokens.textFaint || '#64748b'} size={28} fractionDigits={comparison.fractionDigits} />
          )}
        </div>
      </div>

      {/* Tug-of-war bar */}
      {(() => {
        const bar = (
          <div
            {...(gated ? { 'data-score-bar': '1' } : {})}
            style={{
            width: '100%',
            height: 6,
            borderRadius: 3,
            background: 'rgba(255,255,255,0.06)',
            overflow: 'hidden',
            display: 'flex',
          }}>
            <motion.div
              // Gated: a comparison switch remounts this half with
              // `initial={false}`, so the committed width IS the selected
              // width in that commit (V-2); same-kind changes keep the spring.
              key={gated ? comparison.switchKey : undefined}
              {...(gated ? { initial: false, 'data-bar-pct': Math.round(myWidth) } : {})}
              animate={{ width: `${myWidth}%` }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
              style={{
                height: '100%',
                background: tealStrong
                  ? 'linear-gradient(90deg, #5eead4, #2dd4bf)'
                  : 'rgba(94,234,212,0.4)',
                borderRadius: '3px 0 0 3px',
              }}
            />
            <div style={{
              width: 2,
              height: '100%',
              background: 'rgba(255,255,255,0.15)',
              flexShrink: 0,
            }} />
            <div style={{
              flex: 1,
              height: '100%',
              background: redStrong
                ? 'linear-gradient(90deg, #ef4444, #dc2626)'
                : 'rgba(239,68,68,0.3)',
              borderRadius: '0 3px 3px 0',
            }} />
          </div>
        );
        if (!gated) return bar;
        // Gated: the source label and prose come from the same object as the
        // digits; unavailable shows its honest text and no bar at all.
        return (
          <>
            <div
              data-comparison-label="1"
              data-comparison-kind={comparison.kind}
              style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', fontSize: 10.5, color: tokens.textMuted }}
            >
              <span>{comparison.label}</span>
              {comparison.prose && <span data-comparison-prose="1">{comparison.prose}</span>}
            </div>
            {available && bar}
          </>
        );
      })()}

      {/* Turn line (Phase A, controller flag only): checked · next, from the
          same adapter arithmetic the Desk ships. Null flag-off. */}
      {turnLine && (
        <TurnLine
          turn={turnLine}
          landingKey={landingKey}
          rowCount={rowCount}
          reducedMotion={reducedMotion}
        />
      )}
    </motion.div>
  );
}

// ─── Tab Bar ──────────────────────────────────────────────────────────────────

function TabBar({ activeTab, onTabChange, hasCommandDot, commandDotColor, hasGameTapeDot, isDesktop }) {
  return (
    <div style={{
      display: 'flex',
      gap: 4,
      padding: isDesktop ? '6px 24px 8px' : '6px 12px 8px',
      background: 'transparent',
    }}>
      {TAB_KEYS.map(key => {
        const isActive = activeTab === key;
        const showDot = (key === 'command' && hasCommandDot) || (key === 'gametape' && hasGameTapeDot);
        const dotColor = key === 'command' ? commandDotColor : '#5eead4';
        return (
          <button
            key={key}
            onClick={() => onTabChange(key)}
            style={{
              flex: 1,
              padding: '7px 4px',
              fontSize: 11,
              fontWeight: isActive ? 700 : 500,
              color: isActive ? '#0D0E12' : 'rgba(255,255,255,0.5)',
              background: isActive ? '#5eead4' : 'rgba(255,255,255,0.06)',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              position: 'relative',
              transition: 'all 0.15s ease',
              letterSpacing: '0.02em',
              whiteSpace: 'nowrap',
            }}
          >
            {tabLabels()[key]}
            {showDot && (
              <span style={{
                position: 'absolute',
                top: 3,
                right: 6,
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: dotColor,
                border: '1.5px solid #0D0E12',
              }} />
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── Section Label ────────────────────────────────────────────────────────────

function SectionLabel({ children }) {
  return (
    <div style={{
      fontSize: 9,
      fontWeight: 700,
      color: 'rgba(255,255,255,0.25)',
      textTransform: 'uppercase',
      letterSpacing: '0.08em',
      padding: '0 2px',
      marginBottom: 6,
    }}>
      {children}
    </div>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function AgentBattleScreen({ battle, user, onBack, onOpenFilmRoom }) {
  const { tokens } = useTheme();
  const isDesktop = useIsDesktop();
  // F2's ruled ordering (the founder, after the review): the archetype line is
  // the FIRST thing to go when the pane cannot hold name + archetype + control.
  // A second min-width query beside the first — the pane is a fixed fraction of
  // the viewport, so a viewport query is a faithful proxy for its width, and
  // the repo has no container-query idiom to reach for instead.
  const paneHasArchetypeRoom = useMinWidth(ARCHETYPE_MIN_VIEWPORT_PX);

  // Battle View controller (Phase A), LIVE since the 2026-09-04 flip. Read at
  // RENDER scope, never module scope (the featureFlags mock hazard). The
  // accessor is the flag and nothing else — the ?battleViewController=1 smoke
  // override was deleted in the flip commit — and it survives as the one
  // consumer seam, so rollback is one literal in featureFlags.js and the
  // flag-off suites keep mocking this call, not the constant.
  const controllerOn = isBattleViewControllerOn();
  // A3: the character pane. ONE accessor at render scope beside the controller's
  // (never the constant — the Pass 1 vi.mock hazard), read by every A3 branch so
  // pane-off renders the A2 containers exactly as merged (D-93).
  const paneOn = isCharacterPaneOn();
  // Phase C §1 — the Show it doors. Same rule as the two above: the ACCESSOR at
  // render scope, never the constant. Dark today, so every door below is absent
  // whole and the two panels render exactly as they do at HEAD.
  const showItOn = isShowItOn();
  // Shadow vs CPU quote integrity — DARK (SHADOW_CPU_QUOTE_INTEGRITY_ENABLED).
  // The accessor at render scope, like the three above. False: every gated
  // line below is inert and the screen is the shipped one.
  const integrityOn = isShadowCpuQuoteIntegrityOn();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);
  // A coarse clock for the turn line: once a minute or on visibilitychange,
  // never a per-second tick. Inert (no interval) flag-off.
  const now = useCoarseNow(controllerOn);

  // Tab state
  const [activeTab, setActiveTab] = useState('matchups');

  // Modal state
  const [filterTicker, setFilterTicker] = useState(null);
  const [debateOpen, setDebateOpen] = useState(false);
  const [debateSymbol, setDebateSymbol] = useState(null);
  const [citationOpen, setCitationOpen] = useState(false);
  const [citationRuleId, setCitationRuleId] = useState(null);
  const [researchAsset, setResearchAsset] = useState(null);
  const [breakdownAsset, setBreakdownAsset] = useState(null);
  const [selectedTerm, setSelectedTerm] = useState(null);
  // Quote integrity (gated path only, §7): detail selections tracked by battle
  // context, side and position generation — never a frozen enriched asset.
  // Null and untouched flag-off.
  const [researchView, setResearchView] = useState(null); // { kind: 'held'|'nonheld', … , ctx }
  const [quoteNotice, setQuoteNotice] = useState(null);   // { symbol, entryLabel, ctx }
  const [breakdownSel, setBreakdownSel] = useState(null); // { posKey, token }

  // Price state
  const [currentPrices, setCurrentPrices] = useState({});
  const [previousClosePrices, setPreviousClosePrices] = useState({});
  const [loadingPrices, setLoadingPrices] = useState(true);

  // Notification dot tracking
  const lastSeenFeedLengthRef = useRef(0);

  // Why? (Phase A, controller flag): which player row is open, the book
  // panel, and the composer prefill the panel's one door hands the chat.
  const [whyOpen, setWhyOpen] = useState(null); // { key, symbol } | null
  const [bookWhyOpen, setBookWhyOpen] = useState(false);
  const [composerPrefill, setComposerPrefill] = useState(null); // { text, nonce } | null
  // A2.3 (D-73): the piece the tape is scoped to — display filtering only,
  // nothing sent, nothing persisted. Null flag-off and when unscoped.
  const [scopeSymbol, setScopeSymbol] = useState(null);
  // A2.4 (review L2-F4): which desktop chat control should take focus after
  // the next collapse or expand, resolved in an effect once it has rendered.
  const [pendingChatFocus, setPendingChatFocus] = useState(null);
  // A3.2 (review lens 2 F3 / lens 5 F2): the CURRENT mark, for the focus
  // hand-off after a collapse. The mark the player pressed to open the pane is
  // unmounted while the pane is open (ruling 4 — no second mark on the board),
  // so a captured node cannot be focused back; the one that reappears can.
  const characterMarkRef = useRef(null);
  const collapseControlRef = useRef(null);
  const expandControlRef = useRef(null);
  // D-89: the evaluation `Read the full check` names. The handler is defined
  // above the derivation that produces it — the turn line needs the score
  // header, which needs the layout — so the value reaches it through a ref
  // written in an EFFECT rather than during render. An effect commits before
  // any tap on the render that produced it, so the ref is never stale when the
  // door is pressed, and nothing is written during a render pass.
  const latestDecisionRef = useRef(null);

  // The layout (A4, controller flag): the mobile chat sheet's detent (inert
  // on desktop and flag-off), the viewport height it is sized from, the
  // full-screen Game Tape, and the feed length the chat has SEEN — moved by
  // an effect, never during render (rulings §3.9). Flag-off keeps the
  // shipped render-time clear above, byte for byte.
  // A2.4 (ruling 7): ONE detent for both shells. Desktop reads it as two —
  // peek is the strip at the bottom of the board column, open is the column
  // itself — which is what makes the detent survive a breakpoint crossing by
  // construction. Each shell OPENS at its own default: the phone at peek (the
  // board is the page), the desktop at half (the column is the layout).
  //
  // A3.2 (hazard 44): the pane DISABLES this hook rather than skipping it —
  // hooks stay unconditional, and a disabled sheet reads peek and resets to
  // peek, so nothing A2 can render open beneath the pane.
  const sheet = useChatSheet(controllerOn && !paneOn, isDesktop ? SHEET_DETENT.HALF : SHEET_DETENT.PEEK);
  // A3.2 (D-93): the pane's machine is called BELOW, after the battle data —
  // Cockpit Build 2a computes its tab list from whether the battle is
  // cockpit-on, which only the server's answer for this battle can say.
  // The visible viewport height sizes the mobile sheet's detents AND the
  // desktop page (a fixed 100vh is the large viewport on iOS — review L2-F11).
  const viewportHeight = useViewportHeight(controllerOn);
  // F3: how much layout viewport the browser's chrome is covering. `position:
  // fixed` anchors to the LAYOUT viewport, so the phone's mark needs this or it
  // hides behind iOS's toolbar. Derived from viewportHeight rather than
  // subscribed separately, so it refreshes on exactly the renders that hook
  // already causes.
  const viewportInset = viewportInsetFrom(viewportHeight);
  const [gameTapeOpen, setGameTapeOpen] = useState(false);
  // The mark of what the chat has SEEN: the feed's length AND its newest
  // entry's stamp. The server caps the feed (100 entries, sliced on every
  // tick) and other writers push past the cap between ticks, so the length
  // alone plateaus and can even shrink while entries keep arriving (review
  // refuter A on L2-F8); the stamp keeps `new activity` honest at the cap.
  const [seenFeed, setSeenFeed] = useState({ length: 0, stamp: null });
  const gameTapeReturnRef = useRef(null);
  const gameTapeBackRef = useRef(null);
  const gameTapeLinkRef = useRef(null);
  const gameTapeWasOpenRef = useRef(false);

  // ── Agent battle data ─────────────────────────────────────────────────────

  // Use direct agentBattleId if available (from dashboard), else look up via agentId
  const directId = battle?.agentBattleId || null;
  // Gated (query path only): the EXISTING listener also delivers metadata-only
  // events (C-4), and the lookup's identity evidence decides the ID (C-2).
  // Flag-off: the exact shipped one-argument calls.
  const { agentBattleId: queriedId, loading: idLoading, lookup } = useAgentBattleId(
    directId ? null : battle?.agentId,
    ...(integrityOn && !directId ? [{ confirmCache: true }] : []),
  );
  const legacyBattleId = directId || queriedId;
  // [A-4] a requested ID once classified EXCLUDED keeps legacy behaviour until
  // the requested ID changes. A value adjusted during render: set when the gate
  // classifies the current ID excluded, CLEARED (below) as soon as any other
  // ID is requested — so a return to that ID starts unclassified, and R-5
  // governs it again (a new subscription's error is "Battle unavailable").
  const [excludedFor, setExcludedFor] = useState(null);
  // The requested battle: flag-off the shipped `directId || queriedId`; gated,
  // the direct ID or the CURRENT lookup generation's success — never the
  // retained legacy ID, which survives agent changes and errors. One
  // exception, and it IS the legacy behaviour: an excluded battle's lookup
  // error. The legacy hook retains the ID only through its error callback (an
  // empty snapshot, confirmed or not, nulls it), so `queriedId` still naming
  // the excluded ID is exactly the condition under which legacy keeps it.
  const excludedLookupError = integrityOn && !directId && excludedFor !== null
    && excludedFor === queriedId && lookup?.status === 'error';
  const requestedId = integrityOn
    ? (gatedRequestedId({ directId, lookup }) ?? (excludedLookupError ? queriedId : null))
    : legacyBattleId;
  // Gated, the subscription also folds every callback it receives (R2), so a
  // position discontinuity survives callbacks React renders as one update.
  const battleHook = useAgentBattle(requestedId, ...(integrityOn ? [{ integrity: true, receive: advanceReceived }] : []));

  // ── Quote integrity: admission and terminal states (§3.1, R-5, C-2) ───────
  if (excludedFor !== null && excludedFor !== requestedId) setExcludedFor(null);
  const envelope = integrityOn ? (battleHook.integrity ?? null) : null;
  const gate = resolveGate({
    integrityOn, directId, lookup, envelope, requestedId,
    excludedFor: excludedFor === requestedId ? excludedFor : null,
  });
  if (gate.mode === 'excluded' && excludedFor !== requestedId) setExcludedFor(requestedId);
  // `gatedPath`: flag on and not excluded — pending, the two terminal shells,
  // or an admitted battle. Excluded and flag-off take the shipped path whole.
  const gatedPath = integrityOn && gate.mode !== 'legacy' && gate.mode !== 'excluded';
  const admitted = gatedPath && gate.mode === 'admitted';
  // ── Quote integrity: the identified context ──────────────────────────────
  //
  // Gated path only (§3.2). ONE context from the admitted snapshot feeds rows,
  // completeness, requests and details — never the opening prop, whatever the
  // controller and pane flags say. It is built FIRST, before anything reads
  // the snapshot: its `data` is the snapshot with every malformed position
  // symbol contained (R1), and the subscription's received evidence rides into
  // each position's lineage (R2).
  const admittedData = admitted ? envelope.data : null;
  const admittedReceived = admitted ? envelope.received : null;
  const gatedContext = useMemo(
    () => (admitted ? buildBattleContext(admittedData, { battleId: requestedId, received: admittedReceived }) : null),
    [admitted, admittedData, admittedReceived, requestedId],
  );
  // The identified snapshot: that context's data with the AUTHORITATIVE
  // document id (a data field named `id` cannot override it). It is the
  // `agentBattle` of the gated path, so the turn line, Why?, the chat roster,
  // every panel and the comparison's stored time read one object (V-12).
  const identifiedData = gatedContext ? gatedContext.data : null;
  const identifiedId = admitted ? envelope.snapshotId : null;
  const identifiedBattle = useMemo(
    () => (identifiedData ? { ...identifiedData, id: identifiedId } : null),
    [identifiedData, identifiedId],
  );
  const gatedFields = useMemo(() => identifiedFields(identifiedBattle), [identifiedBattle]);
  const agentBattleId = integrityOn ? requestedId : legacyBattleId;
  const {
    battle: agentBattle,
    statusFeed,
    executionMode,
    pendingProposal,
    strategyPreset,
    gameplanMeeting,
    chatExchanges: recordChatExchanges,
    feedBookmarks,
    loading: battleLoading,
  } = gatedPath ? gatedFields : battleHook;
  // Research Modal Build A (spec docs/specs/RESEARCH_MODAL_BUILD_A_BOMB_MODE_SPEC_V1.md
  // §4.1): does Bomb mode resolve on for THIS agent battle? 'off' is one
  // call-time read and no request; 'allowlist' asks cockpit-status once per
  // owner (the Film Room gate's cached verdict).
  const bombModeOn = useBombModeForBattle(agentBattleId, agentBattle?.ownerId ?? null);
  // Research Modal Build C (spec docs/specs/RESEARCH_MODAL_BUILD_C_SHEET_SPEC_V1.md
  // §4.1): does the sheet resolve on for THIS agent battle? The same gate shape
  // and the same cached cockpit-status verdict. And BC-11: the incumbent the
  // bench door hands the sheet, { symbol, incumbent } — set only by that door,
  // dropped when research closes.
  const sheetModeOn = useSheetModeForBattle(agentBattleId, agentBattle?.ownerId ?? null);
  const [sheetIncumbent, setSheetIncumbent] = useState(null);
  // Battle Research Slice 1 (spec docs/specs/BATTLE_RESEARCH_SLICE1_SPEC_V1.md BRS-1 – BRS-3, BRS-21): the
  // flag for this battle's owner (the same cached cockpit-status verdict — 'off' asks nothing), the
  // surface's open state, the row the research modal was opened from ({ symbol, investigationId,
  // openedStepId } — set only by the surface's rows, dropped when research closes), and the in-memory
  // store, which survives the surface, the modal, the cockpit and the chat and clears with the battle.
  const brModeOn = useBattleResearchModeForBattle(agentBattleId, agentBattle?.ownerId ?? null);
  const [brOpen, setBrOpen] = useState(false);
  const [brRow, setBrRow] = useState(null);
  const battleResearch = useBattleResearch({
    battleId: agentBattleId,
    battle: agentBattle,
    agent: { agentId: agentBattle?.agentId ?? null, agentName: agentBattle?.agentContext?.agentName ?? null, archetype: agentBattle?.agentContext?.archetype ?? null },
  });

  // ── Cockpit Build 2a (spec docs/COCKPIT_BUILD2A_SPEC_V1_0.md §4) ──────────
  //
  // A battle is COCKPIT-ON only when the screen flag is on AND the server
  // answered `{ on: true }` for it (R2A-7: the client never recomputes the
  // mode). The ask runs only while the flag is on and the battle is active;
  // unknown and errors read off, so nothing below changes until `on` arrives.
  // Flag off: no request, no listener, and every branch below is the shipped one.
  const cockpitUiOn = isCockpitUiOn();
  const cockpitStatus = useCockpitStatus(agentBattleId, {
    // Only for the battle the subscribed document IS (an in-place switch keeps
    // the previous document while the next loads — review L3-6).
    enabled: cockpitUiOn && agentBattle?.status === 'active' && (agentBattle?.id == null || agentBattle.id === agentBattleId),
    battleStatus: agentBattle?.status ?? null,
  });
  const cockpitOn = cockpitUiOn && cockpitStatus.on;
  // The readers say what they know (review L3-2): no empty state, tag or
  // receipt is drawn until the calls AND the events are READY; a failed read
  // is its own line.
  const cockpitCallsRead = useCalls(agentBattleId, cockpitOn);
  const cockpitMonitoringRead = useMonitoring(agentBattleId, cockpitOn);
  const cockpitEventsRead = useCallEvents(agentBattleId, cockpitOn);
  const cockpitReadStatuses = [cockpitCallsRead.status, cockpitEventsRead.status, cockpitMonitoringRead.status];
  const cockpitReadStatus = cockpitReadStatuses.includes('error')
    ? 'error'
    : (cockpitReadStatuses.every((s) => s === 'ready') ? 'ready' : 'loading');
  // Cockpit Build 2a (§5): the archetype ruling for the four-tab header (a
  // wider fixed cost, so a wider threshold). Subscribed only while the desktop
  // is cockpit-on; the shipped three-tab threshold is untouched.
  const paneHasCockpitArchetypeRoom = useMinWidthWhen(ARCHETYPE_MIN_VIEWPORT_COCKPIT_PX, cockpitOn && isDesktop);
  // THE CLIENT MODE GATE (Build 1a spec docs/COCKPIT_BUILD1A_SPEC_V1_2.md:39,
  // "Build 2 adds the mode gate to the UI"): a cockpit filing is removed from
  // the chat's projection unless the battle is cockpit-on — the server's own
  // history-window rule (chatHistoryWindow.js), so the player's chat and the
  // agent's context agree. With no cockpit filing in the list (every battle at
  // HEAD) the SAME array passes through.
  const chatExchanges = useMemo(() => gateCockpitFilings(recordChatExchanges, cockpitOn), [recordChatExchanges, cockpitOn]);
  // A3.2 (D-93): two states and a section, not three detents. `lockScroll` is
  // the mobile shell only — there the pane covers the board; on desktop it is a
  // column beside a board that must keep scrolling.
  // Cockpit Build 2a (spec §5): the tab list is COMPUTED from shell × cockpit-on,
  // and while the desktop is cockpit-on the pane opens on Cockpit (R2A-2). A
  // remembered section that leaves the list is repaired to its first entry.
  // Cockpit off, this is the shipped call: Chat · Bench · Tape, opening on Chat.
  const paneSections = paneSectionsFor({ isDesktop, cockpitOn });
  const pane = useCharacterPane(paneOn, {
    lockScroll: !isDesktop,
    openByDefault: isDesktop,
    sections: paneSections,
    defaultSection: cockpitOn && isDesktop ? PANE_SECTION.COCKPIT : PANE_SECTION.CHAT,
  });
  // "Is the conversation on screen?" — the one question every door and the
  // unread mark ask. Under the pane it is the pane, open on Chat.
  const chatOpen = paneOn
    ? (pane.open && pane.section === PANE_SECTION.CHAT)
    : isSheetOpen(sheet.detent);
  // A3 F1 (the founder's smoke). "Is the RIGHT COLUMN showing?" — a DIFFERENT
  // question from `chatOpen`, and the two coincide only pane-off. Under the
  // pane the right column is the PANE, which holds Bench and Tape as well as
  // the chat; `chatOpen` narrows to the Chat section, so on Bench and Tape it
  // answered "no" and the desktop layout flipped to a column — the pane
  // dropped BELOW the board and only Chat stayed beside it. That is the whole
  // of F1. The two LAYOUT sites ask this; every other `chatOpen` reader really
  // does mean the conversation (the unread mark, the sheet doors, the chat's
  // own chrome) and is left alone.
  const rightColumnOpen = paneOn ? pane.open : chatOpen;

  const loading = idLoading || battleLoading;

  // Mark feed as seen when switching to Command Center
  if (activeTab === 'command') {
    lastSeenFeedLengthRef.current = statusFeed.length;
  }

  // ── Quote integrity: lineage and quote evidence ──────────────────────────
  //
  // Gated path only (§3.2, §4.2–§4.3). Each held position of the identified
  // context carries a lineage generation; its quote evidence is keyed by that
  // identity, so a swap, a same-symbol re-entry, the nightly rewrite, a
  // battle change, a subscription reset or a received discontinuity starts it
  // EMPTY and a retired request cannot write it.
  const gatedBattleKey = admitted ? `${requestedId}|${envelope.generation}` : null;
  const [quoteBook, setQuoteBook] = useState(EMPTY_QUOTE_BOOK);
  if (integrityOn) {
    if (gatedContext) {
      // Adjusted while rendering: reconcileLineage returns the SAME object when
      // nothing changed, so this settles in one extra pass and never loops.
      if (reconcileLineage(quoteBook.lineage, { battleKey: gatedBattleKey, context: gatedContext }) !== quoteBook.lineage) {
        setQuoteBook((prev) => {
          const lineage = reconcileLineage(prev.lineage, { battleKey: gatedBattleKey, context: gatedContext });
          if (lineage === prev.lineage) return prev;
          return { lineage, quotes: lineage.battleGeneration === prev.lineage?.battleGeneration ? keepLiveSlots(prev.quotes, lineage) : {} };
        });
      }
    } else if (quoteBook.lineage && quoteBook.lineage.battleKey !== null) {
      // Leaving the admitted state (pending, a terminal shell): close the
      // context. The generation keeps counting, so nothing from before can
      // match an identity issued after.
      setQuoteBook((prev) => (prev.lineage && prev.lineage.battleKey !== null
        ? { lineage: { ...prev.lineage, battleKey: null }, quotes: {} }
        : prev));
    }
  }
  const gatedLineage = gatedContext && quoteBook.lineage?.battleKey === gatedBattleKey ? quoteBook.lineage : null;
  const gatedContextKey = gatedLineage ? `${requestedId}#${gatedLineage.battleGeneration}` : null;
  const quoteTokenOf = (posKey) => positionToken(gatedLineage, posKey);
  const quoteStateOf = (posKey) => {
    const token = quoteTokenOf(posKey);
    const q = quoteBook.quotes[posKey];
    return token && q && q.token === token ? q.state : EMPTY_POSITION_QUOTE;
  };

  // The gated rows. A position with a qualified current is scored by the SAME
  // function as the legacy row, from that current and the position's retained
  // genuine close only; anything else carries the availability contract and NO
  // current-derived field (TacticalRow branches before any formatting).
  const gatedEnriched = useMemo(() => {
    if (!gatedContext || !gatedLineage) return null;
    const scoring = {
      startingPrices: gatedContext.startingPrices,
      thresholds: gatedContext.thresholds,
      thresholdHistory: identifiedBattle?.thresholdHistory,
      activatedAt: identifiedBattle?.activatedAt,
      createdAt: identifiedBattle?.createdAt,
      stockBattle: identifiedBattle,
    };
    const byPos = {};
    const side = (name, portfolio) => {
      const out = {};
      for (const tier of ['star', 'core', 'support']) {
        const list = portfolio && typeof portfolio === 'object' && Array.isArray(portfolio[tier]) ? portfolio[tier] : [];
        out[tier] = list.map((raw, slot) => {
          if (!raw || typeof raw !== 'object') return null;
          const asset = gatedRowAsset(raw);
          if (asset.isCash === true) return enrichCash(asset);
          const posKey = `${name}:${tier}:${slot}`;
          const token = quoteTokenOf(posKey);
          const q = quoteStateOf(posKey);
          let enriched;
          if (q.status === 'usable') {
            enriched = enrichHeldPosition(asset, tier, { ...scoring, curPrice: q.accepted.price, previousClose: q.genuineClose, stockSide: name === 'player' ? 'agent' : 'cpu', stockSlot: slot });
          } else {
            const entry = typeof asset.symbol === 'string' ? entryPriceOf(asset, gatedContext.startingPrices) : 0;
            enriched = {
              ...asset,
              quoteAvailability: {
                status: 'unavailable',
                label: QUOTE_INTEGRITY_COPY.quoteUnavailable,
                lastQuoteLabel: lastQuoteLabel(q),
                entryLabel: entry > 0 ? QUOTE_INTEGRITY_COPY.entry(BATTLE_VIEW_COPY.price(entry)) : null,
              },
            };
          }
          if (isStock(asset) && stockModelRoute(identifiedBattle).status !== 'legacy') enriched = enrichHeldPosition(asset, tier, { ...scoring, stockSide: name === 'player' ? 'agent' : 'cpu', stockSlot: slot });
          enriched = { ...enriched, quotePosKey: posKey, quoteToken: token };
          byPos[posKey] = enriched;
          return enriched;
        });
      }
      return out;
    };
    const player = side('player', gatedContext.playerPortfolio);
    const cpu = side('cpu', gatedContext.cpuPortfolio);
    return { player, cpu, byPos };
    // quoteTokenOf / quoteStateOf read exactly gatedLineage and quoteBook.quotes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatedContext, gatedLineage, quoteBook.quotes, identifiedBattle]);

  // Completeness (§5.2): a structurally valid snapshot and a qualified current
  // for EVERY required held position on both sides (risk-locked included).
  const quotesComplete = !!gatedEnriched && gatedContext.portfoliosValid
    && gatedContext.held.every((p) => gatedEnriched.byPos[p.posKey] && !gatedEnriched.byPos[p.posKey].quoteAvailability);

  // The poll plan: the held positions and their identities at request time.
  // Its key is content — chat- and feed-only snapshots leave it unchanged, so
  // they never restart polling; a portfolio, entry or lineage change does.
  const gatedPollPlan = gatedLineage && gatedContext.held.length > 0 ? {
    positions: gatedContext.held.map((p) => ({ posKey: p.posKey, symbol: p.symbol, token: quoteTokenOf(p.posKey) })),
    symbols: gatedContext.requiredSymbols,
  } : null;
  const gatedPollKey = gatedPollPlan ? JSON.stringify(gatedPollPlan) : null;

  // ── Row sources ───────────────────────────────────────────────────────────
  //
  // Flag-off (shipped): the rows read the `battle` PROP — a client-built
  // snapshot of the polled agentBattles doc (DashboardDesktop.jsx:79-93,
  // App.jsx handleOpenAgentBattle) that nothing refreshes while the screen is
  // open. After an agent swap the row keeps the pre-swap symbol until the
  // battle is re-opened (Phase 0 §6 bug 1 — fixed separately, NOT here).
  //
  // Under the controller flag (D-59): the rows read the SUBSCRIBED doc — the
  // same doc the turn line and Why? read — so the landing cannot lie after a
  // swap. The player's rows enrich from `agentBattle.portfolio` and its
  // `startingPrices`; the CPU rows from `agentBattle.opponent.portfolio`
  // (static from deploy, agentBattleService.js:167). The prop is the fallback
  // only when the live field is absent (null).
  //
  // The live doc is a fresh object on every Firestore snapshot (a chat
  // message, a feed entry, a tick), so the live sources are held by CONTENT:
  // their identity changes only when their values do (review finding F3 —
  // otherwise every snapshot restarted the 60 s price poll with an immediate
  // extra REST fetch). Flag-off the prop is frozen and reaches nothing new.
  const livePlayerPortfolio = useContentStable(controllerOn ? (agentBattle?.portfolio || null) : null);
  const liveOpponentPortfolio = useContentStable(controllerOn ? (agentBattle?.opponent?.portfolio || null) : null);
  const playerPortfolioSource = livePlayerPortfolio || battle?.creator?.portfolio;
  const opponentPortfolioSource = liveOpponentPortfolio || battle?.opponent?.portfolio;

  // ── Symbol extraction ─────────────────────────────────────────────────────

  const startingPrices = (livePlayerPortfolio && livePlayerPortfolio.startingPrices)
    || battle?.state?.startingPrices
    || {};
  const thresholds = agentBattle?.scoring?.thresholds || {};

  const allSymbols = useMemo(() => {
    // Gated (pending, terminal or admitted), nothing reads this list: the
    // socket gets NO_WS_SYMBOLS and the poll plans from the identified
    // context. Its sources there are the opening prop or an admitted document
    // whose tiers may be malformed — and that battle must stay gated and
    // incomplete, not throw (§3.1). So it is not built from them at all.
    if (gatedPath) return NO_LEGACY_SYMBOLS;
    const symbols = new Set();
    const addFromPortfolio = (portfolio) => {
      if (!portfolio) return;
      ['star', 'core', 'support'].forEach(tier => {
        (portfolio[tier] || []).forEach(a => { if (a?.symbol) symbols.add(a.symbol); });
      });
    };
    addFromPortfolio(playerPortfolioSource);
    addFromPortfolio(opponentPortfolioSource);
    return [...symbols];
  }, [gatedPath, playerPortfolioSource, opponentPortfolioSource]);

  // ── WebSocket prices ──────────────────────────────────────────────────────

  // Gated (pending, terminal or admitted): no WebSocket subscription at all.
  // Bare WebSocket numbers carry no provenance and never reach gated held
  // positions (§4.2), and while the shell is pending this list would be built
  // from the opening prop (§3.1). Flag-off and excluded: the shipped call.
  const { prices: wsPrices } = useWebSocketPrices(gatedPath ? NO_WS_SYMBOLS : allSymbols);

  const effectivePrices = useMemo(() => {
    if (!wsPrices || Object.keys(wsPrices).length === 0) return currentPrices;
    return { ...currentPrices, ...wsPrices };
  }, [currentPrices, wsPrices]);

  // ── EODHD price polling ───────────────────────────────────────────────────

  const fetchPrices = useCallback(async () => {
    if (allSymbols.length === 0) {
      setLoadingPrices(false);
      return;
    }
    try {
      const prices = {};
      const stockSymbols = allSymbols.filter(s => !isCryptoSymbol(s));
      const cryptoSymbols = allSymbols.filter(s => isCryptoSymbol(s));

      const [stockData, cryptoData] = await Promise.all([
        stockSymbols.length > 0 ? stockAPI.getMultipleStockPrices(stockSymbols) : {},
        cryptoSymbols.length > 0 ? stockAPI.getMultipleCryptoPrices(cryptoSymbols) : {},
      ]);

      const newPreviousCloses = {};
      Object.entries(stockData).forEach(([symbol, data]) => {
        if (data?.price) prices[symbol] = data.price;
        if (data?.previousClose) newPreviousCloses[symbol] = data.previousClose;
      });
      Object.entries(cryptoData).forEach(([symbol, data]) => {
        if (data?.price) prices[symbol] = data.price;
        if (data?.previousClose) newPreviousCloses[symbol] = data.previousClose;
      });

      if (Object.keys(newPreviousCloses).length > 0) {
        setPreviousClosePrices(prev => ({ ...prev, ...newPreviousCloses }));
      }

      // Fallback to starting prices for missing symbols
      for (const symbol of allSymbols) {
        if (!prices[symbol] && startingPrices[symbol]) {
          prices[symbol] = startingPrices[symbol];
        }
      }

      setCurrentPrices(prev => ({ ...prev, ...prices }));
      setLoadingPrices(false);
    } catch (error) {
      console.error('[AgentBattle] Error fetching prices:', error);
      setCurrentPrices(startingPrices);
      setLoadingPrices(false);
    }
  }, [allSymbols, startingPrices]);

  useEffect(() => {
    if (gatedPath) {
      // Quote integrity (gated path): the same two batch calls, the same
      // cadence — but only for an admitted battle's identified held positions,
      // never before its matching snapshot, and with no fallback to entry.
      // Each answer is applied to the identities captured at request time
      // (§4.3 rule 1); a failure leaves positions stale or unavailable.
      if (!gatedPollPlan) return undefined;
      const plan = gatedPollPlan;
      let active = true;
      const stockSymbols = plan.symbols.filter(s => !isCryptoSymbol(s));
      const cryptoSymbols = plan.symbols.filter(s => isCryptoSymbol(s));
      const run = async () => {
        // §4.3 rule 2: the two batch calls are independent requests. A kind
        // whose call rejected withholds only ITS positions (stale or
        // unavailable); the other kind's genuine answers apply as usual. Same
        // calls, same order, same cadence.
        const [stockResult, cryptoResult] = await Promise.allSettled([
          stockSymbols.length > 0 ? stockAPI.getMultipleStockPrices(stockSymbols) : {},
          cryptoSymbols.length > 0 ? stockAPI.getMultipleCryptoPrices(cryptoSymbols) : {},
        ]);
        if (!active) return;
        const answerOf = (result) => {
          if (result.status === 'fulfilled') return result.value || {};
          console.error('[AgentBattle] Error fetching prices:', result.reason);
          return null;
        };
        const stockData = answerOf(stockResult);
        const cryptoData = answerOf(cryptoResult);
        const records = { ...(stockData || {}), ...(cryptoData || {}) };
        const nowMs = Date.now();
        setQuoteBook((prev) => applyQuoteArrival(prev, plan.positions, (sym) => {
          const failed = isCryptoSymbol(sym) ? cryptoData === null : stockData === null;
          return interpretQuote(failed ? null : records[sym], { nowMs });
        }));
      };
      run();
      const interval = setInterval(run, PRICE_POLL_INTERVAL);
      return () => { active = false; clearInterval(interval); };
    }
    fetchPrices();
    const interval = setInterval(fetchPrices, PRICE_POLL_INTERVAL);
    return () => clearInterval(interval);
    // Flag-off the deps are [fetchPrices, false, null]: exactly the shipped
    // restart behaviour. Gated, only the content key restarts the poll.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatedPath ? null : fetchPrices, gatedPath, gatedPollKey]);

  // ── Price beacon: removed 2026-07-16 (founder ruling) ────────────────────
  //
  // A client-side `livePriceBeacon` write once lived here: it pushed the live
  // (websocket) prices onto the agentBattles doc so the swap cron could prefer
  // them over its ~15-min-delayed REST feed. It never worked in production — the
  // agentBattles Firestore rules allowlist (hasOnly) omitted `livePriceBeacon`,
  // so every write was permission-denied and swallowed by a .catch.
  //
  // The founder ruling (Phase 0 discovery, 2026-07-16) is to RETIRE it rather
  // than restore it. The server has no real-time price feed of its own (only the
  // delayed EODHD REST endpoint), so the only way to produce a fresh beacon is
  // either (a) trusting a client-written price that feeds a SCORED input
  // (exit/entry price -> lockedPoints), which is exactly the client-trust the
  // Firestore hardening removed — cf. `portfolio.startingPrices` staying denied —
  // or (b) net-new realtime price infrastructure. Neither is worth it for a
  // no-real-money game: uniform (delayed) REST pricing for all agents is safe,
  // consistent, and fair. Agent swaps deliberately price on the server-trusted
  // REST fallback (see agentSwapExecution.js getPrice()); the beacon is
  // intentionally never written. Fresh pricing, if the product ever justifies it,
  // is backlogged as "real-time price infrastructure".

  // ── Asset enrichment ──────────────────────────────────────────────────────

  const enrichAsset = useCallback((asset, tier, stockSide = 'agent', stockSlot = 0) => {
    if (!asset) return null;

    if (asset.isCash) return enrichCash(asset);

    const openPrice = entryPriceOf(asset, startingPrices);
    const curPrice = effectivePrices[asset.symbol] || openPrice;
    return enrichHeldPosition(asset, tier, {
      curPrice,
      previousClose: previousClosePrices[asset.symbol],
      startingPrices,
      thresholds,
      thresholdHistory: agentBattle?.thresholdHistory,
      activatedAt: agentBattle?.activatedAt,
      createdAt: agentBattle?.createdAt,
      stockBattle: agentBattle, stockSide, stockSlot,
    });
  }, [effectivePrices, startingPrices, thresholds, previousClosePrices, agentBattle]);

  // ── Enriched portfolios ───────────────────────────────────────────────────

  const legacyEnrichedPlayerPortfolio = useMemo(() => {
    // Gated: discarded just below, and read from the same sources as the
    // symbol list — so, like it, never computed there (§3.1).
    if (gatedPath) return EMPTY_ENRICHED;
    const p = playerPortfolioSource;
    if (!p) return { star: [], core: [], support: [] };
    return {
      star: (p.star || []).map((a, slot) => enrichAsset(a, 'star', 'agent', slot)),
      core: (p.core || []).map((a, slot) => enrichAsset(a, 'core', 'agent', slot)),
      support: (p.support || []).map((a, slot) => enrichAsset(a, 'support', 'agent', slot)),
    };
  }, [gatedPath, playerPortfolioSource, enrichAsset]);
  // Gated: the identified context's rows (empty until admitted); flag-off and
  // excluded: the shipped enrichment above.
  const enrichedPlayerPortfolio = gatedPath ? (gatedEnriched?.player ?? EMPTY_ENRICHED) : legacyEnrichedPlayerPortfolio;

  // A3.6 (D-97) — THE PLAYER'S BOOK, FLAT, each piece carrying the tier whose
  // row it sits in. Two consumers need exactly this: the bagger watch (which
  // iterates the CURRENT book, never the history map — a swapped-out piece
  // keeps its history entry and would otherwise announce a bagger for a piece
  // the player no longer holds) and the bubble's lookup by symbol.
  //
  // The tier travels WITH the piece because enrichAsset takes it as an argument
  // and does not return it, so `asset.tier` is whatever the persisted entry
  // happened to carry. The board knows; this keeps what the board knows.
  const playerBook = useMemo(() => {
    const out = [];
    for (const key of ['star', 'core', 'support']) {
      for (const asset of enrichedPlayerPortfolio[key] || []) {
        if (asset && asset.symbol && !asset.isCash) out.push({ asset, tier: key, symbol: asset.symbol });
      }
    }
    return out;
  }, [enrichedPlayerPortfolio]);

  const legacyEnrichedOpponentPortfolio = useMemo(() => {
    // Gated: discarded just below, as the player's is (§3.1).
    if (gatedPath) return EMPTY_ENRICHED;
    const p = opponentPortfolioSource;
    if (!p) return { star: [], core: [], support: [] };
    return {
      star: (p.star || []).map((a, slot) => enrichAsset(a, 'star', 'cpu', slot)),
      core: (p.core || []).map((a, slot) => enrichAsset(a, 'core', 'cpu', slot)),
      support: (p.support || []).map((a, slot) => enrichAsset(a, 'support', 'cpu', slot)),
    };
  }, [gatedPath, opponentPortfolioSource, enrichAsset]);
  const enrichedOpponentPortfolio = gatedPath ? (gatedEnriched?.cpu ?? EMPTY_ENRICHED) : legacyEnrichedOpponentPortfolio;

  // ── The plan at deploy (A2.1b, D-76) ──────────────────────────────────────
  // Derived ONCE from the subscribed doc: frozen at creation, so it changes
  // only when the doc's identity does. Null whenever it must not render — a
  // tournament battle's plan and the algorithmic fallback's template are
  // system strings (the gates live in selectDeployPlan.js, with the reasons).
  const deployPlan = useMemo(
    () => (controllerOn ? selectDeployPlan(agentBattle) : null),
    [controllerOn, agentBattle?.agentContext, agentBattle?.gameMode, agentBattle?.activatedAt, agentBattle?.createdAt],
  );

  // ── Known tickers for chat ticker linking ─────────────────────────────────

  // A2.3 (ruling 8, hazard 27): under the flag the roster is the battle's own
  // UNIVERSE — the book plus the three persisted bench lists — so a message
  // about a name the agent is one tick from buying is underlined and counted.
  // Flag-off it is the book alone, byte for byte: widening it would widen what
  // the shipped chat underlines, and the underline opens a research modal.
  const knownTickers = useMemo(() => {
    const tickers = new Set();
    // The BOOK, from the same source the rows render (review L1-F5 / L5-F10):
    // `selectSymbolRoster` reads `agentBattle.portfolio`, and on a document
    // that has none the board still renders from the prop fallback — so the
    // roster would have been empty while seven pieces were on screen.
    ['star', 'core', 'support'].forEach(tier => {
      (enrichedPlayerPortfolio[tier] || []).forEach(a => {
        if (a?.symbol) tickers.add(a.symbol);
      });
    });
    if (!controllerOn) return tickers;
    // …plus the three bench lists, under the flag only (hazard 27).
    for (const symbol of selectSymbolRoster(agentBattle)) tickers.add(symbol);
    return tickers;
    // Narrowed to the three subtrees `selectSymbolRoster` reads (review
    // L2-F11): `agentBattle` is a fresh object on every Firestore snapshot, so
    // depending on it rebuilt this Set — and the chat's whole timeline behind
    // it — on writes that touch nothing in the roster, on the SHIPPED path too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controllerOn, enrichedPlayerPortfolio, agentBattle?.portfolio, agentBattle?.watchlist, agentBattle?.agentContext]);

  // ── Computed scores ───────────────────────────────────────────────────────

  const sumPortfolioPoints = (portfolio) => {
    let total = 0;
    ['star', 'core', 'support'].forEach(tier => {
      (portfolio[tier] || []).forEach(a => { if (a) total += (a.points || 0); });
    });
    return total;
  };

  // Banked score = sum of locked points from closed trades. Swapped-out assets
  // keep their earned threshold bonuses here; without this the client would
  // show activeScore only and diverge from server scoreState.currentScore after
  // any agent swap.
  const bankedScore = useMemo(() => {
    return (agentBattle?.trades || []).reduce((sum, t) => {
      return sum + (Number.isFinite(t?.lockedPoints) ? t.lockedPoints : 0);
    }, 0);
  }, [agentBattle?.trades]);

  const playerTotalScore = useMemo(
    () => Math.round(sumPortfolioPoints(enrichedPlayerPortfolio) + bankedScore),
    [enrichedPlayerPortfolio, bankedScore]
  );
  const opponentTotalScore = useMemo(
    () => Math.round(sumPortfolioPoints(enrichedOpponentPortfolio)),
    [enrichedOpponentPortfolio]
  );

  // Use live score when prices loaded, fallback to cron score.
  // For completed battles, freeze on the server's final currentScore so the
  // display doesn't drift once prices reload post-market.
  const displayPlayerScore = loadingPrices
    ? (agentBattle?.scoreState?.currentScore || 0)
    : agentBattle?.status === 'completed'
      ? (agentBattle?.scoreState?.currentScore ?? playerTotalScore)
      : playerTotalScore;
  const displayOpponentScore = loadingPrices
    ? (agentBattle?.scoreState?.opponentScore || 0)
    : agentBattle?.status === 'completed'
      ? (agentBattle?.scoreState?.opponentScore ?? opponentTotalScore)
      : opponentTotalScore;

  // ── Quote integrity: the ONE selected comparison (§5.2–§5.3, C-1) ─────────
  // Selected once per render for an admitted battle and handed to every
  // comparison consumer (ArenaHeader, the legacy header, the avatar and the
  // pane). Browser totals count only when EVERY required current qualified;
  // otherwise the qualified stored pair with its actual time, else an explicit
  // unavailable object — never a default 0–0. Undefined everywhere else, which
  // each consumer reads as "exactly as shipped".
  const comparison = stockModelRoute(agentBattle).status !== 'legacy' ? wholeScoreComparison(selectComparison({ status: agentBattle?.status, complete: false, browserPair: null, scoreState: validCommittedStockScores(agentBattle) ? agentBattle.scoreState : {}, contextKey: agentBattle?.id, nowMs: Date.now() })) : admitted && gatedContextKey ? selectComparison({
    status: agentBattle?.status,
    complete: quotesComplete,
    browserPair: quotesComplete ? [playerTotalScore, opponentTotalScore] : null,
    scoreState: agentBattle?.scoreState,
    contextKey: gatedContextKey,
    nowMs: Date.now(),
  }) : undefined;
  const comparisonProp = comparison !== undefined ? { comparison } : {};

  // ── Notification dots ─────────────────────────────────────────────────────

  const hasPendingProposal = pendingProposal && !pendingProposal.resolvedAt;
  // A4 (controller flag, hazard 14 / rulings §3.9): the chat is VISIBLE when
  // the desktop column is on screen or the mobile sheet sits at half / full,
  // and never while the Game Tape covers the page. The seen-count moves in
  // this effect, keyed on the feed length and the visibility — never during
  // render. Desktop under the flag therefore never shows a dot; on mobile it
  // lives on the sheet's handle and clears when the sheet opens.
  //
  // A2.4 (D-74): the desktop can now be COLLAPSED, so "visible" is the one
  // detent question on both shells. The dot therefore lives on the desktop
  // strip while it is collapsed — the mobile rule, applied to the desktop's
  // own collapsed state — and still never shows while the column is open.
  const chatVisible = controllerOn && !gameTapeOpen && chatOpen;
  const hasGameTapeDot = (feedBookmarks?.length || 0) > 0;
  // The unread mark itself is derived BELOW, after `recordedTape` — it counts
  // what the tape renders now, and this component cannot see that list until
  // it has been built. See the block that follows it.
  //
  // Flag-off keeps the shipped render-time clear above (`:449-451`), untouched.

  // ── Turn line + landing (Phase A, controller flag) ────────────────────────
  //
  // One source: the adapter over the subscribed doc, null cache, null agent —
  // no cache read, no rules contact. `now` is the coarse clock above and
  // marketState is read once per derivation (the useCommandCenterSync idiom).
  // Null flag-off, so the header renders nothing extra.
  const turnLine = useMemo(() => {
    if (!controllerOn || !agentBattle) return null;
    return deriveTurnLine(agentBattle, now, getMarketState());
    // `now` is the memo's clock; the doc is the only other input.
  }, [controllerOn, agentBattle, now]);

  // The landing fires on the snapshot change of lastScoredAt only — never on
  // a timer, never on open. Null flag-off (the hook is inert when disabled).
  const landingKey = useLandingKey(agentBattle?.scoreState?.lastScoredAt, controllerOn, Boolean(agentBattle));
  const activeTiers = agentBattle?.gameMode === 'baggerbomb_tournament' ? FLAT6_TIERS : TIERS;
  const rowCount = activeTiers.reduce((n, t) => n + t.slots, 0);

  // ── Callbacks ─────────────────────────────────────────────────────────────

  const handleTickerTap = useCallback((symbol) => {
    setFilterTicker(prev => prev === symbol ? null : symbol);
  }, []);

  const handleChallenge = useCallback((entry) => {
    setDebateSymbol(entry.symbolOut);
    setDebateOpen(true);
  }, []);

  const handleCitationTap = useCallback((ruleId) => {
    setCitationRuleId(ruleId);
    setCitationOpen(true);
  }, []);

  // Phase 2.5 Voice Layer Rework — payload may now be a term descriptor from
  // the chat highlighter ({ type: 'term', token: 'VWAP' }) in addition to the
  // existing ticker-asset shapes from TacticalRow, TradeTickerCard, and
  // AgentChat ticker matches ({ symbol: 'NVDA' } or full asset objects).
  const handleSymbolClick = useCallback((payload) => {
    if (payload?.type === 'term') {
      setSelectedTerm(payload.token);
      return;
    }
    setResearchAsset(payload);
  }, []);

  const handlePointsClick = useCallback((asset) => {
    setBreakdownAsset(asset);
  }, []);

  // ── Quote integrity: research admission and detail containment (§7) ──────
  //
  // A held name resolves to ONE position of the identified context (row →
  // its own position; side-tagged → that side; untagged and held by both →
  // the player; CPU-only → the CPU; several same-side → withheld). A
  // qualified one opens the controlled view; anything else opens no priced
  // view — the notice instead, with no builder call and no request. A name
  // held by neither side takes the legacy builder/modal path untouched.
  const openResearchTarget = (symbol, target, payload) => {
    if (target.kind === 'held') {
      const pos = target.position;
      const token = quoteTokenOf(pos.posKey);
      if (token && quoteStateOf(pos.posKey).status === 'usable') {
        setQuoteNotice(null);
        setResearchAsset(null);
        setResearchView({ kind: 'held', posKey: pos.posKey, token, symbol: pos.symbol, ctx: gatedContextKey });
        return;
      }
      const entry = entryPriceOf(pos.asset, gatedContext.startingPrices);
      setResearchView(null);
      setResearchAsset(null);
      setQuoteNotice({
        symbol: pos.symbol,
        entryLabel: entry > 0 ? QUOTE_INTEGRITY_COPY.entry(BATTLE_VIEW_COPY.price(entry)) : null,
        ctx: gatedContextKey,
      });
      return;
    }
    if (target.kind === 'withheld') {
      setResearchView(null);
      setResearchAsset(null);
      setQuoteNotice({ symbol, entryLabel: null, ctx: gatedContextKey });
      return;
    }
    setQuoteNotice(null);
    setResearchView({ kind: 'nonheld', symbol, displayed: symbol, ctx: gatedContextKey });
    setResearchAsset(payload && typeof payload === 'object' ? payload : { symbol });
  };
  const handleGatedSymbolClick = useCallback((payload, clickSide) => {
    if (payload?.type === 'term') {
      setSelectedTerm(payload.token);
      return;
    }
    const symbol = typeof payload === 'string' ? payload : payload?.symbol;
    // A symbol is a non-empty string or nothing: a malformed one opens nothing.
    if (typeof symbol !== 'string' || !symbol || !gatedContext || !gatedContextKey) return;
    const side = clickSide?.side === 'player' || clickSide?.side === 'cpu'
      ? clickSide.side
      : (payload?.side === 'player' || payload?.side === 'cpu' ? payload.side : null);
    const target = resolveResearchTarget(symbol, gatedContext.held, { posKey: payload?.quotePosKey ?? null, side });
    openResearchTarget(symbol, target, payload);
    // openResearchTarget reads the same lineage, quotes and context.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatedContext, gatedContextKey, gatedLineage, quoteBook.quotes]);
  // The scoped navigation admission for a NON-held view (§7.2 item 2): an
  // unheld → unheld step stays legacy; a held name goes through rule 1 first.
  const handleNavigateAdmission = useCallback((symbol) => {
    if (!gatedContext || !gatedContextKey || typeof symbol !== 'string') return false;
    const target = resolveResearchTarget(symbol, gatedContext.held, {});
    if (target.kind === 'non-held') {
      setResearchView((v) => (v && v.kind === 'nonheld' ? { ...v, displayed: symbol } : v));
      return true;
    }
    openResearchTarget(symbol, target, { symbol });
    return false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gatedContext, gatedContextKey, gatedLineage, quoteBook.quotes]);
  const closeGatedResearch = useCallback(() => {
    setResearchView(null);
    setResearchAsset(null);
  }, []);
  const handleGatedPointsClick = useCallback((asset) => {
    if (!asset || asset.quoteAvailability || !asset.quotePosKey || !asset.quoteToken) return;
    setBreakdownSel({ posKey: asset.quotePosKey, token: asset.quoteToken });
  }, []);

  // ── Why? (Phase A, controller flag) ───────────────────────────────────────
  // A tap on the LEFT side of a row toggles that row's panel; the score header
  // toggles the book's. The one door prefills the composer with a string the
  // user edits and sends through the shipped chat path (C2) — in the tabbed
  // layout that means switching to the chat tab, where AgentChat mounts and
  // consumes the prefill once.
  const handleWhyToggle = useCallback((rowKey, asset) => {
    if (!asset?.symbol) return;
    // Toggle on the row AND its symbol: after a swap replaced the open row's
    // piece, the first tap on the new piece opens it (review finding F5).
    // Gated rows also carry their position identity, so the open panel is
    // bound to that position generation (absent flag-off: the shipped shape).
    setWhyOpen(prev => (
      prev?.key === rowKey && prev.symbol === asset.symbol
        ? null
        : { key: rowKey, symbol: asset.symbol, ...(asset.quoteToken ? { token: asset.quoteToken } : {}) }
    ));
  }, []);
  // D-89: the panel's open COUNT, not just its open state. The panel's
  // collapsed/expanded state is local to it and is meant to reset on every
  // open — but it lives inside `AnimatePresence` with a 300 ms exit, so a
  // re-open inside that window reconciled onto the exiting fiber and kept the
  // state (review L2-F5). A double-tap on the header, or a close followed by a
  // second thought, re-opened the panel with the whole paragraph, the deploy
  // brief and the follow-up door — the "a glance is also a decision" state the
  // ruling exists to prevent. The count is the panel's React key, so every
  // open is a fresh fiber and "starts collapsed" is true by construction
  // rather than by timing.
  const [bookOpenCount, setBookOpenCount] = useState(0);
  const handleBookWhyToggle = useCallback(() => setBookWhyOpen((open) => {
    if (!open) setBookOpenCount((n) => n + 1);
    return !open;
  }), []);
  // D-89 — the book panel's close. It closes the panel AND hands focus back to
  // the score header, which is the control that owns its `aria-expanded`: a
  // disclosure that leaves focus on a region it has just unmounted drops a
  // keyboard reader to `document.body`. Queried rather than held in a ref for
  // the same reason the panel's own landing was: the header renders in a
  // sibling component, and one attribute is a smaller seam than a ref threaded
  // through it.
  const handleCloseBookWhy = useCallback(() => {
    setBookWhyOpen(false);
    if (typeof document === 'undefined') return;
    document.querySelector('[data-why-book-toggle]')?.focus?.();
  }, []);

  // `Read the full check` on a row (D-89). It used to open the BOOK panel
  // above the board and move focus to its heading (A2.1 / A2.3 ruling 4).
  //
  // What was wrong with that: the panel opens ABOVE THE BOARD, so a reader on a
  // low row was thrown to the top of the page to read one paragraph, with no
  // way back to where they were and the board they were reading now off the
  // screen. The check's own CARD is where the check already lives, between the
  // checks either side of it, and a reader who arrives there can keep going.
  //
  // (An earlier draft of this comment also said the panel might be showing a
  // DIFFERENT check from the row's extract. It cannot: both read
  // `latestDecision` — see the two `selectWhyState(latestDecision, …)` call
  // sites below — so they are always the same tick, and only the extract
  // differs. Corrected rather than left standing.)
  //
  // The door now opens THE CHECK'S OWN CARD in the conversation — where the
  // check sits between the checks either side of it, and where the reader can
  // keep going. The card is named by `checkEntryId`, the builder's own rule,
  // so the screen cannot ask for an id the tape does not stamp.
  //
  // The nonce re-fires the landing when the same card is asked for twice,
  // exactly as the old tick did for the panel.
  //
  // The nonce is a COUNTER, not `Date.now()`: two taps inside the same
  // millisecond — or under a pinned clock, which is how this screen is tested
  // — produce the same stamp, and an unchanged nonce is an effect that does
  // not re-run. The old book-panel tick was a counter for exactly this reason.
  const [openCheck, setOpenCheck] = useState(null);
  const handleReadFullCheck = useCallback(() => {
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    const id = checkEntryId(latestDecisionRef.current);
    if (!id) return;
    setOpenCheck((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    // …AND THE SCOPE COMES OFF (review L2-F3 / L5-F3). `scopeTape` runs before
    // the pin and filters a check by whether its FIRST SENTENCE names the
    // piece, while this door's own gate asks whether the check has words at
    // all — two different questions, so a scoped stream routinely does not
    // contain the check the door is pointing at. The door then did nothing
    // whatsoever: no card, no scroll, no focus, and on the phone the sheet
    // still swallowed the screen to show a filtered tape with no target in it.
    // Both doors live in the same panel, one under the other, so this is two
    // taps apart rather than an edge case.
    //
    // Clearing is the honest resolution: the player has just asked for one
    // specific check, and a filter that hides it is in the way of the thing
    // they asked for. The chip is gone, so nothing on screen claims a filter
    // that is not applied.
    setScopeSymbol(null);
    // The conversation has to be OPEN, and at FULL rather than half: the card
    // may be far up a long tape and the reader was promised the whole check.
    // One call for both shells — since ruling 7 the detent is one thing, and
    // FULL is an open detent on the desktop too, which renders the column.
    // Under the pane, "at FULL" has no meaning: the pane is open or it is not,
    // and Chat is the section this door names. The landing on the card is the
    // chat's own (`openCheck`), unchanged on both paths.
    if (paneOn) pane.openPane(PANE_SECTION.CHAT, invoker);
    else sheet.setDetent(SHEET_DETENT.FULL, invoker);
  }, [paneOn, pane.openPane, sheet.setDetent]);
  const handleAskFollowUp = useCallback((symbol) => {
    // The invoking control, captured synchronously so the mobile sheet can
    // hand focus back to it on collapse (A4).
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    setComposerPrefill({
      text: symbol ? BATTLE_VIEW_COPY.followUpPrefill(symbol) : '',
      nonce: Date.now(),
    });
    // No tab change — there is no tab bar under the flag. The question is the
    // DETENT's, not the breakpoint's (review RA-F3): this read `!isDesktop`
    // and its comment said "the chat column is always on screen", which A2.4
    // made false — a collapsed desktop dropped the player into a prefilled
    // composer with the conversation still folded behind `display: none`,
    // through a door the seed calls "a door into the conversation". Its twin,
    // the scope door, was corrected for exactly this at review L2-F2; leaving
    // this one on the old rule was the inconsistency that fix meant to close.
    // Open, then let the chat's prefill effect focus the textarea inside it
    // (F13's draft rule stands, on both shells).
    if (paneOn) pane.openPane(PANE_SECTION.CHAT, invoker);
    else if (!chatOpen) sheet.open(invoker);
  }, [paneOn, pane.openPane, chatOpen, sheet.open]);
  const handleComposerPrefillConsumed = useCallback(() => setComposerPrefill(null), []);

  // ── Show it (Phase C §1 / §2) ─────────────────────────────────────────────
  //
  // The door calls the deterministic route with the piece's symbol and renders
  // NOTHING from the response: the card is the `research` exchange the route
  // writes, and it arrives through the same battle subscription every other
  // card does. No optimistic count is kept — the door's number is derived from
  // the subscribed doc below, so a route that failed leaves it where it was and
  // the route stays the authority under a race (Sol C-2).
  // ONE TAP AT A TIME (review C-3 / F-2). Without a guard, a second tap during
  // the route's own 2-15 s window passed the door's `disabled` check — which can
  // only move once Firestore delivers the write — and spent a SECOND of the three
  // scarce reads on a duplicate card, with nothing on screen to say a request was
  // out. The ref stops the re-entry; the state gives the doors the affordance,
  // through the `disabled` contract they already carry for the exhausted state.
  //
  // AND A FAILURE IS SAID OUT LOUD, at the door that was tapped. The doors
  // render from the subscribed doc, so a failed tap moved nothing: the count
  // stayed put, no card arrived, and the only signal was a button that did
  // nothing — which is indistinguishable from a broken one, the same reading
  // review F-8 removed from the exhausted state. `researchError` holds
  // `{ symbol, answered }` (never a boolean): the failure belongs to the name
  // it was about, so a failure on MPC says nothing on SLB's panel.
  //
  // `attested` IS THE WHOLE HONESTY GATE, and it is a fact the ROUTE reports,
  // not one this screen infers — the copy layer turns it into a sentence
  // (decisionRecord.js `researchFailureLine`, the shape `filingFailureLine`
  // uses for the same reason). It is TRUE only when the response body carries
  // `noCardWritten`, which only the route's pre-transaction refusals do.
  //
  // IT USED TO BE `!res.ok`, AND THAT WAS WRONG (§2 review, A1). A non-2xx can
  // reach this client with a card already on the document — a retried
  // transaction whose first commit landed, a throw after the commit answered
  // 500, a platform 504 the route never authored. None of those carries the
  // field, so all three now take the claimless line, and so does a request
  // that never came back at all. The no-user branch is unattested for the same
  // reason it reports at all: nothing was sent, so nothing came back.
  //
  // CLEARED BY THE NEXT TAP — the tap is the retry, so the line is stale the
  // moment another one starts — AND BY THE RECORD ITSELF, below.
  const showItInFlight = useRef(false);
  const [researchPending, setResearchPending] = useState(false);
  const [researchError, setResearchError] = useState(null);
  const handleShowIt = useCallback(async (symbol) => {
    const wanted = typeof symbol === 'string' ? symbol.trim() : '';
    if (!wanted || showItInFlight.current || !agentBattle?.id || !agentBattle?.agentId) return;
    showItInFlight.current = true;
    setResearchPending(true);
    setResearchError(null);
    try {
      const user = getAuth().currentUser;
      if (!user) {
        setResearchError({ symbol: wanted, attested: false });
        return;
      }
      const idToken = await user.getIdToken();
      const res = await fetch('/api/agent/research', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${idToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: agentBattle.agentId, battleId: agentBattle.id, symbol: wanted }),
      });
      if (!res.ok) {
        // The BODY decides, never the status: a parse that fails, a body with
        // no field, a platform response with no body of ours — all unattested.
        const failure = await res.json().catch(() => null);
        setResearchError({ symbol: wanted, attested: failure?.noCardWritten === true });
      }
    } catch {
      // The card comes from the subscribed doc, and this tap has no answer at
      // all — so the door says the read did not come back and stops there.
      setResearchError({ symbol: wanted, attested: false });
    }
    finally {
      showItInFlight.current = false;
      setResearchPending(false);
    }
  }, [agentBattle?.id, agentBattle?.agentId]);

  // The cap's count, from the ONE display function (D-122) over the subscribed
  // doc — the same count the route re-reads inside its transaction.
  // GATED, like every other Phase C line in this file (review D-3): an O(n) scan
  // per render of a screen that re-renders on price ticks, for a number no door
  // reads while the flag is dark.
  const researchUsed = showItOn ? countResearchUsed(agentBattle?.chatExchanges) : 0;

  // AND THE RECORD CLEARS IT (§2 review, A4/B8). A failure line is a claim
  // about ONE tap, and the subscribed doc is the only thing that can refute it:
  // when the research count moves, a card landed, and both sentences are then
  // false — `no use spent` beside a door that has advanced, or `didn't come
  // back` beside the card that did. The count moving is exactly that signal, so
  // it retires the line. A battle change retires it for the plainer reason that
  // it belongs to a different game.
  //
  // Setting the error cannot re-trigger this: `researchUsed` is derived from
  // the subscribed document and no local state feeds it.
  useEffect(() => {
    setResearchError(null);
  }, [researchUsed, agentBattle?.id]);

  // The landing for the door above now lives in the CHAT (D-89), beside the
  // card it lands on — `AgentChat`'s `openCheck` layout effect. It has to: the
  // card may be inside a fold on the render that requests it, so the scroll
  // can only run after the list has committed with that fold opened, and this
  // component never sees the list.
  //
  // What used to be here — a scroll to `#why-book-heading` and a focus on it —
  // went with the retarget. The book panel is still reachable (the score
  // header opens it) and now opens collapsed, so there is nothing above the
  // board to bring into view.

  // A2.3: the second door. Scope is DISPLAY FILTERING — nothing is sent — and
  // the composer prefill is the existing one, so the door reads the
  // conversation and the follow-up door still writes to it. Mobile opens the
  // sheet to at least half (the same rule the follow-up door uses), because a
  // filtered stream behind a peek strip is a filter nobody can see.
  const handleScopeToPiece = useCallback((symbol, count) => {
    if (!symbol) return;
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    // ZERO OPENS THE WHOLE TAPE (seed §A2.3, review L1-F3 / L2-F3 / L5-F5).
    // `In the chat · 0` is a true thing to say about a piece, and the ruling
    // says the tap opens the UNSCOPED tape at the piece's prefill. Scoping to
    // an empty filter instead dropped the chat through to its EmptyState —
    // the fresh-battle onboarding copy — on a battle with a conversation.
    setScopeSymbol(count > 0 ? symbol : null);
    setComposerPrefill({ text: BATTLE_VIEW_COPY.followUpPrefill(symbol), nonce: Date.now() });
    // …and the chat has to be ON SCREEN for a filter to mean anything
    // (review L2-F2): since A2.4 the DESKTOP can be collapsed too, so the
    // question is the detent's, not the breakpoint's.
    if (paneOn) pane.openPane(PANE_SECTION.CHAT, invoker);
    else if (!chatOpen) sheet.open(invoker);
  }, [paneOn, pane.openPane, chatOpen, sheet.open]);
  const handleClearScope = useCallback(() => setScopeSymbol(null), []);

  // A2.3 (review L2-F7): the scope clears itself when its piece leaves the
  // battle's universe — the agent swapped it out, or the doc changed under
  // the player. A chip naming a piece the battle no longer has filters a
  // stream nobody can get back to except by tapping it.
  useEffect(() => {
    if (!scopeSymbol) return;
    if (!knownTickers.has(scopeSymbol)) setScopeSymbol(null);
  }, [scopeSymbol, knownTickers]);

  // A2.4 (D-74): the desktop's two states, through the SAME detent the mobile
  // sheet uses. Expanding opens at HALF rather than FULL so a crossing to the
  // phone lands on half, which is the ruled behaviour; the choice lives in
  // the hook's state for the session and is never stored.
  //
  // FOCUS GOES TO THE CONTROL THAT REPLACES THE ONE THAT VANISHED (review
  // L2-F4). Each control lives inside the chrome the other renders, so a
  // keyboard user who collapsed the chat was dropped to `document.body` and
  // their next Tab restarted at the top of the document. The mobile sheet has
  // had a return-focus contract for this transition since A4 (review CR4);
  // this is the desktop's.
  const handleExpandChat = useCallback(() => {
    if (paneOn) {
      // The avatar and its bubble are the pane's doors. The invoker is captured
      // here so the pane can hand focus back to the mark it came from.
      const invoker = typeof document !== 'undefined' ? document.activeElement : null;
      // No section named: this is the EXPAND case, and the pane restores what
      // was last shown (D-93).
      pane.openPane(null, invoker);
      return;
    }
    sheet.open(null);
    setPendingChatFocus('collapse');
  }, [paneOn, pane.openPane, sheet.open]);
  // The bubble's door: the conversation, at the stream the bubble is quoting.
  const handleOpenPaneOnChat = useCallback(() => {
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    pane.openPane(PANE_SECTION.CHAT, invoker);
  }, [pane.openPane]);
  const handleCollapseChat = useCallback(() => {
    if (paneOn) {
      pane.close();
      // The A2.4 rule (review L2-F4), which the first draft skipped on this
      // path: each control lives inside the chrome the other renders, so a
      // keyboard user who collapses must be handed the control that replaces
      // the one that just vanished — here, the mark coming back onto the board.
      setPendingChatFocus('mark');
      return;
    }
    sheet.collapse();
    setPendingChatFocus('expand');
  }, [paneOn, pane.close, sheet.collapse]);
  useEffect(() => {
    if (!pendingChatFocus) return;
    // 'mark' is the pane's own case, on BOTH shells: collapsing on desktop and
    // closing on the phone both put the mark back on the board, and that is
    // where the player's place now is.
    const target = pendingChatFocus === 'mark'
      ? characterMarkRef.current
      : (pendingChatFocus === 'expand' ? expandControlRef.current : collapseControlRef.current);
    target?.focus?.();
    setPendingChatFocus(null);
  }, [pendingChatFocus]);

  // Game Tape (A4, rulings §2.5): one header link renders the shipped view
  // full-screen over the page, with a way back. Focus goes to the way back on
  // open and returns to the link on close. The chat stays mounted beneath
  // (its draft survives); the page beneath is hidden from pointer, keyboard
  // and assistive tech while the tape is up.
  const openGameTape = useCallback(() => {
    gameTapeReturnRef.current = typeof document !== 'undefined' ? document.activeElement : null;
    setGameTapeOpen(true);
  }, []);
  const closeGameTape = useCallback(() => setGameTapeOpen(false), []);
  useEffect(() => {
    if (!controllerOn) return;
    if (gameTapeOpen) {
      gameTapeWasOpenRef.current = true;
      gameTapeBackRef.current?.focus?.();
      // The page beneath must not scroll under the tape (review L2-F10):
      // lock the document while it is up, restore on close or unmount.
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = previousOverflow; };
    }
    // Only after a CLOSE — never on mount (review CR6: the mount pass must
    // not steal focus to the link). Back to the control that opened the tape,
    // or to the link itself when the pointer left nothing focused (Safari
    // does not focus a clicked button).
    if (!gameTapeWasOpenRef.current) return;
    gameTapeWasOpenRef.current = false;
    const back = gameTapeReturnRef.current;
    gameTapeReturnRef.current = null;
    const usable = back && back !== document.body && back.isConnected && typeof back.focus === 'function';
    if (usable) back.focus();
    else gameTapeLinkRef.current?.focus?.();
  }, [controllerOn, gameTapeOpen]);
  const lastScoredAt = agentBattle?.scoreState?.lastScoredAt ?? null;
  const latestDecision = turnLine?.decision ?? null;
  // Intraday Data Build 1 (contract §8.1 / §9.1): the ONE `get` of the
  // diagnostic view beside the latest decided check, made when a row's Why?
  // panel is open and the entry points at its own view. Flag-gated inside the
  // hook; null flag-off, on the book panel, and for every check without a view.
  const intradayView = useIntradayView({ open: Boolean(whyOpen), battleId: agentBattle?.id ?? null, evaluation: latestDecision });
  useEffect(() => { latestDecisionRef.current = latestDecision; }, [latestDecision]);

  // ── Receipts + This turn (Phase A, controller flag) ───────────────────────
  // Pure, from the subscribed doc; the chat and the strip only render what
  // they are handed. Null flag-off, so AgentChat keeps its shipped card.
  // Phase B (seed §1): the receipt gains the record's Heard stamp for its own
  // thread, so the card and the strip read ONE object. Presence-gated, never
  // flag-gated (D-113) — with no stamped entry `heard` is null on every
  // receipt and both surfaces render exactly what they render today.
  const receipts = useMemo(() => {
    if (!controllerOn || !agentBattle) return null;
    // Cockpit Build 2a (review L3-9): from the UNGATED exchanges — a chat
    // directive a cockpit filing replaced reads "Replaced" whether or not the
    // filing itself is shown (the gate hides cards, never facts). The same
    // array whenever there is no cockpit filing.
    const base = deriveReceipts(recordChatExchanges, agentBattle.directive ?? null, agentBattle.status ?? null);
    const heardByThread = deriveHeard(agentBattle.evaluations);
    for (const threadId of Object.keys(base)) {
      base[threadId] = { ...base[threadId], heard: heardByThread[threadId] ?? null };
    }
    return base;
  }, [controllerOn, agentBattle, recordChatExchanges]);
  // ── The tape (A2.2, D-72) ─────────────────────────────────────────────────
  // Built ONCE here, from the subscribed doc, and passed down: the chat merges
  // it into the one timeline it already sorts. No second list, and the screen
  // stays the only place that reads the document (rulings §3.3).
  const tapeEntries = useMemo(() => (controllerOn ? buildTape({
    trades: agentBattle?.trades,
    statusFeed: agentBattle?.statusFeed,
    evaluations: agentBattle?.evaluations,
    receipts,
    // Cockpit Build 2a: the same mode gate as the chat (the same array when
    // there is no cockpit filing), so the tape and the receipts read one list.
    chatExchanges: gateCockpitFilings(agentBattle?.chatExchanges, cockpitOn),
  }) : null), [
    controllerOn,
    agentBattle?.trades,
    agentBattle?.statusFeed,
    agentBattle?.evaluations,
    agentBattle?.chatExchanges,
    cockpitOn,
    receipts,
  ]);

  // A2.3: the merged, UNFOLDED stream over the persisted record — messages
  // (the chat's own derivation, so the count and the bubbles are one list) plus
  // the tape's cards, one concat and one sort exactly as the chat merges them.
  // Null flag-off, so nothing here runs on the shipped path.
  const recordedTape = useMemo(() => (controllerOn
    ? mergeRecordedTape(deriveChatMessages(chatExchanges), tapeEntries)
    : null), [controllerOn, chatExchanges, tapeEntries]);

  // `In the chat · {n}` for the OPEN row's piece — the length of the list the
  // door opens, computed with the same function the chat filters with
  // (BUILD_RULES §9). Only the open row needs it, so a board of seven pieces
  // costs one scan, not seven.
  const openWhySymbol = whyOpen?.symbol ?? null;
  const mentionCount = useMemo(() => (controllerOn && openWhySymbol
    ? countMentions(recordedTape, openWhySymbol, knownTickers)
    : null), [controllerOn, openWhySymbol, recordedTape, knownTickers]);

  // A2.4 (D-74): the newest tape entry as one line, folded exactly as the
  // stream is, so the strip and the stream cannot name one moment two ways.
  // Null flag-off and on an empty tape.
  const peekLine = useMemo(
    () => (controllerOn ? derivePeekLine(recordedTape, openCheck?.id ?? null) : null),
    [controllerOn, recordedTape, openCheck?.id],
  );

  // A3.3 (D-92): the bench roster and what the DECIDER said about each name at
  // the last check that carries words. Pure, off the subscribed doc; null
  // unless the pane is on.
  //
  // IT LIVES HERE, ABOVE THE `loading` EARLY RETURN, and that is not a style
  // choice. A3.3 first placed it below, next to the pane element it feeds —
  // which made it a CONDITIONAL HOOK (hazard 44). Every real mount renders
  // loading (battle null) and then loaded on the SAME fiber, so the second
  // render called one more hook than the first and React threw "Rendered more
  // hooks than during the previous render" — on the pane-OFF path too, which is
  // the shipped configuration. Nothing caught it: no suite renders the loading
  // state, the goldens are single-pass renderToString, and `vite build` does not
  // run the lint rule that names it. Review lens 2 did.
  const benchState = useMemo(
    () => (paneOn ? selectBench(agentBattle) : null),
    [paneOn, agentBattle],
  );

  // A3.1 (D-98): the character's one line — the newest tape entry the CHARACTER
  // said, as a kind eyebrow and a line, both taken whole from the helpers the
  // stream renders. Same list AND the same fold, with the same pin, as the peek
  // line above, so the bubble and the stream cannot name one moment two ways
  // (§9; the fold was missing until the review — lens 1 F1). Null unless the
  // pane is on.
  const tapeBubble = useMemo(
    () => (paneOn ? deriveBubble(recordedTape, openCheck?.id ?? null) : null),
    [paneOn, recordedTape, openCheck?.id],
  );

  // ── The bagger moment (A3.6, D-97) ────────────────────────────────────────
  //
  // Watches the PERSISTED peak per held piece and announces a crossing once.
  // The pure comparison and the reasons are in deriveBaggerMoment.js; the two
  // lifetimes are in the hook. Disabled pane-off, and seeded — never fired — on
  // the first snapshot.
  const baggerMoment = useBaggerMoment(paneOn, agentBattle, playerBook, { paneOpen: pane.open });

  /**
   * The row's `Bagger hit · +{pts} banked`, for one piece.
   *
   * A FACT, NOT AN EVENT: it asks the persisted peak, not the moment, so it is
   * there for a player who opens the app an hour after the crossing — which is
   * what `banked` promises. The row's live-merged badge is untouched (ruling 7):
   * the badge may light a tick early from a websocket price, this line waits for
   * the record.
   *
   * THE NUMBER IS THE BADGE'S OWN BONUS — `THRESHOLD_POINTS.bagger`, the entry
   * the scorer sums for this crossing (agentScoring.js:95-97, called at :286),
   * read from the canonical table rather than written as a literal here (the
   * scoring-copy lesson, BUILD_RULES §4; the same reading as the breakdown
   * popover's `baggerBombPoints` below). It replaced the conviction tier
   * multiplier on Sep 7, 2026: the bonus is FLAT — the tier scales `basePoints`
   * only (agentScoring.js:267-270) — so `{mult}×` named a number this row never
   * banked (ruling 8 corrected; PHASE_A3_RULINGS_AND_AMENDMENTS_V1.md §2
   * ruling 8).
   *
   * SO THE TIER NO LONGER REACHES THIS LINE, and no longer gates it: the
   * persisted crossing is the whole condition, and a piece whose `baseATR` or
   * tier is unreadable still banked the same +15. Those two are the BUBBLE's
   * numbers (`baggerMomentFacts`), and it still refuses without them.
   *
   * A SHORT still says nothing. Its bagger is a price DECREASE, so the persisted
   * peak this reads is the wrong direction for it, and no persisted short exists
   * to check that against — the sibling refuses for the same reason
   * (deriveBaggerMoment.js's `baggerMomentFacts`). The agent layer is long-only
   * in V1 (BUILD_RULES §7), so this is latent; silence is the honest answer
   * until a short reaches here.
   */
  const baggerFooterFor = (asset) => {
    if (!paneOn || !asset || asset.isCash || !asset.symbol) return null;
    if (asset.direction === 'short') return null;
    if (persistedMaxMultiplier(agentBattle, asset.symbol) < BAGGER_LINE) return null;
    return BATTLE_VIEW_COPY.baggerFooter(THRESHOLD_POINTS.bagger);
  };

  // THE BUBBLE'S SECOND SOURCE (handover §7). `Bagger · {sym} hit {pct}` is not
  // a tape entry and carries no unread count, so it cannot come from
  // deriveBubble — it is keyed on the persisted crossing instead, and it is
  // `standalone` because there is no count to gate it on. It takes precedence
  // over the tape's line while it stands: a bagger is the loudest thing that can
  // happen to a piece, and the tape's line will still be there behind it.
  const momentBubble = useMemo(() => {
    if (!paneOn || !baggerMoment.bubbleSymbol) return null;
    const held = playerBook.find((p) => p.symbol === baggerMoment.bubbleSymbol);
    const facts = held ? baggerMomentFacts(held.asset, held.tier) : null;
    const line = facts ? BATTLE_VIEW_COPY.baggerBubble(baggerMoment.bubbleSymbol, facts.pct) : null;
    // No line means a missing baseATR or tier — say nothing rather than guess.
    if (!line) return null;
    // ONE CONSTRUCTION SITE for a bubble (hazard 43). Built inline here, this
    // object silently lacked `eyebrowColor` and the eyebrow rendered in the
    // button's UA foreground on a near-black bubble — see deriveBubble's note.
    return baggerBubble(baggerMoment.bubbleSymbol, line, BATTLE_VIEW_COPY.baggerEyebrow, baggerMoment.seq);
  }, [paneOn, baggerMoment.bubbleSymbol, baggerMoment.seq, playerBook]);

  const paneBubble = momentBubble || tapeBubble;

  // ── The unread mark (A4, hazard 14; re-sourced flip-prep item 4) ──────────
  //
  // IT COUNTS WHAT THE TAPE RENDERS. Under the flag the raw `statusFeed` no
  // longer feeds the stream — `tapeEntries` replaced it (D-72) — so keying the
  // mark on the feed promised "new activity" for events the tape does not show.
  //
  // The claim is STRONGER than the one first written here, which named "six
  // feed actions ruling 9 lists" and put `guardrail_forced_swap` among them
  // (review L5-F9: that one is hazard 25's, not ruling 9's). The accurate
  // statement is simpler and larger: `api/` writes about thirty distinct
  // `action` values and `buildTape` produces an entry from NONE of them — the
  // feed is read by `joinFeedEntry`, for the `↳ from directive` echo on a
  // trade card, and by `buildDeferredEntries` for the one feed entry that is a
  // tape record of its own: the eval cron's `check_deferred` beat, which
  // carries a `kind` and no `action`, and which this mark therefore counts
  // because the tape renders it. Ruling 9's list (`first_message`, `eval_degraded`,
  // `guardrail_block`, `watchlist_refresh`, the narration twin, a `hold` with
  // a status line) is a sample of that, not the boundary.
  //
  // `guardrail_forced_swap` is still the sharpest illustration, on hazard 25's
  // authority rather than ruling 9's: a forced swap that did not execute gets
  // no card at all, so the dot lit for precisely the event the tape is
  // forbidden to show. The player expanded, found nothing, and it cleared.
  //
  // The source is `recordedTape` — messages (directive cards ride on them) plus
  // the tape's check and trade cards, the same merged list `In the chat · n`
  // counts and the peek line reads (BUILD_RULES §9). Not the FOLDED stream:
  // three quiet checks arriving is three new things whether the display shows
  // them as three cards or one line.
  //
  // THE A4 RULES THAT STILL APPLY, kept:
  //   · a fresh mount treats everything as unseen — the mark starts at zero,
  //     so arriving at a battle with a conversation you have not read lights
  //     the dot, which is what the dot is for;
  //   · the mark is the count AND the newest entry's stamp, so a cap roll
  //     still lights: the server caps what it stores and other writers push
  //     past the cap between ticks, so a length alone plateaus and can even
  //     shrink while entries keep arriving (A2 review, refuter A on L2-F8).
  //     The tape has its own version of the same hazard — a fold makes the
  //     rendered length SHRINK while activity arrives — which is why the
  //     stamp is not optional here either;
  //   · the mark moves in an EFFECT, never during render (rulings §3.9), and
  //     only while the chat is visible.
  // Cockpit Build 2a (review L3-1): the chain counts over the tape WITHOUT the
  // player's own cockpit answers (`_fromCockpit` filings) — they are the
  // player's words (the Sep 4 ruling below), and they enter the tape all at
  // once when the battle turns cockpit-on. With none in the list — every
  // battle with the flag off — this is the same array.
  const unreadTape = useMemo(() => (Array.isArray(recordedTape) && recordedTape.some((e) => e?._fromCockpit === true)
    ? recordedTape.filter((e) => e?._fromCockpit !== true)
    : recordedTape), [recordedTape]);
  const tapeCount = Array.isArray(unreadTape) ? unreadTape.length : 0;
  // …and NaN IS NOT A STAMP (review L4-F8). The `feedStampOf` helper this
  // replaced carried `Number.isNaN(ms) ? null : ms`, and the guard did not
  // survive the re-source. It matters more here than it did there: `NaN != null`
  // is true and `NaN !== NaN` is true, so an unparseable tail stamp would light
  // an unread dot that can never clear. `mergeRecordedTape` and
  // `deriveChatMessages` both normalise away from NaN today, so this is latent
  // rather than live.
  //
  // AND NO TEST HOLDS IT, deliberately said out loud: those two normalisers
  // make the state unreachable from this screen, so no fixture can produce it
  // and a mutation removing this guard survives (verified). It is
  // defence-in-depth against a future third writer into `recordedTape`, not a
  // guarded conjunct — §2's "a conjunct that cannot fail is not a guard" is
  // about claims a test pretends to make, and this comment is the claim.
  const newestTapeStamp = (() => {
    if (tapeCount === 0) return null;
    const ms = unreadTape[tapeCount - 1]?.timestamp?.getTime?.();
    return typeof ms === 'number' && Number.isFinite(ms) ? ms : null;
  })();
  // Cockpit Build 2a (review L4-2): while the cockpit status is still being
  // asked, the first paint is the off layout — the chat is up only until the
  // answer may replace it with Cockpit — so nothing is marked seen yet. With
  // the flag off nothing is ever pending: the shipped effect.
  const cockpitStatusPending = cockpitStatus.pending;
  useEffect(() => {
    if (!chatVisible || cockpitStatusPending) return;
    setSeenFeed({ length: tapeCount, stamp: newestTapeStamp });
  }, [chatVisible, tapeCount, newestTapeStamp, cockpitStatusPending]);
  const hasNewFeedEntries = controllerOn
    ? (tapeCount > seenFeed.length
      || (seenFeed.stamp != null && newestTapeStamp != null && newestTapeStamp !== seenFeed.stamp))
    : statusFeed.length > lastSeenFeedLengthRef.current;
  // A3.1: the avatar's badge counts unseen tape entries, never the raw feed
  // (D-88). The stamp rule above still decides WHETHER anything is unread — a
  // cap roll can leave the length flat while entries arrive.
  //
  // IT NEVER COUNTS THE PLAYER'S OWN WORDS (founder ruling Sep 4, on the
  // review's open question 5). `deriveChatMessages` writes an exchange WHOLE —
  // the player's half and the character's answer arrive together — so one reply
  // landing while the pane sat on Bench read `2 new` for one event. The count is
  // now the agent halves and the records among the new entries; the player's
  // half is a tape entry and is never a thing to catch up on.
  const paneUnread = (() => {
    if (!paneOn || !hasNewFeedEntries) return 0;
    const list = Array.isArray(unreadTape) ? unreadTape : [];
    const tail = list.slice(Math.max(0, Math.min(seenFeed.length, list.length)));
    // The cap-roll case: the STAMP is what detected the arrival and the tail is
    // empty, so one is the honest floor. Everywhere else the filtered count is
    // the truth, including a legitimate zero.
    if (tail.length === 0) return 1;
    return tail.filter((entry) => entry?.role !== 'user').length;
  })();
  const hasCommandDot = hasPendingProposal || hasNewFeedEntries;
  const commandDotColor = hasPendingProposal ? '#f59e0b' : '#5eead4';

  // Cockpit Build 2a — the strip's slot, the mode gate's other half: a
  // CALL-FAMILY slot is inactive at every reader below `on`
  // (directiveUtils.isDirectiveActive), so it is not shown as queued unless the
  // battle is cockpit-on — and then only while it is LIVE, by the very
  // predicate the tile's "Filed · not yet heard" reads (cockpitModel
  // liveCallSlotOf, on the feed's own clock and kill log; BUILD_RULES §9): an
  // expired slot the sweep has not retired yet, or a killed one, is not
  // outstanding for the next check (polish review P1-4). Every other
  // directive passes through unchanged.
  const thisTurnDirective = agentBattle?.directive?.family !== 'call'
    ? (agentBattle?.directive ?? null)
    : (cockpitOn
      ? liveCallSlotOf({
        directive: agentBattle.directive,
        nowMs: now instanceof Date ? now.getTime() : Date.now(),
        controlEpochLog: agentBattle.controlEpochLog ?? null,
        suppressed: ARCHETYPE_INTEGRITY_MODE !== 'enforce',
      })
      : null);
  // Cockpit Build 2b (spec §5.7, §5.9; flag on): the bench sheet's opening —
  // `{ callId, step, cardKey }` from a card's "Browse the bench →", or
  // `{ callId: null }` from the Research pill (browse) — and what it filed.
  // Declared here, before THIS TURN, because the pill opens it. Client state only.
  const cockpit2b = Boolean(cockpitOn && isCockpit2bOn());
  const [cockpitBench, setCockpitBench] = useState(null);
  const [cockpitBenchSort, setCockpitBenchSort] = useState('rank');
  const [cockpitBenchFiled, setCockpitBenchFiled] = useState(null);
  // A refused pick's line, shown ON the sheet (review CB4-11, CB6-7).
  const [cockpitBenchRefusal, setCockpitBenchRefusal] = useState(null);
  const openCockpitBenchBrowse = useCallback(() => {
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    setCockpitBenchFiled(null);
    setCockpitBenchRefusal(null);
    // Rank is the sheet's default at every opening (§5.7; review CB4-13).
    setCockpitBenchSort('rank');
    setCockpitBench({ callId: null, step: null, cardKey: null });
    // On desktop the sheet is a panel within the pane's Cockpit tab: open it there.
    if (isDesktop) pane.openPane(PANE_SECTION.COCKPIT, invoker);
  }, [isDesktop, pane.openPane]);
  // Battle Research Slice 1 (BRS-1, BRS-2): only on an ACTIVE, non-League agent battle whose cockpit 2b is
  // on and whose shell resolves on — then the Research pill opens Battle Research in place of the bench
  // sheet's browse mode (only one of the two is ever open). Off, the pill opens the bench sheet as before.
  const brOn = battleResearchAvailable({ modeOn: brModeOn, active: agentBattle?.status === 'active', league: isLeagueBattle(agentBattle), cockpit2b, shellOn: sheetModeOn });
  const openBattleResearch = useCallback(() => {
    setCockpitBench(null);
    setCockpitBenchFiled(null);
    setCockpitBenchRefusal(null);
    setBrOpen(true);
  }, []);
  const thisTurnStrip = controllerOn && agentBattle ? (
    <ThisTurnStrip
      directive={thisTurnDirective}
      receipts={receipts}
      battleStatus={agentBattle.status ?? null}
      turn={turnLine}
      {...(cockpit2b ? { onResearch: brOn ? openBattleResearch : openCockpitBenchBrowse } : {})}
    />
  ) : null;


  // ── Cockpit Build 2a — the feed, the sheet, the answers (spec §5–§8) ──────
  //
  // All of it from records: the readers above (C-5: minted under 'on' only),
  // the subscribed battle (directive, budget, evaluations) and the shared
  // renderers. NO OPTIMISTIC STATE: a tap disables its tile until the response
  // arrives; the tile changes when the listener delivers the record. Every
  // hook here runs on every render (hazard 44) and does nothing while the
  // battle is not cockpit-on.
  const [phoneScreen, setPhoneScreen] = useState(PHONE_SCREEN.BOARD);
  const [cockpitSheetCallId, setCockpitSheetCallId] = useState(null);
  const [cockpitShowAllEarlier, setCockpitShowAllEarlier] = useState(false);
  const [cockpitCheckGone, setCockpitCheckGone] = useState(false);
  const cockpitScrollRef = useRef(null);
  const cockpitSheetTileIdRef = useRef(null);
  const cockpitAnswer = useCockpitAnswer({
    battleId: agentBattleId,
    subscribedThreadId: agentBattle?.directive?.directiveThreadId ?? null,
    onUnavailable: cockpitStatus.recheck,
  });
  // Cockpit Build 2b (spec §8, from merge): the cockpit runs on the SERVER's clock — the coarse instant plus the
  // status answer's offset — and one timer at the next open deadline removes a card's buttons exactly then.
  const cockpitDeadlines = useMemo(
    () => (cockpitOn ? (Array.isArray(cockpitCallsRead.value) ? cockpitCallsRead.value : []).filter((c) => c?.state === 'open').map((c) => c?.horizon?.expiresAt) : []),
    [cockpitOn, cockpitCallsRead.value],
  );
  const cockpitNowMs = useServerNow({
    enabled: cockpitOn,
    coarseNowMs: now instanceof Date ? now.getTime() : Date.now(),
    offsetMs: cockpitStatus.clockOffsetMs,
    deadlines: cockpitDeadlines,
  });
  const cockpitBattleEndMs = battleExpiryMs(agentBattle);
  const cockpitEventsMap = useMemo(
    () => (cockpitOn ? eventsByCall(cockpitEventsRead.value) : new Map()),
    [cockpitOn, cockpitEventsRead.value],
  );
  const cockpitFeed = useMemo(() => (cockpitOn ? buildCockpitFeed({
    calls: cockpitCallsRead.value,
    events: cockpitEventsRead.value,
    evaluations: agentBattle?.evaluations,
    directive: agentBattle?.directive ?? null,
    nowMs: cockpitNowMs,
    pending: cockpitAnswer.pending,
    // Each tile's refusal line, chosen from the body and dropped once stale (cockpitModel refusalLineOf).
    outcomes: cockpitAnswer.outcomes,
    showAllEarlier: cockpitShowAllEarlier,
    // The answer endpoint's pending predicate reads both (cockpitModel overrideBlockOf);
    // the integrity mode is read here, at render, and only on the lit path.
    controlEpochLog: agentBattle?.controlEpochLog ?? null,
    suppressed: ARCHETYPE_INTEGRITY_MODE !== 'enforce',
    // Cockpit Build 2b (spec §7.1, from merge): who replaced a command (the RAW exchanges, never the gated chat
    // projection), whether a check is left today, and the battle's end; with the 2b flag, each card's step.
    exchanges: agentBattle?.chatExchanges ?? [],
    nextDecisionAt: turnLine?.nextDecisionAt ?? null,
    battleExpiresAtMs: cockpitBattleEndMs,
    v2: isCockpit2bOn(),
    league: agentBattle?.gameMode === TOURNAMENT_GAME_MODE,
    // Amendment E (E-2): the battle document's book — the tiles' any-tier held test reads the screen's own portfolio, never a second source.
    book: { portfolio: agentBattle?.portfolio ?? null },
  }) : null), [agentBattle?.gameMode, agentBattle?.portfolio, cockpitOn, cockpitCallsRead.value, cockpitEventsRead.value, agentBattle?.evaluations, agentBattle?.directive, agentBattle?.controlEpochLog, agentBattle?.chatExchanges, cockpitBattleEndMs, cockpitNowMs, cockpitAnswer.pending, cockpitAnswer.outcomes, cockpitShowAllEarlier, turnLine?.nextDecisionAt]);
  // A refusal line clears for good once the record behind its tile changes —
  // the call resolved or was answered — or the call leaves the feed (founder
  // ruling Oct 5): its outcome is dropped as soon as no tile shows it, so it
  // never comes back on a tile that resurfaces. Only while the CALLS are read:
  // a loading or failed calls read proves nothing about them, while a refusal
  // line never depends on the events or monitoring reads, so their failure
  // must not stop it (review Q2-1).
  const cockpitStaleRefusals = JSON.stringify(cockpitOn && cockpitCallsRead.status === 'ready' ? staleRefusalIds(cockpitFeed, cockpitAnswer.outcomes) : []);
  const dropCockpitOutcomes = cockpitAnswer.dropOutcomes;
  useEffect(() => {
    const stale = JSON.parse(cockpitStaleRefusals);
    if (stale.length > 0) dropCockpitOutcomes(stale);
  }, [cockpitStaleRefusals, dropCockpitOutcomes]);
  const cockpitMonitoring = useMemo(
    () => (cockpitOn && cockpitMonitoringRead.status === 'ready' ? monitoringRow(cockpitMonitoringRead.value, agentBattle?.evaluations) : null),
    [cockpitOn, cockpitMonitoringRead.status, cockpitMonitoringRead.value, agentBattle?.evaluations],
  );
  // The sheet follows the CALL it was opened on, so a restatement that re-keys
  // the thread's tile does not close it.
  const cockpitSheetTile = cockpitFeed && cockpitSheetCallId
    ? ([...cockpitFeed.needsYou, ...cockpitFeed.waiting, ...cockpitFeed.earlier].find((t) => t.calls.some((c) => c.callId === cockpitSheetCallId)) ?? null)
    : null;
  const cockpitObservation = useCallObservation(
    agentBattleId,
    cockpitSheetTile?.call?.callId ?? null,
    Boolean(cockpitOn && cockpitSheetTile && cockpitSheetTile.call.state !== 'open'),
  );
  const cockpitSheet = cockpitSheetTile
    ? sheetOf(cockpitSheetTile, { eventsMap: cockpitEventsMap, evaluations: agentBattle?.evaluations, observation: cockpitObservation, nowMs: cockpitNowMs, exchanges: agentBattle?.chatExchanges ?? [] })
    : null;
  if (cockpitSheetTile) cockpitSheetTileIdRef.current = cockpitSheetTile.id;
  // Cockpit Build 2b (flag on): the live call-family command (the endpoint's own predicate), the
  // answer flow every surface shares (the replace confirmation, the card held after Confirm exit),
  // the bench read and sheet, and the board-row marks. Every hook runs on every render (hazard 44).
  const cockpitSuppressed = ARCHETYPE_INTEGRITY_MODE !== 'enforce';
  const cockpitLive = cockpit2b
    ? liveCommandOf({ directive: agentBattle?.directive ?? null, nowMs: cockpitNowMs, controlEpochLog: agentBattle?.controlEpochLog ?? null, suppressed: cockpitSuppressed })
    : null;
  const cockpitFlow = useCockpit2bAnswer({ submit: cockpitAnswer.submit, live: cockpitLive, calls: cockpitCallsRead.value });
  const cockpitBenchOpen = Boolean(cockpit2b && cockpitBench);
  const cockpitBenchRead = useCockpitBench({ battleId: agentBattleId, callId: cockpitBench?.callId ?? null, open: cockpitBenchOpen });
  const cockpitBenchTile = cockpitBenchOpen && cockpitFeed && cockpitBench.callId
    ? ([...cockpitFeed.needsYou, ...cockpitFeed.waiting].find((t) => t.calls.some((c) => c.callId === cockpitBench.callId)) ?? null)
    : null;
  const cockpitBenchCall = cockpitBench?.callId ? ((Array.isArray(cockpitCallsRead.value) ? cockpitCallsRead.value : []).find((c) => c?.callId === cockpitBench.callId) ?? null) : null;
  // The step as the card stands NOW (a filed pick ends it, and every Pick then waits).
  const cockpitBenchStep = cockpitBenchTile?.step ?? null;
  const cockpitLeague = agentBattle?.gameMode === TOURNAMENT_GAME_MODE;
  const cockpitMeter = cockpit2b ? meterOf(agentBattle?.chatExchanges ?? [], { league: cockpitLeague }) : null;
  const cockpitBenchSheet = cockpitBenchOpen ? benchSheetOf({
    status: cockpitBenchRead.status === 'idle' ? 'loading' : cockpitBenchRead.status,
    data: cockpitBenchRead.data,
    call: cockpitBenchCall,
    step: cockpitBenchStep,
    agent: agentBattle?.agentContext?.agentName || 'Your Agent',
    agentLists: agentListsOf({ evaluations: agentBattle?.evaluations, monitoring: cockpitMonitoringRead.value }),
    benchState,
    sort: cockpitBenchSort,
    meter: cockpitMeter,
    pending: cockpitAnswer.pending,
    filedText: cockpitBenchFiled,
    nowMs: cockpitNowMs,
    refusalLine: cockpitBenchRefusal,
  }) : null;
  const cockpitRowMarks = cockpit2b && cockpitFeed
    ? rowMarksOf({ feed: cockpitFeed, directive: agentBattle?.directive ?? null, nowMs: cockpitNowMs, controlEpochLog: agentBattle?.controlEpochLog ?? null, suppressed: cockpitSuppressed })
    : null;
  const cockpitSheetOpen = Boolean(cockpitSheet) || cockpitBenchOpen;
  const openCockpitSheet = useCallback((tileId) => { setCockpitCheckGone(false); setCockpitSheetCallId(tileId); }, []);
  const closeCockpitSheet = useCallback(() => { setCockpitSheetCallId(null); setCockpitCheckGone(false); }, []);
  // The sheet never outlives what it shows (review L5-7, L4-4): its call left
  // the feed, the battle stopped being cockpit-on, or — on desktop — the pane
  // left the Cockpit section or folded. And the phone returns to Board when the
  // cockpit goes away, so a later return never lands on a stale screen.
  const cockpitSheetOrphaned = Boolean(cockpitSheetCallId) && (
    !cockpitOn
    || (cockpitReadStatus === 'ready' && !cockpitSheetTile)
    || (isDesktop && (!pane.open || pane.section !== PANE_SECTION.COCKPIT))
  );
  useEffect(() => {
    if (cockpitSheetOrphaned) { setCockpitSheetCallId(null); setCockpitCheckGone(false); }
  }, [cockpitSheetOrphaned]);
  // The bench sheet follows the same rule: the flag or the cockpit gone, or — on desktop — the pane off Cockpit,
  // or (scoped) its call resolved with nothing filed from the sheet (review CB4-12).
  const cockpitBenchOrphaned = Boolean(cockpitBench) && (
    !cockpit2b
    || (isDesktop && (!pane.open || pane.section !== PANE_SECTION.COCKPIT))
    || (Boolean(cockpitBench.callId) && !cockpitBenchFiled && cockpitReadStatus === 'ready' && (!cockpitBenchCall || cockpitBenchCall.state !== 'open'))
  );
  useEffect(() => {
    if (cockpitBenchOrphaned) { setCockpitBench(null); setCockpitBenchFiled(null); setCockpitBenchRefusal(null); }
  }, [cockpitBenchOrphaned]);
  // A replace confirmation never outlives the sheet it was raised on (review CB4-1): whichever way the sheet
  // closed — its own close, an orphan rule, the check link — the prompt is dropped, nothing is sent.
  const cockpitConfirmSurface = cockpitFlow.confirm?.surface ?? null;
  const keepCockpitConfirm = cockpitFlow.keep;
  useEffect(() => {
    if ((cockpitConfirmSurface === 'sheet' && !cockpitSheetCallId) || (cockpitConfirmSurface === 'bench' && !cockpitBench)) keepCockpitConfirm();
  }, [cockpitConfirmSurface, cockpitSheetCallId, cockpitBench, keepCockpitConfirm]);
  useEffect(() => {
    if (!cockpitOn && phoneScreen !== PHONE_SCREEN.BOARD) setPhoneScreen(PHONE_SCREEN.BOARD);
  }, [cockpitOn, phoneScreen]);
  // Where focus goes when the sheet closes and its opener cannot take it (the
  // tile regrouped, or the pane moved to Chat): the tile now showing the call,
  // else the selected tab — never <body> (review L4-3, L5-5).
  const restoreCockpitFocus = useCallback(() => {
    if (typeof document === 'undefined') return null;
    const usable = (el) => Boolean(el && el.isConnected && !el.closest('[hidden], [inert]'));
    const tileId = cockpitSheetTileIdRef.current;
    const candidates = [
      tileId ? document.querySelector(`[data-cockpit-tile="${tileId}"] [data-cockpit-tile-open]`) : null,
      document.querySelector('[data-pane-tab][aria-selected="true"]'),
      document.querySelector('[data-board-cockpit-tab][aria-selected="true"]'),
    ];
    return candidates.find(usable) ?? null;
  }, []);
  // "From the {t} check →" (§7.5): the pane opens on Chat at that check's own
  // card — the `openCheck` landing `Read the full check` uses, aimed at an
  // evalId. A card no longer in the chat says so, and nothing scrolls.
  const handleCockpitOpenCheck = (evalId) => {
    const invoker = typeof document !== 'undefined' ? document.activeElement : null;
    const evaluation = (Array.isArray(agentBattle?.evaluations) ? agentBattle.evaluations : []).find((e) => e?.evalId === evalId) ?? null;
    const id = evaluation ? checkEntryId(evaluation) : null;
    const present = Boolean(id) && Array.isArray(recordedTape) && recordedTape.some((e) => e?.id === id);
    if (!present) { setCockpitCheckGone(true); return; }
    setCockpitSheetCallId(null);
    setCockpitCheckGone(false);
    setOpenCheck((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    setScopeSymbol(null);
    pane.openPane(PANE_SECTION.CHAT, invoker);
  };
  // A Monitoring chip opens the research modal exactly as a board row does.
  const handleCockpitSymbol = (symbol) => (gatedPath ? handleGatedSymbolClick : handleSymbolClick)({ symbol });
  // Cockpit Build 2b (flag on): the V5 screen in the feed's place, on both shells; its answers go through the shared flow.
  const closeCockpitBench = () => {
    setCockpitBench(null);
    setCockpitBenchFiled(null);
    setCockpitBenchRefusal(null);
    if (cockpitFlow.confirm?.surface === 'bench') cockpitFlow.keep();
  };
  const onCockpitBenchResult = (result, pickSymbol = null) => {
    if (!result) return;
    if (result.status !== 200) {
      // §7.3's line for the refused pick, on the sheet (a 409 replace_unconfirmed opens the prompt instead: null).
      setCockpitBenchRefusal(cockpitRefusalLine(result.status, result.body, {
        v2: true,
        names: { pickSymbol, counterpart: cockpitBenchCall?.counterpart ?? null, symbol: cockpitBenchCall?.symbol ?? null, league: cockpitLeague },
      }));
      return;
    }
    setCockpitBenchRefusal(null);
    const text = result.body?.directive?.text;
    setCockpitBenchFiled(typeof text === 'string' && text ? text : (agentBattle?.directive?.callId === cockpitBench?.callId ? agentBattle?.directive?.text ?? null : null));
  };
  const handleCockpitBenchPick = (symbol) => {
    const answer = pickAnswerFor(cockpitBenchStep);
    if (!answer || !cockpitBenchCall) return;
    setCockpitBenchRefusal(null);
    cockpitFlow.request({ surface: 'bench', key: cockpitBench?.cardKey ?? null, step: cockpitBenchStep }, cockpitBenchCall.callId, answer, { pickSymbol: symbol, override: true }).then((r) => onCockpitBenchResult(r, symbol));
  };
  // 2a's details sheet under the flag: its overrides confirm first too (§6.3) — in the sheet.
  const cockpitSheetAnswer = (callId, answer) => {
    const b = (cockpitSheet?.buttons || []).find((x) => x.callId === callId && x.answer === answer);
    cockpitFlow.request({ surface: 'sheet', key: cockpitSheetTile ? cardKeyOf(cockpitSheetTile) : null, step: cockpitSheetTile?.step ?? null }, callId, answer, { override: b?.row === 'directive' });
  };
  // The prompt shows only on the surface AND the card it was raised on (review CB4-1): a different sheet, or the
  // sheet reopened on another call, never wears it.
  const cockpitSheetKey = cockpitSheetTile ? cardKeyOf(cockpitSheetTile) : null;
  const cockpitConfirmOn = (surface, key, callId = null) => {
    const c = cockpitFlow.confirm;
    return Boolean(cockpit2b && c && c.surface === surface && c.key === key && (callId === null || c.callId === callId));
  };
  const cockpitConfirmLine = (surface, key, callId = null) => (cockpitConfirmOn(surface, key, callId)
    ? replaceLineOf({ kind: cockpitFlow.confirm.kind, symbol: cockpitFlow.confirm.symbol, text: cockpitFlow.confirm.text, agent: agentBattle?.agentContext?.agentName || 'Your Agent' })
    : null);
  const cockpitConfirmSending = (surface, key, callId = null) => cockpitConfirmOn(surface, key, callId)
    && Boolean(cockpitAnswer.pending) && cockpitAnswer.pending.callId === cockpitFlow.confirm.callId;
  // While the research modal stands over the bench sheet, the sheet defers to it (review CB4-9, CB5-1).
  const cockpitResearchOpen = gatedPath ? Boolean(researchView) : Boolean(researchAsset);
  // Build C (BC-11): the bench door's own handler — it hands the sheet the held
  // name the call would replace (an exit call's symbol; an entry call's held
  // counterpart), then opens research exactly as the shared door does. The two
  // Monitoring onSymbolClick doors keep handleCockpitSymbol and pass none.
  const handleCockpitBenchResearch = (symbol) => {
    const incumbent = incumbentOfCall(cockpitBenchCall, symbol);
    setSheetIncumbent(incumbent ? { symbol, incumbent } : null);
    handleCockpitSymbol(symbol);
  };
  useEffect(() => {
    if (!cockpitResearchOpen && sheetIncumbent) setSheetIncumbent(null);
  }, [cockpitResearchOpen, sheetIncumbent]);
  // Battle Research: the surface never outlives Battle Research (the flag, the battle's status, the cockpit);
  // and when the research modal closes, its row clears and focus goes back to that row on the surface, at the
  // same place in the ranking (§7: Escape closes only the top layer).
  useEffect(() => {
    if (brOpen && !brOn) { setBrOpen(false); setBrRow(null); }
  }, [brOpen, brOn]);
  useEffect(() => {
    if (cockpitResearchOpen || !brRow) return;
    const sym = brRow.symbol;
    setBrRow(null);
    if (!brOpen || typeof document === 'undefined') return;
    const esc = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(sym) : sym;
    const row = document.querySelector(`[data-br-surface] [data-br-row="${esc}"]`);
    if (row && row.isConnected) row.focus({ preventScroll: true });
  }, [cockpitResearchOpen, brRow, brOpen]);
  // Bomb mode refinement (BD-7, 2026-11-10): the Why? panel's "See all levels ›"
  // door. It opens research through the SAME door a tap on the row's symbol uses
  // (the gated admission with the player's side, or the shipped modal), and
  // remembers that it wants 💣 — with the sheet on, the modal would otherwise open
  // on Analysis (Build C §5, FQ-9). Handed to the row only when Bomb mode is on;
  // set only by that door, dropped when research closes (the bench door's pattern).
  const [bombLevelsDoor, setBombLevelsDoor] = useState(null);
  const handleSeeAllLevels = (asset) => {
    const symbol = asset?.symbol;
    if (typeof symbol !== 'string' || !symbol) return;
    setBombLevelsDoor(symbol);
    if (gatedPath) handleGatedSymbolClick(asset, { side: 'player' });
    else handleSymbolClick(asset);
  };
  useEffect(() => {
    if (!cockpitResearchOpen && bombLevelsDoor) setBombLevelsDoor(null);
  }, [cockpitResearchOpen, bombLevelsDoor]);
  const cockpitVintage = BATTLE_VIEW_COPY.cockpitVintage(checkOf(latestPromptBuiltAt(agentBattle?.evaluations)), turnLine?.nextDecisionAt ?? null);
  const cockpitFeedElement = cockpitOn && cockpitFeed ? (cockpit2b ? (
    <Cockpit2b
      feed={cockpitFeed}
      status={cockpitReadStatus}
      records={{
        calls: cockpitCallsRead.value,
        events: cockpitEventsRead.value,
        rawExchanges: agentBattle?.chatExchanges ?? [],
        battle: agentBattle,
        evaluations: agentBattle?.evaluations,
        controlEpochLog: agentBattle?.controlEpochLog ?? null,
        suppressed: cockpitSuppressed,
      }}
      agent={agentBattle?.agentContext?.agentName || 'Your Agent'}
      nowMs={cockpitNowMs}
      phone={!isDesktop}
      vintage={isDesktop ? cockpitVintage : null}
      league={agentBattle?.gameMode === TOURNAMENT_GAME_MODE}
      nextDecisionAt={turnLine?.nextDecisionAt ?? null}
      monitoring={cockpitMonitoring}
      pending={cockpitAnswer.pending}
      reducedMotion={reducedMotion}
      flow={cockpitFlow}
      onOpenSheet={openCockpitSheet}
      onSymbolClick={handleCockpitSymbol}
      onOpenBench={({ callId, step, cardKey }) => { setBrOpen(false); setCockpitBenchFiled(null); setCockpitBenchRefusal(null); setCockpitBenchSort('rank'); setCockpitBench({ callId, step, cardKey }); }}
      onShowAllEarlier={() => setCockpitShowAllEarlier(true)}
    />
  ) : (
    <CockpitFeed
      feed={cockpitFeed}
      status={cockpitReadStatus}
      monitoring={cockpitMonitoring}
      topRow={isDesktop ? {
        vintage: BATTLE_VIEW_COPY.cockpitVintage(checkOf(latestPromptBuiltAt(agentBattle?.evaluations)), turnLine?.nextDecisionAt ?? null),
        // The battle's own counter against its limit (§5). A LEAGUE battle's
        // answers charge the group's daily budget instead (call-response.js),
        // which this document does not carry — so no number there, never one
        // the endpoint does not enforce.
        messagesLeft: agentBattle?.gameMode === TOURNAMENT_GAME_MODE
          ? null
          : BATTLE_VIEW_COPY.cockpitMessagesLeft(Math.max(0, BATTLE_CHAT_BUDGET.limit - (Number.isFinite(agentBattle?.chatBudgetUsed) ? agentBattle.chatBudgetUsed : 0))),
      } : null}
      emptyLine={BATTLE_VIEW_COPY.cockpitEmpty(turnLine?.nextDecisionAt ?? null)}
      onAnswer={cockpitAnswer.submit}
      onOpenSheet={openCockpitSheet}
      onSymbolClick={handleCockpitSymbol}
      onShowAllEarlier={() => setCockpitShowAllEarlier(true)}
      showAllEarlier={cockpitShowAllEarlier}
    />
  )) : null;
  const cockpitSheetElement = cockpitOn ? (
    <CockpitSheet
      sheet={cockpitSheet}
      isDesktop={isDesktop}
      reducedMotion={reducedMotion}
      checkGoneLine={cockpitCheckGone ? BATTLE_VIEW_COPY.cockpitSheetCheckGone : null}
      bottomInset={isDesktop ? 0 : viewportInset}
      restoreFocus={restoreCockpitFocus}
      onClose={closeCockpitSheet}
      onAnswer={cockpit2b ? cockpitSheetAnswer : cockpitAnswer.submit}
      onOpenCheck={handleCockpitOpenCheck}
      {...(cockpit2b ? {
        confirmLine: cockpitConfirmLine('sheet', cockpitSheetKey),
        confirmSending: cockpitConfirmSending('sheet', cockpitSheetKey),
        onConfirmReplace: cockpitFlow.replace,
        onConfirmKeep: cockpitFlow.keep,
        actions: cockpitSheetTile ? sheetButtonsOf(cockpitSheetTile, { meter: cockpitMeter, pending: cockpitAnswer.pending, league: cockpitLeague }) : [],
      } : {})}
    />
  ) : null;
  const cockpitBenchElement = cockpit2b ? (
    <CockpitBenchSheet
      sheet={cockpitBenchSheet}
      isDesktop={isDesktop}
      reducedMotion={reducedMotion}
      bottomInset={isDesktop ? 0 : viewportInset}
      restoreFocus={restoreCockpitFocus}
      onClose={closeCockpitBench}
      onSort={setCockpitBenchSort}
      onPick={handleCockpitBenchPick}
      onResearch={sheetModeOn ? handleCockpitBenchResearch : handleCockpitSymbol}
      confirmLine={cockpitConfirmLine('bench', cockpitBench?.cardKey ?? null, cockpitBench?.callId ?? null)}
      confirmSending={cockpitConfirmSending('bench', cockpitBench?.cardKey ?? null, cockpitBench?.callId ?? null)}
      onConfirmReplace={() => { const pick = cockpitFlow.confirm?.pickSymbol ?? null; cockpitFlow.replace().then((r) => onCockpitBenchResult(r, pick)); }}
      onConfirmKeep={cockpitFlow.keep}
      suspended={cockpitResearchOpen}
      onSuspendedEscape={gatedPath ? closeGatedResearch : () => setResearchAsset(null)}
    />
  ) : null;
  // The desktop's Cockpit panel: the feed in its own scroller, the sheet a
  // modal panel over it, inside the pane (§7.5). While the sheet is open the
  // scroller holds still and is inert — DECLARATIVELY: the sheet never writes
  // a style on it (review L4-1), and nothing behind the modal is read twice
  // (review L5-8).
  const cockpitPanel = cockpitOn && isDesktop ? (
    <div data-cockpit-panel="desktop" style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div ref={cockpitScrollRef} data-cockpit-scroll="1" inert={cockpitSheetOpen || undefined} style={{ flex: 1, minHeight: 0, overflowY: cockpitSheetOpen ? 'hidden' : 'auto', paddingBottom: 20 }}>
        {cockpitFeedElement}
      </div>
      {cockpitSheetElement}
      {cockpitBenchElement}
    </div>
  ) : null;
  // The phone's Board · Cockpit (§6): only while cockpit-on; the shipped phone otherwise.
  const phoneCockpit = Boolean(cockpitOn && controllerOn && paneOn && !isDesktop);
  // The phone sheet is modal over the whole screen: the layout behind it is
  // inert and the floating mark steps aside (review L5-1, L5-8).
  const phoneSheetOpen = phoneCockpit && cockpitSheetOpen;
  // The phone cockpit's height: the visual viewport, scaled back by any
  // pinch-zoom (zoom is not a smaller screen — review L5-4).
  const phoneCockpitHeight = (() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    const scale = vv && typeof vv.scale === 'number' && vv.scale > 0 ? vv.scale : 1;
    return Math.round(viewportHeight * scale);
  })();

  // Memoize enriched research asset to avoid re-renders on every price tick.
  // On a pinned stock model a bare held name (cockpit, chat, ticker card)
  // resolves to its enriched held row — the player's first, then the CPU's —
  // so research reads that row's own context, never the legacy table (review K1-2).
  const stableResearchAsset = useMemo(() => {
    if (!researchAsset) return null;
    const pinnedRow = !researchAsset.stockRewardRoute && stockModelRoute(agentBattle).status !== 'legacy'
      ? [enrichedPlayerPortfolio, enrichedOpponentPortfolio].flatMap(p => ['star', 'core', 'support'].flatMap(k => p?.[k] || [])).find(a => a?.stockRewardRoute && a.symbol === researchAsset.symbol)
      : null;
    return buildResearchAsset(pinnedRow || researchAsset, {
      livePrices: effectivePrices,
      thresholds,
      startingPrices,
      useDefaultThreshold: true,
    });
  }, [researchAsset, effectivePrices, thresholds, startingPrices, agentBattle, enrichedPlayerPortfolio, enrichedOpponentPortfolio]);

  // ── Quote integrity: render-time eligibility of open details (§7) ────────
  //
  // Decided HERE, in render, so a view whose eligibility is gone is never
  // committed once more with stale current dollars: the battle context
  // changed (or left the admitted state), the selected position's lineage
  // changed, its current stopped qualifying, or a non-held name became held.
  // Each closes — and stays closed: recovery needs a new click.
  let heldResearch = null;
  let breakdownGated = null;
  // Research Modal Build A (spec §4.2): the in-battle Bomb mode contract,
  // built ONLY when the mode resolves on — off, the record selector is never
  // called and no mount receives a new prop. A position the player's agent
  // holds gets its record; anything else (a bench name, the CPU's position —
  // its posKey or positionId is not the agent's, or a shared ticker the mount
  // cannot tell apart) gets a labelled preview (agentBombContext).
  const bombContextFor = (symbol, ids = {}) => agentBombContext(agentBattle, symbol, Date.now(), { battleId: agentBattleId, ...ids });
  // Research Modal Build C (spec §4.2): the in-battle sheet contract, built ONLY
  // when the sheet resolves on — off, no mount receives a new prop. Everything in
  // it is what this screen already holds: the subscribed document, the cockpit's
  // calls reader (when the cockpit is on), the score pair the header shows
  // (BC-13, BUILD_RULES §9: the gated comparison, else the displayed totals), the
  // directive THIS TURN shows, and → Cockpit through the screen's own path
  // (BC-12: the desktop pane, or the phone's Cockpit screen) — only when the
  // cockpit is on, otherwise absent.
  const closeResearchForCockpit = () => { if (gatedPath) closeGatedResearch(); else setResearchAsset(null); };
  const sheetCockpitDoor = cockpitOn && (isDesktop || phoneCockpit)
    ? () => {
      const invoker = typeof document !== 'undefined' ? document.activeElement : null;
      closeResearchForCockpit();
      if (isDesktop) pane.openPane(PANE_SECTION.COCKPIT, invoker);
      else setPhoneScreen(PHONE_SCREEN.COCKPIT);
    }
    : null;
  // The score pair AS THE HEADER SHOWS IT (BC-13, BUILD_RULES §9): its digits through the header's own
  // formatter and its lead (the precise pair's) — never re-rounded. The sheet and Battle Research read it.
  const sheetStanding = comparison !== undefined
    ? (comparison.available === true ? {
      player: comparison.pair[0], opponent: comparison.pair[1], digits: comparison.fractionDigits ?? 0,
      you: comparison.digits?.[0] ?? formatScoreDisplay(comparison.pair[0], { fractionDigits: comparison.fractionDigits ?? 0 }),
      them: comparison.digits?.[1] ?? formatScoreDisplay(comparison.pair[1], { fractionDigits: comparison.fractionDigits ?? 0 }),
      lead: comparison.lead,
    } : null)
    : {
      player: displayPlayerScore, opponent: displayOpponentScore, digits: 0,
      you: formatScoreDisplay(displayPlayerScore), them: formatScoreDisplay(displayOpponentScore),
      lead: displayPlayerScore > displayOpponentScore ? 'player' : displayPlayerScore < displayOpponentScore ? 'cpu' : 'tie',
    };
  // Battle Research Slice 1 — the surface's voice (R-23: *{Agent} · {Archetype}*, the sheet's own lens label),
  // the row door, the draft handoff (BRS-19: the prefill-not-sent path, the chat opened as the follow-up
  // door opens it, appended after anything typed) and state 2's context (BRS-17, BRS-10).
  const brAgentName = agentNameOf(agentBattle?.agentContext?.agentName);
  // The sheet's own voice rule (useSheetView): *{Agent} · {Archetype}*, the archetype alone with no name — never
  // "Your Agent · …" (review BL2-12).
  const brNamed = typeof agentBattle?.agentContext?.agentName === 'string' && agentBattle.agentContext.agentName.trim() ? brAgentName : null;
  const brVoice = brOn && agentBattle ? BR_COPY.voiceLabel(brNamed, lensOf(agentBattle).label) : brAgentName;
  const closeBrSurface = () => { setBrOpen(false); setBrRow(null); };
  const openBrRow = (symbol) => {
    const inv = battleResearch.state.view === 'board' ? battleResearch.active : null;
    setBrRow({ symbol, investigationId: inv?.investigationId ?? null, openedStepId: inv ? brCurrentStep(inv).stepId : null });
    handleCockpitSymbol(symbol);
  };
  const handleBrDraft = (draft) => {
    if (!draft || typeof draft.text !== 'string' || !draft.text) return;
    const invoker = typeof document !== 'undefined' ? document.querySelector('[data-this-turn-research]') : null;
    closeResearchForCockpit();
    closeBrSurface();
    setComposerPrefill({ text: draft.text, variants: Array.isArray(draft.variants) ? draft.variants : [draft.text], mode: 'append', nonce: Date.now() });
    if (paneOn) pane.openPane(PANE_SECTION.CHAT, invoker);
    else if (!chatOpen) sheet.open(invoker);
  };
  const brResearchFor = (symbol) => {
    // A row of the opening's "as they stand" list: state 1, with the opening's OWN readings — its rankings doc and
    // the row's ATR reading as the seed — so 💣 and the packs print what the row printed (BRS-10; review BL2-10).
    if (brRow && brRow.symbol === symbol && !brRow.investigationId && battleResearch.state.opening.result) {
      const o = battleResearch.state.opening.result;
      const atr = rungEstimateOf(o, symbol);
      return {
        rankings: battleResearch.openingRankings() ?? brSubsetDoc(o),
        ...(o.measured ? { atrSeed: atr ? { pct: atr.pct, asOfMs: atr.asOfMs } : { pct: null, asOfMs: null } } : {}),
      };
    }
    const inv = brRow && brRow.symbol === symbol && brRow.investigationId
      ? battleResearch.state.session.list.find((x) => x.investigationId === brRow.investigationId) ?? null
      : null;
    if (!inv || !agentBattle) return {};
    const result = brCurrentResult(inv);
    // The reference line's holding opens as itself (state 1): it is the comparison, not a candidate.
    if (result.incumbent && result.incumbent.symbol === symbol) return {};
    const research = researchContextOf({
      inv, symbol, openedStepId: brRow.openedStepId, battle: agentBattle, voice: brVoice, agentName: brAgentName, nowMs: Date.now(),
      cb: { onBack: closeResearchForCockpit, onApplyUseAcross: battleResearch.applyAcross, onUndo: battleResearch.undo, onDraft: handleBrDraft },
    });
    return { research, rankings: battleResearch.rankingsFor(inv, result.resultId), ...(result.incumbent ? { incumbent: result.incumbent.symbol } : {}) };
  };
  const sheetContextFor = (symbol, ids = {}, held = false) => ({
    battleId: agentBattleId,
    agentId: agentBattle?.agentId ?? null,
    archetype: agentBattle?.agentContext?.archetype ?? null,
    agentName: agentBattle?.agentContext?.agentName ?? null,
    row: { held, ...ids },
    ...(sheetIncumbent && sheetIncumbent.symbol === symbol ? { incumbent: sheetIncumbent.incumbent } : {}),
    ...(brOn ? brResearchFor(symbol) : {}),
    // CP-2 (OV-2): a row opened from the Battle Research surface — a research question (state 2) or the opening's list
    // (state 1) — opens the modal on Analysis, where its content is, never on the Chart view.
    ...(brOn && brRow && brRow.symbol === symbol ? { openedFromResearch: true } : {}),
    ...(sheetCockpitDoor ? { onOpenCockpit: sheetCockpitDoor } : {}),
    battle: agentBattle,
    ...(cockpitOn && cockpitCallsRead.status === 'ready' && Array.isArray(cockpitCallsRead.value) ? { calls: cockpitCallsRead.value } : {}),
    // The standing AS THE HEADER SHOWS IT (BC-13, BUILD_RULES §9) — sheetStanding above.
    standing: sheetStanding,
    directive: thisTurnDirective,
  });
  if (gatedPath) {
    if (researchView) {
      let valid = admitted && researchView.ctx === gatedContextKey;
      if (valid && researchView.kind === 'held') {
        const pos = gatedContext.positions.find((p) => p.posKey === researchView.posKey);
        const q = quoteStateOf(researchView.posKey);
        valid = !!pos && quoteTokenOf(researchView.posKey) === researchView.token && q.status === 'usable';
        if (valid) {
          const crypto = isCryptoSymbol(pos.symbol);
          const entry = entryPriceOf(pos.asset, gatedContext.startingPrices);
          heldResearch = {
            asset: {
              symbol: pos.symbol,
              // The modal renders the name as text: a malformed one falls
              // back to the symbol rather than throwing (§3.1).
              name: typeof pos.asset.name === 'string' && pos.asset.name ? pos.asset.name : pos.symbol,
              // The qualified current, and the recorded entry — no builder
              // fallback chain, no entry-relative change riding along.
              price: q.accepted.price,
              currentPrice: q.accepted.price,
              lockedPrice: entry > 0 ? entry : null,
              threshold: gatedContext.thresholds[pos.symbol]?.threshold || DEFAULT_THRESHOLD,
              ...(isStock(pos.asset) && stockModelRoute(identifiedBattle).status !== 'legacy' ? {
                // No chart threshold on the pinned route (review K1-1).
                threshold: null, stockRewardRoute: true, stockThresholdReceipt: pos.asset.stockThresholdReceipt,
                rewardContext: committedStockContext(identifiedBattle, pos.asset, pos.side === 'cpu' ? 'cpu' : 'agent', pos.tier, pos.slot),
              } : {}),
              ...(crypto ? { isCrypto: true } : {}),
            },
            controlledQuote: {
              posKey: pos.posKey,
              symbol: pos.symbol,
              price: q.accepted.price,
              extremes: sessionExtremes(q, { nowMs: Date.now(), crypto }),
              // FA-4 (build prompt of 4 Dec 2026): the accepted quote's own time, for the read's top line.
              marketTimeMs: q.accepted.marketTimeMs ?? null,
            },
          };
        }
      } else if (valid && researchView.kind === 'nonheld') {
        valid = resolveResearchTarget(researchView.displayed, gatedContext.held, {}).kind === 'non-held';
      }
      if (!valid) {
        setResearchView(null);
        setResearchAsset(null);
      }
    }
    if (quoteNotice && !(admitted && quoteNotice.ctx === gatedContextKey)) setQuoteNotice(null);
    if (breakdownSel) {
      const cur = gatedEnriched?.byPos?.[breakdownSel.posKey];
      if (admitted && cur && cur.quoteToken === breakdownSel.token && !cur.quoteAvailability) breakdownGated = cur;
      else setBreakdownSel(null);
    }
    if (whyOpen) {
      const [whyTier, whySlot] = String(whyOpen.key).split('-');
      const left = enrichedPlayerPortfolio[whyTier]?.[Number(whySlot)];
      if (!(admitted && left && !left.quoteAvailability && left.quoteToken && left.quoteToken === whyOpen.token)) setWhyOpen(null);
    }
  }

  // The breakdown's sources: gated, the CURRENT enriched position (re-derived
  // every render, never the clicked object) and the identified context's maps;
  // flag-off, exactly the shipped ones.
  const bdAsset = gatedPath ? breakdownGated : breakdownAsset;
  const bdStartingPrices = gatedPath ? (gatedContext?.startingPrices || {}) : startingPrices;
  const bdThresholds = gatedPath ? (gatedContext?.thresholds || {}) : thresholds;

  // ── Quote integrity: pending and terminal shells (R-5, C-2) ──────────────
  // After every hook, like the loading return below. Pending shows no previous
  // battle, rows, comparison, details or quote request; the terminal states
  // name themselves. Excluded and flag-off never reach this.
  if (gatedPath && !admitted) {
    return <GatedShell mode={gate.mode} error={gate.error} tokens={tokens} onBack={onBack} />;
  }

  // ── Loading state ─────────────────────────────────────────────────────────

  if (loading && !agentBattle) {
    return (
      <div style={{
        minHeight: '100vh',
        background: tokens.bgApp || '#0D0E12',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <BattleLoadingIndicator tokens={tokens} />
      </div>
    );
  }

  // The board — the tier rows, shared by both layouts (one tree, one
  // landing order: `index` runs top to bottom across the seven slots).
  const boardRows = (
    <>
    {activeTiers.map((tier, tierIndex) => (
      <div key={tier.key}>
        <TierHeader tier={tier} />
        {Array.from({ length: tier.slots }).map((_, i) => {
          const rowKey = `${tier.key}-${i}`;
          const leftAsset = enrichedPlayerPortfolio[tier.key]?.[i] || null;
          const whyable = controllerOn && !!leftAsset?.symbol && !leftAsset.isCash;
          const isWhyOpen = whyable && whyOpen?.key === rowKey && whyOpen.symbol === leftAsset.symbol;
          const row = (
            <StockDispatchRow
              key={rowKey}
              leftAsset={leftAsset}
              rightAsset={enrichedOpponentPortfolio[tier.key]?.[i] || null}
              tier={tier.key}
              allocationLabel={`${tier.emoji} ${tier.allocation}`}
              isCryptoSlot={tier.hasCrypto && i === tier.slots - 1}
              onSymbolClick={gatedPath ? handleGatedSymbolClick : handleSymbolClick}
              onPointsClick={gatedPath ? handleGatedPointsClick : handlePointsClick}
              // BD-7 (2026-11-10): Why? → "See all levels ›" → 💣, only when Bomb
              // mode is on for this battle — absent off, so the row is the shipped one.
              {...(bombModeOn && whyable ? { onSeeAllLevels: handleSeeAllLevels } : {})}
              // Quote integrity (§7.2 item 1): the row names its side in the
              // click callbacks. Absent flag-off, so the row is the shipped one.
              {...(gatedPath ? { reportClickSide: true } : {})}
              // A2 (D-85): the player's current price beside the % change.
              // Keyed on the FLAG, not on `whyable` — the price is a fact about
              // a piece, not a property of the Why? door — and read inside the
              // row off `asset.currentPrice`, the field it already hands
              // computeProximity, so the row's price and the panel's tier
              // dollars cannot come from two sources (BUILD_RULES §9). Absent
              // flag-off, so the shipped row markup is byte-identical.
              {...(controllerOn ? { showCurrentPrice: true } : {})}
              // Cockpit Build 2b (§5.8): the call mark beside the player's symbol — ONLY with the flag on
              // and the battle cockpit-on, so the flag-off goldens photograph the shipped row.
              {...(cockpitRowMarks && leftAsset?.symbol && cockpitRowMarks[leftAsset.symbol] ? { callMark: cockpitRowMarks[leftAsset.symbol] } : {})}
              // A3.6 (D-97) — the bagger moment. Spread the same way the
              // price is, so flag-off markup is byte-identical.
              //
              // REDUCED MOTION IS DECIDED HERE, not in the row: the seed says
              // "reduced motion renders the tag and footer with no burst", and
              // the cleanest way to keep that promise is never to ask for the
              // burst. The footer is unaffected — it is text.
              {...(paneOn ? {
                baggerBurst: !reducedMotion && baggerMoment.burst.has(leftAsset?.symbol),
                baggerFooter: baggerFooterFor(leftAsset),
                reducedMotion,
              } : {})}
              {...(whyable ? {
                onWhy: (asset) => handleWhyToggle(rowKey, asset),
                whyOpen: isWhyOpen,
                whyLabel: BATTLE_VIEW_COPY.why,
                // A4.3: the button's short name and the id root of the facts
                // that describe it (the price change, the proximity text).
                whyName: BATTLE_VIEW_COPY.whyName(leftAsset.symbol),
                whyId: `why-${rowKey}`,
                // The row hands the panel the SAME proximity it just
                // rendered — one call, one number (hazard 15).
                renderWhy: (proximity) => (
                  <WhyPanel
                    key={`why-${rowKey}`}
                    symbol={leftAsset.symbol}
                    state={selectWhyState(latestDecision, leftAsset.symbol, lastScoredAt)}
                    // Phase B (seed §2): presence-gated — null until the
                    // server flag flips and an entry carries the stamp.
                    evidence={selectEvidence(latestDecision, leftAsset.symbol, lastScoredAt)}
                    // Intraday Data Build 1 (§9.1): the diagnostic block for
                    // THIS piece from the fetched view, through the one copy
                    // table; an empty list when there is no view.
                    intradayDiagnostic={intradayView ? BATTLE_VIEW_COPY.intradayDiagnostic(intradayView, leftAsset.symbol) : []}
                    proximity={proximity}
                    entryPrice={leftAsset.openPrice ?? null}
                    heldSince={leftAsset.swappedInAt || agentBattle?.activatedAt || null}
                    // A2.1: the two scoring tiers as prices, from the row's own
                    // baseline and its own baseATR — never a third source.
                    lines={deriveTierPrices(leftAsset.thresholdBaseline, leftAsset.baseATR, leftAsset.direction, leftAsset.rewardContext)}
                    // A2.1b: only the sentences of THIS tier's deploy
                    // rationale that name THIS piece — else nothing.
                    deployPlan={deployPlan}
                    deployPlanForSymbol={selectDeployPlanForSymbol(deployPlan, leftAsset.symbol, tier.key)}
                    trades={selectTradesForSymbol(agentBattle?.trades, leftAsset.symbol)}
                    onAskFollowUp={handleAskFollowUp}
                    onReadFullCheck={handleReadFullCheck}
                    // A2.3: the count and the door that opens the filtered
                    // tape. The count is only computed for the OPEN row, and
                    // this panel only renders when its row is the open one.
                    mentionCount={mentionCount}
                    onScopeToPiece={handleScopeToPiece}
                    // Phase C §1: the third door. Null flag-off, so the door row
                    // is the two-door row it is today.
                    onShowIt={showItOn ? handleShowIt : null}
                    researchUsed={researchUsed}
                    researchPending={researchPending}
                    researchError={researchError}
                    reducedMotion={reducedMotion}
                    headingId={`why-${rowKey}-heading`}
                  />
                ),
              } : {})}
            />
          );
          if (!controllerOn) return row;
          // Controller flag: the row's slot in the landing sequence
          // (top to bottom across tiers). The wrapper exists only to
          // host the wash; flag-off renders the bare row above.
          const rowIndex = activeTiers.slice(0, tierIndex).reduce((n, t) => n + t.slots, 0) + i;
          return (
            <div key={`${tier.key}-${i}`} style={{ position: 'relative' }}>
              {row}
              <LandingWash
                landingKey={landingKey}
                index={rowIndex}
                count={rowCount}
                reducedMotion={reducedMotion}
              />
            </div>
          );
        })}
      </div>
    ))}
    </>
  );
  const closedTrades = (
    <ClosedTradesSection
      closedTrades={agentBattle?.trades || []}
      defaultExpanded={false}
    />
  );

  // The chat — ONE AgentChat per layout (rulings §3.10): the desktop column
  // or the mobile sheet, never both, so `ensure-opener` fires once per mount
  // as today. Under the controller layout the chat renders alone (no
  // LiveActivityPanel, no sub-tabs).
  const chat = controllerOn ? (
    <AgentChat
      battleId={agentBattleId}
      agentId={agentBattle?.agentId}
      agentName={agentBattle?.agentContext?.agentName || 'Your Agent'}
      chatExchanges={chatExchanges}
      battleStatus={agentBattle?.status}
      statusFeed={statusFeed}
      trades={agentBattle?.trades || []}
      onSymbolClick={gatedPath ? handleGatedSymbolClick : handleSymbolClick}
      onSwitchToGameTape={openGameTape}
      knownTickers={knownTickers}
      dailyGrades={agentBattle?.dailyGrades || {}}
      chatBudgetUsed={agentBattle?.chatBudgetUsed || 0}
      reviewBudgetUsed={agentBattle?.reviewBudgetUsed || 0}
      proposalHistory={agentBattle?.proposalHistory || []}
      composerPrefill={composerPrefill}
      onComposerPrefillConsumed={handleComposerPrefillConsumed}
      receipts={receipts}
      // Voice-layer grounding §6.3: the client's belief about the CURRENT
      // directive for a chip filing — the subscribed doc's slot, never a guess.
      currentDirectiveThreadId={agentBattle?.directive?.directiveThreadId ?? null}
      // A2.2: the tape's trade and check cards, merged into the chat's one
      // timeline. Built above from the subscribed doc; null flag-off.
      tapeEntries={tapeEntries}
      // A2.3: the scoped stream and the way out of it.
      scopeSymbol={scopeSymbol}
      onClearScope={handleClearScope}
      // A3.2 (D-93): inside the composer under the pane, above the stream
      // otherwise. Flag-off and pane-off are byte-identical — the chat golden
      // proves it.
      scopeInComposer={paneOn}
      // A3.6 (D-97): the arrival fade, pane-only — the chat is the card's other
      // home and one arrival fades in each place it is rendered, once.
      tradeFadeIn={paneOn}
      reducedMotion={reducedMotion}
      // Cockpit Build 2b (§5.9): while a cockpit command is live, the composer says a directive replaces it.
      {...(cockpitLive ? { cockpitCommand: { family: 'call', symbol: cockpitLive.symbol } } : {})}
      openCheck={openCheck}
      controllerLayout
      // Item 11: the controller's own line when a send never reaches the
      // model. Passed on the FLAG, beside the layout rather than through it.
      controllerCopy
      // Peek is the composer alone: the message list is collapsed so the
      // sheet can size itself to the handle + the composer, however tall the
      // draft grows (review CR3).
      // A2.4: at peek the chat is its composer — on both shells now, since the
      // desktop strip is the same collapsed state.
      //
      // A3.2: never collapsed under the pane. `listCollapsed` was the peek
      // detent's way of showing the composer alone; the pane has no peek, and
      // hiding the stream is the SECTION's job (the panel it sits in gets
      // `display: none` when Bench or Tape shows). Collapsing it here as well
      // would hide the chat inside a visible Chat section.
      listCollapsed={paneOn ? false : !chatOpen}
    />
  ) : null;

  // A3.1 / F3 — THE MARK, built once, rendered at exactly ONE point per shell,
  // for the same reason the pane is. The two shells anchor it differently (the
  // desktop board column vs the visual viewport) and that is the ONLY
  // difference: one element definition means the phone can never drift from the
  // desktop in what the mark shows, only in where it stands.
  // Cockpit Build 2a (review L5-1): the phone's mark steps aside while the
  // cockpit sheet is open — it floats above the modal (z 51 over 45) and would
  // cover the sheet's override button. Absent, in the same child slot, so the
  // shipped layout is untouched whenever the sheet is shut.
  const characterMark = paneOn && !phoneSheetOpen ? (
    <CharacterAvatar
      markRef={characterMarkRef}
      agentBattle={agentBattle}
      playerScore={displayPlayerScore}
      opponentScore={displayOpponentScore}
      {...comparisonProp}
      bubble={paneBubble}
      unread={paneUnread}
      onOpen={handleExpandChat}
      onOpenBubble={handleOpenPaneOnChat}
      isDesktop={isDesktop}
      viewportInset={viewportInset}
      reducedMotion={reducedMotion}
    />
  ) : null;

  // A3.2 — THE PANE, built once and rendered at exactly ONE point per shell
  // (the desktop column or the mobile overlay, never both). `chat` above is the
  // single AgentChat element and it is handed in here, so "one AgentChat per
  // layout" (rulings §3.10) holds by construction rather than by a count.
  //
  const characterPane = paneOn ? (
    <CharacterPane
      agentBattle={agentBattle}
      playerScore={displayPlayerScore}
      opponentScore={displayOpponentScore}
      {...comparisonProp}
      open={pane.open}
      section={pane.section}
      onSelectSection={pane.setSection}
      onClose={handleCollapseChat}
      isDesktop={isDesktop}
      showArchetype={isDesktop && (cockpitOn ? paneHasCockpitArchetypeRoom : paneHasArchetypeRoom)}
      reducedMotion={reducedMotion}
      // Cockpit Build 2a (§5): the computed list, the Cockpit panel (desktop
      // only), and the Chat tab's unread count — only while cockpit-on, so the
      // shipped pane renders exactly as before.
      sections={paneSections}
      cockpit={cockpitPanel}
      // §5 is a DESKTOP rule: the phone overlay stays as shipped (§6) — review L4-8.
      chatUnread={cockpitOn && isDesktop ? paneUnread : 0}
      // The desktop sheet is modal within the pane: its tabs and collapse wait (review L4-4).
      controlsInert={cockpitOn && isDesktop && cockpitSheetOpen}
      chat={chat}
      overflow={<PaneOverflow />}
      bench={<PaneBench bench={benchState} onShowIt={showItOn ? handleShowIt : null} researchUsed={researchUsed} researchPending={researchPending} researchError={researchError} />}
      tape={(
        <PaneTape
          battleId={agentBattleId}
          tapeEntries={tapeEntries}
          statusFeed={statusFeed}
          feedBookmarks={feedBookmarks}
          tokens={tokens}
          reducedMotion={reducedMotion}
        />
      )}
    />
  ) : null;

  // Game Tape, full-screen (A4): the shipped view over the page, with the
  // way back first in the tab order. Nothing in GameTapeView changes.
  const gameTapeOverlay = controllerOn && gameTapeOpen ? (
    <motion.div
      role="region"
      aria-label={BATTLE_VIEW_COPY.gameTape}
      data-game-tape="open"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={motionToken('fade', { reducedMotion })}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background: cssVar('bg-dashboard'),
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        padding: isDesktop ? '8px 24px 0' : '8px 12px 0',
        background: cssVar('bg-agent'),
      }}>
        <button
          ref={gameTapeBackRef}
          type="button"
          onClick={closeGameTape}
          data-game-tape-back="1"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            color: cssVar('teal'),
            fontSize: 13,
            fontWeight: 600,
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            padding: '8px 6px',
            minHeight: 44,
            borderRadius: 8,
          }}
        >
          <ChevronLeft size={16} />
          <span>{BATTLE_VIEW_COPY.gameTapeBack}</span>
        </button>
      </div>
      <div style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <GameTapeView
          agentBattle={agentBattle}
          agentBattleId={agentBattleId}
          statusFeed={statusFeed}
          feedBookmarks={feedBookmarks}
          tokens={tokens}
          onCitationTap={handleCitationTap}
        />
      </div>
    </motion.div>
  ) : null;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div style={{
      // Desktop under the flag: the columns fill the viewport and the board
      // column scrolls, so the chat column has a bounded height. Mobile and
      // flag-off: the page scrolls as today. Cockpit Build 2a (§6): the phone
      // takes the desktop's viewport-high layout while cockpit-on, so the
      // header, THIS TURN and the switch stay pinned above the two screens.
      ...(controllerOn && isDesktop ? { height: viewportHeight } : (controllerOn && phoneCockpit
        ? { height: phoneCockpitHeight, minHeight: PHONE_COCKPIT_MIN_HEIGHT_PX }
        : { minHeight: '100vh' })),
      background: tokens.bgApp || '#0D0E12',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Matchups animated backdrop (flag-gated) — canvas particle/constellation
          network, teal/mint, pointer-events:none. Fixed full-viewport but below
          all interactive layers (canvas z1 < tab content z2 < chrome z3) and only
          mounted on the Matchups tab, so it never runs on Command/Game Tape. */}
      {isMatchupsBackdropOn() && (controllerOn ? !gameTapeOpen : activeTab === 'matchups') && (
        <BaggerBombBackground
          colors={BACKDROP_COLORS}
          lineColor={BACKDROP_LINE}
          glowColors={BACKDROP_GLOW}
          honorReducedMotion
        />
      )}

      {/* ═══ PERSISTENT TOP SECTION ═══ */}
      {/* HAZARD 39. This section is opaque at z3 over the BaggerBombBackground
          canvas at z1, which is why the shipped header has never shown a star.
          The arena header IS the starfield's floor (D-96), so under the pane
          flag the fill drops to a translucent scrim and the existing canvas
          shows through — no second starfield is mounted, and the ambient drift
          stays exactly what it is today. Pane-off keeps the opaque fill. */}
      <div style={{
        flexShrink: 0,
        background: paneOn ? 'rgba(var(--ft-shadow-rgb), 0.42)' : (tokens.bgAgent || '#1C1A27'),
        position: 'relative',
        zIndex: 3,
        ...(controllerOn && gameTapeOpen ? { visibility: 'hidden' } : {}),
        // Cockpit Build 2a (§6): pinned on the phone — a tall book Why? scrolls
        // inside this region instead of pushing the two screens off the page.
        ...(phoneCockpit ? { maxHeight: '50%', overflowY: 'auto' } : {}),
      }} inert={phoneSheetOpen || undefined}>
        {/* Back button bar */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: isDesktop ? '8px 24px 0' : '8px 12px 0',
        }}>
          <button
            onClick={onBack}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              color: '#5eead4',
              fontSize: 13,
              fontWeight: 600,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '8px 6px',
              minHeight: 44,
              borderRadius: 8,
            }}
          >
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Agent Presence face was moved into ScoreHeader (next to the name/score
                it reflects). This chrome cluster keeps the watchlist chip + status dot. */}
            {/* Phase 5B2 — read-only equipped-watchlist indicator (Q7c).
                Sourced from the frozen agentContext.equippedWatchlist snapshot. */}
            {/* The watchlist chip (shipped, flag-independent until now).
                A3.5 (D-94): NOT RENDERED under the pane — its bare name lives
                in Bench's subtitle, from the same field. Pane-off keeps it, and
                the controller-on golden pins that. */}
            {!paneOn && getEquippedWatchlistLabel(agentBattle?.agentContext?.equippedWatchlist) && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 6,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#5eead4',
                background: 'rgba(94,234,212,0.12)',
                border: '1px solid rgba(94,234,212,0.24)',
              }}>
                <Bookmark size={10} />
                {!paneOn && getEquippedWatchlistLabel(agentBattle.agentContext.equippedWatchlist)}
              </span>
            )}

            {/* Game Tape (A4, controller flag): the one header link.
                A3.4 (D-94): NOT RENDERED under the pane, where Tape is a
                section. `gameTapeOpen` then stays false for the life of the
                mount and its five consumers — the backdrop, the top section,
                the layout, the sheet and chatVisible — are inert without an
                edit to any of them. */}
            {controllerOn && !paneOn && (
              <button
                ref={gameTapeLinkRef}
                type="button"
                onClick={openGameTape}
                data-game-tape-link="1"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 10px',
                  minHeight: 32,
                  borderRadius: 8,
                  border: `1px solid rgba(${cssVar('teal-rgb')}, 0.24)`,
                  background: 'transparent',
                  color: cssVar('teal'),
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  cursor: 'pointer',
                }}
              >
                {BATTLE_VIEW_COPY.gameTape}
                {hasGameTapeDot && (
                  <span
                    aria-hidden="true"
                    data-game-tape-dot="1"
                    style={{ width: 6, height: 6, borderRadius: '50%', background: cssVar('teal') }}
                  />
                )}
              </button>
            )}

            {agentBattle?.status && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 10,
                fontWeight: 600,
                color: agentBattle.status === 'active' ? '#5eead4' : tokens.textFaint,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
              }}>
                <div style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: agentBattle.status === 'active' ? '#5eead4' : tokens.textFaint,
                }} />
                {agentBattle.status}
              </div>
            )}
          </div>
        </div>

        {/* Score header — the arena under the pane flag (A3.0, D-96), the
            shipped header otherwise. The else-arm is the A2 JSX untouched, and
            AgentBattleScreen.paneOff.golden.test.jsx holds it to that. */}
        {paneOn ? (AGENT_FORM_BATTLE_ENABLED ? (
          // Agent form build S1: the forms' moods read the cockpit feed and the clock through this scope.
          <BattleAgentFormScope cockpitFeed={cockpitFeed}>
            <ArenaHeader
              agentBattle={agentBattle}
              isDesktop={isDesktop}
              playerScore={displayPlayerScore}
              opponentScore={displayOpponentScore}
              {...comparisonProp}
              dayLabel={computeDayLabel(agentBattle?.timing)}
              turnLine={turnLine}
              landingKey={landingKey}
              rowCount={rowCount}
              reducedMotion={reducedMotion}
              onOpenBook={handleBookWhyToggle}
              bookOpen={bookWhyOpen}
              bookName={BATTLE_VIEW_COPY.whyBookName}
            />
          </BattleAgentFormScope>
        ) : (
          <ArenaHeader
            agentBattle={agentBattle}
            isDesktop={isDesktop}
            playerScore={displayPlayerScore}
            opponentScore={displayOpponentScore}
            {...comparisonProp}
            dayLabel={computeDayLabel(agentBattle?.timing)}
            turnLine={turnLine}
            landingKey={landingKey}
            rowCount={rowCount}
            reducedMotion={reducedMotion}
            onOpenBook={handleBookWhyToggle}
            bookOpen={bookWhyOpen}
            bookName={BATTLE_VIEW_COPY.whyBookName}
          />
        )) : (
          <ScoreHeader
            agentBattle={agentBattle}
            tokens={tokens}
            isDesktop={isDesktop}
            playerScore={displayPlayerScore}
            opponentScore={displayOpponentScore}
            {...comparisonProp}
            statusFeed={statusFeed}
            turnLine={turnLine}
            landingKey={landingKey}
            rowCount={rowCount}
            reducedMotion={reducedMotion}
            onOpenBook={controllerOn ? handleBookWhyToggle : null}
            bookOpen={bookWhyOpen}
            bookName={controllerOn ? BATTLE_VIEW_COPY.whyBookName : null}
          />
        )}

        {/* Book-level Why? (Phase A, controller flag): the latest decision for
            the whole book, then This turn (A3), then the one door. */}
        {controllerOn && (
          <AnimatePresence initial={false}>
            {bookWhyOpen ? (
              <WhyPanel
                key={`book-${bookOpenCount}`}
                symbol={null}
                state={selectWhyState(latestDecision, null, lastScoredAt)}
                deployPlan={deployPlan}
                onAskFollowUp={handleAskFollowUp}
                onCloseBook={handleCloseBookWhy}
                reducedMotion={reducedMotion}
                headingId="why-book-heading"
              />
            ) : null}
          </AnimatePresence>
        )}

        {/* Film Room banner — appears once the first daily review has been filed */}
        {onOpenFilmRoom && Array.isArray(agentBattle?.dailyReviews) && agentBattle.dailyReviews.length >= 1 && (
          <FilmRoomBanner
            onOpen={() => onOpenFilmRoom(agentBattle)}
            dailyReviewCount={agentBattle.dailyReviews.length}
            status={agentBattle.status}
            tokens={tokens}
          />
        )}

        {/* Tab bar — not rendered under the controller flag (A4): the board
            and the chat share the page; Game Tape is the header link above. */}
        {!controllerOn && (
          <TabBar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            hasCommandDot={hasCommandDot}
            commandDotColor={commandDotColor}
            hasGameTapeDot={hasGameTapeDot}
            isDesktop={isDesktop}
          />
        )}
      </div>

      {controllerOn ? (
        /* ═══ THE CONTROLLER LAYOUT (A4) — board and chat, no tab bar ═══
           Desktop: board left (~60%), the chat right (~40%), both under the
           score header; the board column scrolls. Mobile: header, This turn,
           the board as the page; the chat as a non-modal sheet (ChatSheet). */
        <div
          data-layout={isDesktop ? 'desktop' : 'mobile'}
          // A3.2: on the phone the pane opens OVER the board, so the board
          // beneath it is dimmed and taken out of the accessibility tree —
          // the mock's choice and the seed's ruling 3. On desktop the pane is
          // a column beside a board that stays live, so neither applies.
          {...(paneOn && !isDesktop && pane.open ? { 'aria-hidden': 'true', 'data-board-dimmed': '1' } : {})}
          // Cockpit Build 2a: the phone sheet is modal — the layout beneath it is inert.
          inert={phoneSheetOpen || undefined}
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'row',
            ...(paneOn && !isDesktop && pane.open
              ? { filter: 'brightness(0.55) saturate(0.7)', pointerEvents: 'none' }
              : {}),
            // A2.4: collapsed, the desktop chat column sits on its own line
            // beneath a full-width board — as a COLUMN, not as a wrapped row
            // (review RB-F12, then RA-F7). Either way the chat keeps ONE
            // parent across the collapse, which is the property that matters
            // (see the column); the direction is how the two lines are sized.
            //
            // Wrapping got the picture and lost the scrolling. A multi-line
            // flex container sizes each line to its CONTENT (CSS Flexbox
            // §9.4), not to the container, so the board's line grew to the
            // board's full height, the board's own `overflow-y: auto` scroller
            // inside it never had a bounded height to scroll within, and the
            // PAGE scrolled instead — carrying the strip, and the unread dot
            // the seed puts on it, below the fold. `alignContent:'flex-start'`
            // fixed only the opposite case, a board shorter than the viewport.
            //
            // A column is single-line: the board takes `1 1 0%` of a definite
            // height with `minHeight: 0`, so its inner scroller bounds; the
            // strip takes `0 0 auto` and stays pinned at the bottom of the
            // viewport, which is the ruled picture. Children stretch to the
            // full width on the cross axis, so nothing needs a width.
            //
            // jsdom does no layout, so what the rows below can hold is the
            // style contract — the direction and both children's flex — not
            // the pixels. The pixels want the founder's smoke.
            ...(isDesktop && !rightColumnOpen ? { flexDirection: 'column' } : {}),
            position: 'relative',
            zIndex: 2,
            ...(gameTapeOpen ? { visibility: 'hidden' } : {}),
          }}
        >
          {/* The board column. A2.4: on the desktop it takes the FULL width
              while the chat is collapsed, and carries the strip at its
              bottom — so the collapse is a real gain of board, not a gap
              where the column was. The board itself keeps its own scroller
              inside, so the strip stays put while the board scrolls. */}
          <div
            data-board="1"
            style={isDesktop ? {
              // Open, the board is the wide side of a row. Collapsed, the row
              // IS a column and the board is its growing item: `1 1 0%` plus
              // `minHeight: 0` is what gives the scroller inside it a definite
              // height to bound against (review RA-F7). `0 0 100%` here would
              // be a basis of 100% of the HEIGHT under a column direction.
              flex: rightColumnOpen ? '3 1 0%' : '1 1 0%',
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              // A3.1: the avatar is absolutely positioned INSIDE this column,
              // so the column has to be its containing block. The layout
              // container has `position: relative`; this one did not.
              ...(paneOn ? { position: 'relative' } : {}),
            } : (phoneCockpit ? {
              // Cockpit Build 2a (§6): the pinned region over the track; each
              // screen carries the mark's clearance and scrolls on its own.
              flex: '1 1 auto',
              minWidth: 0,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
            } : {
              flex: '1 1 auto',
              minWidth: 0,
              // A3.1 (D-93): under the pane the sheet is on its way out and the
              // board reserves the AVATAR's clearance instead of the sheet's
              // peek, so the last row can scroll clear of the mark. Pane-off
              // keeps the sheet's reservation exactly as merged.
              // F3 NARROWED WHAT THIS BUYS on the phone — see CharacterAvatar's
              // note: a viewport-fixed mark is cleared at the scroll END, not
              // at every scroll position.
              paddingBottom: paneOn ? AVATAR_CLEARANCE_PX : sheetPeekPx({ commandLine: Boolean(cockpitLive) }) + 32,
              // F3: no `position: relative` here any more. It existed only to be
              // the phone mark's containing block, and the phone's mark is now
              // fixed to the viewport at the root. Dropping it returns this
              // column to exactly the shipped pane-off shape — which never had
              // it — so no other absolute descendant can move.
            })}
          >
            {phoneCockpit ? (
              <>
                {/* Cockpit Build 2a (§6) — PINNED: THIS TURN (unchanged in
                    content) and the Board · Cockpit switch above the track. */}
                <div data-phone-pinned="1" style={{ flexShrink: 0 }}>
                  {thisTurnStrip}
                  <div style={{ padding: '6px 12px 8px' }}>
                    <CockpitSwitch screen={phoneScreen} onSelect={setPhoneScreen} needsYou={cockpitFeed?.needsYouCount ?? 0} reducedMotion={reducedMotion} />
                  </div>
                </div>
                <BoardCockpitTrack
                  screen={phoneScreen}
                  onScreen={setPhoneScreen}
                  reducedMotion={reducedMotion}
                  cockpitScrollRef={cockpitScrollRef}
                  lockCockpit={cockpitSheetOpen}
                  board={<div data-phone-board="1" style={{ paddingBottom: AVATAR_CLEARANCE_PX }}>{boardRows}{closedTrades}</div>}
                  cockpit={<div data-phone-cockpit="1" style={{ paddingBottom: AVATAR_CLEARANCE_PX }}>{cockpitFeedElement}</div>}
                />
              </>
            ) : (
            <div
              data-board-scroll={isDesktop ? '1' : undefined}
              // A3.1 (review lens 5 F6): the DESKTOP scroller reserves the mark's
              // clearance too. The first draft reserved it on the phone only, so
              // at scroll end the last row's controls sat under the mark and its
              // bubble — the exact thing brief §2.1 promises will not happen, on
              // the shell where the pane can be folded away and the mark is the
              // only door back.
              style={isDesktop
                ? { flex: 1, minHeight: 0, overflowY: 'auto', paddingBottom: paneOn ? AVATAR_CLEARANCE_PX : 24 }
                : undefined}
            >
              {/* This turn (Phase A) — its one home, above the board. */}
              {thisTurnStrip}
              {boardRows}
              {closedTrades}
            </div>
            )}
            {/* The character (A3.1, D-91). One mark per layout, inside the board
                column and above its scroller, so it stays put while the board
                scrolls. */}
            {/* A3.2 (the seed's ruling 4): while the pane is open the character
                stands in the pane's HEADER, and there is no second mark on the
                board's corner. Collapsed, it comes back here.

                F3: DESKTOP ONLY. The desktop board column IS the mark's
                containing block and its scroller lives inside, so absolute
                here is right. The phone's board column is not a scroller — the
                page is — so the same markup put the mark at the bottom of the
                board's CONTENT, off screen until you scrolled to the end. The
                phone's mark is rendered at the root instead, fixed to the
                viewport; see the note there. */}
            {AGENT_FORM_BATTLE_ENABLED ? paneOn && isDesktop && !pane.open && <BattleAgentFormScope cockpitFeed={cockpitFeed}>{characterMark}</BattleAgentFormScope> : paneOn && isDesktop && !pane.open && characterMark}
          </div>
          {/* ONE CHILD SLOT, not two (A3.2). The pane and the A2 column are
              branches of a single expression, deliberately: React derives
              useId from a child's position among its siblings, so adding the
              pane as a SECOND slot renamed the sheet's aria-controls target
              from _R_4_ to _R_5_ — a real change to the pane-OFF render, which
              the controller-on golden caught. A branch inside one slot leaves
              every sibling index where it was. */}
          {isDesktop && (paneOn ? (
            /* A3.2 (D-93) — THE PANE IS THE DESKTOP'S RIGHT COLUMN. Collapsed,
               it is `display: none` — HIDDEN, never unmounted, which the review
               fixed and this comment kept describing the old way — and the
               board takes the full width with the mark floating on it (the
               brief's state 2). That is the pane's
               whole "two states, not three detents": there is no strip left
               behind, because the mark and its bubble are what the strip was
               for. The chat still has ONE tree position — inside this pane, on
               both shells (hazard 45). */
            <div
              id={CHAT_COLUMN_ID}
              data-chat-column="1"
              data-chat-collapsed={pane.open ? 'false' : 'true'}
              style={pane.open
                ? { flex: '2 1 0%', minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }
                // COLLAPSED IS HIDDEN, NOT ABSENT (hazard 45). The column keeps
                // its place in the tree so the chat inside it keeps its draft,
                // its in-flight send and its scroll; `display: none` is what
                // gives the board the full width.
                : { display: 'none' }}
            >
              {AGENT_FORM_BATTLE_ENABLED ? <BattleAgentFormScope cockpitFeed={cockpitFeed}>{characterPane}</BattleAgentFormScope> : characterPane}
            </div>
          ) : (
            /* THE CHAT'S ONE HOME ON THE DESKTOP (A2.4, review L2-F1 / L5-F7).
               Collapsed and open are the SAME element with different chrome
               and a different flex basis — never two tree positions. React
               reconciles by position, so rendering `{chat}` in two places made
               every collapse and every expand a full unmount: the typed draft,
               the optimistic bubbles of a send still in flight, the error
               banner and the scope's own scroll memory all went with it. A4
               paid for the draft-survival rule explicitly (F13); a one-click
               control that discards a half-typed message is not a layout
               choice.

               Collapsed, the row wraps: the board takes the whole first line
               and this column takes the whole second, which is the ruled
               layout (the board at full width, the strip beneath it). */
            <div
              id={CHAT_COLUMN_ID}
              data-chat-column="1"
              data-chat-collapsed={chatOpen ? 'false' : 'true'}
              style={{
                minWidth: 0,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                ...(chatOpen ? {
                  flex: '2 1 0%',
                  borderLeft: `1px solid rgba(${cssVar('scrim-rgb')}, 0.07)`,
                } : {
                  // Collapsed: hug the strip's own content at the bottom of
                  // the column, and drop the border that separated two side-
                  // by-side panes — there is nothing to its left any more.
                  flex: '0 0 auto',
                  width: '100%',
                }),
              }}
            >
              {chatOpen ? (
                /* The way out of the column, named for what it does next. */
                <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '6px 8px 0' }}>
                  <button
                    ref={collapseControlRef}
                    type="button"
                    onClick={handleCollapseChat}
                    aria-expanded="true"
                    aria-controls={CHAT_COLUMN_ID}
                    aria-label={BATTLE_VIEW_COPY.sheetCollapse}
                    data-chat-collapse="1"
                    style={{
                      background: 'transparent',
                      border: `1px solid rgba(${cssVar('scrim-rgb')}, 0.12)`,
                      borderRadius: 8,
                      color: cssVar('text-secondary'),
                      cursor: 'pointer',
                      width: 32,
                      height: 26,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      lineHeight: 1,
                    }}
                  >
                    <span aria-hidden="true">▾</span>
                  </button>
                </div>
              ) : (
                <PeekStrip
                  expandRef={expandControlRef}
                  controlsId={CHAT_COLUMN_ID}
                  turnText={turnLine?.text ?? null}
                  line={peekLine}
                  unread={Boolean(hasCommandDot)}
                  unreadColor={hasPendingProposal ? cssVar('amber') : cssVar('teal')}
                  onExpand={handleExpandChat}
                />
              )}
              {chat}
            </div>
          ))}
        </div>
      ) : (
      /* ═══ TAB CONTENT (flag-off: the shipped tabbed screen) ═══ */
      <div style={activeTab === 'matchups' ? {
        flex: 1,
        overflowY: 'auto',
        paddingBottom: 100,
        position: 'relative',
        zIndex: 2,
      } : {
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
      }}>
        <AnimatePresence mode="wait">
          {/* ── Matchups Tab ──────────────────────────────────────────── */}
          {activeTab === 'matchups' && (
            <motion.div
              key="matchups"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.15 }}
            >
              {/* This turn (Phase A, controller flag) — above the board. */}
              {thisTurnStrip}
              {boardRows}

              {/* Closed trades */}
              {closedTrades}
            </motion.div>
          )}

          {/* ── Command Center Tab ────────────────────────────────────── */}
          {activeTab === 'command' && (
            <motion.div
              key="command"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.15 }}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <AgentChat
                battleId={agentBattleId}
                agentId={agentBattle?.agentId}
                agentName={agentBattle?.agentContext?.agentName || 'Your Agent'}
                chatExchanges={chatExchanges}
                battleStatus={agentBattle?.status}
                statusFeed={statusFeed}
                trades={agentBattle?.trades || []}
                onSymbolClick={gatedPath ? handleGatedSymbolClick : handleSymbolClick}
                onSwitchToGameTape={() => setActiveTab('gametape')}
                knownTickers={knownTickers}
                // Phase 6: review-mode props
                dailyGrades={agentBattle?.dailyGrades || {}}
                chatBudgetUsed={agentBattle?.chatBudgetUsed || 0}
                reviewBudgetUsed={agentBattle?.reviewBudgetUsed || 0}
                // pendingProposal prop removed (2026-05-19): dropped on the floor by
                // AgentChat pending post-launch revival of the proposal flow.
                // See AUTHORITY_MODE_POST_LAUNCH_BACKLOG.md.
                proposalHistory={agentBattle?.proposalHistory || []}
                // Phase A (controller flag): the Why? door's prefill. Null
                // flag-off — the chat never sees the prop.
                composerPrefill={controllerOn ? composerPrefill : null}
                onComposerPrefillConsumed={controllerOn ? handleComposerPrefillConsumed : null}
                receipts={receipts}
                // Voice-layer grounding §6.3: the client's belief about the CURRENT
                // directive for a chip filing — the subscribed doc's slot, never a guess.
                currentDirectiveThreadId={agentBattle?.directive?.directiveThreadId ?? null}
                // A2.2: null flag-off, so this shipped mount keeps the slim
                // trade line byte for byte (the tabbed tree is not rendered
                // under the flag — the controller layout replaces it).
                tapeEntries={controllerOn ? tapeEntries : null}
              />
            </motion.div>
          )}

          {/* ── Game Tape Tab ─────────────────────────────────────────── */}
          {activeTab === 'gametape' && (
            <motion.div
              key="gametape"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.15 }}
              style={{
                flex: 1,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <GameTapeView
                agentBattle={agentBattle}
                agentBattleId={agentBattleId}
                statusFeed={statusFeed}
                feedBookmarks={feedBookmarks}
                tokens={tokens}
                onCitationTap={handleCitationTap}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}

      {/* The mobile sheet sits OUTSIDE the layout container (review CR1): a
          `position: fixed` element inside that `z-index: 2` stacking context
          would be painted over by the header (`z-index: 3`) at the full
          detent. Here it stacks at the root, above the header, below the
          Game Tape overlay — and hides with the page while the tape is up. */}
      {/* A3.2 (D-93) — the phone's pane: full height OVER the dimmed board, with
          a close that returns to the mark. Not a third detent and not a pushed
          page (the seed's ruling 3). Rendered OUTSIDE the layout container for
          the same stacking reason the sheet is (review CR1), and in the SAME
          child slot the sheet occupies — see the desktop column's note on
          useId. */}
      {!isDesktop && (paneOn ? (
        // A FRAGMENT, not a second child slot (the useId note on the desktop
        // column). The pane-OFF arm below keeps its position among this root's
        // children either way, so the golden's tree is untouched; only the
        // pane-ON arm gains the mark.
        <>
        {/* F3 — THE PHONE'S MARK, FIXED TO THE VIEWPORT, at the ROOT.
            Rendered here rather than inside the board column for two reasons.
            The board column is not the phone's scroller (the page is), so an
            absolute mark hung at `bottom` sat at the end of the board's
            CONTENT — the founder's report. And a `fixed` descendant is trapped
            by any ancestor with a filter or a transform, which the layout
            container acquires the moment the pane opens; at the root there is
            no such ancestor to be trapped by.
            Two gates the board column used to give it for free, now explicit:
            the mark hides while the Game Tape is up (the layout container did
            that with `visibility: hidden`), and it is absent while the pane is
            open (the character stands in the pane's header instead). */}
        {AGENT_FORM_BATTLE_ENABLED ? !pane.open && !gameTapeOpen && <BattleAgentFormScope cockpitFeed={cockpitFeed}>{characterMark}</BattleAgentFormScope> : !pane.open && !gameTapeOpen && characterMark}
        {/* Cockpit Build 2a (§7.5): the phone's modal bottom sheet, at the root
            for the same stacking reason the mark is here. */}
        {phoneCockpit ? cockpitSheetElement : null}
        {phoneCockpit ? cockpitBenchElement : null}
        <div
          data-pane-overlay="1"
          data-pane-open={pane.open ? 'true' : 'false'}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 40,
            // Closed is HIDDEN, not absent, for the same reason the desktop
            // column is (hazard 45): the chat inside keeps its draft. `display:
            // none` also takes the fixed layer out of the way of the board
            // beneath it.
            display: pane.open ? 'flex' : 'none',
            flexDirection: 'column',
            background: `rgba(${cssVar('shadow-rgb')}, 0.55)`,
          }}
        >
          {AGENT_FORM_BATTLE_ENABLED ? <BattleAgentFormScope cockpitFeed={cockpitFeed}>{characterPane}</BattleAgentFormScope> : characterPane}
        </div>
        </>
      ) : controllerOn && (
        <ChatSheet
          detent={sheet.detent}
          onDetentChange={sheet.setDetent}
          returnFocusRef={sheet.returnFocusRef}
          viewportHeight={viewportHeight}
          turnText={turnLine?.text ?? null}
          peekLine={peekLine}
          unread={Boolean(hasCommandDot)}
          unreadColor={hasPendingProposal ? cssVar('amber') : cssVar('teal')}
          reducedMotion={reducedMotion}
          hidden={gameTapeOpen}
        >
          {chat}
        </ChatSheet>
      ))}

      {gameTapeOverlay}

      {/* ═══ MODALS ═══ */}
      <DebateModal
        isOpen={debateOpen}
        onClose={() => setDebateOpen(false)}
        battleId={agentBattleId}
        targetSymbol={debateSymbol}
        tokens={tokens}
      />

      <ForgeCitationCard
        isOpen={citationOpen}
        onClose={() => setCitationOpen(false)}
        ruleId={citationRuleId}
        battleData={agentBattle}
        statusFeed={statusFeed}
        tokens={tokens}
      />

      {gatedPath ? (
        /* Quote integrity (§7.2): ONE child slot, like the shipped modal. A
           held position opens only with a qualified current — the controlled
           view, bound to that observation (no builder chain, no wsPrice, no
           price fetch). A non-held name keeps the legacy builder and modal,
           with navigation to a held name routed back through admission. */
        heldResearch ? (
          <AssetResearchModal
            key={`held|${heldResearch.controlledQuote.posKey}|${researchView.token}`}
            asset={heldResearch.asset}
            onClose={closeGatedResearch}
            showActionButton={false}
            isGameContext={true}
            version={2}
            agentBattleMount
            defaultTab="baggerbomb"
            defaultTimeframe="bomb"
            controlledQuote={heldResearch.controlledQuote}
            {...(bombModeOn ? { bombContext: bombContextFor(heldResearch.asset.symbol, { posKey: heldResearch.controlledQuote.posKey }) } : {})}
            {...(bombModeOn && bombLevelsDoor === heldResearch.asset.symbol ? { opensOnBomb: true } : {})}
            {...(sheetModeOn ? { sheetContext: sheetContextFor(heldResearch.asset.symbol, { posKey: heldResearch.controlledQuote.posKey }, true) } : {})}
          />
        ) : (researchView?.kind === 'nonheld' && stableResearchAsset ? (
          <AssetResearchModal
            asset={stableResearchAsset}
            onClose={closeGatedResearch}
            showActionButton={false}
            isGameContext={true}
            version={2}
            agentBattleMount
            defaultTab="baggerbomb"
            defaultTimeframe="bomb"
            wsPrice={effectivePrices[stableResearchAsset?.symbol]}
            onNavigateAdmission={handleNavigateAdmission}
            {...(bombModeOn ? { bombContext: bombContextFor(stableResearchAsset.symbol, { positionId: stableResearchAsset.positionId ?? null }) } : {})}
            {...(bombModeOn && bombLevelsDoor === stableResearchAsset.symbol ? { opensOnBomb: true } : {})}
            {...(sheetModeOn ? { sheetContext: sheetContextFor(stableResearchAsset.symbol, { positionId: stableResearchAsset.positionId ?? null }) } : {})}
          />
        ) : null)
      ) : stableResearchAsset && (
        <AssetResearchModal
          asset={stableResearchAsset}
          onClose={() => setResearchAsset(null)}
          showActionButton={false}
          isGameContext={true}
          version={2}
          agentBattleMount
          defaultTab="baggerbomb"
          defaultTimeframe="bomb"
          wsPrice={effectivePrices[stableResearchAsset?.symbol]}
          {...(bombModeOn ? { bombContext: bombContextFor(stableResearchAsset.symbol, { positionId: stableResearchAsset.positionId ?? null }) } : {})}
          {...(bombModeOn && bombLevelsDoor === stableResearchAsset.symbol ? { opensOnBomb: true } : {})}
          {...(sheetModeOn ? { sheetContext: sheetContextFor(stableResearchAsset.symbol, { positionId: stableResearchAsset.positionId ?? null }) } : {})}
        />
      )}

      <TermResearchModal
        termToken={selectedTerm}
        isOpen={!!selectedTerm}
        onClose={() => setSelectedTerm(null)}
      />


      {bdAsset && (
        <ScoreBreakdownPopover
          asset={{
            symbol: bdAsset.symbol,
            gain: bdAsset.priceChange || 0,
            threshold: bdThresholds[bdAsset.symbol]?.threshold || bdAsset.baseATR || 2.5,
            // P4 flat6: the per-asset override (tournament docs) wins; tiered
            // assets never carry it — resolution unchanged for them.
            tierMultiplier: bdAsset.tierMultiplier ?? (CONVICTION_MULTIPLIERS[bdAsset.tier] || 1.0),
            baggerBombs: bdAsset.badges?.filter(b =>
              b === 'bagger' || b === 'doubleBagger' || b === 'tenBagger'
            ).length || 0,
            busts: bdAsset.badges?.filter(b =>
              b === 'bust' || b === 'crash' || b === 'meltdown'
            ).length || 0,
            basePoints: Math.round((bdAsset.priceChange || 0) * 10 * (bdAsset.tierMultiplier ?? (CONVICTION_MULTIPLIERS[bdAsset.tier] || 1.0))),
            // P4 (companion c): badge values sourced from the canonical
            // constants instead of inline literals — value-identical today,
            // drift-proof tomorrow (the scoring-copy lesson, BUILD_RULES §4).
            baggerBombPoints: bdAsset.badges?.reduce((sum, b) => {
              if (b === 'bagger' || b === 'doubleBagger' || b === 'tenBagger') return sum + THRESHOLD_POINTS[b];
              return sum;
            }, 0) || 0,
            bustPoints: bdAsset.badges?.reduce((sum, b) => {
              if (b === 'bust' || b === 'crash' || b === 'meltdown') return sum + THRESHOLD_POINTS[b];
              return sum;
            }, 0) || 0,
            totalScore: bdAsset.points || 0,
            startingPrice: bdStartingPrices?.[bdAsset.symbol] || bdAsset.swapPrice || 0,
            currentPrice: bdAsset.currentPrice || 0,
          }}
          events={[]}
          onClose={gatedPath ? () => setBreakdownSel(null) : () => setBreakdownAsset(null)}
          entryPrice={bdStartingPrices?.[bdAsset.symbol] || bdAsset.swapPrice || 0}
          battleCreatedAt={agentBattle?.createdAt || null}
          priceHistory={[]}
          bankedBadgePoints={0}
        />
      )}

      {/* Quote integrity (§7.2 item 1): the notice a held name with no
          qualified current opens instead of a priced view. Appended LAST, so
          no shipped sibling moves; never rendered flag-off. */}
      {gatedPath && quoteNotice && (
        <QuoteUnavailableNotice notice={quoteNotice} onDismiss={() => setQuoteNotice(null)} />
      )}

      {/* Battle Research Slice 1 (BRS-2, §7): the surface the Research pill opens, a layer of its own the
          research modal stacks over (the surface is then inert; Escape closes only the modal). Appended
          LAST, so no shipped sibling moves; never rendered while Battle Research is off. */}
      {brOn && brOpen ? (
        <BattleResearchSurface
          open
          store={battleResearch}
          battle={agentBattle}
          agentName={brAgentName}
          voice={brVoice}
          standing={sheetStanding ? { you: sheetStanding.you, them: sheetStanding.them, opponent: BATTLE_VIEW_COPY.opponentLabel } : null}
          isDesktop={isDesktop}
          reducedMotion={reducedMotion}
          onClose={closeBrSurface}
          onOpenRow={openBrRow}
          onAskAbout={handleBrDraft}
          suspended={cockpitResearchOpen}
          onSuspendedEscape={closeResearchForCockpit}
          restoreFocus={() => (typeof document !== 'undefined' ? document.querySelector('[data-this-turn-research]') : null)}
          bottomInset={isDesktop ? 0 : viewportInset}
        />
      ) : null}
    </div>
  );
}

// Measured scoreboard presentation. Both headers, lead copy and accessible text
// share whole-point formatting. Keep precise scores, lead and bar unchanged.
function wholeScoreComparison(comparison) {
  if (!comparison?.available) return comparison;
  const digits = comparison.pair.map(value => formatScoreDisplay(value, { fractionDigits: 0 }));
  const margin = Math.abs(Number(digits[0]) - Number(digits[1]));
  const marginText = margin === 0 ? 'less than 1' : String(margin);
  const prose = comparison.lead === 'tie' ? QUOTE_INTEGRITY_COPY.tied
    : comparison.lead === 'player' ? QUOTE_INTEGRITY_COPY.youLeadBy(marginText)
      : QUOTE_INTEGRITY_COPY.cpuLeadsBy(marginText);
  return {
    ...comparison,
    fractionDigits: 0,
    digits,
    prose,
    accessibleText: `${comparison.label}. You ${digits[0]}, CPU ${digits[1]}. ${prose}.`,
  };
}
