// api/_utils/planPicture/window.js
//
// Pilot build S3 — WHAT IS DRAWN FROM THE STORED BARS, pure: the candles, the two averages, the prior high and low, the
// two counts, the sector fund and the background bands. No rule is written here (rule 3): each number is the scan's own
// function called on one window of sessions.
//
// THE WINDOW is 60 drawn days and the 49 before them, so the oldest drawn day has its 50-day average: 109 sessions, by the
// calendar (dailyBars/facts.js windowOf). A session with no bar is never bridged.
//
// THE SPLITS (rule 5). Whether a session had a split takes that night's stored answer, one document a night. The nightly
// job already asked all of them for its "unusual move" fact, over 122 sessions, and stored what it found in one document a
// stock and night. That one is read here instead of 109: when the fact holds, every session in the window was answered,
// "none" or an exact stored split; when it does not, its reason is this picture's reason. An exact stored split restates
// the bars before it (splits.js restateBars), one dated on a day with no session included. A day of the "not trusted" list
// in the window ends the picture, whatever ratio is stored.

import { bandsOf } from './bands.js';
import { CANDLE_DAYS, FUND_DAYS, NO_PICTURE, WHY } from './model.js';
import { percentText, splitText } from './format.js';
import { TF_SETUP_V1_THRESHOLDS, computeTfFacts, entryChecks, exactSplitsIn, notTrustedIn, priceText, restateBars, sessionsBack, strengthOf, windowOf } from './source.js';

/** The sessions one picture rests on: the drawn days, and what the oldest one's slow average reaches back over. */
export const WINDOW_SESSIONS = CANDLE_DAYS + TF_SETUP_V1_THRESHOLDS.smaSlowLength - 1;
/** The sessions the fund's part rests on: its drawn days and the one before them, which both moves start from. */
export const FUND_SESSIONS = FUND_DAYS + 1;

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const no = (reason) => ({ ok: false, reason });

/** The window's own reasons (dailyBars/facts.js), as this picture's. */
const REASON_OF = Object.freeze({
  no_bar_tonight: NO_PICTURE.noBarTonight, too_few_sessions: NO_PICTURE.tooLittleHistory, gap_in_window: NO_PICTURE.missingBar,
  split_in_window: NO_PICTURE.splitNoRatio, splits_unknown: NO_PICTURE.splitsUnknown,
});
const reasonOf = (r) => (Object.hasOwn(REASON_OF, r) ? REASON_OF[r] : NO_PICTURE.splitsUnknown);

/**
 * Did the stored check stop on something older than the window? It names the dates it stopped on, and looks further back
 * than the window does. It then says nothing of the window's own sessions, and that is the reason given: a bar missing
 * where nothing is drawn is no missing bar of the picture. (A split dated on the window's oldest session restates nothing.)
 */
const stoppedBefore = (fact, oldest) => Array.isArray(fact.dates) && fact.dates.length > 0 && !fact.dates.some((d) => (fact.reason === 'gap_in_window' ? d >= oldest : d > oldest));

/**
 * What the nightly job's stored fact says of the sessions of a window that ends on `night`: every one answered, or why not.
 * @param {object|null} doc  dailyRiskFacts/{night}_{symbol}
 */
function splitAnswersOf(doc, { symbol, night, size, oldest }) {
  const fact = isObject(doc) && doc.session === night && doc.symbol === symbol ? doc.facts?.unusualMove : null;
  if (!isObject(fact)) return no(NO_PICTURE.splitCheckNotHeld);
  if (fact.ok === true) return Array.isArray(fact.restated) ? { ok: true, restated: fact.restated } : no(NO_PICTURE.splitCheckNotHeld);
  if ((fact.reason === 'too_few_sessions' && fact.available >= size) || stoppedBefore(fact, oldest)) return no(NO_PICTURE.splitCheckTooShort);
  return no(reasonOf(fact.reason));
}

/** A night's split answer as the fact found it: nothing but the exact splits stored on the symbol's own document. */
const ANSWERED = Object.freeze({ splits: Object.freeze({ held: true, rejected: Object.freeze([]), splits: Object.freeze([]) }) });

/**
 * `size` sessions of one symbol ending on `night`, newest first, continuous across every stored split.
 * @param {object} a
 * @param {object} a.history  dailyBars/facts.js historyOf's
 * @param {object|null} a.facts  the stored facts document of the symbol and night
 * @returns {{ ok: true, bars: object[], splits: { date: string, ratio: number }[] } | { ok: false, reason: string }}
 */
