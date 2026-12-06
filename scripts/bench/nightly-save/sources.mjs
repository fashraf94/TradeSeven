// scripts/bench/nightly-save/sources.mjs
//
// The bench's nightly save: THE REQUESTS, each through code that already exists, called and never edited.
//   Bars     the paper test's fetchSeries (observation-first-paper-test/bars.mjs): the cap checked before any request,
//            no request inside a session's hours, each request logged before it is sent, one attempt, a lock. SPY goes
//            alone first and its last bar must be the night; otherwise nothing else is sent.
//   Exa      the product's queryExa (api/helpers/exaClient.js) under the Exa trial's tappedFetch
//            (exa-decisions-trial/trial.mjs): one wrapper per request, given what is left of the night's 32 requests
//            and $0.50, and holding the last measured cost while the request is open. It keeps the exact body sent
//            and the exact response text, which is what the night file saves (queryExa itself drops fields).
//            Sequential, one attempt each. The founder's change 2: past the cap, text goes before any name does.
// The fakes at the end serve --dry and the tests: no network.

import { fetchSeries } from '../../experiments/observation-first-paper-test/bars.mjs';
import { tappedFetch, RESERVE_USD, EXA_SEARCH_URL } from '../../experiments/exa-decisions-trial/trial.mjs';
import { parsedOf } from '../../experiments/exa-decisions-trial/counts.mjs';
import { queryExa } from '../../../api/helpers/exaClient.js';
import { hostOf } from '../../../api/_utils/exaCatalystFetch.js';
import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { SETTINGS, SPY, bodyOf, isMarketSearch, namesThatFit, seriesOf } from './night.mjs';

/** SPY alone, then the rest. { ok, payloads, failed, made } or { ok: false, why, made }. */
export async function fetchBars({ symbols, from, to, dir, request, now }) {
  const opts = { from, to, dir, cap: SETTINGS.capPriceRequests, now, ...(request ? { request } : {}) };
  const first = await fetchSeries({ ...opts, symbols: [SPY] });
  if (first.stoppedForHours) return { ok: false, why: 'a session opened during the fetch', made: first.made };
  if (!first.payloads[SPY]) return { ok: false, why: 'the SPY request failed, so nothing else was sent', made: first.made };
  const spyRows = seriesOf(first.payloads[SPY]).rows;
  if (!spyRows.some((r) => r.date === to)) return { ok: false, why: `SPY has no bar for ${to} (its last is ${spyRows.at(-1)?.date ?? 'none'}): the night's bar is not out yet, so nothing else was sent`, made: first.made };
  const rest = await fetchSeries({ ...opts, symbols: symbols.filter((s) => s !== SPY) });
  if (rest.stoppedForHours) return { ok: false, why: 'a session opened during the fetch', made: rest.made };
  return { ok: true, payloads: { ...first.payloads, ...rest.payloads }, failed: [...first.failed, ...rest.failed], made: rest.made };
}

/** Who a request is about: a market search's fund, move and sector; a stock search's symbol. */
const whoOf = (item) => (isMarketSearch(item) ? { fund: item.fund, ...(item.sector ? { sector: item.sector } : {}), movePct: item.movePct } : { symbol: item.symbol });
const notSent = (item, why) => ({ label: item.label, ...whoOf(item), kind: item.kind, query: item.query, outcome: 'not_sent', why });

/**
 * The night's searches, in plan order: the market searches first (never dropped by the fitting rule), then two per
 * name. Returns every request's record and the night's totals. The first search goes alone (with text); its cost
 * projected over the plan decides whether text stays. Without text, the second search goes alone and its cost decides
 * how many names keep their searches. When the first search does not come back or reports no cost, `firstFailed`
 * says why and nothing else is sent.
 */
