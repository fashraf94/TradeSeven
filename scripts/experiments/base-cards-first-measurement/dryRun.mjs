// scripts/experiments/base-cards-first-measurement/dryRun.mjs
//
// The two base cards, first measurement — THE DRY RUN'S INVENTED DATA (rule 9: a dry run on invented bars may come
// first). Deterministic: the same nights give the same bars. Nothing here is a market fact.
//   payloads   one daily series per symbol, newest first, in the provider's shape (open, high, low, close,
//              adjusted_close, volume): a drift plus a slow wave, so trends, pullbacks and failures all occur; one
//              symbol carries a 2-for-1 split inside the nights (the basis-change path)
//   candles    5-minute bars at 9:50, 9:55 and 10:00 on every next session, one in seven 9:55 bars left out
//   export     stored setup records on the last five nights (the store's chain on the same bars, captured at 6:30 pm
//              Eastern, so "captured late"); a stored list on the last three nights; a Trend Follower book with two
//              fills; a Diversifier book of 60 nights holding two names, one night unknown

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { replayOne } from '../setup-frequency/storeReplay.mjs';
import { windowBarStart } from './prices.mjs';

const hash = (text) => { let x = 2166136261; for (const ch of text) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) >>> 0; } return x; };
const r2 = (v) => Math.round(v * 100) / 100;

/** Every session from `from` to `L`, oldest first. */
export function sessionsBetween(from, L) {
  const out = [];
  let d = L;
  while (d && d >= from) { out.push(d); d = getSessionForDate(d)?.previousEtDate; }
  return out.reverse();
}

export function seriesFor(symbol, sessions, { split = null } = {}) {
  const h = hash(symbol);
  const drift = ((h % 9) - 3) / 1000;
  const amp = 0.04 + (h % 5) / 100;
  const period = 18 + (h % 23);
  const base = 20 + (h % 400);
  const rows = sessions.map((date, i) => {
    const trend = base * Math.exp(drift * i);
    const wave = 1 + amp * Math.sin((2 * Math.PI * i) / period);
    const noise = 1 + (((hash(`${symbol}${date}`) % 200) - 100) / 10000);
    const close = r2(trend * wave * noise);
    const open = r2(close * (1 + (((hash(`o${symbol}${date}`) % 120) - 60) / 10000)));
    const high = r2(Math.max(open, close) * 1.01);
    const low = r2(Math.min(open, close) * 0.99);
    return { date, open, high, low, close, adjusted_close: close, volume: 1_000_000 + (hash(`v${symbol}${date}`) % 500_000) };
  });
  if (split) {
    // A 2-for-1 split on `split`: raw prices before it are doubled; the adjusted close keeps the post-split basis.
    for (const r of rows) if (r.date < split) { r.adjusted_close = r.close; for (const k of ['open', 'high', 'low', 'close']) r[k] = r2(r[k] * 2); }
  }
  return rows.reverse();
}

export function invented({ nights, L, from, list, funds }) {
  const sessions = sessionsBetween(from, L);
  const symbols = ['SPY', ...funds, ...list];
  const splitSymbol = list[7];
  const splitNight = nights[Math.floor(nights.length / 2)];
  const splitDay = sessions[sessions.indexOf(splitNight) + 1];
  const payloads = Object.fromEntries(symbols.map((s) => [s, seriesFor(s, sessions, { split: s === splitSymbol ? splitDay : null })]));

  const candles = {};
  const nextSessions = nights.map((n, i) => (i + 1 < nights.length ? nights[i + 1] : L));
  for (const s of list) {
    const bars = [];
    for (const next of nextSessions) {
      const start = windowBarStart(next, 'open30');
      const row = payloads[s].find((r) => r.date === next);
      if (!row || start === null) continue;
      for (const k of [-5, 0, 5]) {
        if (k === 0 && hash(`${s}${next}`) % 7 === 0) continue;
        const t = new Date(start + k * 60_000);
        const close = r2(row.open * (1 + (((hash(`c${s}${next}${k}`) % 80) - 40) / 10000)));
        bars.push({ datetime: t.toISOString().replace('T', ' ').slice(0, 19), open: close, high: close, low: close, close, volume: 1000 });
      }
    }
    candles[s] = bars;
  }

  const setup = {};
  for (const night of nights.slice(-5)) {
    setup[night] = {};
    for (const s of list.slice(0, 30)) {
      const { entry } = replayOne({ series: payloads[s].filter((r) => r.date <= night), symbol: s, session: night, fetchedAt: 'dry' });
      setup[night][s] = { entry: JSON.parse(JSON.stringify(entry)), capturedAt: `${night}T23:30:00.000Z`, status: entry.refusal ? 'refused' : 'ok' };
    }
  }
  const storedLists = Object.fromEntries(nights.slice(-3).map((n) => [n, list.slice(0, list.length - 4)]));
  const listMeta = Object.fromEntries(nights.map((n) => [n, storedLists[n] ? 'stored' : 'not_a_drafting_close']));
  const divStart = nights[nights.length - 60];
  const holdingsByNight = {};
  for (const n of nights.slice(-60)) holdingsByNight[n] = n === nights[nights.length - 10] ? null : { values: { [list[0]]: 6000, [list[12]]: 4000 }, pending: [] };
  holdingsByNight[nights[nights.length - 59]] = { values: {}, pending: [list[3]] };
  const fillSession = nights[nights.length - 20];
  const fillRow = payloads[list[2]].find((r) => r.date === fillSession);
  const books = [
    { label: "the founder's book", archetype: 'momentum_chaser', epochArchetypes: ['momentum_chaser'], createdEt: nights[nights.length - 30], nightsInWindow: 30, holdingsByNight: {}, ideaCount: 1,
      fills: [{ idea: 1, symbol: list[2], session: fillSession, slot: 'open30', executedPrice: r2(fillRow.open * 1.0003), mark: fillRow.open, markVendorTimeIso: null },
        { idea: 1, symbol: list[4], session: fillSession, slot: 'midday', executedPrice: 50, mark: 50, markVendorTimeIso: null }] },
    { label: 'book 2', archetype: 'diversifier', epochArchetypes: ['diversifier'], createdEt: divStart, nightsInWindow: 60, holdingsByNight, fills: [], ideaCount: 2 },
  ];
  return {
    payloads, candles,
    export: { setup, setupCounts: { read: 150, kept: 150, otherRuleSet: 0, outsideWindow: 0, outsideList: 0 }, ruleSet: null, storedLists, listMeta, books },
  };
}
