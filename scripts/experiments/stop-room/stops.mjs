// scripts/experiments/stop-room/stops.mjs
//
// Beta task 5.4, room below the stop: ONE ROW PER TRADE, from what the December replays saved. PURE: no clock, no file,
// no network (run.mjs reads the files and hands them in). A measurement, not a rule: nothing the app runs imports it.
//
// THE REPLAY'S DEFINITIONS, CALLED, NEVER RESTATED: the levels (cards.mjs levelsOf), the first-window price and the
// official open (prices.mjs), the raw daily close (follow.mjs rawDailyOf), the groups (trades.mjs plansOf), a trade's
// return and its return against the sector fund (base-cards-v0-2-candidates/counting.mjs), and the nightly facts
// (api/_utils/dailyBars/facts.js). This is the ONE file of the folder that may import facts.js: the daily-bars import
// guard lists it by name.
//
// THE THREE PRICES OF A STOP, all raw: S, the line; the BREAKING CLOSE, the first close strictly below S; the SALE, the
// next session's first window (the close of the 5-minute bar ending 9:00 am Central).
//   part one  = S − the breaking close          the loss below the line on the day it broke
//   part two  = the breaking close − the sale   the loss from that close to the sale; negative when the price recovered
//   whole     = S − the sale = part one + part two
//
// A STOP IS COUNTED ONLY WHEN IT CAN BE CHECKED. The saved breaking close must equal the raw daily close of that day
// (an adjusted close is never a trigger), sit strictly below the exact S, and the saved sale must equal the first-window
// price of the sale session. Anything else is counted apart with its reason and enters no percentile.
//
// NOTHING AFTER A SALE IS READ (rule 8a, and the founder's go of 21 Dec 2026). A row reads: daily bars through the
// signal night; 5-minute bars of past sessions, the entry session's opening half hour and the sale session's 9:00 am
// bar; the daily closes named in the trade's own path; and the sale session's official open. A trade still running on
// 4 Dec keeps its fill, its line and its average range only: none of its prices is opened and no result is given.

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { barStartMs } from '../../../api/_utils/filmTape/bars.js';
import { toDecimal, compareDecimal } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import { historyOf, ratioScanOf, windowOf, swingOf, dollarVolumeOf, overnightDropsOf } from '../../../api/_utils/dailyBars/facts.js';
import { worstFallOf, FALL_SESSIONS } from '../../../api/_utils/practiceField/plannedLoss.js';
import { levelsOf } from '../base-cards-first-measurement/cards.mjs';
import { firstWindowPrice, officialOpen } from '../base-cards-first-measurement/prices.mjs';
import { rawDailyOf } from '../base-cards-ten-session-replay/follow.mjs';
import { plansOf } from '../base-cards-ten-session-replay/trades.mjs';
import { pctReturnOf, vsFundOf } from '../base-cards-v0-2-candidates/counting.mjs';

const isPrice = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const BAR_MS = 5 * 60_000;
/** The opening window for the volume cap: all six 5-minute bars from 8:30 to 9:00 am Central (Astra, answer 6). */
export const OPENING_BARS = 6;

/**
 * 5-minute bars by the date in their stamp. The stamps are UTC and the bars read here start between 13:30 and 14:55
 * UTC, so that date is the session's own date; each bar is still found by its exact start instant, never by this key.
 */
export function bySession(candles) {
  const out = new Map();
  for (const c of Array.isArray(candles) ? candles : []) {
    const d = String(c?.datetime ?? '').slice(0, 10);
    if (!out.has(d)) out.set(d, []);
    out.get(d).push(c);
  }
  return out;
}

/** The entry session's opening half hour: the shares traded in its six bars, or missing with the reason. */
export function openingVolumeOf(sessionCandles, session) {
  const day = getSessionForDate(session);
  if (!day?.isTradingDay) return { ok: false, reason: 'off_calendar' };
  let shares = 0;
  for (let i = 0; i < OPENING_BARS; i += 1) {
    const bar = (sessionCandles || []).find((c) => barStartMs(c.datetime) === day.openMs + i * BAR_MS);
    if (!bar) return { ok: false, reason: 'bar_missing' };
    if (!(typeof bar.volume === 'number' && Number.isFinite(bar.volume) && bar.volume > 0)) return { ok: false, reason: 'volume_missing' };
    shares += bar.volume;
  }
  return { ok: true, value: shares };
}

