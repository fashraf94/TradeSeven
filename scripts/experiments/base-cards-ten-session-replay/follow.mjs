// scripts/experiments/base-cards-ten-session-replay/follow.mjs
//
// The two base cards followed for ten sessions (experiment prompt of 4 Dec 2026) — THE TRADE FOLLOWER (prompt §3, §4).
// PURE: no clock, no file, no network. One plan that qualified at the close AND at the first window becomes one trade;
// this module walks it session by session under the card's own rules and returns what it did.
//
// EVERY PRICE IS RAW (prompt §3). The daily rows are read through mapDailyRows (api/_utils/marketDataCache.js:317), and
// only its raw fields are used: `rawClose` (EODHD's unadjusted `close`, :341), `open` and `high` (EODHD's, unadjusted).
// Its `close` prefers the ADJUSTED close (:322), and a dividend paid after the night would move every earlier adjusted
// close down and fire stops that never happened, so it is never read here. A test row pins this.
//
// THE BOOK'S DEADLINE, FOUND AND CITED (prompt §3, "Deadline"):
//   api/_utils/practiceField/windows.js:231–245 ideaSchedule: the entry session is session 0 of the idea's clock; the due
//     session is the entry session plus the slot's length in trading sessions (sessionAfter, :48; slotSessions('short')
//     = HORIZON_WINDOW_SESSIONS.swing = 10, :58); the liquidation session is the session after the due one, where the
//     settlement sale fills (Amendment E17).
//   api/_utils/practiceField/settlement.js:20–27 and close.js:793–794: the idea's RESULT is measured at the due session's
//     CLOSE (the endpoint: each holding at that close's mark, less the modelled cost of selling it there).
//   settlement.js:10–13 (E7): on the due session a close below the line is recorded and no separate exit is queued: the
//     due date wins, and the one sale is the settlement sale.
// So, in this prompt's numbering (session 1 is the entry session), the deadline is SESSION 11's close: the entry session
// and the ten after it. The settlement sale's own fill (the liquidation session's first window) is recorded BESIDE the
// result and is not the result. The functions are imported from the book (sessionAfter, slotSessions), never restated.
//
// THE STOP (card §1, "Management"; prompt §3): a close STRICTLY below S on any session from session 1 (the entry
// session) on, compared exactly (evidenceValues.js compareDecimal on the levels' own exact S, cards.mjs levelsOf); the
// sale at the next session's first window. A close exactly at S does not stop. On the due session the deadline wins
// (E7), for the card and for both twins.
//
// NO LOOK-AHEAD (prompt rule 9): the walk reads, at each session, only that session's own daily row and, for a sale,
// the sale session's 9:55 bar (or its official open). Nothing dated after the trade's last moment is read; a test row
// proves it by rewriting everything after that moment.

import { mapDailyRows } from '../../../api/_utils/marketDataCache.js';
import { sessionAfter, slotSessions } from '../../../api/_utils/practiceField/windows.js';
import { toDecimal, addDecimal, subtractDecimal, multiplyDecimal, compareDecimal, toNumber } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { firstWindowPrice, officialOpen } from '../base-cards-first-measurement/prices.mjs';

/** The short slot's length in sessions after the entry session, from the book's own table (windows.js:58). */
export const SHORT_SLOT = 'short';
export const DEADLINE_SESSIONS = slotSessions(SHORT_SLOT);

/** §4, "not built": dollars at risk a trade and the most dollars in one trade, per setting, for a 100,000-dollar book. */
export const BOOK_USD = 100_000;
export const SIZE_SETTINGS = Object.freeze([
  Object.freeze({ id: 'one_place', label: 'One place', riskUsd: 670, capUsd: 20_000 }),
  Object.freeze({ id: 'three_places', label: 'Three places', riskUsd: 670, capUsd: 6_667 }),
]);
/** The trim twin's share count comes from this setting (the card speaks of "its shares"; one place is the full slot). */
export const TRIM_SIZE_SETTING = 'one_place';

const D = (x) => toDecimal(x);
const HALF = D(0.5);
const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** date → { open, high, close } on the RAW basis (mapDailyRows rawClose / open / high), from a provider payload. */
export function rawDailyOf(payload) {
  const out = {};
  for (const r of mapDailyRows(Array.isArray(payload) ? payload : []).rows) {
    out[r.date] = { open: isPrice(r.open) ? r.open : null, high: isPrice(r.high) ? r.high : null, close: isPrice(r.rawClose) ? r.rawClose : null };
  }
  return out;
}

