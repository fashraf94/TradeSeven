/**
 * Market Schedule Utility — Centralized market hours logic for market-aware caching.
 *
 * Used by client cache service and UI components to determine:
 * - Whether the stock market is currently open
 * - Dynamic cache TTLs based on market state (freeze stock caches when closed)
 * - Pre-market warm-up window detection
 *
 * All times are in ET (Eastern Time) since NYSE/NASDAQ operate on ET.
 * IMPORTANT: Never rely on the browser's local timezone — always convert to ET.
 *
 * It holds no dates: holidays and early closes come from the calendar of record (marketCalendar.js).
 */

import { getSessionForDate, isEarlyCloseDate } from './marketCalendar.js';
import { isMarketHoliday, formatDateString, getNextTradingDay } from './marketHolidays';

// Normal TTLs by data type (mirroring CACHE_TIERS in cacheService.js — defined here
// to avoid circular dependency since cacheService imports from this module)
const NORMAL_TTL_MS = {
  // AGGRESSIVE (24h)
  fundamentals: 24 * 60 * 60 * 1000,
  historical: 24 * 60 * 60 * 1000,
  technicals: 24 * 60 * 60 * 1000,
  earnings: 24 * 60 * 60 * 1000,
  volatility: 24 * 60 * 60 * 1000,
  // MODERATE (1h)
  news: 60 * 60 * 1000,
  analyst: 60 * 60 * 1000,
  weekAhead: 60 * 60 * 1000,
  metrics: 60 * 60 * 1000,
  // INTRADAY (5min) — 30m/1h candles need frequent refresh during market hours
  intraday: 5 * 60 * 1000,
  // LIGHT (2min)
  prices: 2 * 60 * 1000,
  crypto: 2 * 60 * 1000,
  quotes: 2 * 60 * 1000,
  // NONE
  realtime: 0,
  ai: 0,
};

// ============================================
// NYSE/NASDAQ SCHEDULE CONSTANTS
// ============================================

const MARKET_OPEN_HOUR = 9;
const MARKET_OPEN_MIN = 30;
const MARKET_CLOSE_HOUR = 16;
const MARKET_CLOSE_MIN = 0;

// Early close days (1:00 PM ET close)
const EARLY_CLOSE_HOUR = 13;
const EARLY_CLOSE_MIN = 0;

// Pre-market warm-up window (minutes before market open)
const PRE_MARKET_WINDOW_MINUTES = 10; // 9:20-9:30 AM ET

// Smart polling intervals
const POLL_INTERVAL_OPEN = 60_000;      // 60s during market hours
const POLL_INTERVAL_CLOSED = 300_000;   // 5min after hours (crypto only)
const POLL_INTERVAL_WEEKEND = 600_000;  // 10min on weekends (crypto only)

// ============================================
// TIMEZONE HELPER
// ============================================

/**
 * Get current time in Eastern Time, regardless of server/browser timezone.
 * @returns {Date} Date object representing current ET time
 */
function getETDate() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
}

// ============================================
// CORE FUNCTIONS
// ============================================

/**
 * Check if today is an early close day (1:00 PM ET instead of 4:00 PM).
 * @param {string} [dateStr] - Optional date string (YYYY-MM-DD). Defaults to today ET.
 * @returns {boolean}
 */
export function isEarlyCloseDay(dateStr) {
  const ds = dateStr || formatDateString(getETDate());
  return isEarlyCloseDate(ds);
}

/**
 * Check if today is a market holiday.
 * @returns {boolean}
 */
export function isTodayHoliday() {
  const todayStr = formatDateString(getETDate());
  return isMarketHoliday(todayStr);
}

/**
 * Check if the stock market is currently open (regular trading hours).
 * Accounts for weekends, holidays, and early close days.
 * @returns {boolean}
 */
export function isMarketOpen() {
  const now = getETDate();
  const day = now.getDay();

  // Weekend check
  if (day === 0 || day === 6) return false;

  // Holiday check
  const todayStr = formatDateString(now);
  if (isMarketHoliday(todayStr)) return false;

  // Time check
  const minutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = MARKET_OPEN_HOUR * 60 + MARKET_OPEN_MIN;    // 570 (9:30 AM)

  // Close time depends on early close
  const closeHour = isEarlyCloseDay(todayStr) ? EARLY_CLOSE_HOUR : MARKET_CLOSE_HOUR;
  const closeMin = isEarlyCloseDay(todayStr) ? EARLY_CLOSE_MIN : MARKET_CLOSE_MIN;
  const closeMinutes = closeHour * 60 + closeMin;

  return minutes >= openMinutes && minutes < closeMinutes;
}

/**
 * Get comprehensive market state information.
 * @returns {{ isOpen: boolean, state: string, nextOpenTime: Date, nextCloseTime: Date, isEarlyClose: boolean }}
 */