export function continuousWindowOf({ symbol, history, facts, night, size }) {
  const sessions = sessionsBack(night, size);
  const oldest = sessions[sessions.length - 1];
  if (notTrustedIn(symbol, oldest, night) !== null) return no(NO_PICTURE.notTrusted);
  const answers = splitAnswersOf(facts, { symbol, night, size, oldest });
  if (!answers.ok) return answers;
  const w = windowOf(history, night, size, new Map(sessions.map((d) => [d, ANSWERED])));
  if (!w.ok) return no(reasonOf(w.reason));
  const splits = exactSplitsIn(history, oldest, night);
  // a split the nightly job found, and the symbol's document no longer holds with that ratio: it cannot be restated
  if (answers.restated.some((r) => r.date > oldest && !splits.some((s) => s.date === r.date && s.ratio === r.ratio))) return no(NO_PICTURE.splitsUnknown);
  // windowOf asks by session: a split dated on a day with no session is stored too, and is restated the same way
  const between = splits.filter((s) => !w.restated.some((r) => r.date === s.date));
  const bars = between.length > 0 ? restateBars(w.bars, between) : w.bars;
  if (bars.some((b) => ![b.open, b.high, b.low, b.close].every(isPrice))) return no(NO_PICTURE.badPrice);
  return { ok: true, bars, splits };
}

const priceOf = (value, extra = {}) => ({ value, text: priceText(value), ...extra });

/** The last `count` days of a window as they are drawn, the oldest first, and the stored splits its bars are restated across. */
export const candlesOf = (w, count = w.bars.length) => ({
  restated: w.splits.length > 0,
  splits: w.splits.map((s) => ({ date: s.date, ratio: s.ratio, text: splitText(s.ratio) })),
  days: w.bars.slice(0, count).map((b) => ({ date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume })).reverse(),
});

/**
 * Everything drawn from the stock's own window.
 * @param {{ bars: object[], splits: object[] }} w  continuousWindowOf's, of WINDOW_SESSIONS
 */
export function drawnOf(w) {
  // each drawn day's facts are the evaluator's own on the window as it ended that day, newest first
  const days = Array.from({ length: CANDLE_DAYS }, (_, i) => computeTfFacts({ bars: w.bars.slice(i) }));
  const [tonight, yesterday] = days;
  const lows = tonight.evidence.pullbackLows;
  // the evaluator's own two: the lowest of the last three lows, and the price above which it is stretched
  const checks = entryChecks(tonight.facts, lows);
  const lowest = checks.find((c) => c.id === 'pullback_touch').lhs;
  const extensionLimit = checks.find((c) => c.id === 'extension').rhs;
  // counted here (the lines file, section 12, ruling 3), and so not said across a split; the latest day wins a tie
  const apart = w.splits.some((s) => s.date > lows[lows.length - 1].date);
  const { swingHigh, swingLow } = tonight.evidence;
  return {
    tonight, yesterday,
    yesterdaysDate: w.bars[1].date,
    candles: candlesOf(w, CANDLE_DAYS),
    averages: days.map((d, i) => ({ date: w.bars[i].date, sma20: d.facts.SMA_fast, sma50: d.facts.SMA_slow })).reverse(),
    // the night's own three, as text: the last value of each drawn line
    latest: { close: priceOf(tonight.facts.C), sma20: priceOf(tonight.facts.SMA_fast), sma50: priceOf(tonight.facts.SMA_slow) },
    high20: priceOf(swingHigh.value, { day: swingHigh.date }),
    low20: priceOf(swingLow.value, { day: swingLow.date }),
    extensionLimit: priceOf(extensionLimit),
    counts: {
      closesUnderSma50: { count: days.filter((d) => d.facts.C < d.facts.SMA_slow).length, of: CANDLE_DAYS },
      low3: apart ? { value: null, text: null, day: null, why: WHY.splitInWindow } : priceOf(lowest, { day: lows.find((l) => l.low === lowest).date, why: null }),
    },
    bands: bandsOf(w.bars),
  };
}

const NO_MOVES = (why) => ({ from: null, to: null, stock: null, fund: null, why });

/**
 * The sector fund beside the stock: its last 20 closes, and both moves from the close before those days to tonight's.
 * What cannot be drawn of the fund is left out by name and takes nothing else with it.
 * @param {object} a
 * @param {string|null} a.symbol  the fund the scan's row names
 * @param {{ bars: object[], splits: object[] }} a.stock  the stock's window
 */
export function fundOf({ symbol, history, facts, night, stock }) {
  if (symbol === null) return { symbol, closes: [], base: null, restated: false, moves: NO_MOVES(WHY.noSectorFund), why: WHY.noSectorFund };
  const w = continuousWindowOf({ symbol, history, facts, night, size: FUND_SESSIONS });
  if (!w.ok) return { symbol, closes: [], base: null, restated: false, moves: NO_MOVES(w.reason), why: w.reason };
  const base = { date: w.bars[FUND_DAYS].date, close: w.bars[FUND_DAYS].close };
  const split = w.splits.length > 0 || stock.splits.some((s) => s.date > base.date);
  const m = split ? null : strengthOf({ close: stock.bars[0].close, closeThen: stock.bars[FUND_DAYS].close, fundClose: w.bars[0].close, fundCloseThen: base.close });
  return {
    symbol,
    closes: w.bars.slice(0, FUND_DAYS).map((b) => ({ date: b.date, close: b.close })).reverse(),
    base,
    restated: w.splits.length > 0,
    moves: m === null ? NO_MOVES(WHY.splitInWindow) : { from: base.date, to: night, stock: { value: m.move, text: percentText(m.move) }, fund: { value: m.fundMove, text: percentText(m.fundMove) }, why: null },
    why: null,
  };
}