/** The halfway mark fill + (T − fill) ÷ 2, exactly: (fill + T) × 0.5. */
export function halfwayOf(fill, T) {
  return multiplyDecimal(addDecimal(D(fill), D(T)), HALF);
}

/** The holding's sessions: session 1 is the entry session; the last is the book's due session (session 11). */
export function holdingSessions(entrySession) {
  const out = [entrySession];
  for (let k = 1; k <= DEADLINE_SESSIONS; k += 1) {
    const s = sessionAfter(entrySession, k);
    if (s === null) return null;
    out.push(s);
  }
  return out;
}

/**
 * Shares under one §4 setting: the fewer of floor(risk ÷ (fill − S)) and floor(cap ÷ fill), each floor taken exactly
 * (a quotient that is a whole number in decimal is never lost to a float just under it). `limit` names which one set
 * the size ('risk' when the two tie: the risk limit alone would have given the same count).
 */
export function sizeOf({ fill, S, exactS }, { riskUsd, capUsd }) {
  const perShare = exactS ? subtractDecimal(D(fill), exactS) : subtractDecimal(D(fill), D(S));
  const floorDiv = (usd, per) => {
    let n = Math.floor(usd / toNumber(per));
    while (n > 0 && compareDecimal(multiplyDecimal(D(n), per), D(usd)) > 0) n -= 1;
    while (compareDecimal(multiplyDecimal(D(n + 1), per), D(usd)) <= 0) n += 1;
    return n;
  };
  const byRisk = floorDiv(riskUsd, perShare);
  const byCap = floorDiv(capUsd, D(fill));
  const shares = Math.min(byRisk, byCap);
  return { shares, limit: byRisk <= byCap ? 'risk' : 'cap', byRisk, byCap, usdAtRisk: shares * toNumber(perShare), usdInvested: shares * fill };
}

/**
 * A3: the stop's distance in average ranges, (fill − S) ÷ the signal day's ATR, as a band, compared EXACTLY (review
 * R-3: a float ratio puts an exact 0.5, 1 or 2 in the wrong band). Bands: under 0.5; 0.5 up to (not incl.) 1; 1 to 2
 * inclusive; over 2 (tally.mjs ATR_BANDS). Null when the ATR is not a positive number.
 */
export function stopDistanceBandOf({ fill, exactS, A }) {
  if (!isPrice(A)) return null;
  const dist = subtractDecimal(D(fill), exactS);
  const a = D(A);
  if (compareDecimal(dist, multiplyDecimal(a, HALF)) < 0) return 'under_0_5';
  if (compareDecimal(dist, a) < 0) return '0_5_to_1';
  if (compareDecimal(dist, multiplyDecimal(a, D(2))) <= 0) return '1_to_2';
  return 'over_2';
}

/** A sale at a session's first window, else (labelled) its official open, else nothing. */
function saleAt(session, { candles, payload }) {
  const fw = firstWindowPrice(candles, session);
  if (isPrice(fw)) return { price: fw, source: 'first_window' };
  const open = officialOpen(payload, session);
  if (isPrice(open)) return { price: open, source: 'official_open' };
  return { price: null, source: 'none' };
}

/**
 * Follow one trade.
 * @param {object} a
 * @param {string} a.entrySession       the next session after the night (session 1)
 * @param {number} a.fill               the first-window price on the entry session (stage 2's, already qualified)
 * @param {{ C, L, A, H }} a.facts      the signal's facts (stage 1); S and T are derived by cards.mjs levelsOf, frozen
 * @param {object[]} a.payload          the stock's daily payload (provider rows; raw fields only are read)
 * @param {object[]|null} a.candles     the stock's 5-minute bars (oldest first)
 * @param {string} a.L                  the last completed session when the run started
 * @param {(session: string) => (boolean|null)} a.basisChangedOn  the split check at a session (prices.mjs
 *   priceBasisChanged, called by the caller): true a split, false none, null the check could not be run
 * @returns {object} the trade record (see the fields at the end)
 */
