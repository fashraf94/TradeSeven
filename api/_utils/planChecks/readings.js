// api/_utils/planChecks/readings.js
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026) — WHAT ONE CHECK IS HANDED: the readings check.js asks for, gathered
// for one plan and one night. The job (run.js) calls this file; it decides nothing about the plan. It reads the stored
// nightly prices through the check's one door (source.js), and makes the check's OWN earnings read and news read (task
// 3.1's record, section 5: a wake's facts are what was read on the run that made it; make your own earnings read)
// through the vendor readers that already exist, called, not copied:
//
//   earnings   sharedResearch/formMarket.js readEarningsDates, asked for the reports with their figures (ruling 5:
//              earnings per share only), batched and judged read, failed or unknown by the wake job's own functions
//              (planWakes/earnings.js)
//   news       evidence/eodhdNews.js fetchEodhdNews, asked for the article text (ruling 4): up to 50 headlines, and
//              the answer says when the list was cut
//
// No clock: the caller hands in the check's time. The network is the `fetchImpl` handed in, and the vendor key is handed
// in and never printed, logged, stored or answered. Every test hands in a fake of both.
//
// HOW FAR BACK EACH READ REACHES (the go, section 4 point 1). A first check reads from the day the plan started. A
// later check reads from the day the last check said it still owed (`carry.readFrom`: the day of the oldest thing it
// left unread or waiting), and never later than the last check's own night. So a headline that waits across two checks
// is still handed in to the third.
//
// THE PLAN'S SYMBOLS are the wake job's own stored answer: the facts the newest answered wake was opened on hold the
// stock and the peers that count (`facts.symbols.counted`, planWakes/peers.js). This file does not read the peer map:
// the map's readers are named one by one (sharedResearch/peerMap.test.js), and the check is not one of them. A wake
// with no readable list leaves the stock alone, and says so.

import { readEarningsDates } from '../sharedResearch/formMarket.js';
import { fetchEodhdNews } from '../evidence/eodhdNews.js';
import { etDateOf } from '../sharedResearch/session.js';
import { earningsBatchesOf, earningsBySymbolOf, earningsWindowOf } from '../planWakes/earnings.js';
import { marketDayOnOrAfter } from './free.js';
import { readCheckPrices } from './source.js';
import { hasText, isIsoDay, isObject } from './model.js';

const earliestOf = (days) => days.filter(isIsoDay).sort()[0] ?? null;

/** The facts a wake was opened on: the ones stored when it opened on a later night than it was made, else its own. */
export const wakeFactsOf = (wake) => (isObject(wake?.opened?.facts) ? wake.opened.facts : isObject(wake?.facts) ? wake.facts : null);

/**
 * The plan's symbols, from the wakes the check answers (see the header): `{ counted, from, wakeId }`. `counted`: the
 * stock first, then the peers that count, each `{ symbol, as }`. `from`: 'wake', or 'stock_alone' when no wake holds a
 * readable list for this stock.
 */
export function countedOfWakes({ symbol, wakes }) {
  const newestFirst = [...(Array.isArray(wakes) ? wakes : [])].sort((a, b) => {
    const [x, y] = [String(a?.opened?.night ?? ''), String(b?.opened?.night ?? '')];
    return x !== y ? (x < y ? 1 : -1) : String(a?.wakeId) < String(b?.wakeId) ? -1 : 1;
  });
  for (const w of newestFirst) {
    const list = wakeFactsOf(w)?.symbols?.counted;
    if (!Array.isArray(list) || list.length === 0 || !list.every((c) => isObject(c) && hasText(c.symbol) && (c.as === 'stock' || c.as === 'peer'))) continue;
    if (list[0].symbol !== symbol || list[0].as !== 'stock' || list.slice(1).some((c) => c.as !== 'peer')) continue;
    const seen = new Set();
    const counted = list.filter((c) => (seen.has(c.symbol) ? false : (seen.add(c.symbol), true))).map((c) => ({ symbol: c.symbol, as: c.as }));
    return { counted, from: 'wake', wakeId: w.wakeId };
  }
  return { counted: [{ symbol, as: 'stock' }], from: 'stock_alone', wakeId: null };
}

/**
 * A wake as check.js takes it: its id, its reason, and, on a wake the price-move rule made, THE MOVE OF RECORD, field
 * by field as the wake's record has it (docs/audits/20261223_PLAN_WAKE_MOVES_BUILD.md, section 9). A part the wake says
 * is not known stays null: nothing is restated here, and no number is worked out.
 */