export function getMarketState() {
  const now = getETDate();
  const day = now.getDay();
  const todayStr = formatDateString(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = MARKET_OPEN_HOUR * 60 + MARKET_OPEN_MIN;
  const earlyClose = isEarlyCloseDay(todayStr);
  const closeHour = earlyClose ? EARLY_CLOSE_HOUR : MARKET_CLOSE_HOUR;
  const closeMin = earlyClose ? EARLY_CLOSE_MIN : MARKET_CLOSE_MIN;
  const closeMinutes = closeHour * 60 + closeMin;

  let state;
  let isOpen = false;

  if (day === 0 || day === 6) {
    state = 'CLOSED_WEEKEND';
  } else if (isMarketHoliday(todayStr)) {
    state = 'CLOSED_HOLIDAY';
  } else if (minutes >= openMinutes && minutes < closeMinutes) {
    state = 'OPEN';
    isOpen = true;
  } else if (minutes >= (openMinutes - PRE_MARKET_WINDOW_MINUTES) && minutes < openMinutes) {
    state = 'PRE_MARKET';
  } else {
    state = 'CLOSED_AFTERHOURS';
  }

  return {
    isOpen,
    state,
    nextOpenTime: getNextMarketOpen(),
    nextCloseTime: _getNextCloseTime(now, isOpen, earlyClose),
    isEarlyClose: earlyClose,
  };
}

/**
 * Get the next market open time, skipping weekends and holidays.
 * @returns {Date} Next market open time in ET
 */
export function getNextMarketOpen() {
  const now = getETDate();
  const day = now.getDay();
  const todayStr = formatDateString(now);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = MARKET_OPEN_HOUR * 60 + MARKET_OPEN_MIN;

  // If it's a trading day and before market open, next open is today
  const isWeekday = day >= 1 && day <= 5;
  const isHoliday = isMarketHoliday(todayStr);

  if (isWeekday && !isHoliday && minutes < openMinutes) {
    const openTime = new Date(now);
    openTime.setHours(MARKET_OPEN_HOUR, MARKET_OPEN_MIN, 0, 0);
    return openTime;
  }

  // Otherwise, find the next trading day
  const nextTradingDay = getNextTradingDay(now);
  nextTradingDay.setHours(MARKET_OPEN_HOUR, MARKET_OPEN_MIN, 0, 0);
  return nextTradingDay;
}

/**
 * Get milliseconds until the next market open.
 * @returns {number} Milliseconds until next market open
 */
export function getTimeUntilNextOpen() {
  const now = getETDate();
  const nextOpen = getNextMarketOpen();
  return Math.max(0, nextOpen.getTime() - now.getTime());
}

/**
 * Get the effective cache TTL for a data type based on current market state.
 *
 * This is THE KEY FUNCTION for market-aware caching:
 * - Crypto: always returns normal TTL (crypto trades 24/7)
 * - Stock prices/quotes when market OPEN: normal TTL (2 min)
 * - Stock prices/quotes when market CLOSED: ms until next market open
 * - News/analyst: always normal TTL (news publishes off-hours)
 * - Fundamentals/historical/earnings: already 24h, unchanged
 *
 * @param {string} dataType - Cache data type ('prices', 'crypto', 'news', etc.)
 * @returns {number} TTL in milliseconds
 */
export function getEffectiveTTL(dataType) {
  // Crypto never sleeps — always use normal TTL
  if (dataType === 'crypto') {
    return NORMAL_TTL_MS['crypto'] || 2 * 60 * 1000;
  }

  const normalTTL = NORMAL_TTL_MS[dataType] || 2 * 60 * 1000; // Default to LIGHT (2min)

  // If TTL is 0 (NONE tier), never cache regardless of market state
  if (normalTTL === 0) return 0;

  // If market is open, use normal TTL
  if (isMarketOpen()) return normalTTL;

  // Market is closed — decide which types to extend
  // News and analyst data publishes off-hours, keep normal TTL
  const NON_EXTENDABLE = ['news', 'analyst', 'weekAhead', 'metrics', 'ai', 'realtime'];
  if (NON_EXTENDABLE.includes(dataType)) return normalTTL;

  // For price-sensitive stock data, extend TTL to next market open
  // This covers: 'prices', 'quotes', 'technicals', 'fundamentals', 'historical', 'earnings', 'volatility'
  const timeUntilOpen = getTimeUntilNextOpen();

  // Use the longer of normal TTL and time-until-open
  // (fundamentals already have 24h TTL which may exceed time-until-open on weeknights)
  return Math.max(normalTTL, timeUntilOpen);
}

// What the close settles, and how long after it an answer must have been ASKED FOR to be the day's last one. The price
// feed runs about 15 minutes late. Our server and the network in front of it may hand out a chart up to 2 h 10 min old
// (api/_utils/serverCache.js, the TECHNICAL tier), and a price under 3 minutes old.
const FINAL_AFTER_CLOSE_MS = {
  prices: 30 * 60 * 1000,
  quotes: 30 * 60 * 1000,
  intraday: 3 * 60 * 60 * 1000,
};

// ET date → the two closes a moment on it can stand after. The calendar does not change while the app runs.
const closesByDate = new Map();

/**
 * When the stock market last closed, by the calendar of record (half days included).
 * @returns {number|null} Epoch ms; null outside the years the calendar holds
 */
export function getLastCloseMs() {
  const today = formatDateString(getETDate());
  if (!closesByDate.has(today)) {
    const session = getSessionForDate(today);
    const before = session?.previousEtDate ? getSessionForDate(session.previousEtDate) : null;
    closesByDate.set(today, { own: session?.closeMs ?? null, before: before?.closeMs ?? null });
  }
  const { own, before } = closesByDate.get(today);
  return own !== null && Date.now() >= own ? own : before;
}

/**
 * May a stored answer still be shown? The one rule every reader of the browser's store uses (cacheService.js).
 *
 * Pilot audit, item B: after the close, the app went on showing a price from earlier in the day until the next morning.
 * So, with the market closed, a stock's price and a day's chart stored BEFORE the last close are not shown. One stored
 * after it is kept until the next opening once it is surely the day's last: the quote's own time is the close or later,
 * or it was asked for long enough after the close (FINAL_AFTER_CLOSE_MS). Until then it lives its short normal time and
 * is asked for again.
 *
 * Everything else, and any date the calendar does not hold: younger than getEffectiveTTL, as before.
 *
 * @param {string} dataType - Cache data type ('prices', 'intraday', 'news', etc.)
 * @param {{ cachedAt: number, quoteMs?: number }} entry - When it was stored, and a price's own time when it has one
 * @returns {boolean}
 */
export function isStillGood(dataType, { cachedAt, quoteMs }) {
  const age = Date.now() - cachedAt;
  const finalAfter = FINAL_AFTER_CLOSE_MS[dataType];
  const lastClose = finalAfter && !isMarketOpen() ? getLastCloseMs() : null;
  if (lastClose === null) return age < getEffectiveTTL(dataType);
  if (cachedAt < lastClose) return false;
  if (quoteMs >= lastClose || cachedAt >= lastClose + finalAfter) return true;
  return age < NORMAL_TTL_MS[dataType];
}

/**
 * Check if we're in the pre-market warm-up window (9:20-9:30 AM ET on a trading day).
 * @returns {boolean}
 */
export function isPreMarketWindow() {
  const now = getETDate();
  const day = now.getDay();

  // Weekend check
  if (day === 0 || day === 6) return false;

  // Holiday check
  if (isMarketHoliday(formatDateString(now))) return false;

  const minutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = MARKET_OPEN_HOUR * 60 + MARKET_OPEN_MIN;
  const preMarketStart = openMinutes - PRE_MARKET_WINDOW_MINUTES;

  return minutes >= preMarketStart && minutes < openMinutes;
}

/**
 * Get smart polling interval based on current market state.
 * @returns {number} Polling interval in milliseconds
 */
export function getSmartPollInterval() {
  const { state } = getMarketState();
  switch (state) {
    case 'OPEN':
    case 'PRE_MARKET':
      return POLL_INTERVAL_OPEN;
    case 'CLOSED_WEEKEND':
    case 'CLOSED_HOLIDAY':
      return POLL_INTERVAL_WEEKEND;
    default:
      return POLL_INTERVAL_CLOSED;
  }
}

/**
 * Whether stock data should be polled right now.
 * Returns true during market hours and pre-market window.
 * @returns {boolean}
 */
export function shouldPollStocks() {
  return isMarketOpen() || isPreMarketWindow();
}

// ============================================
// INTERNAL HELPERS
// ============================================

/**
 * Get the next market close time.
 */
function _getNextCloseTime(now, currentlyOpen, earlyClose) {
  if (currentlyOpen) {
    const closeTime = new Date(now);
    const closeHour = earlyClose ? EARLY_CLOSE_HOUR : MARKET_CLOSE_HOUR;
    const closeMin = earlyClose ? EARLY_CLOSE_MIN : MARKET_CLOSE_MIN;
    closeTime.setHours(closeHour, closeMin, 0, 0);
    return closeTime;
  }

  // Market not currently open — next close is after next open
  const nextOpen = getNextMarketOpen();
  const nextOpenDateStr = formatDateString(nextOpen);
  const nextEarlyClose = isEarlyCloseDay(nextOpenDateStr);
  const closeHour = nextEarlyClose ? EARLY_CLOSE_HOUR : MARKET_CLOSE_HOUR;
  const closeMin = nextEarlyClose ? EARLY_CLOSE_MIN : MARKET_CLOSE_MIN;

  const closeTime = new Date(nextOpen);
  closeTime.setHours(closeHour, closeMin, 0, 0);
  return closeTime;
}