export function followTrade({ entrySession, fill, facts, payload, candles, L, basisChangedOn }) {
  const levels = levelsOf(facts);
  if (levels.status !== 'measurable') throw new Error('followTrade: the levels are not measurable');
  const S = levels.S;
  const T = levels.T;
  const exactS = levels.exact.s;
  const tD = D(T);
  const risk = fill - S;
  if (!(isPrice(fill) && compareDecimal(D(fill), exactS) > 0 && compareDecimal(D(fill), tD) < 0)) throw new Error('followTrade: the fill is not between S and T');
  const M = halfwayOf(fill, T);
  const rOf = (price) => (price - fill) / risk;
  const sessions = holdingSessions(entrySession);
  const daily = rawDailyOf(payload);
  const dueSession = sessions ? sessions[DEADLINE_SESSIONS] : null;
  const base = {
    entrySession, fill, S, T, halfway: toNumber(M), riskPerShare: risk, stopDistanceBand: stopDistanceBandOf({ fill, exactS, A: facts.A }),
    dueSession, liquidationSession: dueSession ? sessionAfter(dueSession, 1) : null,
  };
  if (!sessions) return { ...base, status: 'not_graded', why: 'off_calendar' };

  const sizes = Object.fromEntries(SIZE_SETTINGS.map((s) => [s.id, sizeOf({ fill, S, exactS }, s)]));
  const path = []; // one entry per held close: { n, session, close, r }
  const obs = { halfway: null, target: null, touch: null };
  const twins = { trim: { trigger: null }, target: { trigger: null } };
  let stop = null;

  const ended = (fields) => ({ ...base, sizes, path, observed: obs, ...fields });
  const notGraded = (why, at) => ended({ status: 'not_graded', why, at, ...(stop ? { stop } : {}) });

  for (let i = 0; i < sessions.length; i += 1) {
    const session = sessions[i];
    const n = i + 1; // the prompt's numbering: session 1 is the entry session
    if (session > L) break; // nothing dated after L is read; the trade is still running (below)
    if (i > 0) {
      const basis = basisChangedOn(session);
      if (basis === true) return notGraded('split', session);
      if (basis !== false) return notGraded('basis_unknown', session);
    }
    const row = daily[session];
    if (!row || !isPrice(row.close)) return notGraded('missing_close', session);
    const c = D(row.close);
    path.push({ n, session, close: row.close, r: rOf(row.close) });
    const due = i === DEADLINE_SESSIONS;
    if (obs.halfway === null && compareDecimal(c, M) >= 0) obs.halfway = { n, session };
    if (obs.target === null && compareDecimal(c, tD) >= 0) obs.target = { n, session };
    if (obs.touch === null && isPrice(row.high) && compareDecimal(D(row.high), tD) >= 0) obs.touch = { n, session };
    if (!due) {
      if (twins.trim.trigger === null && obs.halfway?.n === n) twins.trim.trigger = { n, session, saleSession: sessions[i + 1] };
      if (twins.target.trigger === null && obs.target?.n === n) twins.target.trigger = { n, session, saleSession: sessions[i + 1] };
      if (compareDecimal(c, exactS) < 0) { stop = { n, session, saleSession: sessions[i + 1] }; break; }
    }
  }

  // STILL RUNNING (prompt §3: "a trade whose ten sessions are not complete at L"): the due session is after L, whatever
  // the walk saw on the way. A close below S seen by L is kept beside it (`stoppedByL`) and enters no average: grading
  // the stopped ones alone would count the last nights' losers and not their winners (review R-1). When the due session
  // is on or before L, every sale here (the stop's, a twin's) is on or before it, so none falls after L.
  if (dueSession > L) {
    return ended({
      status: 'running', why: 'deadline_after_L', lastSeen: path.length ? path[path.length - 1].session : null,
      ...(stop ? { stoppedByL: { n: stop.n, session: stop.session, saleSession: stop.saleSession } } : {}),
    });
  }

  // The card's exit.
  let exit;
  if (stop) {
    const basis = basisChangedOn(stop.saleSession);
    if (basis === true) return notGraded('split', stop.saleSession);
    if (basis !== false) return notGraded('basis_unknown', stop.saleSession);
    const sale = saleAt(stop.saleSession, { candles, payload });
    if (!isPrice(sale.price)) return notGraded('no_exit_price', stop.saleSession);
    exit = { kind: 'stop', trigger: { n: stop.n, session: stop.session }, session: stop.saleSession, moment: sale.source, price: sale.price };
  } else {
    const last = path[path.length - 1];
    const liquidation = sessionAfter(last.session, 1);
    // The settlement sale is split-checked like every other sale (review R-2); a changed or unknown basis leaves it
    // without a price, labelled. It is recorded beside the result and never changes it.
    const inData = Boolean(liquidation && liquidation <= L);
    const saleBasis = inData ? basisChangedOn(liquidation) : null;
    const settlementSale = !inData ? { price: null, source: 'after_L' }
      : saleBasis === true ? { price: null, source: 'split' }
        : saleBasis !== false ? { price: null, source: 'basis_unknown' }
          : saleAt(liquidation, { candles, payload });
    exit = {
      kind: 'deadline', session: last.session, moment: 'close', price: last.close,
      dueCloseBelowStop: compareDecimal(D(last.close), exactS) < 0,
      settlementSale: { session: liquidation, price: settlementSale.price, source: settlementSale.source, r: isPrice(settlementSale.price) ? rOf(settlementSale.price) : null },
    };
  }
  const r = rOf(exit.price);
  const closesR = path.map((p) => p.r);

  // The twins, on the same entry. Each sale is at the first window after its trigger close (or, labelled, the open).
  const twinOut = {};
  const tgt = twins.target.trigger;
  if (tgt && (!stop || tgt.n < stop.n)) {
    const basis = basisChangedOn(tgt.saleSession);
    const sale = basis === false ? saleAt(tgt.saleSession, { candles, payload }) : { price: null, source: basis === true ? 'split' : 'basis_unknown' };
    twinOut.target = isPrice(sale.price)
      ? { graded: true, endedBy: 'target_sale', trigger: { n: tgt.n, session: tgt.session }, session: tgt.saleSession, moment: sale.source, price: sale.price, r: rOf(sale.price) }
      : { graded: false, why: sale.source === 'none' ? 'no_exit_price' : sale.source };
  } else twinOut.target = { graded: true, endedBy: exit.kind, session: exit.session, moment: exit.moment, price: exit.price, r };

  const trm = twins.trim.trigger;
  const N = sizes[TRIM_SIZE_SETTING].shares;
  const h = Math.floor(N / 2);
  if (trm && (!stop || trm.n < stop.n) && h > 0) {
    const basis = basisChangedOn(trm.saleSession);
    const sale = basis === false ? saleAt(trm.saleSession, { candles, payload }) : { price: null, source: basis === true ? 'split' : 'basis_unknown' };
    twinOut.trim = isPrice(sale.price)
      ? {
        graded: true, endedBy: exit.kind, trimmed: true, shares: N, sold: h, trigger: { n: trm.n, session: trm.session }, session: trm.saleSession, moment: sale.source, price: sale.price,
        r: (h * (sale.price - fill) + (N - h) * (exit.price - fill)) / (N * risk),
      }
      : { graded: false, why: sale.source === 'none' ? 'no_exit_price' : sale.source };
  } else twinOut.trim = { graded: true, endedBy: exit.kind, trimmed: false, why: trm && h === 0 ? 'one_share' : null, shares: N, r };

  return ended({
    status: 'finished', exit, r,
    bestCloseR: Math.max(...closesR), worstCloseR: Math.min(...closesR),
    twins: twinOut,
  });
}