export function wakeForCheckOf(wake) {
  const out = { wakeId: wake.wakeId, reason: hasText(wake.reason) ? wake.reason : null };
  const m = wake.reason === 'unusual_move' && isObject(wake.facts?.move) ? wake.facts.move : null;
  if (m !== null) {
    out.move = {
      day: m.night,
      move: m.stock?.move,
      fundSymbol: m.sectorFund?.symbol ?? null,
      fundMove: m.sectorFund?.move ?? null,
      marketSymbol: m.market?.symbol ?? null,
      marketMove: m.market?.move ?? null,
      // also on the wake (section 9): the session the move starts from, and each side's two closes. The check uses
      // them only when its three moves side by side span this same day, so that day has one set of numbers.
      from: m.closes?.from ?? null,
      close: m.stock?.close ?? null,
      priorClose: m.stock?.priorClose ?? null,
      fundClose: m.sectorFund?.close ?? null,
      fundPriorClose: m.sectorFund?.priorClose ?? null,
      marketClose: m.market?.close ?? null,
      marketPriorClose: m.market?.priorClose ?? null,
    };
  }
  return out;
}

/** What the last check left for this one (`record.carry` of its stored document), or null when it cannot be used. */
export function lastOfCheck(doc) {
  const carry = doc?.record?.carry;
  return isObject(carry) && isIsoDay(carry.night) && hasText(carry.checkId) ? carry : null;
}

/**
 * The days the stored prices are read from, for this plan and this check (source.js readCheckPrices).
 *   base        a first check's base day: the last market day whose close the plan's start had seen (the caller's, from
 *               the calendar)
 * The closes reach back to the earliest of: the base of the three moves side by side; the day the unusual moves are
 * read from; and, for a `price` wrong-if, the day its test last got to (its level's own day for a first test, and
 * again after a test that could not run: check.js then tests from the level's day).
 */
export function priceSpanOf({ plan, last, base }) {
  const wrongIf = plan?.research?.fields?.wrongIf ?? null;
  const levelDay = wrongIf?.state === 'filled' && wrongIf.check === 'price' && isIsoDay(wrongIf.value?.closeDate) ? wrongIf.value.closeDate : null;
  const first = last === null;
  if (first) {
    const startDay = etDateOf(plan.createdAt);
    return { first, levelDay, startDay: base, movesAfter: startDay, closesAfter: earliestOf([base, levelDay]), splitsAfter: earliestOf([base, levelDay]) };
  }
  const baseDay = isIsoDay(last.closes?.date) ? last.closes.date : last.night;
  const movesAfter = isIsoDay(last.movesSince) && last.movesSince < last.night ? last.movesSince : last.night;
  const tested = isIsoDay(last.priceTestedTo) && levelDay !== null && last.priceTestedTo > levelDay ? last.priceTestedTo : levelDay;
  const priceFrom = levelDay === null ? null : isObject(last.priceStopped) ? levelDay : tested;
  return { first, levelDay, startDay: null, movesAfter, closesAfter: earliestOf([baseDay, movesAfter, priceFrom]), splitsAfter: earliestOf([baseDay, levelDay]) };
}

/**
 * The check's own earnings read (see the header): `{ state, readAt, reason, from, to, requests, bySymbol }`, the shape
 * free.js reportsOf takes. A symbol the vendor cannot be asked about is `unknown`; a symbol whose batch failed is
 * `failed`, with the vendor's reason; a symbol read holds its reports with their two figures.
 */
export async function readCheckEarnings({ counted, night, madeSession, last, apiKey, fetchImpl, nowIso }) {
  const symbols = counted.map((c) => c.symbol);
  const window = earningsWindowOf(night);
  if (!window.ok) return { state: 'failed', readAt: nowIso, reason: window.code, from: null, to: null, requests: 0, bySymbol: null };
  const owed = last === null ? madeSession : (isIsoDay(last.readFrom?.earnings) ? last.readFrom.earnings : last.night);
  const from = earliestOf([window.from, owed, last === null ? null : last.night]);
  const batches = [];
  for (const batch of earningsBatchesOf(symbols)) {
    batches.push({ symbols: batch, answer: await readEarningsDates({ symbols: batch, from, to: window.to, apiKey, fetchImpl, withReports: true, withFigures: true }) });
  }
  const judged = earningsBySymbolOf({ symbols, batches });
  // the wake job's judgement says which symbols were read; the figures of each report come from the same answer, by the
  // report's own date, period and timing
  const figures = new Map();
  for (const b of batches) {
    const reports = b.answer?.ok === true && isObject(b.answer.reports) ? b.answer.reports : {};
    for (const s of b.symbols) for (const r of Array.isArray(reports[s]) ? reports[s] : []) {
      const key = JSON.stringify([s, r?.date ?? null, r?.period ?? null, r?.timing ?? null]);
      if (!figures.has(key)) figures.set(key, { epsActual: Number.isFinite(r?.epsActual) ? r.epsActual : null, epsEstimate: Number.isFinite(r?.epsEstimate) ? r.epsEstimate : null });
    }
  }
  const bySymbol = {};
  for (const [s, a] of Object.entries(judged.bySymbol)) {
    bySymbol[s] = a.state !== 'read' ? a : {
      state: 'read',
      reports: a.reports.map((r) => ({ ...r, ...(figures.get(JSON.stringify([s, r.date, r.period, r.timing])) ?? { epsActual: null, epsEstimate: null }) })),
    };
  }
  const reason = judged.state === 'failed' && judged.counts.failed > 0 ? Object.values(judged.bySymbol).find((a) => a.state === 'failed')?.reason ?? 'not_read' : null;
  return { state: judged.state === 'failed' && judged.counts.failed > 0 ? 'failed' : 'read', readAt: nowIso, reason, from, to: window.to, requests: batches.length, bySymbol };
}