/** The kept-bar shape facts.js reads, from a provider payload, through `through` (the last signal night) and no later. */
export function historyThrough({ symbol, payload, fetchedAt, through }) {
  const bars = (Array.isArray(payload) ? payload : []).filter((r) => typeof r?.date === 'string' && r.date <= through)
    .map((r) => ({ date: r.date, open: r.open, high: r.high, low: r.low, close: r.close, volume: r.volume, adjustedClose: r.adjusted_close, fetchedAt }));
  const history = historyOf({ symbol, bars });
  // Every kept session of the calendar, checked for a split by the adapter's own test; an unchecked one stays unknown.
  const sessions = [...history.byDate.keys()].filter((d) => getSessionForDate(d)?.isTradingDay).sort();
  const scan = ratioScanOf([history], sessions);
  return { history, nights: new Map([...scan].map(([d, v]) => [d, { splits: { held: false, by: 'ratio_check', scan: v } }])) };
}

/**
 * What a plan could have known on the signal night: g on its three bases, the 20-session dollar volume, and the daily
 * swing (a cross-check of the replay's ATR14). `firstWindowOn(session)` gives a past session's first-window price.
 */
export function pastFactsOf({ history, nights, night, firstWindowOn }) {
  const w = windowOf(history, night, FALL_SESSIONS + 1, nights);
  const facts = { firstWindow: null, closeToLow: null, storedOpen: null, dollarVolume: dollarVolumeOf(history, night, nights), swing: swingOf(history, night, nights), offRange: 0 };
  if (w.ok && w.restated.length === 0) {
    const bars = w.bars.map((b, i) => ({ ...b, firstWindow: i < FALL_SESSIONS ? firstWindowOn(b.date) : null }));
    // The 5-minute prices and the daily bars must be on one basis: a first-window price outside its day's range is said.
    facts.offRange = bars.filter((b) => isPrice(b.firstWindow) && (b.firstWindow > b.high || b.firstWindow < b.low)).length;
    facts.firstWindow = worstFallOf({ basis: 'first_window', bars });
    facts.closeToLow = worstFallOf({ basis: 'close_to_low', bars });
  } else {
    // A restated window would need its 5-minute prices restated too. No exact split is handed in, so it cannot happen
    // here; if it ever did it is missing, never mixed.
    const why = w.ok ? 'restated_window' : w.reason;
    facts.firstWindow = { ok: false, reason: why, basis: 'first_window' };
    facts.closeToLow = { ok: false, reason: why, basis: 'close_to_low' };
  }
  // The stored nightly fact: the worst open against the prior close, over 120 sessions. A comparison, not Astra's rule.
  const od = overnightDropsOf(history, night, nights);
  facts.storedOpen = od.ok ? { ok: true, basis: 'stored_open', value: Math.max(0, -od.worst[0].value) } : { ok: false, reason: od.reason, basis: 'stored_open' };
  return facts;
}

/**
 * The stop of one trade: `null` when the trade did not end by the stop (a deadline's settlement sale is not a stop, and
 * a trade still running has no result), else `{ usable: true, ... }` or `{ usable: false, why }`.
 */
export function stopOf({ trade, exactS, atr, payload, sessions5 }) {
  if (trade.status === 'not_graded') return trade.stop ? { usable: false, why: trade.why } : null;
  if (trade.status !== 'finished' || trade.exit.kind !== 'stop') return null;
  const { trigger, session: saleSession, moment, price: sale } = trade.exit;
  const no = (why) => ({ usable: false, why, breakSession: trigger.session, saleSession });
  const last = trade.path[trade.path.length - 1];
  if (!last || last.session !== trigger.session || !isPrice(last.close)) return no('no_breaking_close');
  const raw = rawDailyOf((payload || []).filter((r) => r.date === trigger.session))[trigger.session]?.close ?? null;
  if (raw !== last.close) return no('breaking_close_not_raw');
  if (compareDecimal(toDecimal(last.close), exactS) >= 0) return no('close_not_below_the_line');
  if (!isPrice(sale)) return no('no_sale_price');
  if (moment !== 'first_window') return no('sold_outside_the_first_window');
  if (firstWindowPrice(sessions5.get(saleSession), saleSession) !== sale) return no('sale_not_the_first_window_price');
  if (!isPrice(atr)) return no('no_average_range');
  const S = trade.S;
  return {
    usable: true, breakSession: trigger.session, breakClose: last.close, saleSession, sale,
    saleOpen: officialOpen(payload, saleSession),
    part1: S - last.close, part2: last.close - sale, whole: S - sale,
  };
}