/**
 * A benchmark's percent return over the trade's own two moments (prompt §5, "Against the market"): from the entry
 * session's first window to the exit's moment — a first window, an official open (when the trade's own sale fell back
 * to it) or the due session's close — all raw. Null when either price is missing, or when the benchmark's own split
 * check (`basisChangedOn`, as the trade's) finds a split, or cannot be run, on any session after the entry up to the
 * exit's (review R-6: a fund's split would otherwise read as a real loss).
 */
export function benchmarkReturn({ trade, payload, candles, basisChangedOn }) {
  if (trade.status !== 'finished') return null;
  const e = trade.exit;
  const sessions = holdingSessions(trade.entrySession);
  const upTo = sessions ? sessions.indexOf(e.session) : -1;
  if (upTo < 0) return null;
  for (let i = 1; i <= upTo; i += 1) if (basisChangedOn(sessions[i]) !== false) return null;
  const entry = firstWindowPrice(candles, trade.entrySession);
  const daily = rawDailyOf(payload);
  let out = null;
  if (e.moment === 'first_window') out = firstWindowPrice(candles, e.session);
  else if (e.moment === 'official_open') out = officialOpen(payload, e.session);
  else if (e.moment === 'close') out = daily[e.session]?.close ?? null;
  return isPrice(entry) && isPrice(out) ? out / entry - 1 : null;
}