export async function runSearches({ plan, window, exaFetch, leaks, now = () => Date.now(), query = queryExa }) {
  const out = { requests: [], attempted: 0, failed: 0, refused: 0, usd: 0, textExtracts: 'kept', textDroppedBecause: null, namesDropped: [], stoppedBecause: null, firstFailed: null };
  const send = async (item, text, reserveUsd) => {
    const body = bodyOf(item.query, window, text);
    const tap = tappedFetch(exaFetch, { leaks, capRequests: SETTINGS.capSearches - out.attempted, capUsd: SETTINGS.capUsd - out.usd, reserveUsd, now });
    const requestedAt = new Date(now()).toISOString();
    const real = globalThis.fetch;
    globalThis.fetch = tap.fetchTap;
    try {
      await tap.als.run({ label: item.label }, () => query(body, { timeoutMs: SETTINGS.searchTimeoutMs })).catch(() => null);
    } finally {
      globalThis.fetch = real;
    }
    const rec = tap.state.records.get(item.label) ?? null;
    out.attempted += tap.state.sent;
    out.usd += tap.state.spentUsd; // a failed request with no cost is charged its reservation
    out.failed += tap.state.failed;
    out.refused += tap.state.refused + tap.state.leakRefused;
    const parsed = parsedOf(rec);
    let response = null;
    try { response = rec?.responseText ? JSON.parse(rec.responseText) : null; } catch { response = null; }
    out.requests.push({
      label: item.label, ...whoOf(item), kind: item.kind, query: item.query, textExtracts: text, body, requestedAt,
      ms: rec?.ms ?? null, status: rec?.status ?? null, outcome: rec?.outcome ?? 'not_sent', error: rec?.error ?? null, costUsd: rec?.usd ?? null,
      response, ...(response === null && rec?.responseText ? { responseText: rec.responseText } : {}),
      marks: (parsed.ok ? parsed.results : []).map((r, i) => ({ i, site: hostOf(r?.url ?? ''), publishedDate: r?.publishedDate ?? null, noDate: !r?.publishedDate })),
    });
    return parsed;
  };
  const stop = (from, why) => { out.stoppedBecause = why; for (const item of plan.slice(from)) out.requests.push(notSent(item, why)); return out; };
  if (plan.length === 0) return out;
  let fixed = 0; // the market searches at the front of the plan
  while (fixed < plan.length && isMarketSearch(plan[fixed])) fixed += 1;

  const first = await send(plan[0], true, RESERVE_USD);
  if (!first.ok) out.firstFailed = `${plan[0].label}, the first search, did not come back (${first.why})`;
  else if (first.usd === null) out.firstFailed = `${plan[0].label}, the first search, reported no cost (the dollar cap needs one)`;
  if (out.firstFailed) return stop(1, out.firstFailed);
  if (plan.length === 1) return out;
  const names = (plan.length - fixed) / 2;
  let text = true;
  let reserve = first.usd;
  let keep = names;
  let next = 1;
  if (namesThatFit({ names, fixed, firstUsd: first.usd }) === null) {
    text = false;
    out.textExtracts = 'dropped after the first search';
    out.textDroppedBecause = `the first search cost $${first.usd}; ${plan.length} searches at that cost would pass $${SETTINGS.capUsd}`;
    const second = await send(plan[1], false, first.usd);
    if (!second.ok) return stop(2, `${plan[1].label}, the second search, did not come back (${second.why})`);
    if (second.usd === null) return stop(2, `${plan[1].label}, the second search, reported no cost (the dollar cap needs one)`);
    reserve = second.usd;
    keep = namesThatFit({ names, fixed, firstUsd: first.usd, plainUsd: second.usd });
    next = 2;
  }
  const kept = plan.slice(0, fixed + keep * 2);
  for (let i = next; i < kept.length; i += 1) {
    const r = await send(kept[i], text, reserve);
    if (out.requests.at(-1).outcome === 'refused_by_cap') return stop(i + 1, `the cap of ${SETTINGS.capSearches} searches or $${SETTINGS.capUsd} was reached`);
    if (r.usd !== null && r.usd !== undefined) reserve = Math.max(reserve, r.usd); // held while each request is open: the dearest so far
  }
  const dropped = plan.slice(fixed + keep * 2);
  out.namesDropped = [...new Set(dropped.map((d) => d.symbol))];
  for (const item of dropped) out.requests.push(notSent(item, 'left out so the night fits $0.50: the least unusual names go first'));
  return out;
}

// ── The fakes (--dry and the tests) ─────────────────────────────────────────────────────────────────────────────────

