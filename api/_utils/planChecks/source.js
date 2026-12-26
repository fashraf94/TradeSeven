// api/_utils/planChecks/source.js
//
// Beta task 3.2 — THE CHECK'S ONE DOOR TO THE NIGHTLY PRICES (api/_utils/dailyBars/; its import guard names this file,
// ruling 15 of 22 Dec 2026). Session 1 holds the pure half: how a stored split restates a price, by the library's own
// rule (dailyBars/splits.js restateBars: a bar dated before a split's date is divided by its ratio), called, not
// copied. Session 2 (the go of 23 Dec 2026) adds, below, the reads of the stored closes, split answers and price facts,
// and the "not trusted" list's own function (this file is that list's fourth reader: setupScanImportGuard.test.js). No
// clock, no network, no write: the reads take the database they are handed, and nothing else.
//
// THE LEVEL IS A CENT VALUE. The form sets a level to the cent. After a split the restated level is rounded to the
// cent again, half up, and that cent level is the one a close is tested against and the one the line shows, so a close
// exactly on it reads "at" in both. The arithmetic is exact integers on the numbers' decimal forms (the evidence
// helpers the nightly facts use): a ratio the vendor stores as a rounded number (1 for 3 is 0.333…) lands on the
// same cent as the true ratio would.

import { restateBars } from '../dailyBars/splits.js';
import { sessionsBack, splitAnswerAt, sectorFundFactOf } from '../dailyBars/facts.js';
import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { readFacts } from '../dailyBars/factsReader.js';
import { notTrustedIn } from '../corporateActionsNotTrusted.js';
import { MOVE_MARKET_SYMBOL, moveAnswerOf } from '../planWakes/moves.js';
import { toDecimal, multiplyDecimal, compareDecimal } from '../setupEvaluator/evidenceValues.js';

const byNewest = (a, b) => (a < b ? 1 : a > b ? -1 : 0);

/**
 * Each day's factor against the newest day's basis: the product of the ratios of the exact splits dated after it
 * (restateBars' own `factor`). `days`: ISO days; `exactSplits`: `{ date, ratio }` each. A map of day → factor.
 */
export function splitFactorsOf(days, exactSplits) {
  const list = [...new Set(days)].sort(byNewest);
  const bars = restateBars(list.map((date) => ({ date, open: 1, high: 1, low: 1, close: 1, volume: null })), exactSplits);
  return new Map(bars.map((b) => [b.date, b.factor]));
}

/**
 * A level set on an earlier day, said in a later day's basis, in whole cents, rounded half up:
 * level × toFactor ÷ levelFactor × 100. All three are positive.
 */
export function levelCentsAt({ level, levelFactor, toFactor }) {
  const top = multiplyDecimal(multiplyDecimal(toDecimal(level), toDecimal(toFactor)), { m: 100n, e: 0 });
  const bottom = toDecimal(levelFactor);
  const e = top.e - bottom.e;
  const n = e >= 0 ? top.m * 10n ** BigInt(e) : top.m;
  const d = e >= 0 ? bottom.m : bottom.m * 10n ** BigInt(-e);
  return Number((2n * n + d) / (2n * d));
}

/** −1, 0 or 1 as a close is below, at or above a level given in whole cents. Exact. */
export const compareCloseToCents = (close, cents) => compareDecimal(toDecimal(close), { m: BigInt(cents), e: -2 });

/** A price of an earlier day said in a later day's basis (for the moves side by side; no decision rests on it). */
export const restatedTo = ({ price, priceFactor, toFactor }) => (price * toFactor) / priceFactor;

// ── session 2: the stored prices, as the check reads them ────────────────────────────────────────────────────────────

const isIsoDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isPos = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** The market, by its fund (the wake's own name for it: one name for the two). */
export const MARKET_FUND = MOVE_MARKET_SYMBOL;
/**
 * A stock's sector fund, or null: the nightly prices' own answer (facts.js names the fund even when it is handed no
 * bar). This file does not import the nightly list: that module's importers are the nightly prices' own files, named
 * one by one.
 */
export const sectorFundOfStock = (symbol) => sectorFundFactOf(symbol, null, null, null).fund ?? null;

/**
 * The repo's "not trusted" list, asked for one stock: the function the price test is handed (free.js priceTestOf).
 * `(fromDay, toDay) => { kind, from, to } | null`.
 */
export const notTrustedOf = (symbol) => (from, to) => notTrustedIn(symbol, from, to);

/**
 * What every check of a night shares: the sessions up to the night (newest first), the nights' split answers, and the
 * market's history. Read once a run. The fact sheet's reader reads the same the same way, with every sector fund's
 * history beside (factSheet/reader.js readNightShared); the job hands that answer in here when it has it, so nothing is
 * read twice. This one is the job's fallback for a night the fact sheet will not answer: a stock's own sector fund is
 * then read with the stock (readCheckPrices).
 */
export async function readCheckShared(db, night) {
  const sessions = sessionsBack(night, Infinity);
  const nights = await readNightAnswers(db, sessions);
  const funds = await readHistories(db, [MARKET_FUND], sessions);
  return { night, sessions, nights, funds };
}

/** The market fund's stored facts for a day, read once a run and kept on `cache` (a Map of day → document or null). */
async function marketFactsOf(db, day, cache) {
  if (cache.has(day)) return cache.get(day);
  const doc = await readFacts(db, day, MARKET_FUND);
  cache.set(day, doc);
  return doc;
}

/**
 * ONE PLAN'S STORED PRICES, as check.js takes them (`readings.prices` and `readings.start`). Raw closes as stored, never
 * the vendor's adjusted close; each split answer since `splitsAfter` that is not "none" (the stock's as `splits`; the
 * sector fund's and the market fund's own as `fundSplits`, from the histories already read); and, for each day after
 * `movesAfter`, whether the day's move was unusual, by THE WAKE'S OWN reading of the stored fact (planWakes/moves.js
 * moveAnswerOf: one definition of an unusual move, and of when one is not known). A move's numbers are stated only for
 * a day the stored fact marks unusual and known; the fund's or the market's move beside it is null when the wake's
 * reading withholds it (`fundWhy`, `marketWhy` say why). Nothing is worked out here from two closes.
 *
 * @param {object} db
 * @param {object} p
 *   symbol        the plan's stock
 *   night         the session the check answers
 *   closesAfter   the rows list every market day after this one, up to the night, that holds a stored close
 *   splitsAfter   the split answers are read for every market day after this one, up to the night
 *   movesAfter    the stored price facts are read for every market day after this one, up to the night
 *   startDay      a first check's base: the closes of this market day are returned as `start`; null for a later check
 *   shared        readCheckShared's answer for this night (or the fact sheet's readNightShared's), plus `marketFacts`,
 *                 a Map the run keeps
 * @returns {Promise<{ state: 'read', source: string, sessions: object[], splits: object[], fundSplits: object[], start: object|null,
 *   fund: string|null, factsRead: string[], notKnown: object[] }>}  it throws when a read fails: the caller says `failed`
 */
export async function readCheckPrices(db, { symbol, night, closesAfter, splitsAfter, movesAfter, startDay = null, shared }) {
  if (typeof symbol !== 'string' || !symbol || !isIsoDay(night) || !isIsoDay(closesAfter) || !isIsoDay(splitsAfter) || !isIsoDay(movesAfter)) throw new TypeError('readCheckPrices needs the stock, the night and the three days');
  const all = shared.sessions; // newest first, ending at the night
  const earliest = [closesAfter, splitsAfter, movesAfter, ...(isIsoDay(startDay) ? [startDay] : [])].sort()[0];
  const span = all.filter((d) => d >= earliest && d <= night);
  const fund = sectorFundOfStock(symbol);
  // the fund's history is the run's shared one when the run holds it; else it is read here, beside the stock's
  const fundShared = fund !== null && shared.funds.has(fund);
  const read = await readHistories(db, fund === null || fundShared ? [symbol] : [symbol, fund], span.length > 0 ? span : [night]);
  const history = read.get(symbol);
  const fundHistory = fund === null ? null : fundShared ? shared.funds.get(fund) ?? null : read.get(fund) ?? null;
  const marketHistory = shared.funds.get(MARKET_FUND) ?? null;
  const closeOf = (h, d) => (isPos(h?.byDate.get(d)?.close) ? h.byDate.get(d).close : null);

  // the stored price facts of each day the moves are read for, judged by the wake's own function
  const moveDays = span.filter((d) => d > movesAfter);
  const cache = shared.marketFacts instanceof Map ? shared.marketFacts : new Map();
  const answers = new Map();
  await Promise.all(moveDays.map(async (d) => {
    const [doc, market] = await Promise.all([readFacts(db, d, symbol), marketFactsOf(db, d, cache)]);
    answers.set(d, moveAnswerOf({ night: d, symbol, doc, market }));
  }));

  const notKnown = [];
  const sessions = [];
  // the night's own row is always listed when its close is stored (a plan made after the night's close has no later day)
  for (const d of span.filter((x) => x > closesAfter || x === night).sort()) {
    const close = closeOf(history, d);
    if (close === null) continue; // a market day left out: no price stored for that day
    const a = answers.get(d) ?? null;
    const row = {
      date: d, close, move: null, unusual: null,
      fund: { symbol: fund, close: closeOf(fundHistory, d), move: null },
      market: { symbol: MARKET_FUND, close: closeOf(marketHistory, d), move: null },
    };
    if (a !== null && a.known === true) {
      row.unusual = a.beyond === true;
      if (a.beyond === true) {
        row.move = a.move.stock.move;
        // the fund and the market, each over the stock's own two closes, or withheld with the wake's reason
        if (a.move.sectorFund.known === true && a.move.sectorFund.symbol === fund) row.fund.move = a.move.sectorFund.move;
        else row.fundWhy = a.move.sectorFund.reason ?? 'fund_differs';
        if (a.move.market.known === true) row.market.move = a.move.market.move;
        else row.marketWhy = a.move.market.reason ?? null;
      }
    } else if (a !== null) {
      row.moveWhy = a.reason;
      notKnown.push({ day: d, reason: a.reason, beyond: a.beyond ?? null });
    }
    sessions.push(row);
  }

  const splits = [];
  for (const d of span.filter((x) => x > splitsAfter).sort()) {
    const s = splitAnswerAt(history, d, shared.nights);
    if (s.kind === 'exact') splits.push({ date: d, kind: 'exact', ratio: s.ratio });
    else if (s.kind !== 'none') splits.push({ date: d, kind: s.kind === 'indicated' ? 'indicated' : 'unknown' });
  }

  // The two funds' own splits, for the days any move is measured over: the check withholds that fund's side there and
  // never restates it, so no ratio is handed on. No new read: the two histories and the nights' answers are in hand.
  const fundSplits = [];
  const movesFrom = splitsAfter < movesAfter ? splitsAfter : movesAfter;
  for (const [sym, h] of [[fund, fundHistory], [MARKET_FUND, marketHistory]]) {
    if (sym === null || !(h?.exact instanceof Map)) continue; // no history of the fund: it has no close either
    for (const d of span.filter((x) => x > movesFrom).sort()) {
      const { kind } = splitAnswerAt(h, d, shared.nights);
      if (kind !== 'none') fundSplits.push({ symbol: sym, date: d, kind: kind === 'exact' || kind === 'indicated' ? kind : 'unknown' });
    }
  }

  const side = (sym, h, d) => (sym && closeOf(h, d) !== null ? { symbol: sym, close: closeOf(h, d) } : null);
  const start = isIsoDay(startDay) && closeOf(history, startDay) !== null
    ? { date: startDay, close: closeOf(history, startDay), fund: side(fund, fundHistory, startDay), market: side(MARKET_FUND, marketHistory, startDay) }
    : null;
  return { state: 'read', source: 'nightly_prices', sessions, splits, fundSplits, start, fund, factsRead: moveDays.sort(), notKnown };
}