/**
 * Every trade of one run as a row, by entry session, then stock.
 *
 * @param {object} a
 * @param {Record<string, object>} a.trades      the run's trades.json: `night|SYMBOL` → followTrade's record plus `extra`
 * @param {object[]} a.records                   the run's nights (the signal's facts, and which group chose what)
 * @param {(s: string) => object[]} a.dailyOf    a stock's daily payload in this run
 * @param {(s: string) => object[]|null} a.candlesOf      its 5-minute bars in this run
 * @param {(s: string) => object[]|null} [a.pastCandlesOf] its 5-minute bars of EARLIER sessions from the other run, read
 *   only for the past first-window prices behind g and only where this run holds no bar of that session
 * @param {string} a.fetchedAt                   when this run fetched its daily bars (one sitting: one price basis)
 */
export function rowsOf({ trades, records, dailyOf, candlesOf, pastCandlesOf = () => null, fetchedAt }) {
  const byNight = new Map(records.map((r) => [r.night, r]));
  const groupsOf = new Map();
  for (const p of plansOf(records)) {
    if (!groupsOf.has(p.key)) groupsOf.set(p.key, []);
    if (!groupsOf.get(p.key).includes(p.group)) groupsOf.get(p.key).push(p.group);
  }
  const bySymbol = new Map();
  for (const key of Object.keys(trades)) {
    const [night, symbol] = key.split('|');
    if (!bySymbol.has(symbol)) bySymbol.set(symbol, []);
    bySymbol.get(symbol).push({ key, night });
  }
  const rows = [];
  for (const [symbol, mine] of bySymbol) {
    const settled = mine.filter((m) => trades[m.key].status !== 'running');
    let past = null;
    if (settled.length > 0) {
      const payload = dailyOf(symbol);
      const own = bySession(candlesOf(symbol));
      const other = bySession(pastCandlesOf(symbol));
      const through = settled.map((m) => m.night).sort().pop();
      past = { payload, own, other, ...historyThrough({ symbol, payload, fetchedAt, through }), prices: new Map() };
    }
    const firstWindowOn = (session) => {
      if (!past.prices.has(session)) past.prices.set(session, firstWindowPrice(past.own.get(session) ?? past.other.get(session) ?? [], session));
      return past.prices.get(session);
    };
    for (const { key, night } of mine) {
      const trade = trades[key];
      const facts = byNight.get(night).names[symbol].facts;
      const levels = levelsOf(facts);
      if (levels.status !== 'measurable' || levels.S !== trade.S) throw new Error(`stop-room: ${key} does not rebuild its own line`);
      const atr = trade.extra.atr;
      const row = {
        key, night, symbol, groups: groupsOf.get(key) ?? [], status: trade.status,
        entrySession: trade.entrySession, dueSession: trade.dueSession, liquidationSession: trade.liquidationSession,
        fill: trade.fill, S: trade.S, exactS: levels.exact.s, atr, swing: isPrice(atr) ? atr / facts.C : null, stopDistanceBand: trade.stopDistanceBand,
        trade, past: null, openingVolume: null, stop: null, ret: null, vsFund: null,
      };
      if (trade.status !== 'running') {
        row.past = pastFactsOf({ history: past.history, nights: past.nights, night, firstWindowOn });
        row.openingVolume = openingVolumeOf(past.own.get(trade.entrySession), trade.entrySession);
        row.stop = stopOf({ trade, exactS: levels.exact.s, atr, payload: past.payload, sessions5: past.own });
        if (trade.status === 'finished') { row.ret = pctReturnOf(trade); row.vsFund = vsFundOf({ trade, extra: trade.extra }); }
      }
      rows.push(row);
    }
  }
  return rows.sort((a, b) => (a.entrySession < b.entrySession ? -1 : a.entrySession > b.entrySession ? 1 : a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0));
}

/** One stop as the file outside git keeps it: every price it needs to be checked by hand, and the rule's rooms. */
export function stopPathOf(row, independent) {
  const s = row.stop;
  const g = (f) => (f?.ok ? f.value : { missing: f?.reason ?? 'unknown' });
  return {
    night: row.night, symbol: row.symbol, groups: row.groups, independent, entrySession: row.entrySession, fill: row.fill, line: row.S, atr14: row.atr,
    dueSession: row.dueSession, settlementSession: row.liquidationSession,
    closes: row.trade.path.map((p) => ({ session: p.session, close: p.close })),
    ...(s.usable
      ? { usable: true, breakSession: s.breakSession, breakClose: s.breakClose, saleSession: s.saleSession, salePrice: s.sale, salePriceKind: 'first_window', saleSessionOpen: s.saleOpen, lineToClose: s.part1, closeToSale: s.part2, whole: s.whole }
      : { usable: false, why: s.why }),
    worstFall: { firstWindow: g(row.past.firstWindow), closeToLow: g(row.past.closeToLow), storedOpen: g(row.past.storedOpen) },
    dollarVolume20: g(row.past.dollarVolume), openingShares: g(row.openingVolume),
  };
}