/**
 * The check's own news read (see the header): `{ state, readAt, reason, from, cut, returned, items }`, the shape free.js
 * newsOf takes. Each item `{ newsId, title, url, source, publishedAt, body }`: `source` is the publication's host, null
 * when the vendor gave none.
 */
export async function readCheckNews({ symbol, startDay, last, apiKey, fetchImpl, signal = undefined, nowIso }) {
  const from = last === null ? startDay : earliestOf([isIsoDay(last.readFrom?.news) ? last.readFrom.news : last.night, last.night]);
  // The reader takes a symbol in its DOTTED form (it turns the vendor's own listings into dots before it matches
  // them), and a plan holds the universe's dashed form ("BRK-B"): handed in as it is, nearly every headline of a
  // dashed stock would be dropped as not about it, and the read would look like a quiet one. The replay hands the
  // dotted form in too (replay.js). The earnings read keeps the dashed form: that reader asks by it.
  // The key is always handed in, never read from the environment here: none handed in is "skipped", said.
  const answer = await fetchEodhdNews({ symbol: symbol.replace('-', '.'), sinceMs: null, fromDate: from, signal, apiKey: hasText(apiKey) ? apiKey : '', fetchImpl, withText: true });
  if (answer?.status !== 'ok') return { state: 'failed', readAt: nowIso, reason: hasText(answer?.reason) ? answer.reason : 'not_read', from, cut: false, returned: 0, items: [] };
  return {
    state: 'read', readAt: nowIso, reason: null, from, cut: answer.cut === true, returned: Number.isSafeInteger(answer.returned) ? answer.returned : answer.items.length,
    items: answer.items.map((i) => ({ newsId: i.newsId, title: i.title, url: i.url, source: hasText(i.source) ? i.source : null, publishedAt: i.publishedAt, body: typeof i.body === 'string' ? i.body : null })),
  };
}

/**
 * Everything check.js is handed for one plan and one night, but the paid step: `{ counted, countedFrom, wakes, last,
 * readings, span, madeSession }`. The stored prices that could not be read are `{ state: 'failed' }` with the reason's
 * name (never its message).
 * @param {object} db
 * @param {object} p
 *   plan, night, nowIso   the stored plan, the session the check answers, the check's time
 *   wakes                 the plan's open wakes the check answers, whole
 *   lastDoc               the plan's last check's stored document, or null for a first check
 *   base                  a first check's base day (see priceSpanOf)
 *   shared                source.js readCheckShared's answer for the night, with the run's `marketFacts`
 *   apiKey, fetchImpl, signal   the vendor key and the network, handed in
 */
export async function gatherReadings(db, { plan, night, nowIso, wakes, lastDoc, base, shared, apiKey, fetchImpl, signal = undefined }) {
  const symbol = plan.choice.symbol;
  const last = lastDoc === null ? null : lastOfCheck(lastDoc);
  const startDay = etDateOf(plan.createdAt);
  const madeSession = marketDayOnOrAfter(startDay);
  const { counted, from: countedFrom, wakeId: countedWakeId } = countedOfWakes({ symbol, wakes });
  const span = priceSpanOf({ plan, last, base });
  const pricesRead = async () => {
    try {
      return await readCheckPrices(db, { symbol, night, closesAfter: span.closesAfter, splitsAfter: span.splitsAfter, movesAfter: span.movesAfter, startDay: span.startDay, shared });
    } catch (err) {
      return { state: 'failed', source: 'nightly_prices', reason: String(err?.name ?? 'Error').slice(0, 40), sessions: [], splits: [], start: null };
    }
  };
  const [prices, earnings, news] = await Promise.all([
    pricesRead(),
    readCheckEarnings({ counted, night, madeSession, last, apiKey, fetchImpl, nowIso }),
    readCheckNews({ symbol, startDay, last, apiKey, fetchImpl, signal, nowIso }),
  ]);
  return {
    counted, countedFrom, countedWakeId, last, span, madeSession,
    wakes: wakes.map(wakeForCheckOf),
    // the funds' own splits are handed on only when there is one: a night without says nothing of it
    readings: { prices: { state: prices.state, source: prices.source, sessions: prices.sessions, splits: prices.splits, ...(prices.fundSplits?.length > 0 ? { fundSplits: prices.fundSplits } : {}), ...(prices.reason ? { reason: prices.reason } : {}) }, start: prices.start ?? null, earnings, news },
    pricesRead: { state: prices.state, fund: prices.fund ?? null, factsRead: prices.factsRead ?? [], notKnown: prices.notKnown ?? [] },
  };
}