const seedOf = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const isSession = (d) => {
  const day = new Date(`${d}T12:00:00Z`).getUTCDay();
  if (day === 0 || day === 6) return false;
  const s = getSessionForDate(d);
  return s ? s.isTradingDay : true; // before 2026 the calendar of record is silent: weekdays stand in
};
const DATES = {}; // a range's session dates, worked out once for every fake world
const sessionDates = (from, to) => {
  const key = `${from}|${to}`;
  if (!DATES[key]) {
    const out = [];
    for (let d = from; d <= to; d = new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)) if (isSession(d)) out.push(d);
    DATES[key] = out;
  }
  return DATES[key];
};

/**
 * A made-up market. Every symbol drifts a little each session; on `night`, `movers` ({ SYM: percent }) move by that
 * much and `spikes` ({ SYM: multiple }) trade that multiple of their usual volume; every other name is flat (+0.01%).
 * `futureBar` plants a bar dated after the request's end. `results` are raw calendar rows. Exa answers ten results
 * (one with no date) at `usdText` per search with text and `usdPlain` without; `usdAfterFirst` changes the price after
 * the first search. Counts every request.
 */
export function fakeWorld({ night, movers = {}, spikes = {}, futureBar = null, results = [], usdText = 0.007, usdPlain = 0.007, usdAfterFirst = null } = {}) {
  const counts = { bars: 0, calendar: 0, exa: 0 };
  const request = async (symbol, { from, to }) => {
    counts.bars += 1;
    const rows = [];
    const seed = seedOf(symbol);
    let close = 40 + (seed % 200);
    for (const d of sessionDates(from, to)) {
      const k = rows.length;
      let volume = 1_000_000 + ((seed + k * 7919) % 200_000);
      close *= d === night ? 1 + (Object.hasOwn(movers, symbol) ? movers[symbol] : 0.01) / 100 : 1 + 0.006 * Math.sin(k * 0.7 + seed);
      if (d === night && Object.hasOwn(spikes, symbol)) volume = 1_100_000 * spikes[symbol];
      rows.push({ date: d, open: close, high: close * 1.01, low: close * 0.99, close: close * 1.02, adjusted_close: close, volume });
    }
    if (futureBar) rows.push({ date: futureBar, open: 1, high: 1, low: 1, close: 1, adjusted_close: 1, volume: 1 });
    return rows.reverse();
  };
  const calendarFetch = async () => { counts.calendar += 1; return { ok: true, json: async () => ({ earnings: results }) }; };
  const exaFetch = async (url, init) => {
    if (String(url) !== EXA_SEARCH_URL) throw new Error('the fake answers Exa only');
    counts.exa += 1;
    const body = JSON.parse(init.body);
    let usd = body.contents?.text ? usdText : usdPlain;
    if (usdAfterFirst !== null && counts.exa > 1) usd = usdAfterFirst;
    const lo = Date.parse(body.startPublishedDate);
    const items = Array.from({ length: body.numResults }, (_, i) => ({
      id: `fake-${counts.exa}-${i}`, title: `Fake result ${i + 1}: ${body.query}`, url: `https://${['www.reuters.com', 'example.com', 'news.example.org'][i % 3]}/a/${counts.exa}/${i}`,
      ...(i === 7 ? {} : { publishedDate: new Date(lo + i * 3_600_000).toISOString() }),
      highlights: [`A fake highlight ${i + 1}.`], ...(body.contents?.text ? { text: `Fake text ${i + 1} about ${body.query}.` } : {}),
    }));
    return new Response(JSON.stringify({ requestId: `fake-${counts.exa}`, resolvedSearchType: 'neural', results: items, costDollars: { total: usd } }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { request, calendarFetch, exaFetch, counts };
}

/** A raw calendar row as EODHD sends it. `when`: 'AfterMarket' or 'BeforeMarket' (anything else is untimed). */
export const fakeCalendarRow = (symbol, reportDate, when) => ({ code: `${symbol.replace('.', '-')}.US`, report_date: reportDate, before_after_market: when, date: '2026-09-30', currency: 'USD', actual: null, estimate: 1.23 });
